import { db as defaultDb, type PrismaDB } from '@/database/db'
import { guard } from '@/database/errors'
import { DISCOVERY_LIBRARY } from '@/data/discovery'
import type { DiscoverySession, DiscoverySessionStatus, DiscoveryTopic, Id } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'
import { isoWeekKey } from '@/utils/dates'

/**
 * Regras do Discovery:
 * - A biblioteca interna é copiada para o banco local (para poder ligar
 *   anotações e relações a cada tema). Temas próprios têm origin "propria".
 * - Toda semana ISO, um tema é sorteado e registrado numa sessão com weekKey.
 * - O sorteio evita temas apresentados nas últimas semanas, temas em
 *   investigação, salvos ou concluídos, e prefere áreas diferentes das recentes.
 */

/** Quantas semanas recentes evitar ao sortear (limitado pelo tamanho da biblioteca). */
export const AVOID_RECENT_WEEKS = 26
export const AVOID_RECENT_CATEGORIES = 4

let syncPromise: Promise<void> | null = null

/** Copia/atualiza a biblioteca interna no banco. Mantém favoritos e ids. */
export function syncLibrary(database: PrismaDB = defaultDb): Promise<void> {
  if (database === defaultDb && syncPromise) return syncPromise
  const run = guard('salvar', () =>
    database.transaction('rw', database.discoveryTopics, async () => {
      const existing = await database.discoveryTopics.where('origin').equals('biblioteca').toArray()
      const byKey = new Map(existing.map((t) => [t.libraryKey, t]))
      const now = nowIso()
      const toPut: DiscoveryTopic[] = []
      for (const lib of DISCOVERY_LIBRARY) {
        const current = byKey.get(lib.key)
        const content = {
          title: lib.title,
          category: lib.category,
          context: lib.context,
          question: lib.question,
          whyInteresting: lib.whyInteresting,
          whatToInvestigate: lib.whatToInvestigate,
          connections: lib.connections,
          applications: lib.applications,
          observationIdeas: lib.observationIdeas,
        }
        if (!current) {
          toPut.push({ id: newId(), createdAt: now, updatedAt: now, libraryKey: lib.key, origin: 'biblioteca', favorite: false, ...content })
        } else if (JSON.stringify(content) !== JSON.stringify(pickContent(current))) {
          toPut.push({ ...current, ...content, updatedAt: now })
        }
      }
      if (toPut.length) await database.discoveryTopics.bulkPut(toPut)
    }),
  )
  if (database === defaultDb) syncPromise = run.catch((e) => ((syncPromise = null), Promise.reject(e)))
  return run
}

function pickContent(t: DiscoveryTopic) {
  return {
    title: t.title,
    category: t.category,
    context: t.context,
    question: t.question,
    whyInteresting: t.whyInteresting,
    whatToInvestigate: t.whatToInvestigate,
    connections: t.connections,
    applications: t.applications,
    observationIdeas: t.observationIdeas,
  }
}

/** Escolhe um tema para a semana. `random` é injetável para testes. */
export async function pickTopic(database: PrismaDB, exclude: Set<Id> = new Set(), random: () => number = Math.random): Promise<DiscoveryTopic | null> {
  const [topics, sessions] = await Promise.all([database.discoveryTopics.toArray(), database.discoverySessions.toArray()])
  if (!topics.length) return null

  const weekly = sessions.filter((s) => s.weekKey).sort((a, b) => b.weekKey!.localeCompare(a.weekKey!))
  const recentLimit = Math.min(AVOID_RECENT_WEEKS, Math.max(0, topics.length - 2))
  const recentTopicIds = new Set(weekly.slice(0, recentLimit).map((s) => s.topicId))
  const busy = new Set(sessions.filter((s) => s.status !== 'sugerido').map((s) => s.topicId))
  const topicById = new Map(topics.map((t) => [t.id, t]))
  const recentCategories = new Set(
    weekly
      .slice(0, AVOID_RECENT_CATEGORIES)
      .map((s) => topicById.get(s.topicId)?.category)
      .filter(Boolean),
  )

  const tiers = [
    topics.filter((t) => !exclude.has(t.id) && !recentTopicIds.has(t.id) && !busy.has(t.id) && !recentCategories.has(t.category)),
    topics.filter((t) => !exclude.has(t.id) && !recentTopicIds.has(t.id) && !busy.has(t.id)),
    topics.filter((t) => !exclude.has(t.id) && !busy.has(t.id)),
    topics.filter((t) => !exclude.has(t.id)),
  ]
  const pool = tiers.find((tier) => tier.length > 0) ?? []
  if (!pool.length) return null
  return pool[Math.floor(random() * pool.length)] ?? pool[0]!
}

