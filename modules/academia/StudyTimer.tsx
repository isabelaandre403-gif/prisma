import { useEffect, useState, useSyncExternalStore } from 'react'
import { Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { readTimer, writeTimer } from './data'
import { useStudyTopicNames } from './hooks'

function subscribeTimer(cb: () => void) {
  window.addEventListener('prisma:cronometro', cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener('prisma:cronometro', cb)
    window.removeEventListener('storage', cb)
  }
}
const timerSnapshot = () => localStorage.getItem('prisma:cronometro')

export interface TimerResult {
  minutes: number
  subjectId?: string
  studyTopicId?: string
}

/**
 * Cronômetro de estudo. Continua contando com o app fechado.
 * Com `topic`, cronometra um assunto do Mapa de Estudos (sem escolher disciplina).
 */
export function StudyTimer({
  subjectOptions = [],
  onFinish,
  topic,
}: {
  subjectOptions?: { value: string; label: string }[]
  onFinish: (result: TimerResult) => void
  topic?: { id: string; title: string }
}) {
  useSyncExternalStore(subscribeTimer, timerSnapshot, () => null)
  const timer = readTimer()
  const topicNames = useStudyTopicNames()
  const [subjectId, setSubjectId] = useState('')
  const [, tick] = useState(0)

  useEffect(() => {
    if (!timer) return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [timer])

  if (timer) {
    const seconds = Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000))
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = seconds % 60
    const label =
      subjectOptions.find((o) => o.value === timer.subjectId)?.label ??
      (timer.studyTopicId ? (topicNames.get(timer.studyTopicId) ?? (timer.studyTopicId === topic?.id ? topic.title : undefined)) : undefined)
    return (
      <div className="flex items-center gap-4 rounded-lg border border-accent/40 bg-accent-soft p-4">
        <div className="flex-1">
          <p className="text-sm text-muted">Estudando{label ? ` ${label}` : ''}</p>
          <p className="font-display text-3xl tabular-nums" aria-live="off">
            {h > 0 && `${h}:`}
            {String(m).padStart(h > 0 ? 2 : 1, '0')}:{String(s).padStart(2, '0')}
          </p>
        </div>
        <Button
          icon={<Square />}
          onClick={() => {
            writeTimer(null)
            onFinish({ minutes: Math.max(1, Math.round(seconds / 60)), subjectId: timer.subjectId, studyTopicId: timer.studyTopicId })
          }}
        >
          Encerrar
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-surface p-4 sm:flex-row sm:items-center">
      <div className="flex-1">
        <p className="font-medium">Cronômetro de estudo</p>
        <p className="text-sm text-muted">Continua contando mesmo se você fechar o app.</p>
      </div>
      {!topic && (
      <Select aria-label="Disciplina do cronômetro" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="sm:w-56">
        <option value="">Estudo livre</option>
        {subjectOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      )}
      <Button
        icon={<Play />}
        onClick={() => writeTimer(topic ? { startedAt: Date.now(), studyTopicId: topic.id } : { startedAt: Date.now(), subjectId: subjectId || undefined })}
      >
        Começar
      </Button>
    </div>
  )
}
