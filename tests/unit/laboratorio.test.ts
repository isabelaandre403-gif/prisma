import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { EXERCISE_CATEGORIES, EXERCISE_LIBRARY, SKILL_TYPES } from '@/data/exercises'
import { exerciseStatus, startAttempt, syncExercises } from '@/services/laboratorio'

let db: PrismaDB
let name: string
beforeEach(async () => {
  name = `lab-${Math.random().toString(36).slice(2)}`
  db = new PrismaDB(name)
  await db.open()
})
afterEach(async () => {
  db.close()
  await Dexie.delete(name)
})

describe('biblioteca de exercícios', () => {
  it('tem chaves únicas e cobre todas as categorias', () => {
    const keys = EXERCISE_LIBRARY.map((e) => e.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const c of EXERCISE_CATEGORIES) expect(EXERCISE_LIBRARY.some((e) => e.category === c), c).toBe(true)
  })

  it('cada exercício tem os campos obrigatórios da especificação', () => {
    for (const e of EXERCISE_LIBRARY) {
      expect(e.goal && e.context && e.challenge, e.key).toBeTruthy()
      expect(e.instructions.length, e.key).toBeGreaterThanOrEqual(3)
      expect(e.estimatedMinutes, e.key).toBeGreaterThan(0)
      expect(SKILL_TYPES as readonly string[], e.key).toContain(e.skill)
    }
  })

  it('inclui os dez desafios de exemplo da especificação', () => {
    for (const key of [
      'posicionamento-marca-ficticia',
      'analise-marca-conhecida',
      'campanha-problema-cotidiano',
      'objeto-tres-maneiras',
      'oportunidades-ambiente-publico',
      'identidade-visual-conceitual',
      'estrategia-produto',
      'narrativa-visual-sem-palavras',
      'observacao-consumidores',
      'tema-discovery-proposta',
    ])
      expect(EXERCISE_LIBRARY.some((e) => e.key === key), key).toBe(true)
  })
})

describe('tentativas', () => {
  it('sincroniza a biblioteca sem duplicar e controla a situação do exercício', async () => {
    await syncExercises(db)
    await syncExercises(db)
    expect(await db.creativeExercises.count()).toBe(EXERCISE_LIBRARY.length)
    const ex = (await db.creativeExercises.toArray())[0]!
    expect(exerciseStatus([], ex.id)).toBe('pendente')
    const a = await startAttempt(ex.id, db)
    const again = await startAttempt(ex.id, db)
    expect(again.id).toBe(a.id)
    expect(exerciseStatus(await db.exerciseAttempts.toArray(), ex.id)).toBe('em-andamento')
    await db.exerciseAttempts.update(a.id, { status: 'concluido' })
    expect(exerciseStatus(await db.exerciseAttempts.toArray(), ex.id)).toBe('concluido')
  })
})
