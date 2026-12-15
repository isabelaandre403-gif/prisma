import { db } from '@/database/db'
import { guard } from '@/database/errors'
import type { EntityType, Id, PortfolioProject, ProjectNature, ProjectSection, ProjectSectionKey } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'

export const NATURE_LABEL: Record<ProjectNature, string> = {
  'profissional-real': 'Projeto profissional real',
  academico: 'Projeto acadêmico',
  autoral: 'Projeto autoral',
  experimental: 'Projeto experimental',
  'estudo-de-caso': 'Estudo de caso',
  'exercicio-criativo': 'Exercício criativo',
}

export const SECTION_LABEL: Record<ProjectSectionKey, string> = {
  contexto: 'Contexto',
  problema: 'Problema ou oportunidade',
  objetivo: 'Objetivo',
  publico: 'Público',
  pesquisa: 'Pesquisa',
  diagnostico: 'Diagnóstico',
  estrategia: 'Estratégia',
  conceito: 'Conceito criativo',
  'direcao-de-arte': 'Direção de arte',
  solucao: 'Solução desenvolvida',
  resultados: 'Resultados',
  aprendizados: 'Aprendizados',
}

export const SECTION_ORDER = Object.keys(SECTION_LABEL) as ProjectSectionKey[]

export interface ProjectDraft {
  name: string
  nature: ProjectNature
  category?: string
  createdFrom: 'manual' | 'sugestao-aprovada'
  sections: Partial<Record<ProjectSectionKey, string>>
  /** Mídias já existentes que o projeto vai usar (são copiadas, não movidas). */
  mediaIds?: Id[]
  links?: { type: EntityType; id: Id }[]
}

/**
 * Cria um projeto em rascunho. Nunca publica nada nem preenche campos que a
 * usuária não forneceu: resultados ficam vazios, e o status começa em "rascunho".
 */
export async function createProjectDraft(draft: ProjectDraft): Promise<Id> {
  return guard('salvar', () =>
    db.transaction('rw', [db.portfolioProjects, db.projectSections, db.relations, db.mediaAssets], async () => {
      const now = nowIso()
      const last = await db.portfolioProjects.orderBy('order').last()
      const project: PortfolioProject = {
        id: newId(),
        createdAt: now,
        updatedAt: now,
        name: draft.name,
        nature: draft.nature,
        category: draft.category,
        status: 'rascunho',
        mediaIds: [],
        order: (last?.order ?? 0) + 1,
        createdFrom: draft.createdFrom,
      }
      await db.portfolioProjects.add(project)

      // Imagens de origem são copiadas para o projeto, para que excluir uma
      // não apague a outra.
      const copiedIds: Id[] = []
      if (draft.mediaIds?.length) {
        const assets = (await db.mediaAssets.bulkGet(draft.mediaIds)).filter(Boolean)
        for (const a of assets) {
          const copy = { ...a!, id: newId(), createdAt: now, updatedAt: now, ownerType: 'portfolioProject' as const, ownerId: project.id }
          await db.mediaAssets.add(copy)
          copiedIds.push(copy.id)
        }
      }

      const sections: ProjectSection[] = Object.entries(draft.sections)
        .filter(([, text]) => text && text.trim())
        .map(([key, text]) => ({ id: newId(), createdAt: now, updatedAt: now, projectId: project.id, key: key as ProjectSectionKey, text: text!.trim() }))
      if (sections.length) await db.projectSections.bulkAdd(sections)
      if (copiedIds.length) await db.portfolioProjects.update(project.id, { mediaIds: copiedIds, coverMediaId: copiedIds[0] })

      for (const l of draft.links ?? []) {
        await db.relations.add({ id: newId(), createdAt: now, updatedAt: now, fromType: 'portfolioProject', fromId: project.id, toType: l.type, toId: l.id })
      }
      return project.id
    }),
  )
}

/* --------------------------------------------------------- Modo assistido */

export interface SuggestionItem {
  type: EntityType
  id: Id
  title: string
}

export interface ProjectSuggestion {
  key: string
  title: string
  reason: string
  items: SuggestionItem[]
  sections: Partial<Record<ProjectSectionKey, string>>
  mediaIds: Id[]
  category?: string
}

/**
 * Sugere projetos a partir do que a usuária já fez. Usa apenas textos escritos
 * por ela (respostas, reflexões, anotações, o que chamou atenção nas
 * referências). Nunca cria cliente, resultado ou métrica. Nada é salvo aqui:
 * a sugestão só vira projeto depois de revisada e aprovada.
 */
