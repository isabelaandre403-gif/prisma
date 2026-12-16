import { db as defaultDb, type PrismaDB } from '@/database/db'
import { guard } from '@/database/errors'
import { createSettingsRepository } from '@/database/repositories/settings'
import type { ExercisePackId } from '@/data/exercises'
import { ensureArea } from './areas'
import { enableExercisePack } from './laboratorio'
import { enableStudyPack } from './studyMap'

/**
 * Primeiros passos. Aparecem só num aparelho sem nada cadastrado e até a
 * pessoa concluir ou dispensar. Nada é criado sem ela escolher.
 */

/** true quando ainda não há nada da pessoa no app. */
export async function isEmptyStore(database: PrismaDB = defaultDb): Promise<boolean> {
  const counts = await Promise.all([
    database.areas.count(),
    database.subjects.count(),
    database.courses.count(),
    database.careerProfile.count(),
    database.studySessions.count(),
    database.studyEvents.count(),
    database.references.count(),
    database.visualEntries.count(),
    database.portfolioProjects.count(),
    database.exerciseAttempts.count(),
    database.studyTopics.filter((t) => Boolean(t.stage) || t.origin === 'propria').count(),
  ])
  return counts.every((n) => n === 0)
}

export async function shouldShowOnboarding(database: PrismaDB = defaultDb): Promise<boolean> {
  if (await createSettingsRepository(database).get('onboardingDone')) return false
  return isEmptyStore(database)
}

export async function dismissOnboarding(database: PrismaDB = defaultDb) {
  await createSettingsRepository(database).set('onboardingDone', true)
}

export interface OnboardingChoices {
  name: string
  areas: string[]
  studyPacks: string[]
  exercisePacks: ExercisePackId[]
}

/** Grava o que a pessoa escolheu. Áreas com nome repetido não são duplicadas. */
export async function completeOnboarding(choices: OnboardingChoices, database: PrismaDB = defaultDb) {
  const settings = createSettingsRepository(database)
  const name = choices.name.replace(/\s+/g, ' ').trim()
  if (name) await settings.set('userName', name)
  await guard('salvar', () =>
    database.transaction('rw', database.areas, async () => {
      for (const a of choices.areas) await ensureArea(a, database)
    }),
  )
  for (const p of choices.studyPacks) await enableStudyPack(p, database)
  for (const p of choices.exercisePacks) await enableExercisePack(p, database)
  await settings.set('onboardingDone', true)
}
