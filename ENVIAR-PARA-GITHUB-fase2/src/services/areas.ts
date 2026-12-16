import { db as defaultDb, type PrismaDB } from '@/database/db'
import { DatabaseError, guard } from '@/database/errors'
import { nameKey } from '@/database/migrations/v4'
import type { Area, Id, NewRecord } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'

/**
 * Áreas de interesse.
 *
 * Regras:
 * - O nome é único (sem diferença de maiúsculas, acentos e espaços).
 * - O assunto guarda `areaId` (a fonte da verdade) e uma cópia do nome em
 *   `area`, que este serviço mantém igual ao nome da área ao renomear.
 * - Área em uso não é excluída: pode ser arquivada.
 */

const clean = (name: string) => name.replace(/\s+/g, ' ').trim()

/** Devolve a área com esse nome, criando se não existir. Use dentro ou fora de transações que incluam `areas`. */
export async function ensureArea(name: string, database: PrismaDB = defaultDb): Promise<Area | undefined> {
  const n = clean(name)
  if (!n) return undefined
  const key = nameKey(n)
  const all = await database.areas.toArray()
  const found = all.find((a) => nameKey(a.name) === key)
  if (found) return found
  const now = nowIso()
  const area: Area = { id: newId(), createdAt: now, updatedAt: now, name: n }
  await database.areas.add(area)
  return area
}

export async function createArea(data: NewRecord<Area>, database: PrismaDB = defaultDb): Promise<Area> {
  return guard('salvar', () =>
    database.transaction('rw', database.areas, async () => {
      const name = clean(data.name)
      if (!name) throw new DatabaseError('Dê um nome para a área.', null)
      const exists = (await database.areas.toArray()).find((a) => nameKey(a.name) === nameKey(name))
      if (exists) throw new DatabaseError(`Já existe a área "${exists.name}".`, null)
      const now = nowIso()
      const area: Area = { ...data, name, id: newId(), createdAt: now, updatedAt: now }
      await database.areas.add(area)
      return area
    }),
  )
}

/** Atualiza a área. Ao renomear, atualiza o nome copiado nos assuntos dela. */
export async function updateArea(id: Id, patch: Partial<NewRecord<Area>>, database: PrismaDB = defaultDb): Promise<Area> {
  return guard('salvar', () =>
    database.transaction('rw', database.areas, database.studyTopics, async () => {
      const current = await database.areas.get(id)
      if (!current) throw new DatabaseError('A área não foi encontrada. Ela pode ter sido excluída.', null)
      const next: Area = { ...current, ...patch, id, createdAt: current.createdAt, updatedAt: nowIso() }
      if (patch.name !== undefined) {
        next.name = clean(patch.name)
        if (!next.name) throw new DatabaseError('Dê um nome para a área.', null)
        const clash = (await database.areas.toArray()).find((a) => a.id !== id && nameKey(a.name) === nameKey(next.name))
        if (clash) throw new DatabaseError(`Já existe a área "${clash.name}".`, null)
        if (next.name !== current.name) await database.studyTopics.where('areaId').equals(id).modify({ area: next.name })
      }
      await database.areas.put(next)
      return next
    }),
  )
}

export interface AreaUsage {
  topics: number
  subjects: number
  courses: number
}

export async function areaUsage(id: Id, database: PrismaDB = defaultDb): Promise<AreaUsage> {
  const [topics, subjects, courses] = await Promise.all([
    database.studyTopics.where('areaId').equals(id).count(),
    database.subjects.where('areaId').equals(id).count(),
    database.courses.where('areaId').equals(id).count(),
  ])
  return { topics, subjects, courses }
}

/** Exclui uma área sem uso. Com assuntos, disciplinas ou trilhas ligados, recusa: arquive em vez disso. */
export async function deleteArea(id: Id, database: PrismaDB = defaultDb): Promise<void> {
  await guard('excluir', () =>
    database.transaction('rw', database.areas, database.studyTopics, database.subjects, database.courses, async () => {
      const u = await areaUsage(id, database)
      if (u.topics || u.subjects || u.courses) {
        throw new DatabaseError('Esta área tem assuntos, disciplinas ou trilhas. Para tirá-la de vista sem perder nada, arquive.', null)
      }
      await database.areas.delete(id)
    }),
  )
}
