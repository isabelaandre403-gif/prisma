import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Clock, Pencil, Play, Repeat, Trash2 } from 'lucide-react'
import type { IsoDay, StudyEvent } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { EntityFormSheet } from '@/components/form/EntityForm'
import type { FieldDef } from '@/components/form/fields'
import { useToast } from '@/components/feedback/ToastProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { DatabaseError } from '@/database/errors'
import {
  createEvent,
  deleteEvent,
  deleteOccurrence,
  eventTitle,
  REPEAT_OPTIONS,
  repeatLabel,
  rescheduleOccurrence,
  setOccurrenceDone,
  updateEvent,
  loadOccurrences,
  type Occurrence,
  type StudyEventInput,
} from '@/services/calendar'
import { readTimer, startTimer, TIMER_EVENT, TIMER_KEY } from '@/services/studyTimer'
import { useStudyTopicNames, useStudyTopicOptions, useSubjectNames, useSubjectOptions } from '@/modules/academia/hooks'
import { withOptions } from '@/modules/academia/data'
import { addDays, formatDay, formatMinutes, toIsoDay } from '@/utils/dates'
import { cx } from '@/utils/cx'

/* ------------------------------------------------------------ Nomes */

export function useEventNames() {
  const topics = useStudyTopicNames()
  const subjects = useSubjectNames()
  return (e: StudyEvent) => eventTitle(e, topics, subjects)
}

export function longDay(day: IsoDay) {
  const [y, m, d] = day.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(y!, m! - 1, d!))
}

/* ------------------------------------------------------------ Cronômetro */

