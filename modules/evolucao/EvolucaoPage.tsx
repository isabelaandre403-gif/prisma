import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Goal, Reflection } from '@/types/entities'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, FilterChips, Tabs, useTab } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Field, TextArea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useToast } from '@/components/feedback/ToastProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { computeStudyMapStats, type StudyMapStats } from '@/services/studyMap'
import { buildTimeline, computeIndicators, TIMELINE_KIND_LABEL, type Indicators, type TimelineKind } from '@/services/timeline'
import { addDays, formatDateTime, formatDay, formatMinutes, toIsoDay } from '@/utils/dates'
import { nowIso } from '@/utils/ids'

const TABS = [
  { value: 'caminho', label: 'Caminho' },
  { value: 'reflexoes', label: 'Reflexões' },
  { value: 'metas', label: 'Metas' },
] as const

export const REFLECTION_PROMPTS = [
  'O que aprendi recentemente?',
  'O que mudou na minha forma de pensar?',
  'Qual habilidade estou desenvolvendo?',
  'O que quero investigar?',
  'Qual projeto quero realizar?',
  'O que ainda preciso melhorar?',
]

export function EvolucaoPage() {
  const [tab, setTab] = useTab(
    TABS.map((t) => t.value),
    'caminho',
  )
  return (
    <>
      <PageHeader title="Evolução" description="O caminho que você percorreu: o que estudou, investigou, criou e registrou." />
      <Tabs label="Seções da Evolução" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === 'caminho' && <PathTab />}
      {tab === 'reflexoes' && <ReflectionsTab />}
      {tab === 'metas' && <GoalsTab />}
    </>
  )
}

