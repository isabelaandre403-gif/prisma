import { db as defaultDb, type PrismaDB } from '@/database/db'
import { DatabaseError, guard } from '@/database/errors'
import { createSettingsRepository } from '@/database/repositories/settings'
import { STUDY_LIBRARY_ITEMS } from '@/data/study-map'
import type {
  CreativeExercise,
  DiscoveryTopic,
  Id,
  NewRecord,
  PostItColor,
  ProjectNature,
  StudyLogKind,
  StudyMastery,
  StudyStage,
  StudyTopic,
} from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'
import { link, relatedIds } from './entities'
import { createProjectDraft } from './portfolio'
import { ensureArea } from './areas'

/**
 * Regras do Quadro de Estudos:
 * - As seis etapas têm os mesmos nomes das cartolinas da parede física.
 * - A movimentação é livre: qualquer assunto pode ir para qualquer etapa.
 * - Cada mudança de etapa fica no histórico do assunto.
 * - A biblioteca inicial entra sem etapa (fora do quadro). Nada é colocado
 *   no quadro sem a usuária escolher.
 * - Um assunto só conta como dominado quando a usuária confirma as três
 *   condições de "Já aprendi". Mudar de coluna não basta.
 */

export interface StageInfo {
  value: StudyStage
  number: number
  label: string
  description: string
}

export const STAGES: StageInfo[] = [
  { value: 'quero-aprender', number: 1, label: 'Quero aprender', description: 'Assuntos que descobri e desejo estudar futuramente.' },
  { value: 'na-fila', number: 2, label: 'Na fila', description: 'Assuntos que escolhi para estudar em seguida.' },
  { value: 'estudando', number: 3, label: 'Estudando agora', description: 'Assuntos que estou estudando atualmente.' },
  { value: 'praticar', number: 4, label: 'Preciso praticar', description: 'A teoria já começou a fazer sentido; faltam exercícios e aplicação.' },
  { value: 'aprendi', number: 5, label: 'Já aprendi', description: 'Consigo explicar com minhas palavras, reconhecer em situações reais e aplicar.' },
  { value: 'revisar', number: 6, label: 'Preciso revisar', description: 'Já estudei, mas preciso retomar ou aprofundar.' },
]

export const STAGE_BY_VALUE = Object.fromEntries(STAGES.map((s) => [s.value, s])) as Record<StudyStage, StageInfo>

export const stageLabel = (stage?: StudyStage) => (stage ? STAGE_BY_VALUE[stage].label : 'Biblioteca')

export const PRIORITY_LABEL = { baixa: 'Baixa', media: 'Média', alta: 'Alta' } as const

export const POSTIT_COLORS: { value: PostItColor; label: string }[] = [
  { value: 'verde', label: 'Verde' },
  { value: 'azul', label: 'Azul' },
  { value: 'amarelo', label: 'Amarelo' },
  { value: 'rosa', label: 'Rosa' },
  { value: 'roxo', label: 'Roxo' },
]

export const LOG_KIND_LABEL: Record<StudyLogKind, string> = {
  estudei: 'O que estudei',
  aula: 'Aula assistida',
  duvida: 'Dúvida',
}

export const MASTERY_ITEMS: { key: 'explain' | 'recognize' | 'apply'; label: string }[] = [
  { key: 'explain', label: 'Consigo explicar com minhas próprias palavras' },
  { key: 'recognize', label: 'Reconheço o assunto em situações reais' },
  { key: 'apply', label: 'Consigo aplicar em exercícios' },
]

export const isMastered = (m?: StudyMastery) => Boolean(m?.explain && m.recognize && m.apply)

/** Título que vai no post-it: o curto, se houver. */
export const postItTitle = (t: Pick<StudyTopic, 'title' | 'postItTitle'>) => t.postItTitle?.trim() || t.title

