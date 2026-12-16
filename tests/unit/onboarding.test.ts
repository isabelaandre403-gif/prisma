import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PrismaDB } from '@/database/db'
import { createSettingsRepository } from '@/database/repositories/settings'
import { completeOnboarding, dismissOnboarding, shouldShowOnboarding } from '@/services/onboarding'
import { EXERCISE_LIBRARY, exercisePackOf } from '@/data/exercises'

let db: PrismaDB
beforeEach(async () => {
  db = new PrismaDB(`boas-vindas-${Math.random().toString(36).slice(2)}`)
  await db.open()
})
afterEach(async () => {
  db.close()
  await db.delete()
})

describe('primeiros passos', () => {
  it('aparece só num aparelho vazio e some ao dispensar', async () => {
    expect(await shouldShowOnboarding(db)).toBe(true)
    await dismissOnboarding(db)
    expect(await shouldShowOnboarding(db)).toBe(false)
  })

  it('não aparece para quem já tem dados', async () => {
    const T = new Date().toISOString()
    await db.studySessions.add({ id: 's', createdAt: T, updatedAt: T, date: '2026-12-01', minutes: 30 })
    expect(await shouldShowOnboarding(db)).toBe(false)
  })

  it('grava nome, áreas sem duplicar e só os pacotes escolhidos', async () => {
    await completeOnboarding({ name: '  Ana   Souza ', areas: ['Física', 'física', 'Programação'], studyPacks: [], exercisePacks: ['comunicacao'] }, db)
    const settings = createSettingsRepository(db)
    expect(await settings.get('userName')).toBe('Ana Souza')
    expect(await settings.get('onboardingDone')).toBe(true)
    expect((await db.areas.toArray()).map((a) => a.name).sort()).toEqual(['Física', 'Programação'])
    // Pacote de assuntos de Marketing não escolhido: nada dele no banco.
    expect(await db.studyTopics.count()).toBe(0)
    expect(await settings.get('studyLibraryPacks')).toEqual([])
    // Laboratório: padrão + o escolhido.
    expect(await db.creativeExercises.count()).toBe(EXERCISE_LIBRARY.length)
    expect(await db.creativeExercises.filter((e) => exercisePackOf(e.libraryKey!) === 'comunicacao').count()).toBeGreaterThan(0)
  })

  it('com o pacote de assuntos escolhido, eles entram na biblioteca, fora do quadro', async () => {
    await completeOnboarding({ name: '', areas: [], studyPacks: ['marketing'], exercisePacks: [] }, db)
    expect(await db.studyTopics.count()).toBeGreaterThan(100)
    expect(await db.studyTopics.filter((t) => Boolean(t.stage)).count()).toBe(0)
    expect(await createSettingsRepository(db).get('userName')).toBe('')
  })
})
