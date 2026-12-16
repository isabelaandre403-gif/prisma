import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { db } from '@/database/db'
import type { AcademicTask, IsoDay, StudyEvent } from '@/types/entities'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button, IconButton } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Collection'
import { loadOccurrences, type Occurrence } from '@/services/calendar'
import { addDays, formatMinutes, startOfWeekIso, toIsoDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { EventFormSheet, OccurrenceRow, OccurrenceSheet, useEventNames } from './components'

const VIEWS = [
  { value: 'semana', label: 'Semana' },
  { value: 'mes', label: 'Mês' },
] as const
type View = (typeof VIEWS)[number]['value']

const WEEKDAYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

function parseDay(day: IsoDay) {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
const isIsoDay = (v: string | null): v is string => Boolean(v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseDay(v).getTime()))

function monthLabel(day: IsoDay) {
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(parseDay(day))
}
function shortDay(day: IsoDay) {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(parseDay(day))
}

/** Primeiro e último dia mostrados (a grade do mês começa na segunda e termina no domingo). */
function rangeFor(view: View, anchor: IsoDay): { from: IsoDay; to: IsoDay; days: IsoDay[] } {
  let from: IsoDay
  let to: IsoDay
  if (view === 'semana') {
    from = startOfWeekIso(parseDay(anchor))
    to = addDays(from, 6)
  } else {
    const d = parseDay(anchor)
    const first = new Date(d.getFullYear(), d.getMonth(), 1)
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
    from = startOfWeekIso(first)
    to = addDays(startOfWeekIso(last), 6)
  }
  const days: IsoDay[] = []
  for (let day = from; day <= to; day = addDays(day, 1)) days.push(day)
  return { from, to, days }
}

/** Calendário de estudos: o que estudar em cada dia, com horário, duração e repetição. */
export function CalendarioPage() {
  const [params, setParams] = useSearchParams()
  const today = toIsoDay(new Date())
  const view: View = params.get('vista') === 'mes' ? 'mes' : 'semana'
  const anchor = isIsoDay(params.get('dia')) ? params.get('dia')! : today
  const set = (changes: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v === null) next.delete(k)
          else next.set(k, v)
        }
        return next
      },
      { replace: true },
    )

  const { from, to, days } = useMemo(() => rangeFor(view, anchor), [view, anchor])
  const data = useLiveQuery(async () => {
    const [occurrences, tasks] = await Promise.all([loadOccurrences(from, to), db.academicTasks.where('dueDate').between(from, to, true, true).toArray()])
    return { occurrences, tasks: tasks.filter((t) => !t.done) }
  }, [from, to])
  const name = useEventNames()

  const [form, setForm] = useState<Partial<StudyEvent> | null>(null)
  const [opened, setOpened] = useState<{ id: string; date: IsoDay } | null>(null)

  // Vindo de um assunto ou disciplina ("Agendar estudo"): abre o formulário preenchido.
  useEffect(() => {
    const topic = params.get('assunto')
    const subject = params.get('disciplina')
    if (params.get('novo') === '1') {
      setForm({ date: anchor, minutes: 60, repeat: 'nao', ...(topic ? { studyTopicId: topic } : {}), ...(subject ? { subjectId: subject } : {}) })
      set({ novo: null, assunto: null, disciplina: null })
    }
  }, [params])

  const step = (dir: -1 | 1) => {
    if (view === 'semana') set({ dia: addDays(anchor, dir * 7) })
    else {
      const d = parseDay(anchor)
      set({ dia: toIsoDay(new Date(d.getFullYear(), d.getMonth() + dir, 1)) })
    }
  }

  const byDay = (day: IsoDay) => (data?.occurrences ?? []).filter((o) => o.date === day)
  const tasksOn = (day: IsoDay) => (data?.tasks ?? []).filter((t) => t.dueDate === day)
  const openOccurrence = opened ? ((data?.occurrences ?? []).find((o) => o.event.id === opened.id && o.date === opened.date) ?? null) : null

  const weekLabel = view === 'semana' ? `${shortDay(from)} a ${shortDay(to)}` : monthLabel(anchor)
  const totalPlanned = (data?.occurrences ?? []).filter((o) => view === 'semana' || parseDay(o.date).getMonth() === parseDay(anchor).getMonth())
  const plannedMinutes = totalPlanned.reduce((a, o) => a + o.event.minutes, 0)
  const doneCount = totalPlanned.filter((o) => o.done).length

  return (
    <>
      <PageHeader
        title="Calendário"
        description="Quando estudar cada assunto: dia, horário, duração e repetição. Daqui você começa o cronômetro, e o dia fica marcado como feito ao encerrar."
        action={
          <Button icon={<Plus />} onClick={() => setForm({ date: view === 'mes' ? anchor : today >= from && today <= to ? today : from, minutes: 60, repeat: 'nao' })}>
            Novo compromisso
          </Button>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Visualização do Calendário" className="flex w-fit gap-1 rounded-full bg-surface p-1">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              role="radio"
              aria-checked={view === v.value}
              onClick={() => set({ vista: v.value === 'semana' ? null : v.value })}
              className={cx('h-9 rounded-full px-4 text-sm transition-colors', view === v.value ? 'bg-raised font-medium text-ink' : 'text-muted hover:text-ink')}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <IconButton label={view === 'semana' ? 'Semana anterior' : 'Mês anterior'} onClick={() => step(-1)}>
            <ChevronLeft />
          </IconButton>
          <h2 className="min-w-36 text-center font-medium first-letter:uppercase" aria-live="polite">
            {weekLabel}
          </h2>
          <IconButton label={view === 'semana' ? 'Próxima semana' : 'Próximo mês'} onClick={() => step(1)}>
            <ChevronRight />
          </IconButton>
        </div>
        <Button variant="ghost" size="sm" onClick={() => set({ dia: null })} disabled={anchor === today}>
          Hoje
        </Button>
      </div>

      {data && (
        <p className="mb-4 text-sm text-muted">
          {totalPlanned.length === 0
            ? `Nada agendado ${view === 'semana' ? 'nesta semana' : 'neste mês'}.`
            : `${totalPlanned.length} ${totalPlanned.length === 1 ? 'estudo agendado' : 'estudos agendados'} · ${formatMinutes(plannedMinutes)} planejados · ${doneCount} ${doneCount === 1 ? 'feito' : 'feitos'}`}
        </p>
      )}

      {view === 'semana' ? (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-7 lg:gap-2">
          {days.map((day) => (
            <DayColumn
              key={day}
              day={day}
              today={today}
              occurrences={byDay(day)}
              tasks={tasksOn(day)}
              name={name}
              onOpen={(o) => setOpened({ id: o.event.id, date: o.date })}
              onAdd={() => setForm({ date: day, minutes: 60, repeat: 'nao' })}
            />
          ))}
        </div>
      ) : (
        <MonthView
          days={days}
          anchor={anchor}
          today={today}
          occurrences={data?.occurrences ?? []}
          tasks={data?.tasks ?? []}
          onSelect={(day) => set({ dia: day })}
        >
          <DayColumn
            day={anchor}
            today={today}
            occurrences={byDay(anchor)}
            tasks={tasksOn(anchor)}
            name={name}
            onOpen={(o) => setOpened({ id: o.event.id, date: o.date })}
            onAdd={() => setForm({ date: anchor, minutes: 60, repeat: 'nao' })}
            wide
          />
        </MonthView>
      )}

      <p className="mt-8 text-sm text-muted">
        Prazos de atividades aparecem aqui quando têm data.{' '}
        <Link to="/academia?aba=agenda" className="text-accent underline-offset-2 hover:underline">
          Ver atividades
        </Link>
        {' · '}
        <Link to="/academia?aba=planos" className="text-accent underline-offset-2 hover:underline">
          Planos da semana ou do mês
        </Link>
      </p>

      <EventFormSheet open={form !== null} onClose={() => setForm(null)} record={form ?? undefined} />
      <OccurrenceSheet occurrence={openOccurrence} onClose={() => setOpened(null)} onEdit={(e) => setForm(e)} />
    </>
  )
}

