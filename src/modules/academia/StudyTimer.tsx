import { useEffect, useState, useSyncExternalStore } from 'react'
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

/**
 * Cronômetro de estudo. Continua contando com o app fechado e pode ser pausado.
 * Ao encerrar, a sessão é gravada na hora; o formulário que abre só complementa.
 * Com `topic`, cronometra um assunto do Mapa de Estudos já definido.
 * Sem `topic`, deixa escolher uma disciplina ou um assunto do quadro (sem digitar de novo).
 */
export function StudyTimer({ topic, compact }: { topic?: { id: string; title: string }; compact?: boolean }) {
  useSyncExternalStore(subscribeTimer, timerSnapshot, () => null)
  const timer = readTimer()
  const toast = useToast()
  const subjectOptions = useSubjectOptions()
  const topicOptions = useStudyTopicOptions()
  const subjectNames = useSubjectNames()
  const topicNames = useStudyTopicNames()
  const [target, setTarget] = useState('')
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
    const label = timer.studyTopicId
      ? (topicNames.get(timer.studyTopicId) ?? (timer.studyTopicId === topic?.id ? topic.title : undefined))
      : timer.subjectId
        ? subjectNames.get(timer.subjectId)
        : undefined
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
              <optgroup label="Assuntos do Mapa de Estudos">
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
