import { describe, expect, it } from 'vitest'
import { formatMinutes, greetingFor, isoWeekKey, startOfWeekIso, toIsoDay } from '@/utils/dates'
import { evaluateStorage, formatBytes } from '@/services/storage'
import { describeDatabaseError } from '@/database/errors'

describe('datas', () => {
  it('cumprimenta conforme a hora', () => {
    expect(greetingFor(new Date(2026, 11, 11, 8))).toBe('Bom dia')
    expect(greetingFor(new Date(2026, 11, 11, 14))).toBe('Boa tarde')
    expect(greetingFor(new Date(2026, 11, 11, 20))).toBe('Boa noite')
    expect(greetingFor(new Date(2026, 11, 11, 2))).toBe('Boa noite')
  })

  it('calcula a segunda-feira da semana', () => {
    expect(startOfWeekIso(new Date(2026, 11, 11))).toBe('2026-12-07') // sexta
    expect(startOfWeekIso(new Date(2026, 11, 13))).toBe('2026-12-07') // domingo
    expect(startOfWeekIso(new Date(2026, 11, 14))).toBe('2026-12-14') // segunda
  })

  it('gera a chave da semana ISO', () => {
    expect(isoWeekKey(new Date(2026, 11, 11))).toBe('2026-W50')
    expect(isoWeekKey(new Date(2027, 0, 1))).toBe('2026-W53')
  })

  it('formata dia local e minutos', () => {
    expect(toIsoDay(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(formatMinutes(45)).toBe('45 min')
    expect(formatMinutes(120)).toBe('2 h')
    expect(formatMinutes(95)).toBe('1 h 35 min')
  })
})

describe('armazenamento', () => {
  it('sinaliza espaço baixo', () => {
    const gb = 1024 ** 3
    expect(evaluateStorage(1 * gb, 10 * gb).low).toBe(false)
    expect(evaluateStorage(9 * gb, 10 * gb).low).toBe(true)
    expect(evaluateStorage(100, 200 * 1024 * 1024).low).toBe(true)
  })

  it('formata tamanhos em pt-BR', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1536)).toBe('1,5 KB')
    expect(formatBytes(250 * 1024 * 1024)).toBe('250 MB')
  })
})

describe('mensagens de erro do banco', () => {
  it('explica falta de espaço', () => {
    const error = new DOMException('cheio', 'QuotaExceededError')
    expect(describeDatabaseError(error, 'salvar')).toMatch(/espaço/)
  })
})
