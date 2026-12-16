import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { DEFAULT_EXERCISE_PACKS, EXERCISE_CATEGORIES, EXERCISE_LIBRARY, EXERCISE_PACKS, exercisePackOf, SKILL_TYPES } from '@/data/exercises'
import { activeExercisePacks, enableExercisePack, exerciseStatus, startAttempt, syncExercises } from '@/services/laboratorio'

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
    const inDefault = EXERCISE_LIBRARY.filter((e) => DEFAULT_EXERCISE_PACKS.includes(exercisePackOf(e.key)))
    expect(await db.creativeExercises.count()).toBe(inDefault.length)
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

describe('pacotes de exercícios', () => {
  it('cada exercício pertence a um pacote, e todo pacote tem exercícios', () => {
    for (const p of EXERCISE_PACKS) expect(EXERCISE_LIBRARY.some((e) => exercisePackOf(e.key) === p.id), p.id).toBe(true)
    expect(EXERCISE_LIBRARY.filter((e) => exercisePackOf(e.key) === 'estudo').length).toBeGreaterThanOrEqual(8)
    // Estudo ativo não fala de marcas nem de campanhas: serve para qualquer matéria.
    for (const e of EXERCISE_LIBRARY.filter((x) => exercisePackOf(x.key) === 'estudo'))
      expect(JSON.stringify(e).toLowerCase(), e.key).not.toMatch(/marca|campanha|publicidade|anúncio|consumidor/)
  })

  it('instalação nova: só os pacotes padrão; o opcional entra quando escolhido', async () => {
    await syncExercises(db)
    expect([...(await activeExercisePacks(db))].sort()).toEqual(['criatividade', 'estudo'])
    expect(await db.creativeExercises.filter((e) => e.libraryKey === 'campanha-problema-cotidiano').count()).toBe(0)
    const added = await enableExercisePack('comunicacao', db)
    expect(added).toBe(EXERCISE_LIBRARY.filter((e) => exercisePackOf(e.key) === 'comunicacao').length)
    expect(await db.creativeExercises.count()).toBe(EXERCISE_LIBRARY.length)
    expect(await enableExercisePack('comunicacao', db)).toBe(0)
  })

  it('quem já usava o app continua com todos os exercícios e ganha o Estudo ativo', async () => {
    // Banco antigo: os 35 exercícios de antes já estão lá, com uma resposta.
    const T = new Date().toISOString()
    const old = EXERCISE_LIBRARY.filter((e) => exercisePackOf(e.key) !== 'estudo')
    await db.creativeExercises.bulkAdd(old.map(({ key, ...c }) => ({ id: `x-${key}`, createdAt: T, updatedAt: T, libraryKey: key, origin: 'biblioteca' as const, ...c })))
    await db.exerciseAttempts.add({ id: 'a1', createdAt: T, updatedAt: T, exerciseId: 'x-briefing-reverso', status: 'concluido', answer: 'minha resposta' })
    await syncExercises(db)
    expect(await activeExercisePacks(db)).toContain('comunicacao')
    expect(await db.creativeExercises.count()).toBe(EXERCISE_LIBRARY.length)
    expect((await db.exerciseAttempts.get('a1'))!.answer).toBe('minha resposta')
    expect(await db.creativeExercises.get('x-briefing-reverso')).toBeTruthy()
  })
})