function DayColumn({
  day,
  today,
  occurrences,
  tasks,
  name,
  onOpen,
  onAdd,
  wide,
}: {
  day: IsoDay
  today: IsoDay
  occurrences: Occurrence[]
  tasks: AcademicTask[]
  name: (e: StudyEvent) => string
  onOpen: (o: Occurrence) => void
  onAdd: () => void
  wide?: boolean
}) {
  const d = parseDay(day)
  const weekday = WEEKDAYS[(d.getDay() + 6) % 7]
  const isToday = day === today
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
  return (
    <section aria-label={`${label}${isToday ? ', hoje' : ''}`} className={cx('flex min-w-0 flex-col gap-2', !wide && 'lg:rounded-lg lg:bg-surface/40 lg:p-2')}>
      <header className="flex items-center gap-2">
        <span className={cx('flex items-baseline gap-1.5', isToday && 'text-accent')}>
          <span className="text-sm text-muted first-letter:uppercase">{wide ? label : weekday}</span>
          {!wide && <span className="font-display text-xl tabular-nums">{d.getDate()}</span>}
        </span>
        {isToday && (
          <span className={cx(!wide && 'lg:hidden')}>
            <Badge tone="luz">Hoje</Badge>
          </span>
        )}
        <IconButton label={`Agendar estudo em ${label}`} onClick={onAdd} className="ml-auto size-9">
          <Plus />
        </IconButton>
      </header>
      {occurrences.length === 0 && tasks.length === 0 && <p className={cx('text-sm text-muted', !wide && 'lg:hidden')}>Nada agendado.</p>}
      <ul className="flex flex-col gap-1.5">
        {occurrences.map((o) => (
          <li key={`${o.event.id}-${o.date}`}>
            <OccurrenceRow occurrence={o} title={name(o.event)} onOpen={() => onOpen(o)} showStart={day === today} />
          </li>
        ))}
        {tasks.map((t) => (
          <li key={t.id}>
            <Link to="/academia?aba=agenda" className="block rounded-md border border-line p-2.5 text-sm hover:bg-raised">
              <span className="block text-xs text-muted">Prazo</span>
              <span className="block leading-snug break-words">{t.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function MonthView({
  days,
  anchor,
  today,
  occurrences,
  tasks,
  onSelect,
  children,
}: {
  days: IsoDay[]
  anchor: IsoDay
  today: IsoDay
  occurrences: Occurrence[]
  tasks: AcademicTask[]
  onSelect: (day: IsoDay) => void
  children: React.ReactNode
}) {
  const month = parseDay(anchor).getMonth()
  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[1fr_20rem] lg:items-start">
      <div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted" aria-hidden>
          {WEEKDAYS.map((w) => (
            <span key={w} className="py-1">
              {w}
            </span>
          ))}
        </div>
        <div role="group" aria-label="Dias do mês" className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const d = parseDay(day)
            const occ = occurrences.filter((o) => o.date === day)
            const pending = occ.filter((o) => !o.done).length
            const due = tasks.filter((t) => t.dueDate === day).length
            const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
            return (
              <button
                key={day}
                aria-pressed={day === anchor}
                aria-label={`${label}: ${occ.length} ${occ.length === 1 ? 'estudo' : 'estudos'}${due ? `, ${due} ${due === 1 ? 'prazo' : 'prazos'}` : ''}`}
                onClick={() => onSelect(day)}
                className={cx(
                  'flex aspect-square min-h-11 flex-col items-center justify-start gap-1 rounded-md p-1 text-sm transition-colors sm:aspect-auto sm:h-20 sm:items-start sm:p-2',
                  d.getMonth() !== month && 'text-muted/60',
                  day === anchor ? 'bg-raised ring-1 ring-accent' : 'hover:bg-surface',
                )}
              >
                <span className={cx('tabular-nums', day === today && 'font-semibold text-accent')}>{d.getDate()}</span>
                <span className="flex flex-wrap gap-0.5" aria-hidden>
                  {occ.slice(0, 4).map((o) => (
                    <span key={o.event.id} className={cx('size-1.5 rounded-full', o.done ? 'bg-muted' : 'bg-accent')} />
                  ))}
                  {due > 0 && <span className="size-1.5 rounded-full border border-ink" />}
                </span>
                {pending > 0 && <span className="hidden text-xs text-muted sm:block">{pending} a fazer</span>}
              </button>
            )
          })}
        </div>
      </div>
      {children}
    </div>
  )
}