/** Tema da semana atual; sorteia e registra se ainda não houver. */
export async function ensureWeeklyTopic(database: PrismaDB = defaultDb, now: Date = new Date(), random: () => number = Math.random) {
  await syncLibrary(database)
  const weekKey = isoWeekKey(now)
  return guard('salvar', () =>
    database.transaction('rw', database.discoveryTopics, database.discoverySessions, async () => {
      const existing = await database.discoverySessions.where('weekKey').equals(weekKey).first()
      if (existing) return { session: existing, topic: (await database.discoveryTopics.get(existing.topicId)) ?? null }
      const topic = await pickTopic(database, new Set(), random)
      if (!topic) return { session: null, topic: null }
      const now2 = nowIso()
      const session: DiscoverySession = { id: newId(), createdAt: now2, updatedAt: now2, topicId: topic.id, weekKey, status: 'sugerido' }
      await database.discoverySessions.add(session)
      return { session, topic }
    }),
  )
}

/**
 * Sorteia outro tema para a semana. Se a usuária já tinha interagido com o
 * tema atual (investigando, salvo, concluído), a sessão dele continua no
 * histórico; se não, a sugestão é descartada.
 */
export async function redrawWeeklyTopic(database: PrismaDB = defaultDb, now: Date = new Date(), random: () => number = Math.random) {
  const weekKey = isoWeekKey(now)
  return guard('salvar', () =>
    database.transaction('rw', database.discoveryTopics, database.discoverySessions, async () => {
      const current = await database.discoverySessions.where('weekKey').equals(weekKey).first()
      const exclude = new Set<Id>()
      if (current) {
        exclude.add(current.topicId)
        if (current.status === 'sugerido') await database.discoverySessions.delete(current.id)
        else await database.discoverySessions.update(current.id, { weekKey: undefined, updatedAt: nowIso() })
      }
      const topic = await pickTopic(database, exclude, random)
      if (!topic) return null
      const t = nowIso()
      await database.discoverySessions.add({ id: newId(), createdAt: t, updatedAt: t, topicId: topic.id, weekKey, status: 'sugerido' })
      return topic
    }),
  )
}

/** Situação atual de um tema: a da sessão mais recente dele. */
export function topicStatus(sessions: DiscoverySession[], topicId: Id): DiscoverySessionStatus | null {
  const mine = sessions.filter((s) => s.topicId === topicId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return mine[0]?.status ?? null
}

/** Muda a situação de um tema, usando a sessão mais recente ou criando uma. */
export async function setTopicStatus(topicId: Id, status: DiscoverySessionStatus, database: PrismaDB = defaultDb) {
  await guard('salvar', () =>
    database.transaction('rw', database.discoverySessions, async () => {
      const sessions = await database.discoverySessions.where('topicId').equals(topicId).toArray()
      const latest = sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]
      const t = nowIso()
      const patch: Partial<DiscoverySession> = {
        status,
        updatedAt: t,
        startedAt: status === 'investigando' ? (latest?.startedAt ?? t) : latest?.startedAt,
        completedAt: status === 'concluido' ? t : undefined,
      }
      // Um tema concluído que volta a ser investigado abre nova passagem.
      if (latest && !(latest.status === 'concluido' && status !== 'concluido')) await database.discoverySessions.update(latest.id, patch)
      else await database.discoverySessions.add({ id: newId(), createdAt: t, topicId, ...patch, status } as DiscoverySession)
    }),
  )
}

export const STATUS_LABEL: Record<DiscoverySessionStatus, string> = {
  sugerido: 'Sugerido',
  investigando: 'Em investigação',
  salvo: 'Salvo para depois',
  concluido: 'Concluído',
}
