import { db as defaultDb, type PrismaDB } from '@/database/db'
import { guard } from '@/database/errors'
import { EXERCISE_LIBRARY, EXERCISE_PACKS, exercisePackOf, type ExercisePackId } from '@/data/exercises'
import { createSettingsRepository } from '@/database/repositories/settings'
import type { CreativeExercise, ExerciseAttempt, Id } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'
import { createProjectDraft } from './portfolio'
import { relatedIds } from './entities'

let syncPromise: Promise<void> | null = null

/**
 * Pacotes ativos: os escolhidos nas preferências mais os que já têm algum
 * exercício no banco (quem já usava o app continua com tudo o que tinha).
 */
export async function activeExercisePacks(database: PrismaDB = defaultDb): Promise<Set<ExercisePackId>> {
  const chosen = await createSettingsRepository(database).get('labPacks')
  const keys = await database.creativeExercises.where('origin').equals('biblioteca').toArray()
  const active = new Set<ExercisePackId>(chosen.filter((p): p is ExercisePackId => EXERCISE_PACKS.some((x) => x.id === p)))
  for (const e of keys) if (e.libraryKey) active.add(exercisePackOf(e.libraryKey))
  return active
}

/**
 * Copia/atualiza a biblioteca de exercícios no banco, sem tocar nas respostas.
 * Só entram exercícios de pacotes ativos; os que já estão no banco são sempre atualizados.
 */
export function syncExercises(database: PrismaDB = defaultDb): Promise<void> {
  if (database === defaultDb && syncPromise) return syncPromise
  const run = guard('salvar', () =>
    database.transaction('rw', database.creativeExercises, database.settings, async () => {
      const existing = await database.creativeExercises.where('origin').equals('biblioteca').toArray()
      const byKey = new Map(existing.map((e) => [e.libraryKey, e]))
      const active = await activeExercisePacks(database)
      const now = nowIso()
      const toPut: CreativeExercise[] = []
      for (const lib of EXERCISE_LIBRARY) {
        const { key, ...content } = lib
        const current = byKey.get(key)
        if (!current) {
          if (active.has(exercisePackOf(key))) toPut.push({ id: newId(), createdAt: now, updatedAt: now, libraryKey: key, origin: 'biblioteca', ...content })
        } else if (JSON.stringify(content) !== JSON.stringify(pick(current))) toPut.push({ ...current, ...content, updatedAt: now })
      }
      if (toPut.length) await database.creativeExercises.bulkPut(toPut)
    }),
  )
  if (database === defaultDb) syncPromise = run.catch((e) => ((syncPromise = null), Promise.reject(e)))
  return run
}

/** Acrescenta um pacote de exercícios e copia os exercícios dele para o banco. */
export async function enableExercisePack(pack: ExercisePackId, database: PrismaDB = defaultDb): Promise<number> {
  const settings = createSettingsRepository(database)
  const chosen = await settings.get('labPacks')
  if (!chosen.includes(pack)) await settings.set('labPacks', [...chosen, pack])
  const before = await database.creativeExercises.count()
  if (database === defaultDb) syncPromise = null
  await syncExercises(database)
  return (await database.creativeExercises.count()) - before
}

function pick(e: CreativeExercise) {
  return {
    name: e.name,
    category: e.category,
    skill: e.skill,
    difficulty: e.difficulty,
    estimatedMinutes: e.estimatedMinutes,
    goal: e.goal,
    context: e.context,
    challenge: e.challenge,
    instructions: e.instructions,
    ...(e.materials ? { materials: e.materials } : {}),
  }
}

export type ExerciseStatus = 'pendente' | 'em-andamento' | 'concluido'

export function exerciseStatus(attempts: ExerciseAttempt[], exerciseId: Id): ExerciseStatus {
  const mine = attempts.filter((a) => a.exerciseId === exerciseId)
  if (mine.some((a) => a.status === 'em-andamento')) return 'em-andamento'
  if (mine.some((a) => a.status === 'concluido')) return 'concluido'
  return 'pendente'
}

export const EXERCISE_STATUS_LABEL: Record<ExerciseStatus, string> = {
  pendente: 'Pendente',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
}

/** Começa uma nova tentativa (ou devolve a que já está em andamento). */
export async function startAttempt(exerciseId: Id, database: PrismaDB = defaultDb): Promise<ExerciseAttempt> {
  return guard('salvar', () =>
    database.transaction('rw', database.exerciseAttempts, async () => {
      const open = await database.exerciseAttempts.where('exerciseId').equals(exerciseId).filter((a) => a.status === 'em-andamento').first()
      if (open) return open
      const now = nowIso()
      const attempt: ExerciseAttempt = { id: newId(), createdAt: now, updatedAt: now, exerciseId, status: 'em-andamento', mediaIds: [] }
      await database.exerciseAttempts.add(attempt)
      return attempt
    }),
  )
}

/**
 * Transforma uma tentativa concluída em projeto de portfólio, em rascunho.
 * Se o exercício nasceu de um assunto do Quadro de Estudos, o projeto também fica ligado a ele.
 */
export async function attemptToProject(exercise: CreativeExercise, attempt: ExerciseAttempt): Promise<Id> {
  const topics = await relatedIds('creativeExercise', exercise.id, 'studyTopic')
  return createProjectDraft({
    name: exercise.name,
    nature: 'exercicio-criativo',
    category: exercise.category,
    createdFrom: 'manual',
    sections: {
      contexto: [exercise.context, exercise.challenge].filter(Boolean).join('\n\n'),
      objetivo: exercise.goal,
      solucao: attempt.answer,
      aprendizados: attempt.reflection,
    },
    mediaIds: attempt.mediaIds,
    links: [{ type: 'creativeExercise', id: exercise.id }, ...topics.map((id) => ({ type: 'studyTopic' as const, id }))],
  })
}
