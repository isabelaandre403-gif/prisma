import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import type { StudySession } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListRow, RowList } from '@/components/ui/Collection'
import { Section } from '@/components/layout/PageHeader'
import { formatDay, formatMinutes, startOfMonthIso, startOfWeekIso, toIsoDay, addDays } from '@/utils/dates'
import { useStudyTopicNames, useSubjectNames, useSubjectOptions } from '../hooks'
import { StudyTimer } from '../StudyTimer'
import { SessionSheet } from '../SessionSheet'

export function EstudoTab() {
  const subjectOptions = useSubjectOptions()
  const names = useSubjectNames()
  const topicNames = useStudyTopicNames()
  const [form, setForm] = useState<{ record?: Partial<StudySession> & { id?: string } } | null>(null)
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
      <StudyTimer subjectOptions={subjectOptions} onFinish={(r) => setForm({ record: { ...r, date: toIsoDay(new Date()) } })} />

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
                  title={
                    s.subjectId
                      ? (names.get(s.subjectId) ?? 'Disciplina excluída')
                      : s.studyTopicId && topicNames.get(s.studyTopicId)
                        ? topicNames.get(s.studyTopicId)
                        : 'Estudo livre'
                  }
                  meta={[s.subjectId && s.studyTopicId ? topicNames.get(s.studyTopicId) : undefined, s.notes].filter(Boolean).join(' · ') || undefined}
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

      <SessionSheet record={form?.record} open={form !== null} onClose={() => setForm(null)} />
    </div>
  )
}

