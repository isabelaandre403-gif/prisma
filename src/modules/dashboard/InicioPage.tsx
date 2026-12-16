import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Aperture, BookPlus, CalendarDays, Sparkles } from 'lucide-react'
import { db } from '@/database/db'
import { NAV_ITEMS } from '@/app/router/navigation'
import { SpectrumRule, Wordmark } from '@/components/ui/Spectrum'
import { Badge, RowList, ListRow } from '@/components/ui/Collection'
import { MediaImage } from '@/components/media/Media'
import { WeeklyTopic } from '@/modules/discovery/DiscoveryPage'
import { ensureWeeklyTopic } from '@/services/discovery'
import { NATURE_LABEL } from '@/services/portfolio'
import { taskKindLabel, sortTasks } from '@/modules/academia/data'
import { addDays, daysBetween, formatDay, formatLongDate, formatMinutes, greetingFor, startOfWeekIso, toIsoDay } from '@/utils/dates'
import type { MediaAsset, StudyEvent, StudyTopic } from '@/types/entities'
import { StudyTimer } from '@/modules/academia/StudyTimer'
import { EventFormSheet, OccurrenceRow, OccurrenceSheet, useEventNames } from '@/modules/calendario/components'
import { loadOccurrences } from '@/services/calendar'
import { dismissOnboarding, shouldShowOnboarding } from '@/services/onboarding'
import { settingsRepository } from '@/database/repositories/settings'
import { Button } from '@/components/ui/Button'