export async function computeSuggestions(dismissed: string[] = []): Promise<ProjectSuggestion[]> {
  const [exercises, attempts, topics, sessions, notes, relations, references, entries] = await Promise.all([
    db.creativeExercises.toArray(),
    db.exerciseAttempts.where('status').equals('concluido').toArray(),
    db.discoveryTopics.toArray(),
    db.discoverySessions.toArray(),
    db.discoveryNotes.toArray(),
    db.relations.toArray(),
    db.references.toArray(),
    db.visualEntries.toArray(),
  ])

  const inProject = new Set<string>()
  for (const r of relations) {
    if (r.fromType === 'portfolioProject') inProject.add(`${r.toType}:${r.toId}`)
    if (r.toType === 'portfolioProject') inProject.add(`${r.fromType}:${r.fromId}`)
  }
  const linkedTo = (type: EntityType, id: Id) =>
    relations
      .filter((r) => (r.fromType === type && r.fromId === id) || (r.toType === type && r.toId === id))
      .map((r) => (r.fromType === type && r.fromId === id ? { type: r.toType, id: r.toId } : { type: r.fromType, id: r.fromId }))
      .filter((x) => x.type !== 'portfolioProject')

  const refById = new Map(references.map((r) => [r.id, r]))
  const entryById = new Map(entries.map((e) => [e.id, e]))
  const topicById = new Map(topics.map((t) => [t.id, t]))
  const exById = new Map(exercises.map((e) => [e.id, e]))

  const describe = (x: { type: EntityType; id: Id }): SuggestionItem | null => {
    if (x.type === 'reference') return refById.get(x.id) ? { ...x, title: refById.get(x.id)!.title } : null
    if (x.type === 'visualEntry') return entryById.get(x.id) ? { ...x, title: entryById.get(x.id)!.title } : null
    if (x.type === 'discoveryTopic') return topicById.get(x.id) ? { ...x, title: topicById.get(x.id)!.title } : null
    if (x.type === 'creativeExercise') return exById.get(x.id) ? { ...x, title: exById.get(x.id)!.name } : null
    return null
  }

  const researchFrom = (items: SuggestionItem[]) =>
    items
      .map((i) => {
        if (i.type === 'reference') {
          const r = refById.get(i.id)!
          const parts = [r.highlight, r.learning].filter(Boolean)
          return parts.length ? `${r.title}: ${parts.join(' ')}` : null
        }
        if (i.type === 'visualEntry') {
          const e = entryById.get(i.id)!
          return e.text ? `Observação "${e.title}": ${e.text}` : null
        }
        return null
      })
      .filter(Boolean)
      .join('\n\n')

  const out: ProjectSuggestion[] = []

  // 1. Exercícios concluídos que ainda não viraram projeto.
  const latestByExercise = new Map<Id, (typeof attempts)[number]>()
  for (const a of attempts) {
    const cur = latestByExercise.get(a.exerciseId)
    if (!cur || (a.completedAt ?? '') > (cur.completedAt ?? '')) latestByExercise.set(a.exerciseId, a)
  }
  for (const [exId, attempt] of latestByExercise) {
    const ex = exById.get(exId)
    if (!ex || inProject.has(`creativeExercise:${exId}`)) continue
    const items = [{ type: 'creativeExercise' as const, id: exId, title: ex.name }, ...linkedTo('creativeExercise', exId).map(describe).filter((x): x is SuggestionItem => Boolean(x))]
    out.push({
      key: `exercicio:${exId}`,
      title: ex.name,
      reason: items.length > 1 ? `Exercício concluído, com ${items.length - 1} ${items.length === 2 ? 'item relacionado' : 'itens relacionados'}` : 'Exercício concluído',
      items,
      category: ex.category,
      mediaIds: attempt.mediaIds ?? [],
      sections: {
        contexto: [ex.context, ex.challenge].filter(Boolean).join('\n\n'),
        objetivo: ex.goal,
        pesquisa: researchFrom(items) || undefined,
        solucao: attempt.answer,
        aprendizados: attempt.reflection,
      },
    })
  }

  // 2. Temas investigados com anotações ou relações.
  const activeTopics = new Set(sessions.filter((s) => s.status === 'investigando' || s.status === 'concluido').map((s) => s.topicId))
  for (const topicId of activeTopics) {
    const topic = topicById.get(topicId)
    if (!topic || inProject.has(`discoveryTopic:${topicId}`)) continue
    const myNotes = notes.filter((n) => n.topicId === topicId)
    const related = linkedTo('discoveryTopic', topicId).map(describe).filter((x): x is SuggestionItem => Boolean(x))
    if (!myNotes.length && related.length < 2) continue
    const items = [{ type: 'discoveryTopic' as const, id: topicId, title: topic.title }, ...related]
    const anotacoes = myNotes.filter((n) => n.kind === 'anotacao').map((n) => n.text)
    const descobertas = myNotes.filter((n) => n.kind === 'descoberta').map((n) => n.text)
    out.push({
      key: `tema:${topicId}`,
      title: `Estudo: ${topic.title}`,
      reason: `Investigação do Discovery com ${myNotes.length} ${myNotes.length === 1 ? 'anotação' : 'anotações'} e ${related.length} ${related.length === 1 ? 'item relacionado' : 'itens relacionados'}`,
      items,
      category: topic.category,
      mediaIds: related.filter((r) => r.type === 'visualEntry').flatMap((r) => entryById.get(r.id)!.mediaIds.slice(0, 2)),
      sections: {
        pesquisa: [anotacoes.join('\n\n'), researchFrom(related)].filter(Boolean).join('\n\n') || undefined,
        aprendizados: descobertas.join('\n\n') || undefined,
      },
    })
  }

  return out.filter((s) => !dismissed.includes(s.key))
}
