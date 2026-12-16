import { db as defaultDb, type PrismaDB } from '@/database/db'
import { DatabaseError, guard } from '@/database/errors'
import type { Id, IsoDay, NewRecord, StudyEvent, StudyRepeat } from '@/types/entities'
import { addDays } from '@/utils/dates'
import { newId, nowIso } from '@/utils/ids'

/**
 * Calendário de estudos.
 *
 * Regras:
 * - Cada pessoa monta a própria rotina: nada é imposto.
 * - Um compromisso pode se repetir (todo dia, toda semana no mesmo dia da
 *   semana, ou de segunda a sexta), com ou sem data final.
 * - Cada dia em que ele ocorre é uma ocorrência. Marcar como feito, excluir
 *   ou reagendar pode valer só para uma ocorrência, sem mexer nas outras.
 * - Uma sessão do cronômetro iniciada a partir do compromisso marca a
 *   ocorrência como feita.
 */

export const REPEAT_OPTIONS: { value: StudyRepeat; label: string }[] = [
  { value: 'nao', label: 'Não repete' },
  { value: 'diaria', label: 'Todo dia' },
  { value: 'semanal', label: 'Toda semana, no mesmo dia' },
  { value: 'dias-uteis', label: 'De segunda a sexta' },
]
export const repeatLabel = (r: StudyRepeat) => REPEAT_OPTIONS.find((o) => o.value === r)?.label ?? r

/** Dia da semana de um AAAA-MM-DD (0 = domingo), sem depender do fuso. */
export function weekday(day: IsoDay): number {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay()
}

export function occursOn(e: Pick<StudyEvent, 'date' | 'repeat' | 'until' | 'skipDates'>, day: IsoDay): boolean {
  if (day < e.date) return false
  if (e.until && day > e.until) return false
  if (e.skipDates?.includes(day)) return false
  switch (e.repeat) {
    case 'nao':
      return day === e.date
    case 'diaria':
      return true
    case 'semanal':
      return weekday(day) === weekday(e.date)
    case 'dias-uteis': {
      const w = weekday(day)
      return w >= 1 && w <= 5
    }
    default:
      return day === e.date
  }
}

export interface Occurrence {
  event: StudyEvent
  date: IsoDay
  done: boolean
}

