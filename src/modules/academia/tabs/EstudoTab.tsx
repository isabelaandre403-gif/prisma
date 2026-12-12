import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Play, Plus, Square } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { StudySession } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListRow, RowList } from '@/components/ui/Collection'
import { Section } from '@/components/layout/PageHeader'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatDay, formatMinutes, startOfMonthIso, startOfWeekIso, toIsoDay, addDays } from '@/utils/dates'
import { readTimer, sessionFields, withOptions, writeTimer } from '../data'
import { useSubjectNames, useSubjectOptions } from '../hooks'

function subscribeTimer(cb: () => void) {
  window.addEventListener('prisma:cronometro', cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener('prisma:cronometro', cb)
    window.removeEventListener('storage', cb)
  }
}
const timerSnapshot = () => localStorage.getItem('prisma:cronometro')

export function EstudoTab() {
  const subjectOptions = useSubjectOptions()
  const names = useSubjectNames()
  const [form, setForm] = useState<{ record?: Partial<StudySession> & { id?: string } } | null>(null)
  const remove = useDeleteAction()
  const now = new Date()
  const weekStart = startOfWeekIso(now)
  const monthStart = startOfMonthIso(now)
  const last30 = addDays(toIsoDay(now), -29)

  const sessions = useLiveQuery(() => db.studySessions.orderBy('date').reverse().toArray(), [])
  if (!sessions) return null

  const sum = (from: string) => sessions.filter((s) => s.date >= from).reduce((a, s) => a + s.minutes, 0)
  const bySubject = new Map<string, number>()
  for (const s of sessions.filter((s) => s.date >= last30)) {
    const key = s.subjectId ? (names.get(s.subjectId) ?? 'Disciplina excluída') : 'Sem disciplina'
    bySubject.set(key, (bySubject.get(key) ?? 0) + s.minutes)
  }
  const maxSubject = Math.max(1, ...bySubject.values())

  return (
    <div className="flex flex-col gap-2">
      <StudyTimer subjectOptions={subjectOptions} onFinish={(minutes, subjectId) => setForm({ record: { minutes, subjectId, date: toIsoDay(new Date()) } })} />

      <dl className="grid grid-cols-2 gap-3 py-4">
        <div className="rounded-lg bg-surface p-4">
          <dt className="text-sm text-muted">Nesta semana</dt>
          <dd className="mt-1 font-display text-2xl">{formatMinutes(sum(weekStart))}</dd>
        </div>
        <div className="rounded-lg bg-surface p-4">
          <dt className="text-sm text-muted">Neste mês</dt>
          <dd className="mt-1 font-display text-2xl">{formatMinutes(sum(monthStart))}</dd>
        </div>
      </dl>

      {bySubject.size > 0 && (
        <Section title="Últimos 30 dias por disciplina">
          <ul className="flex flex-col gap-3">
            {[...bySubject.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([name, minutes]) => (
                <li key={name}>
                  <div className="flex justify-between text-sm">
                    <span>{name}</span>
                    <span className="text-muted tabular-nums">{formatMinutes(minutes)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-raised">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(minutes / maxSubject) * 100}%` }} />
                  </div>
                </li>
              ))}
          </ul>
        </Section>
      )}

      <Section
        title="Sessões registradas"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setForm({ record: { date: toIsoDay(new Date()) } })}>
            Registrar
          </Button>
        }
      >
        {sessions.length === 0 ? (
          <EmptyState title="Nenhuma sessão ainda">Use o cronômetro acima enquanto estuda, ou registre depois quanto tempo dedicou. O total da semana aparece no Início.</EmptyState>
        ) : (
          <RowList>
            {sessions.slice(0, 40).map((s) => (
              <li key={s.id}>
                <ListRow
                  onClick={() => setForm({ record: s })}
                  title={s.subjectId ? (names.get(s.subjectId) ?? 'Disciplina excluída') : 'Estudo livre'}
                  meta={s.notes}
                  trailing={
                    <span className="text-right">
                      <span className="block text-ink tabular-nums">{formatMinutes(s.minutes)}</span>
                      <span className="block">{formatDay(s.date)}</span>
                    </span>
                  }
                />
              </li>
            ))}
          </RowList>
        )}
      </Section>

      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record?.id ? 'Editar sessão' : 'Registrar sessão de estudo'}
        fields={withOptions(sessionFields, 'subjectId', subjectOptions)}
        record={form?.record}
        submitLabel={form?.record?.id ? 'Salvar' : 'Registrar'}
        successMessage="Sessão registrada."
        onSubmit={async (d) => {
          const id = form?.record?.id
          if (id) await repositories.studySessions.update(id, d)
          else await repositories.studySessions.create(d as Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>)
        }}
        secondaryAction={
          form?.record?.id ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record?.id
                if (id && (await remove({ title: 'Excluir sessão?', message: 'Esta sessão de estudo será excluída.', run: () => repositories.studySessions.remove(id) }))) setForm(null)
              }}
            >
              Excluir
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}

function StudyTimer({ subjectOptions, onFinish }: { subjectOptions: { value: string; label: string }[]; onFinish: (minutes: number, subjectId?: string) => void }) {
  useSyncExternalStore(subscribeTimer, timerSnapshot, () => null)
  const timer = readTimer()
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
    const label = subjectOptions.find((o) => o.value === timer.subjectId)?.label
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
            onFinish(Math.max(1, Math.round(seconds / 60)), timer.subjectId)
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
      <Select aria-label="Disciplina do cronômetro" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="sm:w-56">
        <option value="">Estudo livre</option>
        {subjectOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <Button icon={<Play />} onClick={() => writeTimer({ startedAt: Date.now(), subjectId: subjectId || undefined })}>
        Começar
      </Button>
    </div>
  )
}
