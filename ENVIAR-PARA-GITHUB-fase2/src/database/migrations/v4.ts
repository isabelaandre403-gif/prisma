import type { Table } from 'dexie'
import type { Area, Course, StudyTopic, Subject } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'

/**
 * Conversão para a versão 4 do banco (Áreas de interesse).
 *
 * É idempotente: rodar de novo não duplica nada. Por isso serve para dois casos:
 * - a migração do banco (uma vez, ao atualizar o app);
 * - a restauração de backups feitos antes da versão 4.
 *
 * O que faz:
 * 1. Cria uma Área para cada nome usado em `studyTopics.area` e liga os assuntos a ela.
 * 2. Subtemas em texto viram assuntos com `parentId` (fora do quadro).
 * 3. Conteúdos em texto de cada disciplina viram assuntos com `subjectId` (fora do quadro).
 * 4. Os textos "Referências", "Exercícios" e "Projetos" do cartão vão para as anotações do assunto.
 * 5. Formações antigas passam a ser do tipo "formal".
 *
 * Não altera `updatedAt` de registros existentes: é uma mudança de estrutura,
 * não uma edição da usuária (a mesclagem de backups usa essa data).
 */

type AnyTable = Table<any, string> // eslint-disable-line @typescript-eslint/no-explicit-any
export type TableGetter = (name: string) => AnyTable

export interface V4Report {
  areasCreated: number
  topicsLinked: number
  subtopicsConverted: number
  contentsConverted: number
  notesMoved: number
}

/** Chave de comparação de nomes: sem acento, sem diferença de maiúsculas e espaços. */
export const nameKey = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

const LEGACY_TEXT_FIELDS: { field: 'references' | 'exercises' | 'projects'; label: string }[] = [
  { field: 'references', label: 'Referências e materiais de estudo' },
  { field: 'exercises', label: 'Exercícios relacionados' },
  { field: 'projects', label: 'Projetos relacionados' },
]

export async function normalizeToV4(get: TableGetter): Promise<V4Report> {
  const report: V4Report = { areasCreated: 0, topicsLinked: 0, subtopicsConverted: 0, contentsConverted: 0, notesMoved: 0 }
  const now = nowIso()

  const areasTable = get('areas')
  const topicsTable = get('studyTopics')
  const subjectsTable = get('subjects')
  const coursesTable = get('courses')

  const areas = (await areasTable.toArray()) as Area[]
  const areaByKey = new Map(areas.map((a) => [nameKey(a.name), a]))
  const areaById = new Map(areas.map((a) => [a.id, a]))

  const ensureArea = async (rawName: string): Promise<Area | undefined> => {
    const name = rawName.replace(/\s+/g, ' ').trim()
    if (!name) return undefined
    const key = nameKey(name)
    const found = areaByKey.get(key)
    if (found) return found
    const area: Area = { id: newId(), createdAt: now, updatedAt: now, name }
    await areasTable.add(area)
    areaByKey.set(key, area)
    areaById.set(area.id, area)
    report.areasCreated++
    return area
  }

  const topics = (await topicsTable.toArray()) as StudyTopic[]
  const childTitles = new Map<string, Set<string>>() // parentId -> títulos dos filhos
  const subjectTitles = new Map<string, Set<string>>() // subjectId -> títulos dos assuntos
  for (const t of topics) {
    if (t.parentId) childTitles.set(t.parentId, (childTitles.get(t.parentId) ?? new Set()).add(nameKey(t.title)))
    if (t.subjectId) subjectTitles.set(t.subjectId, (subjectTitles.get(t.subjectId) ?? new Set()).add(nameKey(t.title)))
  }

  const newTopic = (data: Partial<StudyTopic> & { title: string }): StudyTopic => ({
    id: newId(),
    createdAt: now,
    updatedAt: now,
    origin: 'propria',
    area: '',
    subtopics: [],
    history: [],
    ...data,
  })

  for (const t of topics) {
    let changed = false
    const next: StudyTopic = { ...t }

    // 1. Área como registro.
    if (next.areaId && areaById.has(next.areaId)) {
      const name = areaById.get(next.areaId)!.name
      if (next.area !== name) ((next.area = name), (changed = true))
    } else if (next.area?.trim()) {
      const area = await ensureArea(next.area)
      if (area) {
        next.areaId = area.id
        next.area = area.name
        changed = true
        report.topicsLinked++
      }
    }

    // 2. Subtemas em texto viram assuntos filhos.
    if (next.subtopics?.length) {
      const existing = childTitles.get(t.id) ?? new Set<string>()
      for (const title of next.subtopics.map((s) => s.trim()).filter(Boolean)) {
        if (existing.has(nameKey(title))) continue
        await topicsTable.add(newTopic({ title, parentId: t.id, areaId: next.areaId, area: next.area, subjectId: next.subjectId }))
        existing.add(nameKey(title))
        report.subtopicsConverted++
      }
      childTitles.set(t.id, existing)
      next.subtopics = []
      changed = true
    }

    // 4. Textos antigos do cartão vão para as anotações.
    const blocks: string[] = []
    for (const { field, label } of LEGACY_TEXT_FIELDS) {
      const items = (next[field] ?? []).map((s) => s.trim()).filter(Boolean)
      if (items.length) blocks.push(`${label}:\n${items.map((i) => `- ${i}`).join('\n')}`)
      if (field in next) {
        delete next[field]
        changed = true
      }
    }
    if (blocks.length) {
      next.notes = [next.notes?.trim(), ...blocks].filter(Boolean).join('\n\n')
      report.notesMoved++
    }

    if (changed) await topicsTable.put(next)
  }

  // 3. Conteúdos das disciplinas viram assuntos.
  const subjects = (await subjectsTable.toArray()) as Subject[]
  for (const s of subjects) {
    if (!s.contents?.length) continue
    const area = s.areaId ? areaById.get(s.areaId) : undefined
    const existing = subjectTitles.get(s.id) ?? new Set<string>()
    for (const title of s.contents.map((c) => c.trim()).filter(Boolean)) {
      if (existing.has(nameKey(title))) continue
      await topicsTable.add(newTopic({ title, subjectId: s.id, areaId: area?.id, area: area?.name ?? '' }))
      existing.add(nameKey(title))
      report.contentsConverted++
    }
    subjectTitles.set(s.id, existing)
    const next: Subject = { ...s }
    delete next.contents
    await subjectsTable.put(next)
  }

  // 5. Formações antigas são formais.
  const courses = (await coursesTable.toArray()) as Course[]
  for (const c of courses) if (!c.kind) await coursesTable.put({ ...c, kind: 'formal' })

  return report
}
