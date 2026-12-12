import { describe, expect, it } from 'vitest'
import { DISCOVERY_CATEGORIES, DISCOVERY_LIBRARY } from '@/data/discovery'

describe('biblioteca do Discovery', () => {
  it('tem chaves únicas', () => {
    const keys = DISCOVERY_LIBRARY.map((t) => t.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('cobre todas as 32 áreas com pelo menos dois temas', () => {
    for (const category of DISCOVERY_CATEGORIES) {
      expect(DISCOVERY_LIBRARY.filter((t) => t.category === category).length, category).toBeGreaterThanOrEqual(2)
    }
  })

  it('só usa categorias conhecidas', () => {
    for (const t of DISCOVERY_LIBRARY) expect(DISCOVERY_CATEGORIES as readonly string[]).toContain(t.category)
  })

  it('cada tema tem todos os campos preenchidos', () => {
    for (const t of DISCOVERY_LIBRARY) {
      for (const field of ['title', 'context', 'question', 'whyInteresting'] as const) expect(t[field].length, `${t.key}.${field}`).toBeGreaterThan(10)
      for (const list of ['whatToInvestigate', 'connections', 'applications', 'observationIdeas'] as const) expect(t[list].length, `${t.key}.${list}`).toBeGreaterThanOrEqual(2)
    }
  })
})
