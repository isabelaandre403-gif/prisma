import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { PrismaDB } from '@/database/db'
import type { StudyEvent } from '@/types/entities'
import {
  createEvent,
  deleteEvent,
  deleteOccurrence,
  loadOccurrences,
  occurrencesBetween,
  occursOn,
  rescheduleOccurrence,
  setOccurrenceDone,
  updateEvent,
  weekday,
} from '@/services/calendar'
import { finishTimer, startTimer } from '@/services/studyTimer'
import { deleteStudyTopic } from '@/services/studyMap'
import { exportBackup, parseBackup, restoreBackup, summarize } from '@/services/backup'

let db: PrismaDB
beforeEach(async () => {
  localStorage.clear()
  db = new PrismaDB(`calendario-${Math.random().toString(36).slice(2)}`)
  await db.open()
})
afterEach(async () => {
  db.close()
  await db.delete()
})

const ev = (over: Partial<StudyEvent>): StudyEvent => ({ id: 'e', createdAt: '', updatedAt: '', date: '2026-12-14', minutes: 60, repeat: 'nao', ...over })

describe('repetição', () => {
  it('sabe o dia da semana sem depender do fuso', () => {
    expect(weekday('2026-12-14')).toBe(1) // segunda
    expect(weekday('2026-12-20')).toBe(0) // domingo
  })

  it('não repete: só no próprio dia', () => {
    const e = ev({})
    expect(occursOn(e, '2026-12-14')).toBe(true)
    expect(occursOn(e, '2026-12-15')).toBe(false)
  })

  it('semanal: no mesmo dia da semana, até a data final', () => {
    const e = ev({ repeat: 'semanal', until: '2026-12-28' })
    const days = occurrencesBetween([e], '2026-12-01', '2027-01-31').map((o) => o.date)
    expect(days).toEqual(['2026-12-14', '2026-12-21', '2026-12-28'])
  })

  it('de segunda a sexta: pula o fim de semana', () => {
    const e = ev({ repeat: 'dias-uteis', date: '2026-12-17' }) // quinta
    const days = occurrencesBetween([e], '2026-12-14', '2026-12-22').map((o) => o.date)
    expect(days).toEqual(['2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22'])
  })

  it('todo dia, sem fim, com um dia retirado e outro feito', () => {
    const e = ev({ repeat: 'diaria', skipDates: ['2026-12-16'], doneDates: ['2026-12-15'] })
    const occ = occurrencesBetween([e], '2026-12-15', '2026-12-17')
    expect(occ.map((o) => [o.date, o.done])).toEqual([
      ['2026-12-15', true],
      ['2026-12-17', false],
    ])
  })

  it('ordena por dia e horário; sem horário vai para o fim do dia', () => {
    const a = ev({ id: 'a', time: '19:00' })
    const b = ev({ id: 'b' })
    const c = ev({ id: 'c', time: '08:30' })
    expect(occurrencesBetween([a, b, c], '2026-12-14', '2026-12-14').map((o) => o.event.id)).toEqual(['c', 'a', 'b'])
  })
})