export function InicioPage() {
  const [weeklyReady, setWeeklyReady] = useState(false)
  useEffect(() => {
    document.title = 'PRISMA'
    ensureWeeklyTopic()
      .then(() => setWeeklyReady(true))
      .catch(() => setWeeklyReady(false))
  }, [])

  const now = new Date()
  const today = toIsoDay(now)
  const weekStart = startOfWeekIso(now)

  const data = useLiveQuery(async () => {
    const userName = await settingsRepository.get('userName')
    const [profile, sessions, tasks, exams, plans, projects, attempts, exercises, entries, refs, subjects, studying, toReview, onBoard] = await Promise.all([
      db.careerProfile.toArray(),
      db.studySessions.where('date').aboveOrEqual(weekStart).toArray(),
      db.academicTasks.filter((t) => !t.done).toArray(),
      db.exams.toArray(),
      db.studyPlans.toArray(),
      db.portfolioProjects.toArray(),
      db.exerciseAttempts.toArray(),
      db.creativeExercises.toArray(),
      db.visualEntries.orderBy('date').reverse().limit(4).toArray(),
      db.references.orderBy('createdAt').reverse().limit(3).toArray(),
      db.subjects.toArray(),
      db.studyTopics.where('stage').equals('estudando').toArray(),
      db.studyTopics.where('stage').equals('revisar').toArray(),
      db.studyTopics.where('stage').above('').count(),
    ])
    const covers = await db.mediaAssets.bulkGet(entries.map((e) => e.mediaIds[0]).filter(Boolean) as string[])
    const exById = new Map(exercises.map((e) => [e.id, e]))
    const recentAttempts = attempts
      .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
      .filter((a, i, list) => list.findIndex((x) => x.exerciseId === a.exerciseId) === i)
      .slice(0, 3)
      .map((a) => ({ attempt: a, exercise: exById.get(a.exerciseId) }))
      .filter((x) => x.exercise)
    const currentPlan = plans.find((p) => p.periodStart && p.periodEnd && p.periodStart <= today && today <= p.periodEnd && p.priorities?.length)
    return {
      firstName: userName.split(' ')[0] || profile[0]?.name?.split(' ')[0],
      minutes: sessions.reduce((a, s) => a + s.minutes, 0),
      priorities: sortTasks(tasks.filter((t) => t.dueDate && t.dueDate <= addDays(today, 7))).slice(0, 5),
      subjectName: new Map(subjects.map((s) => [s.id, s.name])),
      exams: exams.filter((e) => e.examDate && e.examDate >= today).sort((a, b) => a.examDate!.localeCompare(b.examDate!)).slice(0, 2),
      planPriorities: currentPlan?.priorities?.slice(0, 4) ?? [],
      projects: projects.filter((p) => p.status !== 'concluido').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3),
      recentAttempts,
      entries,
      covers: new Map(covers.filter((c): c is MediaAsset => Boolean(c)).map((c) => [c.id, c])),
      refs,
      studying: studying.sort(byStageDate).slice(0, 5),
      toReview: toReview.sort(byStageDate).slice(0, 5),
      toReviewTotal: toReview.length,
      isEmpty: !onBoard && !profile.length && !tasks.length && !projects.length && !attempts.length && !entries.length && !refs.length && !subjects.length,
    }
  }, [weekStart, today])

  const greeting = greetingFor(now)

  return (
    <>
      <header className="pb-8 lg:pb-10">
        <div className="lg:hidden">
          <Wordmark />
          <SpectrumRule animated className="mt-3 w-28" />
        </div>
        <h1 className="mt-10 font-display text-3xl font-normal tracking-[-0.015em] lg:mt-0 lg:text-[3.5rem] lg:leading-none">
          {data?.firstName ? `${greeting}, ${data.firstName}` : greeting}
        </h1>
        <p className="mt-3 text-muted first-letter:uppercase">{formatLongDate(now)}</p>
      </header>

      <OnboardingCard />

      <nav aria-label="Atalhos" className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        <Shortcut to="/diario?novo=1" icon={<Aperture />} label="Registrar observação" />
        <Shortcut to="/calendario" icon={<CalendarDays />} label="Calendário" />
        <Shortcut to="/repertorio?novo=1" icon={<BookPlus />} label="Nova referência" />
      </nav>

      <section aria-label="Estudar agora" className="mb-8">
        <StudyTimer />
      </section>

      <TodayInCalendar today={today} />

      {weeklyReady && <WeeklyTopic compact />}

      {data && (
        <div className="mt-2 grid grid-cols-1 gap-x-10 lg:grid-cols-2">
          <Block title="Estudo nesta semana" to="/academia?aba=estudo">
            <p className="font-display text-2xl">{data.minutes ? formatMinutes(data.minutes) : 'Nenhuma sessão ainda'}</p>
            <p className="text-sm text-muted">desde segunda-feira</p>
          </Block>

          {data.studying.length > 0 && (
            <Block title="Estudando agora" to="/quadro?etapa=estudando">
              <TopicRows topics={data.studying} />
            </Block>
          )}

          {data.toReview.length > 0 && (
            <Block title={`Preciso revisar${data.toReviewTotal > data.toReview.length ? ` (${data.toReviewTotal})` : ''}`} to="/quadro?etapa=revisar">
              <TopicRows topics={data.toReview} />
            </Block>
          )}

          {(data.priorities.length > 0 || data.planPriorities.length > 0) && (
            <Block title="Prioridades atuais" to="/academia?aba=agenda">
              {data.priorities.length > 0 && (
                <RowList>
                  {data.priorities.map((t) => {
                    const diff = daysBetween(today, t.dueDate!)
                    return (
                      <li key={t.id}>
                        <ListRow
                          to={t.subjectId ? `/academia/disciplina/${t.subjectId}` : '/academia?aba=agenda'}
                          title={t.title}
                          meta={`${taskKindLabel(t.kind)}${t.subjectId && data.subjectName.get(t.subjectId) ? ` em ${data.subjectName.get(t.subjectId)}` : ''}`}
                          trailing={<Badge tone={diff < 0 ? 'alerta' : diff <= 2 ? 'luz' : 'neutro'}>{diff < 0 ? `prazo foi ${formatDay(t.dueDate!)}` : formatDay(t.dueDate!)}</Badge>}
                        />
                      </li>
                    )
                  })}
                </RowList>
              )}
              {data.planPriorities.length > 0 && (
                <p className="mt-3 text-sm text-muted">Foco do plano atual: {data.planPriorities.join(', ')}.</p>
              )}
            </Block>
          )}

          {data.exams.length > 0 && (
            <Block title="Próximas provas e seleções" to="/academia?aba=processos">
              <RowList>
                {data.exams.map((e) => (
                  <li key={e.id}>
                    <ListRow to={`/academia/processo/${e.id}`} title={e.institution} meta={e.intendedCourse} trailing={`em ${daysBetween(today, e.examDate!)} dias`} />
                  </li>
                ))}
              </RowList>
            </Block>
          )}

          {data.projects.length > 0 && (
            <Block title="Projetos em andamento" to="/portfolio">
              <RowList>
                {data.projects.map((p) => (
                  <li key={p.id}>
                    <ListRow to={`/portfolio/${p.id}`} title={p.name} meta={NATURE_LABEL[p.nature]} />
                  </li>
                ))}
              </RowList>
            </Block>
          )}

          {data.recentAttempts.length > 0 && (
            <Block title="Exercícios recentes" to="/laboratorio">
              <RowList>
                {data.recentAttempts.map(({ attempt, exercise }) => (
                  <li key={attempt.id}>
                    <ListRow to={`/laboratorio/exercicio/${exercise!.id}`} title={exercise!.name} trailing={<Badge tone={attempt.status === 'concluido' ? 'ok' : 'luz'}>{attempt.status === 'concluido' ? 'Concluído' : 'Em andamento'}</Badge>} />
                  </li>
                ))}
              </RowList>
            </Block>
          )}

          {data.entries.length > 0 && (
            <Block title="Últimos registros do Diário Visual" to="/diario">
              <ul className="grid grid-cols-4 gap-2">
                {data.entries.map((e) => {
                  const cover = e.mediaIds[0] ? data.covers.get(e.mediaIds[0]) : undefined
                  return (
                    <li key={e.id}>
                      <Link to={`/diario/${e.id}`} aria-label={e.title} title={e.title}>
                        {cover?.kind === 'imagem' ? (
                          <MediaImage asset={cover} className="aspect-square w-full rounded-md" />
                        ) : (
                          <span className="flex aspect-square w-full items-end rounded-md bg-surface p-2 text-xs leading-tight text-muted">{e.title}</span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </Block>
          )}

          {data.refs.length > 0 && (
            <Block title="Referências adicionadas recentemente" to="/repertorio">
              <RowList>
                {data.refs.map((r) => (
                  <li key={r.id}>
                    <ListRow to={`/repertorio/${r.id}`} title={r.title} meta={r.category} />
                  </li>
                ))}
              </RowList>
            </Block>
          )}
        </div>
      )}

      {data?.isEmpty && (
        <section aria-labelledby="comecar" className="mt-6">
          <h2 id="comecar" className="mb-3 text-lg font-semibold">
            Por onde começar
          </h2>
          <RowList>
            {NAV_ITEMS.filter((a) => a.id !== 'inicio' && a.id !== 'configuracoes').map((area) => (
              <li key={area.id}>
                <ListRow to={area.path} leading={<area.icon className="size-5 text-muted" strokeWidth={1.75} aria-hidden />} title={area.label} meta={area.summary} />
              </li>
            ))}
          </RowList>
        </section>
      )}
    </>
  )
}

/** Mais recentes na etapa primeiro. */
const byStageDate = (a: StudyTopic, b: StudyTopic) => (b.stageAt ?? b.updatedAt).localeCompare(a.stageAt ?? a.updatedAt)

function TopicRows({ topics }: { topics: StudyTopic[] }) {
  return (
    <RowList>
      {topics.map((t) => (
        <li key={t.id}>
          <ListRow to={`/quadro/${t.id}`} title={t.title} meta={t.area} />
        </li>
      ))}
    </RowList>
  )
}

function Shortcut({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link to={to} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-line px-4 text-sm hover:bg-raised [&>svg]:size-4 [&>svg]:text-muted">
      {icon}
      {label}
    </Link>
  )
}

function Block({ title, to, children }: { title: string; to: string; children: ReactNode }) {
  return (
    <section className="py-5">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link to={to} className="text-sm text-muted hover:text-accent">
          Abrir
        </Link>
      </div>
      {children}
    </section>
  )
}

/** Estudos agendados para hoje no Calendário, com o botão de começar. */
function TodayInCalendar({ today }: { today: string }) {
  const occurrences = useLiveQuery(() => loadOccurrences(today, today), [today])
  const name = useEventNames()
  const [opened, setOpened] = useState<string | null>(null)
  const [form, setForm] = useState<Partial<StudyEvent> | null>(null)
  if (!occurrences) return null
  const open = opened ? (occurrences.find((o) => o.event.id === opened) ?? null) : null
  return (
    <section aria-labelledby="hoje-calendario" className="mb-8">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="hoje-calendario" className="font-display text-xl">
          Hoje no Calendário
        </h2>
        <Link to="/calendario" className="text-sm text-muted hover:text-ink">
          Ver semana
        </Link>
      </div>
      {occurrences.length === 0 ? (
        <p className="text-sm text-muted">
          Nada agendado para hoje.{' '}
          <Link to="/calendario?novo=1" className="text-accent underline-offset-2 hover:underline">
            Agendar um estudo
          </Link>
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {occurrences.map((o) => (
            <li key={o.event.id}>
              <OccurrenceRow occurrence={o} title={name(o.event)} onOpen={() => setOpened(o.event.id)} showStart />
            </li>
          ))}
        </ul>
      )}
      <OccurrenceSheet occurrence={open} onClose={() => setOpened(null)} onEdit={(e) => setForm(e)} />
      <EventFormSheet open={form !== null} onClose={() => setForm(null)} record={form ?? undefined} />
    </section>
  )
}

/** Cartão de primeiros passos: só num aparelho sem nada cadastrado, até concluir ou dispensar. */
function OnboardingCard() {
  const show = useLiveQuery(() => shouldShowOnboarding(), [])
  if (!show) return null
  return (
    <section aria-labelledby="comece" className="mb-8 rounded-lg border border-accent/40 bg-accent-soft p-5">
      <h2 id="comece" className="flex items-center gap-2 font-display text-xl">
        <Sparkles className="size-5 text-accent" aria-hidden />
        Comece por aqui
      </h2>
      <p className="mt-2 text-sm text-muted">Conte o que você quer estudar (qualquer área) e o PRISMA se organiza a partir disso. Leva um minuto.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link to="/boas-vindas" className="inline-flex h-11 items-center rounded-full bg-accent px-5 font-medium text-accent-ink hover:brightness-110">
          Primeiros passos
        </Link>
        <Button variant="ghost" onClick={() => void dismissOnboarding()}>
          Agora não
        </Button>
      </div>
    </section>
  )
}