/** Cor do post-it: a escolhida, ou uma fixa derivada do id (não da área). */
export function postItColor(t: Pick<StudyTopic, 'id' | 'color'>): PostItColor {
  if (t.color) return t.color
  let h = 0
  for (const ch of t.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return POSTIT_COLORS[h % POSTIT_COLORS.length]!.value
}

/* ------------------------------------------------------------- Biblioteca */

let syncPromise: Promise<void> | null = null

/**
 * Cadastra os assuntos dos pacotes ativos (Configuração `studyLibraryPacks`)
 * que ainda não estão no banco, cada um ligado à sua área.
 * Nunca altera os existentes (a usuária pode editá-los) e não traz de volta
 * os que ela excluiu.
 */
export function syncStudyLibrary(database: PrismaDB = defaultDb): Promise<void> {
  if (database === defaultDb && syncPromise) return syncPromise
  const settings = createSettingsRepository(database)
  const run = guard('salvar', async () => {
    const [removedKeys, packs] = await Promise.all([settings.get('studyMapRemovedLibraryKeys'), settings.get('studyLibraryPacks')])
    const removed = new Set(removedKeys)
    const active = new Set(packs)
    const items = STUDY_LIBRARY_ITEMS.filter((i) => active.has(i.pack))
    if (!items.length) return
    await database.transaction('rw', database.studyTopics, database.areas, async () => {
      const existing = new Set((await database.studyTopics.where('origin').equals('biblioteca').toArray()).map((t) => t.libraryKey))
      const missing = items.filter((i) => !existing.has(i.key) && !removed.has(i.key))
      if (!missing.length) return
      const areaIds = new Map<string, { id: Id; name: string }>()
      for (const name of new Set(missing.map((i) => i.area))) {
        const area = await ensureArea(name, database)
        if (area) areaIds.set(name, { id: area.id, name: area.name })
      }
      const now = nowIso()
      const toAdd: StudyTopic[] = missing.map((i) => ({
        id: newId(),
        createdAt: now,
        updatedAt: now,
        libraryKey: i.key,
        origin: 'biblioteca',
        title: i.title,
        ...(i.postIt ? { postItTitle: i.postIt } : {}),
        areaId: areaIds.get(i.area)?.id,
        area: areaIds.get(i.area)?.name ?? i.area,
        subtopics: [],
        history: [],
      }))
      await database.studyTopics.bulkAdd(toAdd)
    })
  })
  if (database === defaultDb) syncPromise = run.catch((e) => ((syncPromise = null), Promise.reject(e)))
  return run
}

/** Ativa um pacote de assuntos prontos e cadastra os assuntos dele (fora do quadro). */
export async function enableStudyPack(pack: string, database: PrismaDB = defaultDb): Promise<void> {
  const settings = createSettingsRepository(database)
  const packs = await settings.get('studyLibraryPacks')
  if (!packs.includes(pack)) await settings.set('studyLibraryPacks', [...packs, pack])
  if (database === defaultDb) syncPromise = null
  await syncStudyLibrary(database)
}

/* ------------------------------------------------------- Criar e mover */

export type StudyTopicInput = Omit<NewRecord<StudyTopic>, 'origin' | 'history' | 'subtopics' | 'areaId'> & {
  /** Subtemas a criar como assuntos filhos. */
  subtopics?: string[]
}

/**
 * Cria um assunto próprio. A área vem pelo nome (`area`): se não existir, é criada.
 * Subtemas informados viram assuntos filhos, fora do quadro.
 */
export async function createStudyTopic(data: StudyTopicInput, database: PrismaDB = defaultDb): Promise<StudyTopic> {
  return guard('salvar', () =>
    database.transaction('rw', database.studyTopics, database.areas, async () => {
      const now = nowIso()
      const { subtopics = [], ...rest } = data
      const area = await ensureArea(rest.area ?? '', database)
      const topic: StudyTopic = {
        ...rest,
        area: area?.name ?? '',
        ...(area ? { areaId: area.id } : {}),
        subtopics: [],
        id: newId(),
        createdAt: now,
        updatedAt: now,
        origin: 'propria',
        history: rest.stage ? [{ at: now, to: rest.stage }] : [],
        ...(rest.stage ? { stageAt: now } : {}),
      }
      await database.studyTopics.add(topic)
      for (const title of subtopics.map((x) => x.trim()).filter(Boolean)) await addSubtopicInTx(topic, title, database)
      return topic
    }),
  )
}

async function addSubtopicInTx(parent: StudyTopic, title: string, database: PrismaDB): Promise<StudyTopic> {
  const now = nowIso()
  const child: StudyTopic = {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    origin: 'propria',
    title: title.trim(),
    parentId: parent.id,
    area: parent.area,
    ...(parent.areaId ? { areaId: parent.areaId } : {}),
    ...(parent.subjectId ? { subjectId: parent.subjectId } : {}),
    subtopics: [],
    history: [],
  }
  await database.studyTopics.add(child)
  return child
}

/** Cria um subtema (assunto filho, fora do quadro) dentro de um assunto. */
export async function addSubtopic(parentId: Id, title: string, database: PrismaDB = defaultDb): Promise<StudyTopic> {
  return guard('salvar', () =>
    database.transaction('rw', database.studyTopics, async () => {
      const parent = await database.studyTopics.get(parentId)
      if (!parent) throw new DatabaseError('Assunto não encontrado.', null)
      if (!title.trim()) throw new DatabaseError('Escreva o nome do subtema.', null)
      return addSubtopicInTx(parent, title, database)
    }),
  )
}

/**
 * Atualiza um assunto. Se a etapa mudar, registra a movimentação no histórico.
 * Se o nome da área mudar, liga à área com esse nome (criando se preciso).
 * Campos ausentes no `patch` ficam como estão; `undefined` explícito apaga.
 */
export async function updateStudyTopic(id: Id, patch: Partial<NewRecord<StudyTopic>>, database: PrismaDB = defaultDb): Promise<StudyTopic> {
  return guard('salvar', () =>
    database.transaction('rw', database.studyTopics, database.areas, async () => {
      const current = await database.studyTopics.get(id)
      if (!current) throw new DatabaseError('Assunto não encontrado.', null)
      const now = nowIso()
      const next: StudyTopic = { ...current, ...patch, id, createdAt: current.createdAt, origin: current.origin, history: current.history ?? [], updatedAt: now }
      if ('area' in patch && patch.area !== current.area) {
        const area = await ensureArea(patch.area ?? '', database)
        next.area = area?.name ?? ''
        if (area) next.areaId = area.id
        else delete next.areaId
      }
      if ('stage' in patch && patch.stage !== current.stage) {
        next.history = [...(current.history ?? []), { at: now, from: current.stage, to: patch.stage }]
        next.stageAt = now
      }
      await database.studyTopics.put(next)
      return next
    }),
  )
}

/** Move um assunto para outra etapa (ou de volta à biblioteca, com `undefined`). */
export async function moveStudyTopic(id: Id, to: StudyStage | undefined, database: PrismaDB = defaultDb): Promise<StudyTopic> {
  return updateStudyTopic(id, { stage: to }, database)
}

export async function setMastery(id: Id, mastery: Omit<StudyMastery, 'updatedAt'>, database: PrismaDB = defaultDb) {
  return updateStudyTopic(id, { mastery: { ...mastery, updatedAt: nowIso() } }, database)
}

export async function addLogEntry(id: Id, kind: StudyLogKind, text: string, database: PrismaDB = defaultDb) {
  return database.transaction('rw', database.studyTopics, database.areas, async () => {
    const topic = await database.studyTopics.get(id)
    if (!topic) throw new Error('Assunto não encontrado.')
    return updateStudyTopic(id, { log: [...(topic.log ?? []), { id: newId(), at: nowIso(), kind, text: text.trim() }] }, database)
  })
}

export async function removeLogEntry(id: Id, entryId: Id, database: PrismaDB = defaultDb) {
  await database.transaction('rw', database.studyTopics, database.areas, async () => {
    const topic = await database.studyTopics.get(id)
    if (!topic) return
    await updateStudyTopic(id, { log: (topic.log ?? []).filter((e) => e.id !== entryId) }, database)
  })
}

/**
 * Exclui um assunto. Sessões e atividades ligadas a ele continuam na Academia
 * (só perdem o vínculo). Subtemas continuam existindo, como assuntos soltos.
 * Assuntos da biblioteca excluídos não voltam sozinhos.
 */
export async function deleteStudyTopic(id: Id, database: PrismaDB = defaultDb): Promise<void> {
  const settings = createSettingsRepository(database)
  const topic = await database.studyTopics.get(id)
  if (!topic) return
  await guard('excluir', () =>
    database.transaction('rw', [database.studyTopics, database.relations, database.studySessions, database.academicTasks, database.settings, database.studyEvents], async () => {
      // Compromissos do Calendário continuam, com o nome do assunto, só sem o vínculo.
      await database.studyEvents.where('studyTopicId').equals(id).modify((e) => {
        if (!e.title) e.title = topic.title
        delete e.studyTopicId
      })
      await database.relations.where('[fromType+fromId]').equals(['studyTopic', id]).delete()
      await database.relations.where('[toType+toId]').equals(['studyTopic', id]).delete()
      await database.studySessions.where('studyTopicId').equals(id).modify((s) => void delete s.studyTopicId)
      await database.academicTasks.where('studyTopicId').equals(id).modify((t) => void delete t.studyTopicId)
      await database.studyTopics.where('parentId').equals(id).modify((t) => void delete t.parentId)
      await database.studyTopics.delete(id)
      if (topic.libraryKey) {
        const keys = await settings.get('studyMapRemovedLibraryKeys')
        if (!keys.includes(topic.libraryKey)) await settings.set('studyMapRemovedLibraryKeys', [...keys, topic.libraryKey])
      }
    }),
  )
}

/* ------------------------------------------------------------- Integrações */

/** Discovery → Mapa: cria o assunto a partir do tema (ou devolve o que já existe). */
export async function addDiscoveryTopicToMap(topic: DiscoveryTopic, database: PrismaDB = defaultDb): Promise<{ id: Id; created: boolean }> {
  const existing = await relatedIds('discoveryTopic', topic.id, 'studyTopic', database)
  for (const id of existing) if (await database.studyTopics.get(id)) return { id, created: false }
  const created = await createStudyTopic(
    {
      title: topic.title,
      area: topic.category,
      description: topic.question || undefined,
      ...(topic.whatToInvestigate?.length ? { goals: topic.whatToInvestigate.map((q) => `- ${q}`).join('\n') } : {}),
      stage: 'quero-aprender',
    },
    database,
  )
  await link({ type: 'studyTopic', id: created.id }, { type: 'discoveryTopic', id: topic.id }, database)
  return { id: created.id, created: true }
}

/** Mapa → Laboratório: cria um exercício próprio já ligado ao assunto. */
export async function createChallengeFromTopic(
  topicId: Id,
  data: Omit<NewRecord<CreativeExercise>, 'origin'>,
  database: PrismaDB = defaultDb,
): Promise<CreativeExercise> {
  const now = nowIso()
  const exercise: CreativeExercise = { ...data, id: newId(), createdAt: now, updatedAt: now, origin: 'propria' }
  await guard('salvar', () =>
    database.transaction('rw', database.creativeExercises, database.relations, async () => {
      await database.creativeExercises.add(exercise)
      await database.relations.add({ id: newId(), createdAt: now, updatedAt: now, fromType: 'studyTopic', fromId: topicId, toType: 'creativeExercise', toId: exercise.id })
    }),
  )
  return exercise
}

/** Mapa → Portfólio: projeto em rascunho, ligado ao assunto. Nenhuma seção é preenchida por conta própria. */
export async function createProjectFromTopic(topic: StudyTopic, name: string, nature: ProjectNature): Promise<Id> {
  return createProjectDraft({ name, nature, category: topic.area, createdFrom: 'manual', sections: {}, links: [{ type: 'studyTopic', id: topic.id }] })
}

/* --------------------------------------------------------------- Evolução */

export interface StudyAreaStats {
  area: string
  total: number
  onBoard: number
  studied: number
  mastered: number
  minutes: number
}

export interface StudyMapStats {
  total: number
  onBoard: number
  byStage: Record<StudyStage, number>
  studied: number
  mastered: number
  toReview: number
  projects: number
  challengesDone: number
  studyMinutes: number
  byArea: StudyAreaStats[]
}

/**
 * Números do Quadro de Estudos, só a partir de registros reais:
 * - estudado: tem sessão de estudo, registro no diário do assunto ou desafio concluído;
 * - dominado: as três condições de "Já aprendi" confirmadas;
 * - projetos: projetos do Portfólio ligados ao assunto ou a um desafio dele.
 */
export async function computeStudyMapStats(database: PrismaDB = defaultDb): Promise<StudyMapStats> {
  const [topics, sessions, relations, attempts, projects] = await Promise.all([
    database.studyTopics.toArray(),
    database.studySessions.toArray(),
    database.relations.toArray(),
    database.exerciseAttempts.toArray(),
    database.portfolioProjects.toArray(),
  ])
  const topicIds = new Set(topics.map((t) => t.id))
  const minutesByTopic = new Map<Id, number>()
  for (const s of sessions) if (s.studyTopicId && topicIds.has(s.studyTopicId)) minutesByTopic.set(s.studyTopicId, (minutesByTopic.get(s.studyTopicId) ?? 0) + s.minutes)

  const linked = (type: string) => {
    const map = new Map<Id, Set<Id>>()
    for (const r of relations) {
      const pair =
        r.fromType === 'studyTopic' && r.toType === type ? [r.fromId, r.toId] : r.toType === 'studyTopic' && r.fromType === type ? [r.toId, r.fromId] : null
      if (!pair) continue
      map.set(pair[0]!, (map.get(pair[0]!) ?? new Set()).add(pair[1]!))
    }
    return map
  }
  const exercisesByTopic = linked('creativeExercise')
  const projectsByTopic = linked('portfolioProject')
  const doneExercises = new Set(attempts.filter((a) => a.status === 'concluido').map((a) => a.exerciseId))
  const projectIds = new Set(projects.map((p) => p.id))
  const projectsOfExercise = new Map<Id, Set<Id>>()
  for (const r of relations) {
    if (r.fromType === 'portfolioProject' && r.toType === 'creativeExercise') projectsOfExercise.set(r.toId, (projectsOfExercise.get(r.toId) ?? new Set()).add(r.fromId))
    if (r.toType === 'portfolioProject' && r.fromType === 'creativeExercise') projectsOfExercise.set(r.fromId, (projectsOfExercise.get(r.fromId) ?? new Set()).add(r.toId))
  }

  const allProjects = new Set<Id>()
  const allChallengesDone = new Set<Id>()
  const byStage = Object.fromEntries(STAGES.map((s) => [s.value, 0])) as Record<StudyStage, number>
  const areas = new Map<string, StudyAreaStats>()
  let studied = 0
  let mastered = 0

  for (const t of topics) {
    const exercises = [...(exercisesByTopic.get(t.id) ?? [])]
    const done = exercises.filter((e) => doneExercises.has(e))
    done.forEach((e) => allChallengesDone.add(e))
    for (const p of projectsByTopic.get(t.id) ?? []) if (projectIds.has(p)) allProjects.add(p)
    for (const e of exercises) for (const p of projectsOfExercise.get(e) ?? []) if (projectIds.has(p)) allProjects.add(p)

    const minutes = minutesByTopic.get(t.id) ?? 0
    const hasStudy = minutes > 0 || (t.log ?? []).some((l) => l.kind !== 'duvida') || done.length > 0
    const isMast = isMastered(t.mastery)
    if (t.stage) byStage[t.stage]++
    if (hasStudy) studied++
    if (isMast) mastered++

    const areaName = t.area || 'Sem área'
    const a = areas.get(areaName) ?? { area: areaName, total: 0, onBoard: 0, studied: 0, mastered: 0, minutes: 0 }
    a.total++
    if (t.stage) a.onBoard++
    if (hasStudy) a.studied++
    if (isMast) a.mastered++
    a.minutes += minutes
    areas.set(areaName, a)
  }

  return {
    total: topics.length,
    onBoard: topics.filter((t) => t.stage).length,
    byStage,
    studied,
    mastered,
    toReview: byStage.revisar,
    projects: allProjects.size,
    challengesDone: allChallengesDone.size,
    studyMinutes: [...minutesByTopic.values()].reduce((a, b) => a + b, 0),
    byArea: [...areas.values()].filter((a) => a.onBoard || a.studied || a.mastered || a.minutes).sort((a, b) => b.onBoard - a.onBoard || a.area.localeCompare(b.area, 'pt-BR')),
  }
}