/** Ocorrências entre dois dias (inclusive), em ordem de dia e horário. */
export function occurrencesBetween(events: StudyEvent[], from: IsoDay, to: IsoDay): Occurrence[] {
  const out: Occurrence[] = []
  for (const e of events) {
    let day = e.date > from ? e.date : from
    const last = e.until && e.until < to ? e.until : to
    // Sem repetição: no máximo um dia.
    if (e.repeat === 'nao') {
      if (e.date >= from && e.date <= to && occursOn(e, e.date)) out.push({ event: e, date: e.date, done: Boolean(e.doneDates?.includes(e.date)) })
      continue
    }
    for (let guardDays = 0; day <= last && guardDays < 800; guardDays++) {
      if (occursOn(e, day)) out.push({ event: e, date: day, done: Boolean(e.doneDates?.includes(day)) })
      day = addDays(day, 1)
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || (a.event.time ?? '99:99').localeCompare(b.event.time ?? '99:99'))
}

/** Lê os compromissos que podem ocorrer no intervalo e devolve as ocorrências. */
export async function loadOccurrences(from: IsoDay, to: IsoDay, database: PrismaDB = defaultDb): Promise<Occurrence[]> {
  const events = await database.studyEvents.where('date').belowOrEqual(to).toArray()
  return occurrencesBetween(events, from, to)
}

/* ---------------------------------------------------------------- Gravar */

export type StudyEventInput = Omit<NewRecord<StudyEvent>, 'doneDates' | 'skipDates'>

function validate(data: Partial<StudyEventInput>) {
  if (!data.title?.trim() && !data.studyTopicId && !data.subjectId) {
    throw new DatabaseError('Escolha um assunto ou uma disciplina, ou dê um nome ao compromisso.', null)
  }
  if (data.until && data.date && data.until < data.date) throw new DatabaseError('A data final da repetição vem antes do primeiro dia.', null)
}

export async function createEvent(data: StudyEventInput, database: PrismaDB = defaultDb): Promise<StudyEvent> {
  validate(data)
  const now = nowIso()
  const event: StudyEvent = { ...data, repeat: data.repeat ?? 'nao', id: newId(), createdAt: now, updatedAt: now }
  for (const key of Object.keys(event) as (keyof StudyEvent)[]) if (event[key] === undefined) delete event[key]
  if (event.repeat === 'nao') delete event.until
  await guard('salvar', () => database.studyEvents.add(event))
  return event
}

/** Altera o compromisso inteiro (todas as ocorrências). */
export async function updateEvent(id: Id, patch: Partial<StudyEventInput>, database: PrismaDB = defaultDb): Promise<StudyEvent> {
  return guard('salvar', () =>
    database.transaction('rw', database.studyEvents, async () => {
      const current = await database.studyEvents.get(id)
      if (!current) throw new DatabaseError('O compromisso não foi encontrado. Ele pode ter sido excluído.', null)
      const next: StudyEvent = { ...current, ...patch, id, createdAt: current.createdAt, updatedAt: nowIso() }
      // Campo esvaziado no formulário: sai do registro.
      for (const key of Object.keys(next) as (keyof StudyEvent)[]) if (next[key] === undefined) delete next[key]
      if (next.repeat === 'nao') delete next.until
      validate(next)
      await database.studyEvents.put(next)
      return next
    }),
  )
}

export async function deleteEvent(id: Id, database: PrismaDB = defaultDb): Promise<void> {
  await guard('excluir', () =>
    database.transaction('rw', database.studyEvents, database.studySessions, async () => {
      // As sessões feitas continuam no histórico, só sem o vínculo.
      await database.studySessions.filter((s) => s.eventId === id).modify((s) => void delete s.eventId)
      await database.studyEvents.delete(id)
    }),
  )
}

async function patchInTx(id: Id, database: PrismaDB, change: (e: StudyEvent) => StudyEvent) {
  const current = await database.studyEvents.get(id)
  if (!current) throw new DatabaseError('O compromisso não foi encontrado. Ele pode ter sido excluído.', null)
  const next = change({ ...current })
  next.updatedAt = nowIso()
  await database.studyEvents.put(next)
  return next
}

/** Marca (ou desmarca) uma ocorrência como feita. */
export async function setOccurrenceDone(id: Id, date: IsoDay, done: boolean, database: PrismaDB = defaultDb) {
  return guard('salvar', () =>
    database.transaction('rw', database.studyEvents, () =>
      patchInTx(id, database, (e) => {
        const set = new Set(e.doneDates ?? [])
        if (done) set.add(date)
        else set.delete(date)
        return { ...e, doneDates: [...set].sort() }
      }),
    ),
  )
}

/**
 * Exclui só uma ocorrência. Num compromisso que não se repete, exclui o compromisso.
 */
export async function deleteOccurrence(id: Id, date: IsoDay, database: PrismaDB = defaultDb): Promise<void> {
  const e = await database.studyEvents.get(id)
  if (!e) return
  if (e.repeat === 'nao') return deleteEvent(id, database)
  await guard('salvar', () =>
    database.transaction('rw', database.studyEvents, () =>
      patchInTx(id, database, (ev) => ({ ...ev, skipDates: [...new Set([...(ev.skipDates ?? []), date])].sort() })),
    ),
  )
}

/**
 * Reagenda só uma ocorrência: ela sai do dia original e vira um compromisso
 * avulso no novo dia (e horário). Num compromisso que não se repete, só muda a data.
 * Devolve o id do compromisso que ficou no novo dia.
 */
export async function rescheduleOccurrence(id: Id, date: IsoDay, newDate: IsoDay, newTime: string | undefined, database: PrismaDB = defaultDb): Promise<Id> {
  return guard('salvar', () =>
    database.transaction('rw', database.studyEvents, async () => {
      const e = await database.studyEvents.get(id)
      if (!e) throw new DatabaseError('O compromisso não foi encontrado. Ele pode ter sido excluído.', null)
      if (e.repeat === 'nao') {
        await patchInTx(id, database, (ev) => {
          const next: StudyEvent = { ...ev, date: newDate }
          if (newTime) next.time = newTime
          else delete next.time
          return next
        })
        return id
      }
      await patchInTx(id, database, (ev) => ({ ...ev, skipDates: [...new Set([...(ev.skipDates ?? []), date])].sort() }))
      const now = nowIso()
      const copy: StudyEvent = {
        id: newId(),
        createdAt: now,
        updatedAt: now,
        date: newDate,
        minutes: e.minutes,
        repeat: 'nao',
        ...(newTime ? { time: newTime } : {}),
        ...(e.title ? { title: e.title } : {}),
        ...(e.studyTopicId ? { studyTopicId: e.studyTopicId } : {}),
        ...(e.subjectId ? { subjectId: e.subjectId } : {}),
        ...(e.notes ? { notes: e.notes } : {}),
        ...(e.doneDates?.includes(date) ? { doneDates: [newDate] } : {}),
      }
      await database.studyEvents.add(copy)
      return copy.id
    }),
  )
}

/** Nome para mostrar: o próprio, ou o do assunto, ou o da disciplina. */
export function eventTitle(e: StudyEvent, topicNames: Map<string, string>, subjectNames: Map<string, string>): string {
  return e.title?.trim() || (e.studyTopicId && topicNames.get(e.studyTopicId)) || (e.subjectId && subjectNames.get(e.subjectId)) || 'Estudo'
}
