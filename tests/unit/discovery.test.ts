import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { DISCOVERY_LIBRARY } from '@/data/discovery'
import { ensureWeeklyTopic, redrawWeeklyTopic, setTopicStatus, syncLibrary, topicStatus } from '@/services/discovery'

let db: PrismaDB
let name: string

beforeEach(async () => {
  name = `discovery-${Math.random().toString(36).slice(2)}`
  db = new PrismaDB(name)
  await db.open()
})

afterEach(async () => {
  db.close()
  await Dexie.delete(name)
})

const week = (n: number) => new Date(2026, 0, 5 + n * 7) // segundas-feiras consecutivas

describe('Discovery', () => {
  it('copia a biblioteca uma vez e mantém favoritos ao sincronizar de novo', async () => {
    await syncLibrary(db)
    expect(await db.discoveryTopics.count()).toBe(DISCOVERY_LIBRARY.length)
    const first = (await db.discoveryTopics.toArray())[0]!
    await db.discoveryTopics.update(first.id, { favorite: true })
    await syncLibrary(db)
    expect(await db.discoveryTopics.count()).toBe(DISCOVERY_LIBRARY.length)
    expect((await db.discoveryTopics.get(first.id))?.favorite).toBe(true)
  })

  it('mantém o mesmo tema durante a semana', async () => {
    const a = await ensureWeeklyTopic(db, new Date(2026, 11, 7))
    const b = await ensureWeeklyTopic(db, new Date(2026, 11, 11))
    expect(a.topic?.id).toBeDefined()
    expect(b.topic?.id).toBe(a.topic?.id)
    expect(await db.discoverySessions.count()).toBe(1)
  })

  it('não repete temas em semanas seguidas', async () => {
    const seen: string[] = []
    for (let i = 0; i < 20; i++) {
      const { topic } = await ensureWeeklyTopic(db, week(i))
      seen.push(topic!.id)
    }
    expect(new Set(seen).size).toBe(20)
  })

  it('evita a mesma área nas semanas seguintes', async () => {
    const categories: string[] = []
    for (let i = 0; i < 8; i++) {
      const { topic } = await ensureWeeklyTopic(db, week(i))
      categories.push(topic!.category)
    }
    for (let i = 1; i < categories.length; i++) {
      const window = categories.slice(Math.max(0, i - 4), i)
      expect(window).not.toContain(categories[i])
    }
  })

  it('sortear outro troca o tema e descarta a sugestão não usada', async () => {
    const { topic } = await ensureWeeklyTopic(db, week(0))
    const other = await redrawWeeklyTopic(db, week(0))
    expect(other?.id).not.toBe(topic?.id)
    expect(await db.discoverySessions.count()).toBe(1)
  })

  it('sortear outro mantém no histórico o tema já em investigação', async () => {
    const { topic } = await ensureWeeklyTopic(db, week(0))
    await setTopicStatus(topic!.id, 'investigando', db)
    await redrawWeeklyTopic(db, week(0))
    const sessions = await db.discoverySessions.toArray()
    expect(sessions).toHaveLength(2)
    expect(topicStatus(sessions, topic!.id)).toBe('investigando')
  })

  it('não sorteia temas em investigação ou concluídos', async () => {
    await syncLibrary(db)
    const topics = await db.discoveryTopics.toArray()
    for (const t of topics.slice(0, topics.length - 1)) await setTopicStatus(t.id, 'concluido', db)
    const { topic } = await ensureWeeklyTopic(db, week(0))
    expect(topic?.id).toBe(topics[topics.length - 1]!.id)
  })

  it('registra conclusão e reabertura como nova passagem', async () => {
    await syncLibrary(db)
    const t = (await db.discoveryTopics.toArray())[0]!
    await setTopicStatus(t.id, 'investigando', db)
    await setTopicStatus(t.id, 'concluido', db)
    let sessions = await db.discoverySessions.where('topicId').equals(t.id).toArray()
    expect(sessions).toHaveLength(1)
    expect(sessions[0]?.completedAt).toBeDefined()
    await new Promise((r) => setTimeout(r, 5))
    await setTopicStatus(t.id, 'investigando', db)
    sessions = await db.discoverySessions.where('topicId').equals(t.id).toArray()
    expect(sessions).toHaveLength(2)
    expect(topicStatus(sessions, t.id)).toBe('investigando')
  })
})