function PathTab() {
  const [period, setPeriod] = useState<'30' | 'tudo'>('30')
  const [kind, setKind] = useState<'todos' | TimelineKind>('todos')
  const since = period === '30' ? addDays(toIsoDay(new Date()), -29) : undefined
  const indicators = useLiveQuery(() => computeIndicators(since), [since])
  const timeline = useLiveQuery(() => buildTimeline(), [])

  const visible = useMemo(() => (timeline ?? []).filter((i) => (kind === 'todos' || i.kind === kind) && (!since || i.at.slice(0, 10) >= since)).slice(0, 300), [timeline, kind, since])
  const months = useMemo(() => {
    const groups = new Map<string, typeof visible>()
    for (const i of visible) {
      const key = i.at.slice(0, 7)
      groups.set(key, [...(groups.get(key) ?? []), i])
    }
    return [...groups.entries()]
  }, [visible])

  if (!indicators || !timeline) return null

  return (
    <div className="flex flex-col gap-6">
      <FilterChips
        label="Período"
        value={period}
        onChange={setPeriod}
        options={[
          { value: '30', label: 'Últimos 30 dias' },
          { value: 'tudo', label: 'Desde o começo' },
        ]}
      />
      <IndicatorGrid indicators={indicators} />
      <StudyMapSection />
      {timeline.length === 0 ? (
        <EmptyState title="Seu caminho começa aqui">
          Conforme você estuda, investiga temas, faz exercícios, registra observações e cria projetos, tudo aparece nesta linha do tempo. Não há metas obrigatórias nem sequências a manter.
        </EmptyState>
      ) : (
        <section aria-labelledby="linha">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 id="linha" className="text-lg font-semibold">
              Linha do tempo
            </h2>
          </div>
          <FilterChips
            label="Tipo de evento"
            value={kind}
            onChange={setKind}
            options={[{ value: 'todos', label: 'Tudo' }, ...(Object.keys(TIMELINE_KIND_LABEL) as TimelineKind[]).filter((k) => timeline.some((i) => i.kind === k)).map((k) => ({ value: k, label: TIMELINE_KIND_LABEL[k] }))]}
          />
          {visible.length === 0 && <p className="mt-4 text-muted">Nada neste período.</p>}
          <div className="mt-4 flex flex-col gap-6">
            {months.map(([month, items]) => {
              const [y, m] = month.split('-').map(Number)
              return (
                <div key={month}>
                  <h3 className="mb-2 text-sm font-medium text-muted first-letter:uppercase">{new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(y!, m! - 1, 1))}</h3>
                  <ol className="relative flex flex-col gap-3 border-l border-line pl-5">
                    {items.map((i, n) => (
                      <li key={`${i.at}-${n}`} className="relative">
                        <span aria-hidden className="absolute top-2 -left-[1.4rem] size-2 rounded-full bg-accent" />
                        <p className="text-xs text-muted">
                          {formatDay(i.at.slice(0, 10))}, {TIMELINE_KIND_LABEL[i.kind].toLowerCase()}
                        </p>
                        {i.path ? (
                          <Link to={i.path} className="hover:text-accent">
                            {i.title}
                          </Link>
                        ) : (
                          <p>{i.title}</p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  )
}

/** Números reais do Mapa de Estudos (desde o começo). */
function StudyMapSection() {
  const stats = useLiveQuery(() => computeStudyMapStats(), [])
  if (!stats) return null
  return (
    <section aria-labelledby="mapa-evolucao" className="rounded-lg bg-surface p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="mapa-evolucao" className="text-lg font-semibold">
          Mapa de Estudos <span className="text-sm font-normal text-muted">desde o começo</span>
        </h2>
        <Link to="/academia?aba=mapa" className="text-sm text-muted hover:text-ink">
          Abrir o mapa
        </Link>
      </div>
      {stats.onBoard === 0 && stats.studied === 0 ? (
        <p className="text-muted">Nenhum assunto no quadro ainda. Os números aparecem conforme você move assuntos, registra estudos e confirma o que aprendeu.</p>
      ) : (
        <StudyMapNumbers stats={stats} />
      )}
    </section>
  )
}

function StudyMapNumbers({ stats: s }: { stats: StudyMapStats }) {
  const cells = [
    { label: 'Assuntos no quadro', value: s.onBoard, hint: `de ${s.total} cadastrados` },
    { label: 'Assuntos estudados', value: s.studied, hint: 'com sessão, registro ou desafio' },
    { label: 'Assuntos dominados', value: s.mastered, hint: 'com as três confirmações' },
    { label: 'Precisam de revisão', value: s.toReview, hint: 'em Preciso revisar' },
    { label: 'Projetos realizados', value: s.projects, hint: 'ligados a assuntos' },
    { label: 'Desafios concluídos', value: s.challengesDone, hint: 'no Laboratório' },
    { label: 'Horas de estudo', value: s.studyMinutes ? formatMinutes(s.studyMinutes) : '0', hint: 'em sessões ligadas a assuntos' },
  ]
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {cells.map((c) => (
          <div key={c.label}>
            <dt className="text-sm text-muted">{c.label}</dt>
            <dd className="mt-0.5 font-display text-2xl tabular-nums">{c.value}</dd>
            <dd className="text-xs text-muted">{c.hint}</dd>
          </div>
        ))}
      </dl>
      {s.byArea.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 text-sm font-semibold text-muted">Por área de conhecimento</h3>
          <div className="-mx-5 overflow-x-auto px-5">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-2 font-medium">Área</th>
                  <th className="py-2 text-right font-medium">No quadro</th>
                  <th className="py-2 text-right font-medium">Estudados</th>
                  <th className="py-2 text-right font-medium">Dominados</th>
                  <th className="py-2 text-right font-medium">Estudo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {s.byArea.map((a) => (
                  <tr key={a.area}>
                    <td className="py-2 pr-3">{a.area}</td>
                    <td className="py-2 text-right tabular-nums">{a.onBoard}</td>
                    <td className="py-2 text-right tabular-nums">{a.studied}</td>
                    <td className="py-2 text-right tabular-nums">{a.mastered}</td>
                    <td className="py-2 text-right tabular-nums">{a.minutes ? formatMinutes(a.minutes) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}

function IndicatorGrid({ indicators: i }: { indicators: Indicators }) {
  const cells = [
    { label: 'Horas de estudo', value: i.studyMinutes ? formatMinutes(i.studyMinutes) : '0' },
    { label: 'Temas investigados', value: i.topics },
    { label: 'Exercícios realizados', value: i.exercises },
    { label: 'Projetos desenvolvidos', value: i.projects },
    { label: 'Referências organizadas', value: i.references },
    { label: 'Registros no Diário Visual', value: i.entries },
    { label: 'Competências trabalhadas', value: i.skills },
  ]
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-5 rounded-lg bg-surface p-5 sm:grid-cols-4">
      {cells.map((c) => (
        <div key={c.label}>
          <dt className="text-sm text-muted">{c.label}</dt>
          <dd className="mt-0.5 font-display text-2xl tabular-nums">{c.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function ReflectionsTab() {
  const [open, setOpen] = useState(false)
  const reflections = useLiveQuery(() => db.reflections.orderBy('date').reverse().toArray(), [])
  const remove = useDeleteAction()
  if (!reflections) return null
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setOpen(true)}>
          Nova reflexão
        </Button>
      </div>
      {reflections.length === 0 ? (
        <EmptyState title="Nenhuma reflexão ainda" action={<Button icon={<Plus />} onClick={() => setOpen(true)}>Escrever a primeira</Button>}>
          De tempos em tempos, pare para olhar o caminho: o que aprendeu, o que mudou, o que quer investigar. Responda só as perguntas que quiser.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {reflections.map((r) => (
            <li key={r.id} className="rounded-lg bg-surface p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted">{formatDay(r.date)}</p>
                <button
                  className="text-sm text-muted hover:text-danger"
                  onClick={() => void remove({ title: 'Excluir reflexão?', message: 'Esta reflexão será excluída.', run: () => repositories.reflections.remove(r.id) })}
                >
                  Excluir
                </button>
              </div>
              <dl className="mt-2 flex flex-col gap-3">
                {r.prompts.map((p) => (
                  <div key={p.question}>
                    <dt className="font-display text-[1.0625rem] italic">{p.question}</dt>
                    <dd className="mt-1 whitespace-pre-line">{p.answer}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
      <ReflectionSheet open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

function ReflectionSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const toast = useToast()
  const filled = Object.entries(answers).filter(([, a]) => a.trim())

  const save = async () => {
    if (!filled.length) {
      toast.show({ tone: 'aviso', message: 'Responda pelo menos uma pergunta.' })
      return
    }
    await repositories.reflections.create({ date: toIsoDay(new Date()), prompts: filled.map(([question, answer]) => ({ question, answer: answer.trim() })) } as Omit<Reflection, 'id' | 'createdAt' | 'updatedAt'>)
    toast.show({ message: 'Reflexão salva.' })
    setAnswers({})
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Nova reflexão"
      description="Responda só as que fizerem sentido hoje."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void save()}>Salvar reflexão</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {REFLECTION_PROMPTS.map((q) => (
          <Field key={q} label={q} optional>
            {(p) => <TextArea {...p} rows={3} value={answers[q] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [q]: e.target.value }))} />}
          </Field>
        ))}
      </div>
    </Sheet>
  )
}

function GoalsTab() {
  const [form, setForm] = useState<{ record?: Goal } | null>(null)
  const goals = useLiveQuery(() => db.goals.toArray(), [])
  const remove = useDeleteAction()
  const toast = useToast()
  if (!goals) return null
  const open = goals.filter((g) => !g.achievedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = goals.filter((g) => g.achievedAt).sort((a, b) => b.achievedAt!.localeCompare(a.achievedAt!))

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Metas são opcionais e não têm prazo obrigatório.</p>
        <Button size="sm" icon={<Plus />} onClick={() => setForm({})}>
          Nova meta
        </Button>
      </div>
      {goals.length === 0 && <EmptyState title="Nenhuma meta">Se quiser, registre algo que deseja alcançar, como "montar o primeiro projeto de branding". Quando acontecer, marque como alcançada e ela entra na sua linha do tempo.</EmptyState>}
      {open.length > 0 && (
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {open.map((g) => (
            <li key={g.id} className="flex items-center gap-3 py-3">
              <button className="flex-1 text-left" onClick={() => setForm({ record: g })}>
                <span className="block">{g.title}</span>
                {g.description && <span className="block text-sm text-muted">{g.description}</span>}
              </button>
              <Button
                size="sm"
                variant="secondary"
                icon={<Check />}
                onClick={() => void repositories.goals.update(g.id, { achievedAt: nowIso() }).then(() => toast.show({ message: 'Meta alcançada. Ela entrou na sua linha do tempo.' }))}
              >
                Alcancei
              </Button>
            </li>
          ))}
        </ul>
      )}
      {done.length > 0 && (
        <section>
          <h3 className="mb-1 text-sm font-medium text-muted">Alcançadas</h3>
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {done.map((g) => (
              <li key={g.id} className="flex items-center gap-3 py-3">
                <button className="flex-1 text-left" onClick={() => setForm({ record: g })}>
                  {g.title}
                </button>
                <Badge tone="ok">{formatDateTime(g.achievedAt!)}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record ? 'Editar meta' : 'Nova meta'}
        fields={[
          { name: 'title', label: 'Meta', type: 'text', required: true },
          { name: 'description', label: 'Detalhes', type: 'textarea', rows: 3 },
        ]}
        record={form?.record}
        successMessage="Meta salva."
        onSubmit={async (d) => {
          if (form?.record) await repositories.goals.update(form.record.id, d)
          else await repositories.goals.create(d as Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>)
        }}
        secondaryAction={
          form?.record ? (
            <div className="flex gap-1">
              {form.record.achievedAt && (
                <Button variant="ghost" onClick={() => void repositories.goals.update(form.record!.id, { achievedAt: undefined }).then(() => setForm(null))}>
                  Reabrir
                </Button>
              )}
              <Button
                variant="ghost"
                className="text-danger"
                onClick={async () => {
                  const id = form.record!.id
                  if (await remove({ title: 'Excluir meta?', message: 'A meta será excluída.', run: () => repositories.goals.remove(id) })) setForm(null)
                }}
              >
                Excluir
              </Button>
            </div>
          ) : undefined
        }
      />
    </div>
  )
}