describe('gravar', () => {
  it('pede um assunto, uma disciplina ou um nome', async () => {
    await expect(createEvent({ date: '2026-12-14', minutes: 30, repeat: 'nao' }, db)).rejects.toThrow(/Escolha um assunto/)
    await expect(createEvent({ title: 'Leitura', date: '2026-12-14', until: '2026-12-01', minutes: 30, repeat: 'semanal' }, db)).rejects.toThrow(/data final/)
  })

  it('marca feito, exclui um dia e reagenda um dia de um compromisso que se repete', async () => {
    const e = await createEvent({ title: 'Leitura', date: '2026-12-14', time: '19:00', minutes: 45, repeat: 'diaria' }, db)
    await setOccurrenceDone(e.id, '2026-12-14', true, db)
    await deleteOccurrence(e.id, '2026-12-15', db)
    const newId = await rescheduleOccurrence(e.id, '2026-12-16', '2026-12-20', '10:00', db)
    expect(newId).not.toBe(e.id)

    const occ = await loadOccurrences('2026-12-14', '2026-12-20', db)
    const original = occ.filter((o) => o.event.id === e.id).map((o) => o.date)
    expect(original).toEqual(['2026-12-14', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20'])
    expect(occ.find((o) => o.event.id === e.id && o.date === '2026-12-14')?.done).toBe(true)
    const moved = occ.find((o) => o.event.id === newId)!
    expect(moved.date).toBe('2026-12-20')
    expect(moved.event.time).toBe('10:00')
    expect(moved.event.repeat).toBe('nao')
    expect(moved.event.title).toBe('Leitura')

    await setOccurrenceDone(e.id, '2026-12-14', false, db)
    expect((await db.studyEvents.get(e.id))!.doneDates).toEqual([])
  })

  it('reagendar um compromisso avulso só muda a data e o horário', async () => {
    const e = await createEvent({ title: 'Prova', date: '2026-12-14', time: '19:00', minutes: 45, repeat: 'nao' }, db)
    expect(await rescheduleOccurrence(e.id, '2026-12-14', '2026-12-15', undefined, db)).toBe(e.id)
    const saved = (await db.studyEvents.get(e.id))!
    expect(saved.date).toBe('2026-12-15')
    expect(saved.time).toBeUndefined()
    expect(await db.studyEvents.count()).toBe(1)
  })

  it('excluir o único dia de um compromisso avulso exclui o compromisso; as sessões ficam', async () => {
    const e = await createEvent({ title: 'Prova', date: '2026-12-14', minutes: 45, repeat: 'nao' }, db)
    await db.studySessions.add({ id: 's', createdAt: '', updatedAt: '', date: '2026-12-14', minutes: 40, eventId: e.id })
    await deleteOccurrence(e.id, '2026-12-14', db)
    expect(await db.studyEvents.count()).toBe(0)
    const s = (await db.studySessions.get('s'))!
    expect(s.minutes).toBe(40)
    expect(s.eventId).toBeUndefined()
  })

  it('editar o compromisso vale para todos os dias', async () => {
    const e = await createEvent({ title: 'Leitura', date: '2026-12-14', minutes: 45, repeat: 'semanal' }, db)
    await updateEvent(e.id, { minutes: 90, time: '07:00' }, db)
    const occ = await loadOccurrences('2026-12-14', '2026-12-28', db)
    expect(occ.map((o) => o.event.minutes)).toEqual([90, 90, 90])
    await deleteEvent(e.id, db)
    expect(await loadOccurrences('2026-12-14', '2026-12-28', db)).toEqual([])
  })
})

describe('cronômetro a partir do compromisso', () => {
  it('grava a sessão com o compromisso e marca o dia como feito', async () => {
    const topic = { id: 't1', createdAt: '', updatedAt: '', title: 'Semiótica', area: '', origin: 'propria' as const, subtopics: [] }
    await db.studyTopics.add(topic as never)
    const e = await createEvent({ studyTopicId: 't1', date: '2026-12-14', minutes: 30, repeat: 'semanal' }, db)
    const start = new Date('2026-12-21T19:00:00').getTime()
    startTimer({ studyTopicId: 't1', eventId: e.id, eventDate: '2026-12-21' }, start)
    const session = await finishTimer(db, start + 25 * 60_000)
    expect(session?.eventId).toBe(e.id)
    expect(session?.studyTopicId).toBe('t1')
    expect((await db.studyEvents.get(e.id))!.doneDates).toEqual(['2026-12-21'])
  })

  it('excluir o assunto mantém o compromisso com o nome dele', async () => {
    await db.studyTopics.add({ id: 't1', createdAt: '', updatedAt: '', title: 'Semiótica', area: '', origin: 'propria', subtopics: [] } as never)
    const e = await createEvent({ studyTopicId: 't1', date: '2026-12-14', minutes: 30, repeat: 'semanal' }, db)
    await deleteStudyTopic('t1', db)
    const saved = (await db.studyEvents.get(e.id))!
    expect(saved.studyTopicId).toBeUndefined()
    expect(saved.title).toBe('Semiótica')
  })
})

describe('backup', () => {
  it('leva os compromissos e devolve tudo igual', async () => {
    const e = await createEvent({ title: 'Leitura', date: '2026-12-14', time: '19:00', minutes: 45, repeat: 'diaria', until: '2027-01-10' }, db)
    await setOccurrenceDone(e.id, '2026-12-14', true, db)
    const { blob } = await exportBackup(db)
    const parsed = await parseBackup(blob)
    expect(summarize(parsed).some((r) => r.label === 'Compromissos do Calendário' && r.count === 1)).toBe(true)
    const other = new PrismaDB(`calendario-restaurado-${Math.random().toString(36).slice(2)}`)
    await other.open()
    await restoreBackup(parsed, 'substituir', other)
    expect(await other.studyEvents.get(e.id)).toMatchObject({ title: 'Leitura', repeat: 'diaria', until: '2027-01-10', doneDates: ['2026-12-14'] })
    other.close()
    await other.delete()
  })
})
