import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play, Square } from 'lucide-react'
import type { StudySession } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { useToast } from '@/components/feedback/ToastProvider'
import { activeMs, finishTimer, isPaused, readTimer, startTimer, TIMER_EVENT, TIMER_KEY, togglePause } from '@/services/studyTimer'
import { formatMinutes } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { useStudyTopicNames, useStudyTopicOptions, useSubjectNames, useSubjectOptions } from './hooks'
import { SessionSheet } from './SessionSheet'

function subscribeTimer(cb: () => void) {
  window.addEventListener(TIMER_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(TIMER_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}
const timerSnapshot = () => {
  try {
    return localStorage.getItem(TIMER_KEY)
  } catch {
    return null
  }
}

function clock(ms: number) {
  const seconds = Math.floor(ms / 1000)
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return `${h > 0 ? `${h}:` : ''}${String(m).padStart(h > 0 ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`
}

/*
 * Quantos cronômetros completos estão na tela. A barra global só aparece
 * quando nenhum está, para não mostrar o mesmo tempo duas vezes.
 */
let mountedTimers = 0
const mountListeners = new Set<() => void>()
function setMounted(delta: number) {
  mountedTimers += delta
  mountListeners.forEach((l) => l())
}
const subscribeMounted = (cb: () => void) => {
  mountListeners.add(cb)
  return () => void mountListeners.delete(cb)
}

/** Estado do cronômetro, atualizado a cada segundo enquanto conta, e a ação de encerrar. */
function useRunningTimer() {
  useSyncExternalStore(subscribeTimer, timerSnapshot, () => null)
  const timer = readTimer()
  const toast = useToast()
  const [saved, setSaved] = useState<StudySession | null>(null)
  const [busy, setBusy] = useState(false)
  const [, tick] = useState(0)
  const paused = timer ? isPaused(timer) : false

  useEffect(() => {
    if (!timer || paused) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [timer, paused])

  const finish = async () => {
    setBusy(true)
    try {
      const session = await finishTimer()
      if (session) {
        toast.show({ message: `Sessão de ${formatMinutes(session.minutes)} registrada.` })
        setSaved(session)
      }
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof Error ? error.message : 'Não foi possível registrar a sessão. O cronômetro continua.' })
    } finally {
      setBusy(false)
    }
  }
  return { timer, paused, saved, setSaved, busy, finish }
}

function useTimerLabel(timer: ReturnType<typeof readTimer>, topic?: { id: string; title: string }) {
  const subjectNames = useSubjectNames()
  const topicNames = useStudyTopicNames()
  if (!timer) return undefined
  return timer.studyTopicId
    ? (topicNames.get(timer.studyTopicId) ?? (timer.studyTopicId === topic?.id ? topic.title : timer.label))
    : timer.subjectId
      ? (subjectNames.get(timer.subjectId) ?? timer.label)
      : timer.label
}

/**
 * Barra fina com o cronômetro em andamento, para qualquer tela.
 * Some quando a tela já mostra o cronômetro completo.
 */
export function RunningTimerBar() {
  const { timer, paused, saved, setSaved, busy, finish } = useRunningTimer()
  const label = useTimerLabel(timer)
  const others = useSyncExternalStore(subscribeMounted, () => mountedTimers, () => 0)
  const sheet = (
    <SessionSheet
      open={saved !== null}
      onClose={() => setSaved(null)}
      record={saved ?? undefined}
      title="Sessão registrada"
      intro="A sessão já está salva. Se quiser, anote o que estudou ou ajuste os dados."
    />
  )
  if (!timer || others > 0) return sheet
  return (
    <>
      <div
        role="region"
        aria-label="Cronômetro em andamento"
        className={cx(
          'sticky top-0 z-30 -mx-5 mb-5 flex items-center gap-3 border-b px-5 py-2 backdrop-blur-md sm:-mx-8 sm:px-8 lg:mx-0 lg:rounded-lg lg:border lg:px-4',
          // Fundo opaco: o conteúdo que rola por baixo não aparece através da barra.
          paused ? 'border-line bg-raised' : 'border-accent/50 bg-raised',
        )}
      >
        <Link to="/" className="min-w-0 flex-1 text-sm">
          <span className="font-display text-lg tabular-nums" data-testid="barra-cronometro-tempo">
            {clock(activeMs(timer))}
          </span>
          <span className="ml-2 truncate text-muted">
            {paused ? 'Pausado' : 'Estudando'}
            {label ? ` · ${label}` : ' · estudo livre'}
          </span>
        </Link>
        <Button size="sm" variant="secondary" icon={paused ? <Play /> : <Pause />} onClick={() => togglePause()} aria-label={paused ? 'Continuar cronômetro' : 'Pausar cronômetro'}>
          <span className="max-sm:sr-only">{paused ? 'Continuar' : 'Pausar'}</span>
        </Button>
        <Button size="sm" icon={<Square />} onClick={finish} loading={busy} disabled={busy} aria-label="Encerrar cronômetro">
          <span className="max-sm:sr-only">Encerrar</span>
        </Button>
      </div>
      {sheet}
    </>
  )
}

/**
 * Cronômetro de estudo. Continua contando com o app fechado e pode ser pausado.
 * Ao encerrar, a sessão é gravada na hora; o formulário que abre só complementa.
 * Com `topic`, cronometra um assunto do Quadro de Estudos já definido.
 * Sem `topic`, deixa escolher uma disciplina ou um assunto do quadro (sem digitar de novo).
 */
export function StudyTimer({ topic, compact }: { topic?: { id: string; title: string }; compact?: boolean }) {
  const { timer, paused, saved, setSaved, busy, finish } = useRunningTimer()
  const subjectOptions = useSubjectOptions()
  const topicOptions = useStudyTopicOptions()
  const label = useTimerLabel(timer, topic)
  const [target, setTarget] = useState('')

  useEffect(() => {
    setMounted(1)
    return () => setMounted(-1)
  }, [])

  const sheet = (
    <SessionSheet
      open={saved !== null}
      onClose={() => setSaved(null)}
      record={saved ?? undefined}
      hideTopic={Boolean(topic)}
      title="Sessão registrada"
      intro="A sessão já está salva. Se quiser, anote o que estudou ou ajuste os dados."
    />
  )

  if (timer) {
    const otherTopic = topic && timer.studyTopicId !== topic.id
    return (
      <>
        <div className={cx('flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center', paused ? 'border-line bg-surface' : 'border-accent/40 bg-accent-soft')}>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted">
              {paused ? 'Pausado' : 'Estudando'}
              {label ? ` · ${label}` : ' · estudo livre'}
              {otherTopic && ' (outro assunto)'}
            </p>
            <p className="font-display text-3xl tabular-nums" aria-live="off" data-testid="cronometro-tempo">
              {clock(activeMs(timer))}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" icon={paused ? <Play /> : <Pause />} onClick={() => togglePause()}>
              {paused ? 'Continuar' : 'Pausar'}
            </Button>
            <Button icon={<Square />} onClick={finish} loading={busy} disabled={busy}>
              Encerrar
            </Button>
          </div>
        </div>
        {sheet}
      </>
    )
  }

  const [kind, id] = target.split(':') as ['d' | 'a' | '', string | undefined]
  return (
    <>
      <div className={cx('flex flex-col gap-3 rounded-lg bg-surface p-4', !compact && 'sm:flex-row sm:items-center')}>
        <div className="flex-1">
          <p className="font-medium">Cronômetro de estudo</p>
          <p className="text-sm text-muted">{topic ? `Cronometre "${topic.title}".` : 'Escolha o que vai estudar. Dá para pausar, e continua contando se você fechar o app.'}</p>
        </div>
        {!topic && (
          <Select aria-label="O que vai estudar" value={target} onChange={(e) => setTarget(e.target.value)} className={compact ? undefined : 'sm:w-64'}>
            <option value="">Estudo livre</option>
            {topicOptions.length > 0 && (
              <optgroup label="Assuntos do Quadro de Estudos">
                {topicOptions.map((o) => (
                  <option key={o.value} value={`a:${o.value}`}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            )}
            {subjectOptions.length > 0 && (
              <optgroup label="Disciplinas">
                {subjectOptions.map((o) => (
                  <option key={o.value} value={`d:${o.value}`}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            )}
          </Select>
        )}
        <Button
          icon={<Play />}
          onClick={() => startTimer(topic ? { studyTopicId: topic.id } : kind === 'a' ? { studyTopicId: id } : kind === 'd' ? { subjectId: id } : {})}
        >
          Começar
        </Button>
      </div>
      {sheet}
    </>
  )
}