function subscribeTimer(cb: () => void) {
  window.addEventListener(TIMER_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(TIMER_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}
function timerSnapshot() {
  try {
    return localStorage.getItem(TIMER_KEY)
  } catch {
    return null
  }
}
/** true enquanto há um cronômetro contando (ou pausado). */
export function useTimerRunning() {
  return useSyncExternalStore(subscribeTimer, timerSnapshot, () => null) !== null
}

/** Começa o cronômetro com o assunto (ou disciplina) do compromisso, ligado àquele dia. */
export function startFromOccurrence(o: Occurrence, title: string) {
  if (readTimer()) return false
  startTimer({
    ...(o.event.studyTopicId ? { studyTopicId: o.event.studyTopicId } : {}),
    ...(o.event.subjectId && !o.event.studyTopicId ? { subjectId: o.event.subjectId } : {}),
    eventId: o.event.id,
    eventDate: o.date,
    label: title,
  })
  return true
}

/* ------------------------------------------------------------ Linha de uma ocorrência */

export function OccurrenceRow({ occurrence, title, onOpen, showStart }: { occurrence: Occurrence; title: string; onOpen: () => void; showStart?: boolean }) {
  const { event, done } = occurrence
  const toast = useToast()
  const running = useTimerRunning()
  return (
    <div className={cx('flex flex-wrap items-center gap-2 rounded-md bg-surface p-2.5', done && 'opacity-70')}>
      <button
        onClick={onOpen}
        className="min-w-[6rem] flex-1 text-left"
        aria-label={`${title}, ${event.time ?? 'sem horário'}, ${formatMinutes(event.minutes)}${done ? ', feito' : ''}`}
      >
        <span className="flex items-center gap-1.5 text-xs text-muted tabular-nums">
          {event.time ?? 'Sem horário'} · {formatMinutes(event.minutes)}
          {event.repeat !== 'nao' && <Repeat className="size-3" aria-hidden />}
        </span>
        <span className={cx('block text-sm leading-snug font-medium break-words', done && 'line-through decoration-muted')}>
          {done && <Check className="mr-1 inline size-3.5 text-accent" aria-hidden />}
          {title}
        </span>
      </button>
      {showStart && !done && !running && (
        <Button
          size="sm"
          variant="secondary"
          icon={<Play />}
          aria-label={`Estudar ${title} agora`}
          onClick={() => {
            if (startFromOccurrence(occurrence, title)) toast.show({ message: 'Cronômetro iniciado.' })
          }}
        >
          <span className="max-sm:sr-only">Estudar</span>
        </Button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------ Formulário */

const eventFields: FieldDef[] = [
  { name: 'studyTopicId', label: 'Assunto do Quadro de Estudos', type: 'select', options: [], emptyLabel: 'Nenhum' },
  { name: 'subjectId', label: 'Disciplina', type: 'select', options: [], emptyLabel: 'Nenhuma' },
  { name: 'title', label: 'Nome', type: 'text', maxLength: 120, hint: 'Opcional quando há assunto ou disciplina. Ex.: "Leitura do capítulo 3".' },
  { name: 'date', label: 'Dia', type: 'date', required: true, hint: 'Se repetir, é o primeiro dia.', half: true },
  { name: 'time', label: 'Horário', type: 'time', half: true },
  { name: 'minutes', label: 'Duração (minutos)', type: 'number', required: true, min: 5, max: 720, half: true },
  { name: 'repeat', label: 'Repetição', type: 'select', required: true, options: REPEAT_OPTIONS, half: true },
  { name: 'until', label: 'Repetir até', type: 'date', hint: 'Vazio: repete sem data para acabar. Não vale para "Não repete".' },
  { name: 'notes', label: 'Observações', type: 'textarea', rows: 3 },
]

export function EventFormSheet({
  open,
  onClose,
  record,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  /** Compromisso existente (com id) ou valores iniciais de um novo. */
  record?: Partial<StudyEvent>
  onSaved?: (e: StudyEvent) => void
}) {
  const topics = useStudyTopicOptions(record?.studyTopicId)
  const subjects = useSubjectOptions(true)
  const fields = withOptions(withOptions(eventFields, 'studyTopicId', topics), 'subjectId', subjects)
  const id = record?.id
  return (
    <EntityFormSheet
      open={open}
      onClose={onClose}
      title={id ? (record?.repeat && record.repeat !== 'nao' ? 'Editar compromisso (todos os dias)' : 'Editar compromisso') : 'Novo compromisso de estudo'}
      fields={fields}
      record={record}
      submitLabel={id ? 'Salvar' : 'Agendar'}
      successMessage={id ? 'Compromisso atualizado.' : 'Compromisso agendado.'}
      onSubmit={async (d) => {
        const data = d as unknown as StudyEventInput
        const saved = id ? await updateEvent(id, data) : await createEvent(data)
        onSaved?.(saved)
      }}
    />
  )
}

/* ------------------------------------------------------------ Detalhe de uma ocorrência */

export function OccurrenceSheet({ occurrence, onClose, onEdit }: { occurrence: Occurrence | null; onClose: () => void; onEdit: (e: StudyEvent) => void }) {
  const name = useEventNames()
  const topicNames = useStudyTopicNames()
  const subjectNames = useSubjectNames()
  const toast = useToast()
  const remove = useDeleteAction()
  const running = useTimerRunning()
  const [moving, setMoving] = useState<{ date: string; time: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const close = () => {
    setMoving(null)
    onClose()
  }
  const run = async (action: () => Promise<unknown>, message: string) => {
    setBusy(true)
    try {
      await action()
      toast.show({ message })
      close()
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível salvar.' })
    } finally {
      setBusy(false)
    }
  }

  const o = occurrence
  const e = o?.event
  const title = e ? name(e) : ''
  const repeats = e ? e.repeat !== 'nao' : false

  return (
    <Sheet open={o !== null} onClose={close} title={title || 'Compromisso'}>
      {o && e && (
        <div className="flex flex-col gap-5">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            <dt className="text-muted">Dia</dt>
            <dd className="first-letter:uppercase">{longDay(o.date)}</dd>
            <dt className="text-muted">Horário</dt>
            <dd>{e.time ?? 'Sem horário definido'}</dd>
            <dt className="text-muted">Duração</dt>
            <dd>{formatMinutes(e.minutes)}</dd>
            <dt className="text-muted">Repetição</dt>
            <dd>
              {repeatLabel(e.repeat)}
              {repeats && e.until ? `, até ${longDay(e.until)}` : ''}
            </dd>
            {e.studyTopicId && (
              <>
                <dt className="text-muted">Assunto</dt>
                <dd>
                  <Link to={`/quadro/${e.studyTopicId}`} className="text-accent underline-offset-2 hover:underline">
                    {topicNames.get(e.studyTopicId) ?? 'Abrir assunto'}
                  </Link>
                </dd>
              </>
            )}
            {e.subjectId && (
              <>
                <dt className="text-muted">Disciplina</dt>
                <dd>
                  <Link to={`/academia/disciplina/${e.subjectId}`} className="text-accent underline-offset-2 hover:underline">
                    {subjectNames.get(e.subjectId) ?? 'Abrir disciplina'}
                  </Link>
                </dd>
              </>
            )}
            <dt className="text-muted">Situação</dt>
            <dd>{o.done ? 'Feito' : 'A fazer'}</dd>
          </dl>
          {e.notes && <p className="text-sm whitespace-pre-line">{e.notes}</p>}

          <div className="flex flex-wrap gap-2">
            {!o.done && (
              <Button
                icon={<Play />}
                disabled={running}
                onClick={() => {
                  if (startFromOccurrence(o, title)) {
                    toast.show({ message: 'Cronômetro iniciado. Ao encerrar, este dia fica marcado como feito.' })
                    close()
                  }
                }}
              >
                Estudar agora
              </Button>
            )}
            <Button
              variant="secondary"
              icon={<Check />}
              loading={busy}
              onClick={() => run(() => setOccurrenceDone(e.id, o.date, !o.done), o.done ? 'Voltou para a fazer.' : 'Marcado como feito.')}
            >
              {o.done ? 'Desmarcar feito' : 'Marcar como feito'}
            </Button>
          </div>
          {running && !o.done && <p className="-mt-3 text-sm text-muted">Já há um cronômetro contando. Encerre-o para começar outro.</p>}

          <div className="flex flex-col gap-3 border-t border-line pt-4">
            {moving ? (
              <form
                className="flex flex-col gap-3"
                onSubmit={(ev) => {
                  ev.preventDefault()
                  if (!moving.date) return
                  void run(() => rescheduleOccurrence(e.id, o.date, moving.date, moving.time || undefined), 'Compromisso reagendado.')
                }}
              >
                <p className="text-sm text-muted">{repeats ? 'Só este dia muda. Os outros dias continuam como estão.' : 'Escolha o novo dia e horário.'}</p>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Novo dia">
                    {(props) => <Input {...props} type="date" required value={moving.date} onChange={(ev) => setMoving({ ...moving, date: ev.target.value })} />}
                  </Field>
                  <Field label="Novo horário" optional>
                    {(props) => <Input {...props} type="time" value={moving.time} onChange={(ev) => setMoving({ ...moving, time: ev.target.value })} />}
                  </Field>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" loading={busy}>
                    Reagendar
                  </Button>
                  <Button variant="ghost" onClick={() => setMoving(null)}>
                    Cancelar
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" icon={<Clock />} onClick={() => setMoving({ date: o.date, time: e.time ?? '' })}>
                  {repeats ? 'Reagendar este dia' : 'Reagendar'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Pencil />}
                  onClick={() => {
                    const ev = e
                    close()
                    onEdit(ev)
                  }}
                >
                  {repeats ? 'Editar todos os dias' : 'Editar'}
                </Button>
                {repeats && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 />}
                    className="text-danger"
                    onClick={async () => {
                      if (await remove({ title: 'Excluir só este dia?', message: `"${title}" sai de ${longDay(o.date)}. Os outros dias continuam.`, run: () => deleteOccurrence(e.id, o.date), done: 'Dia excluído.' })) close()
                    }}
                  >
                    Excluir este dia
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 />}
                  className="text-danger"
                  onClick={async () => {
                    const ok = await remove({
                      title: repeats ? 'Excluir todos os dias?' : 'Excluir compromisso?',
                      message: `"${title}" sai do Calendário${repeats ? ' em todos os dias' : ''}. As sessões de estudo já feitas continuam no histórico.`,
                      run: () => deleteEvent(e.id),
                      done: 'Compromisso excluído.',
                    })
                    if (ok) close()
                  }}
                >
                  {repeats ? 'Excluir todos os dias' : 'Excluir'}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}

/* ------------------------------------------------------------ Próximo estudo de um assunto ou disciplina */

/** "Próximo estudo agendado: …" e o atalho para agendar, na página de um assunto ou disciplina. */
export function ScheduleLine({ topicId, subjectId }: { topicId?: string; subjectId?: string }) {
  const today = toIsoDay(new Date())
  const next = useLiveQuery(async () => {
    const occ = await loadOccurrences(today, addDays(today, 90))
    return occ.find((o) => !o.done && (topicId ? o.event.studyTopicId === topicId : o.event.subjectId === subjectId)) ?? null
  }, [today, topicId, subjectId])
  const query = topicId ? `assunto=${topicId}` : `disciplina=${subjectId}`
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      {next && (
        <span>
          Próximo estudo agendado:{' '}
          <Link to={`/calendario?dia=${next.date}`} className="text-ink hover:text-accent">
            {formatDay(next.date)}
            {next.event.time ? ` às ${next.event.time}` : ''}
          </Link>
        </span>
      )}
      <Link to={`/calendario?novo=1&${query}`} className="text-accent underline-offset-2 hover:underline">
        Agendar no Calendário
      </Link>
    </p>
  )
}
