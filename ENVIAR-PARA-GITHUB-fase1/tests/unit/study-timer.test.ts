import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrismaDB } from '@/database/db'
import {
  activeMs,
  finishTimer,
  isPaused,
  pauseTimer,
  readTimer,
  resumeTimer,
  sessionFromTimer,
  sessionTimeLabel,
  startTimer,
  togglePause,
  TIMER_KEY,
  writeTimer,
  type RunningTimer,
} from '@/services/studyTimer'
import { exportBackup, parseBackup, restoreBackup } from '@/services/backup'

const MIN = 60_000
const t0 = new Date('2026-12-15T22:00:00').getTime()

let db: PrismaDB
beforeEach(async () => {
  localStorage.clear()
  db = new PrismaDB(`cronometro-${Math.random().toString(36).slice(2)}`)
  await db.open()
})
afterEach(async () => {
  db.close()
  await db.delete()
})

describe('contagem de tempo', () => {
  it('desconta as pausas do tempo efetivo', () => {
    let t: RunningTimer = { startedAt: t0 }
    t = pauseTimer(t, t0 + 10 * MIN)
    expect(isPaused(t)).toBe(true)
    // Pausado: o tempo não anda.
    expect(activeMs(t, t0 + 30 * MIN)).toBe(10 * MIN)
    t = resumeTimer(t, t0 + 25 * MIN)
    expect(isPaused(t)).toBe(false)
    expect(activeMs(t, t0 + 40 * MIN)).toBe(25 * MIN)
  })

  it('pausar duas vezes seguidas não cria pausa extra', () => {
    const t = pauseTimer(pauseTimer({ startedAt: t0 }, t0 + MIN), t0 + 2 * MIN)
    expect(t.pauses).toHaveLength(1)
  })

  it('aceita cronômetros antigos, sem o campo de pausas', () => {
    expect(activeMs({ startedAt: t0 }, t0 + 5 * MIN)).toBe(5 * MIN)
  })
})

describe('sessão gerada pelo cronômetro', () => {
  it('guarda início, fim, pausas, segundos efetivos e o assunto', () => {
    let t: RunningTimer = { startedAt: t0, studyTopicId: 'assunto-1' }
    t = resumeTimer(pauseTimer(t, t0 + 20 * MIN), t0 + 30 * MIN)
    const s = sessionFromTimer(t, t0 + 50 * MIN + 20_000)
    expect(s.minutes).toBe(40)
    expect(s.activeSeconds).toBe(40 * 60 + 20)
    expect(s.studyTopicId).toBe('assunto-1')
    expect(s.subjectId).toBeUndefined()
    expect(s.pauses).toHaveLength(1)
    expect(s.startedAt).toBe(new Date(t0).toISOString())
    expect(s.origin).toBe('cronometro')
  })

  it('encerrar pausado fecha a pausa no momento do encerramento', () => {
    const t = pauseTimer({ startedAt: t0 }, t0 + 15 * MIN)
    const s = sessionFromTimer(t, t0 + 60 * MIN)
    expect(s.minutes).toBe(15)
    expect(s.pauses?.[0]?.end).toBe(new Date(t0 + 60 * MIN).toISOString())
  })

  it('sessão que passa da meia-noite conta no dia em que começou', () => {
    const start = new Date('2026-12-15T23:30:00').getTime()
    const s = sessionFromTimer({ startedAt: start }, start + 90 * MIN)
    expect(s.date).toBe('2026-12-15')
  })

  it('menos de 1 minuto vira 1 minuto, mas os segundos reais ficam guardados', () => {
    const s = sessionFromTimer({ startedAt: t0 }, t0 + 4_000)
    expect(s.minutes).toBe(1)
    expect(s.activeSeconds).toBe(4)
  })

  it('mostra o horário e as pausas na lista', () => {
    expect(sessionTimeLabel({})).toBeUndefined()
    const label = sessionTimeLabel({ startedAt: new Date(t0).toISOString(), endedAt: new Date(t0 + 45 * MIN).toISOString(), pauses: [{ start: '', end: '' }] })
    expect(label).toMatch(/^22:00–22:45 · 1 pausa$/)
  })
})

describe('encerrar', () => {
  it('grava a sessão antes de apagar o cronômetro', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(t0)
    startTimer({ subjectId: 'disciplina-1' })
    vi.setSystemTime(t0 + 5 * MIN)
    togglePause()
    vi.setSystemTime(t0 + 8 * MIN)
    togglePause()
    vi.setSystemTime(t0 + 30 * MIN)
    const session = await finishTimer(db)
    vi.useRealTimers()

    expect(session?.minutes).toBe(27)
    expect(await db.studySessions.count()).toBe(1)
    expect((await db.studySessions.get(session!.id))?.subjectId).toBe('disciplina-1')
    expect(readTimer()).toBeNull()
  })

  it('se a gravação falhar, o cronômetro continua', async () => {
    startTimer({})
    db.close()
    await expect(finishTimer(db)).rejects.toThrow()
    expect(readTimer()).not.toBeNull()
  })

  it('sem cronômetro, não grava nada', async () => {
    expect(await finishTimer(db)).toBeNull()
    expect(await db.studySessions.count()).toBe(0)
  })

  it('ignora um valor corrompido no armazenamento', () => {
    localStorage.setItem(TIMER_KEY, '{quebrado')
    expect(readTimer()).toBeNull()
    writeTimer(null)
  })
})

describe('backup', () => {
  it('leva o cronômetro em andamento e o devolve ao restaurar', async () => {
    writeTimer({ startedAt: t0, studyTopicId: 'assunto-9', pauses: [{ start: t0 + MIN, end: t0 + 2 * MIN }] })
    const { blob } = await exportBackup(db)
    writeTimer(null)
    const parsed = await parseBackup(blob)
    await restoreBackup(parsed, 'substituir', db)
    expect(readTimer()).toEqual({ startedAt: t0, studyTopicId: 'assunto-9', pauses: [{ start: t0 + MIN, end: t0 + 2 * MIN }] })
    // A chave do cronômetro não fica gravada nas preferências do banco.
    expect(await db.settings.get('cronometroEmAndamento')).toBeUndefined()
  })

  it('ao mesclar, não troca um cronômetro que já está rodando', async () => {
    writeTimer({ startedAt: t0 })
    const { blob } = await exportBackup(db)
    writeTimer({ startedAt: t0 + 99 * MIN })
    await restoreBackup(await parseBackup(blob), 'mesclar', db)
    expect(readTimer()?.startedAt).toBe(t0 + 99 * MIN)
  })
})
