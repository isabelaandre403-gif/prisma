import { db as defaultDb, type PrismaDB } from '@/database/db'
import { guard } from '@/database/errors'
import type { Id, NewRecord, StudySession } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'
import { toIsoDay } from '@/utils/dates'

/**
 * Cronômetro de estudo.
 *
 * Regras:
 * - O cronômetro em andamento fica no armazenamento local do navegador, para
 *   continuar contando com o app fechado ou depois de recarregar.
 * - Pausas são registradas com início e fim; o tempo pausado não conta.
 * - Ao encerrar, a sessão é gravada no banco ANTES de o cronômetro ser apagado.
 *   Se a gravação falhar, o cronômetro continua, e nada se perde.
 * - O formulário que abre depois só complementa a sessão já salva.
 */

export const TIMER_KEY = 'prisma:cronometro'
export const TIMER_EVENT = 'prisma:cronometro'

export interface TimerPause {
  /** Milissegundos desde 1970, como `Date.now()`. */
  start: number
  /** Vazio enquanto a pausa está em andamento. */
  end?: number
}

export interface RunningTimer {
  startedAt: number
  subjectId?: Id
  /** Assunto do Quadro de Estudos cronometrado. */
  studyTopicId?: Id
  /** Compromisso do Calendário de onde o estudo começou, e o dia da ocorrência. */
  eventId?: Id
  eventDate?: string
  /** Nome do compromisso, para mostrar enquanto conta (quando não há assunto nem disciplina). */
  label?: string
  pauses?: TimerPause[]
}

/* ------------------------------------------------------------------ Contas */

export function isPaused(timer: RunningTimer): boolean {
  const last = timer.pauses?.at(-1)
  return Boolean(last && last.end === undefined)
}

/** Milissegundos efetivos de estudo (sem as pausas). */
export function activeMs(timer: RunningTimer, now: number = Date.now()): number {
  const paused = (timer.pauses ?? []).reduce((total, p) => total + Math.max(0, (p.end ?? now) - p.start), 0)
  return Math.max(0, now - timer.startedAt - paused)
}

export function pauseTimer(timer: RunningTimer, now: number = Date.now()): RunningTimer {
  if (isPaused(timer)) return timer
  return { ...timer, pauses: [...(timer.pauses ?? []), { start: now }] }
}

export function resumeTimer(timer: RunningTimer, now: number = Date.now()): RunningTimer {
  if (!isPaused(timer)) return timer
  const pauses = [...(timer.pauses ?? [])]
  pauses[pauses.length - 1] = { ...pauses.at(-1)!, end: now }
  return { ...timer, pauses }
}

/**
 * Sessão de estudo a partir do cronômetro.
 * O dia é o do início (uma sessão que passa da meia-noite conta no dia em que começou).
 * Os minutos são arredondados, com mínimo de 1; os segundos exatos ficam em `activeSeconds`.
 */
export function sessionFromTimer(timer: RunningTimer, now: number = Date.now()): NewRecord<StudySession> {
  const closed = isPaused(timer) ? resumeTimer(timer, now) : timer
  const seconds = Math.round(activeMs(closed, now) / 1000)
  const pauses = (closed.pauses ?? []).filter((p) => p.end !== undefined && p.end > p.start)
  return {
    date: toIsoDay(new Date(timer.startedAt)),
    minutes: Math.max(1, Math.round(seconds / 60)),
    activeSeconds: seconds,
    startedAt: new Date(timer.startedAt).toISOString(),
    endedAt: new Date(now).toISOString(),
    ...(pauses.length ? { pauses: pauses.map((p) => ({ start: new Date(p.start).toISOString(), end: new Date(p.end!).toISOString() })) } : {}),
    ...(timer.subjectId ? { subjectId: timer.subjectId } : {}),
    ...(timer.studyTopicId ? { studyTopicId: timer.studyTopicId } : {}),
    ...(timer.eventId ? { eventId: timer.eventId } : {}),
    origin: 'cronometro',
  }
}

/* ------------------------------------------------------------ Armazenamento */

export function readTimer(): RunningTimer | null {
  try {
    const raw = localStorage.getItem(TIMER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as RunningTimer
    return typeof parsed?.startedAt === 'number' ? parsed : null
  } catch {
    return null
  }
}

export function writeTimer(timer: RunningTimer | null) {
  try {
    if (timer) localStorage.setItem(TIMER_KEY, JSON.stringify(timer))
    else localStorage.removeItem(TIMER_KEY)
  } catch {
    // Sem armazenamento local, o cronômetro só dura enquanto a tela está aberta.
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(TIMER_EVENT))
}

export function startTimer(target: { subjectId?: Id; studyTopicId?: Id; eventId?: Id; eventDate?: string; label?: string }, now: number = Date.now()) {
  writeTimer({
    startedAt: now,
    ...(target.subjectId ? { subjectId: target.subjectId } : {}),
    ...(target.studyTopicId ? { studyTopicId: target.studyTopicId } : {}),
    ...(target.eventId ? { eventId: target.eventId, eventDate: target.eventDate } : {}),
    ...(target.label ? { label: target.label } : {}),
  })
}

export function togglePause(now: number = Date.now()) {
  const timer = readTimer()
  if (!timer) return
  writeTimer(isPaused(timer) ? resumeTimer(timer, now) : pauseTimer(timer, now))
}

/**
 * Encerra o cronômetro: grava a sessão e só depois apaga o cronômetro.
 * Se o estudo começou num compromisso do Calendário, marca aquela ocorrência como feita.
 * Devolve a sessão gravada, ou `null` se não havia cronômetro.
 */
export async function finishTimer(database: PrismaDB = defaultDb, now: number = Date.now()): Promise<StudySession | null> {
  const timer = readTimer()
  if (!timer) return null
  const at = nowIso()
  const session: StudySession = { ...sessionFromTimer(timer, now), id: newId(), createdAt: at, updatedAt: at }
  await guard('salvar', () =>
    database.transaction('rw', database.studySessions, database.studyEvents, async () => {
      await database.studySessions.add(session)
      if (timer.eventId && timer.eventDate) {
        const ev = await database.studyEvents.get(timer.eventId)
        if (ev && !ev.doneDates?.includes(timer.eventDate)) {
          await database.studyEvents.put({ ...ev, doneDates: [...(ev.doneDates ?? []), timer.eventDate].sort(), updatedAt: at })
        }
      }
    }),
  )
  writeTimer(null)
  return session
}

/** "19:02–19:48 · 1 pausa" para sessões do cronômetro; vazio para as demais. */
export function sessionTimeLabel(s: Pick<StudySession, 'startedAt' | 'endedAt' | 'pauses'>): string | undefined {
  if (!s.startedAt || !s.endedAt) return undefined
  const hm = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const n = s.pauses?.length ?? 0
  return `${hm(s.startedAt)}–${hm(s.endedAt)}${n ? ` · ${n} ${n === 1 ? 'pausa' : 'pausas'}` : ''}`
}
