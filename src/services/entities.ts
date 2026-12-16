import { db, type PrismaDB } from '@/database/db'
import { guard } from '@/database/errors'
import type { EntityType, Id, Relation } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'

/**
 * Registro dos tipos que podem ser ligados entre módulos: onde ficam,
 * como se chamam e para onde levam. Usado pelas ligações e pela linha do tempo.
 */
export const LINKABLE = {
  studyTopic: { table: 'studyTopics', label: 'Assunto do Quadro de Estudos', plural: 'Quadro de Estudos', title: (r: Rec) => str(r.title), path: (id: Id) => `/quadro/${id}` },
  discoveryTopic: { table: 'discoveryTopics', label: 'Tema do Discovery', plural: 'Temas', title: (r: Rec) => str(r.title), path: (id: Id) => `/discovery/tema/${id}` },
  creativeExercise: { table: 'creativeExercises', label: 'Exercício', plural: 'Exercícios', title: (r: Rec) => str(r.name), path: (id: Id) => `/laboratorio/exercicio/${id}` },
  visualEntry: { table: 'visualEntries', label: 'Registro visual', plural: 'Diário Visual', title: (r: Rec) => str(r.title), path: (id: Id) => `/diario/${id}` },
  reference: { table: 'references', label: 'Referência', plural: 'Referências', title: (r: Rec) => str(r.title), path: (id: Id) => `/repertorio/${id}` },
  portfolioProject: { table: 'portfolioProjects', label: 'Projeto', plural: 'Projetos', title: (r: Rec) => str(r.name), path: (id: Id) => `/portfolio/${id}` },
  skill: { table: 'skills', label: 'Competência', plural: 'Competências', title: (r: Rec) => str(r.name), path: () => '/carreira?aba=competencias' },
  subject: { table: 'subjects', label: 'Disciplina', plural: 'Disciplinas', title: (r: Rec) => str(r.name), path: () => '/academia?aba=disciplinas' },
} as const satisfies Partial<Record<EntityType, { table: string; label: string; plural: string; title: (r: Rec) => string; path: (id: Id) => string }>>

export type LinkableType = keyof typeof LINKABLE
type Rec = Record<string, unknown>
const str = (v: unknown) => (typeof v === 'string' && v ? v : 'Sem título')

export interface LinkedItem {
  relationId: Id
  type: LinkableType
  id: Id
  title: string
  path: string
}

export async function link(a: { type: EntityType; id: Id }, b: { type: EntityType; id: Id }, database: PrismaDB = db): Promise<void> {
  if (a.type === b.type && a.id === b.id) return
  await guard('salvar', async () => {
    const existing = await findRelation(a, b, database)
    if (existing) return
    const now = nowIso()
    await database.relations.add({ id: newId(), createdAt: now, updatedAt: now, fromType: a.type, fromId: a.id, toType: b.type, toId: b.id })
  })
}

async function findRelation(a: { type: EntityType; id: Id }, b: { type: EntityType; id: Id }, database: PrismaDB = db): Promise<Relation | undefined> {
  const forward = await database.relations.where('[fromType+fromId]').equals([a.type, a.id]).filter((r) => r.toType === b.type && r.toId === b.id).first()
  if (forward) return forward
  return database.relations.where('[fromType+fromId]').equals([b.type, b.id]).filter((r) => r.toType === a.type && r.toId === a.id).first()
}

/** Ids de um tipo ligados a um registro, nos dois sentidos. */
export async function relatedIds(type: EntityType, id: Id, targetType: EntityType, database: PrismaDB = db): Promise<Id[]> {
  const [out, inc] = await Promise.all([
    database.relations.where('[fromType+fromId]').equals([type, id]).filter((r) => r.toType === targetType).toArray(),
    database.relations.where('[toType+toId]').equals([type, id]).filter((r) => r.fromType === targetType).toArray(),
  ])
  return [...new Set([...out.map((r) => r.toId), ...inc.map((r) => r.fromId)])]
}

export async function unlink(relationId: Id) {
  await guard('excluir', () => db.relations.delete(relationId))
}

/** Tudo o que está ligado a um registro, nos dois sentidos. */
export async function listLinked(type: EntityType, id: Id): Promise<LinkedItem[]> {
  const [out, inc] = await Promise.all([
    db.relations.where('[fromType+fromId]').equals([type, id]).toArray(),
    db.relations.where('[toType+toId]').equals([type, id]).toArray(),
  ])
  const pairs = [...out.map((r) => ({ rel: r, type: r.toType, id: r.toId })), ...inc.map((r) => ({ rel: r, type: r.fromType, id: r.fromId }))]
  const items: LinkedItem[] = []
  for (const p of pairs) {
    const def = LINKABLE[p.type as LinkableType]
    if (!def) continue
    const record = (await db.table(def.table).get(p.id)) as Rec | undefined
    if (!record) continue
    items.push({ relationId: p.rel.id, type: p.type as LinkableType, id: p.id, title: def.title(record), path: def.path(p.id) })
  }
  return items
}

export async function searchLinkable(type: LinkableType, query: string, limit = 30): Promise<{ id: Id; title: string }[]> {
  const def = LINKABLE[type]
  const q = query.trim().toLowerCase()
  const rows = (await db.table(def.table).toArray()) as (Rec & { id: Id; updatedAt: string })[]
  return rows
    .map((r) => ({ id: r.id, title: def.title(r), updatedAt: r.updatedAt }))
    .filter((r) => !q || r.title.toLowerCase().includes(q))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, limit)
}

/**
 * Exclui um registro junto com o que depende só dele: ligações e mídias próprias.
 * `extra` permite apagar dependentes do módulo (ex.: anotações de um tema).
 */
export async function deleteWithDependents(type: EntityType, table: string, id: Id, extra?: () => Promise<void>) {
  await guard('excluir', () =>
    db.transaction('rw', [db.table(table), db.relations, db.mediaAssets, ...extraTables(type)], async () => {
      await db.relations.where('[fromType+fromId]').equals([type, id]).delete()
      await db.relations.where('[toType+toId]').equals([type, id]).delete()
      await db.mediaAssets.where('[ownerType+ownerId]').equals([type, id]).delete()
      if (extra) await extra()
      await db.table(table).delete(id)
    }),
  )
}

function extraTables(type: EntityType) {
  switch (type) {
    case 'discoveryTopic':
      return [db.discoverySessions, db.discoveryNotes]
    case 'creativeExercise':
      return [db.exerciseAttempts]
    case 'portfolioProject':
      return [db.projectSections]
    case 'subject':
      return [db.academicTasks, db.studySessions, db.studyTopics, db.studyEvents]
    case 'course':
      return [db.subjects]
    default:
      return []
  }
}
