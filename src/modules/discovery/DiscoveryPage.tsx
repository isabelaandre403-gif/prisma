import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Shuffle } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { DiscoveryTopic } from '@/types/entities'
import { DISCOVERY_CATEGORIES } from '@/data/discovery'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, FilterChips, ListRow, RowList, SearchInput, Tabs, useTab } from '@/components/ui/Collection'
import { Select } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { useToast } from '@/components/feedback/ToastProvider'
import { ensureWeeklyTopic, redrawWeeklyTopic, STATUS_LABEL, topicStatus } from '@/services/discovery'
import { isoWeekKey } from '@/utils/dates'
import { TopicPage } from './TopicPage'
import { topicFields } from './fields'

export function DiscoveryPage() {
  return (
    <Routes>
      <Route index element={<DiscoveryHome />} />
      <Route path="tema/:id" element={<TopicPage />} />
    </Routes>
  )
}

const TABS = [
  { value: 'biblioteca', label: 'Biblioteca' },
  { value: 'minhas', label: 'Minhas investigações' },
  { value: 'historico', label: 'Temas anteriores' },
] as const
type Tab = (typeof TABS)[number]['value']

function DiscoveryHome() {
  const [tab, setTab] = useTab<Tab>(
    TABS.map((t) => t.value),
    'biblioteca',
  )
  const [creating, setCreating] = useState(false)
  const toast = useToast()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    ensureWeeklyTopic()
      .then(() => setReady(true))
      .catch(() => toast.show({ tone: 'erro', message: 'Não foi possível preparar o tema da semana. Recarregue o app.' }))
  }, [toast])

  return (
    <>
      <PageHeader
        title="Discovery"
        description="Um tema novo por semana para investigar fora da rotina."
        action={
          <Button variant="secondary" size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Tema próprio
          </Button>
        }
      />
      {ready && <WeeklyTopic />}
      <div className="mt-8">
        <Tabs label="Seções do Discovery" tabs={[...TABS]} value={tab} onChange={setTab} />
        {ready && tab === 'biblioteca' && <Library />}
        {ready && tab === 'minhas' && <MyInvestigations />}
        {ready && tab === 'historico' && <History />}
      </div>
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo tema próprio"
        description="Assuntos que você quer investigar e que não estão na biblioteca."
        fields={topicFields}
        submitLabel="Criar tema"
        successMessage="Tema criado."
        onSubmit={async (d) => {
          await repositories.discoveryTopics.create({
            whatToInvestigate: [],
            connections: [],
            applications: [],
            observationIdeas: [],
            context: '',
            question: '',
            whyInteresting: '',
            ...(definedOnly(d) as Partial<DiscoveryTopic>),
            origin: 'propria',
            favorite: false,
          } as Omit<DiscoveryTopic, 'id' | 'createdAt' | 'updatedAt'>)
        }}
      />
    </>
  )
}

/** Bloco do tema da semana: o momento editorial do módulo, marcado pela faixa espectral. */
export function WeeklyTopic({ compact }: { compact?: boolean }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const weekKey = isoWeekKey(new Date())
  const data = useLiveQuery(async () => {
    const session = await db.discoverySessions.where('weekKey').equals(weekKey).first()
    if (!session) return null
    const topic = await db.discoveryTopics.get(session.topicId)
    return topic ? { session, topic } : null
  }, [weekKey])

  if (!data) return null
  const { topic, session } = data

  const redraw = async () => {
    setBusy(true)
    try {
      const next = await redrawWeeklyTopic()
      if (next) toast.show({ tone: 'info', message: `Novo tema: ${next.title}` })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível sortear outro tema.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="tema-semana" className="relative overflow-hidden rounded-lg bg-surface py-6 pr-6 pl-7">
      <span aria-hidden className="spectrum-v absolute inset-y-0 left-0 w-1" />
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <h2 id="tema-semana" className="font-medium">
          Tema da semana
        </h2>
        <span>em {topic.category}</span>
        {session.status !== 'sugerido' && <Badge tone="luz">{STATUS_LABEL[session.status]}</Badge>}
      </div>
      <p className="mt-3 max-w-[30ch] font-display text-2xl leading-tight">{topic.title}</p>
      {!compact && topic.question && <p className="mt-3 max-w-prose font-display text-lg text-muted italic">{topic.question}</p>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Link to={`/discovery/tema/${topic.id}`} className="inline-flex h-11 items-center rounded-full bg-accent px-5 font-medium text-accent-ink hover:brightness-110">
          Abrir tema
        </Link>
        {!compact && (
          <Button variant="ghost" icon={<Shuffle />} onClick={() => void redraw()} loading={busy}>
            Sortear outro
          </Button>
        )}
      </div>
    </section>
  )
}

function Library() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState<'todos' | 'favoritos' | 'proprios'>('todos')
  const data = useLiveQuery(async () => {
    const [topics, sessions] = await Promise.all([db.discoveryTopics.toArray(), db.discoverySessions.toArray()])
    return { topics, sessions }
  }, [])

  const visible = useMemo(() => {
    if (!data) return []
    const q = normalize(query)
    return data.topics
      .filter((t) => (!category || t.category === category) && (filter !== 'favoritos' || t.favorite) && (filter !== 'proprios' || t.origin === 'propria'))
      .filter((t) => !q || normalize(`${t.title} ${t.category} ${t.context} ${t.question}`).includes(q))
      .sort((a, b) => a.category.localeCompare(b.category, 'pt-BR') || a.title.localeCompare(b.title, 'pt-BR'))
  }, [data, query, category, filter])

  if (!data) return null
  const categories = [...new Set([...DISCOVERY_CATEGORIES, ...data.topics.map((t) => t.category)])].sort((a, b) => a.localeCompare(b, 'pt-BR'))

  return (
    <div className="flex flex-col gap-4">
      <SearchInput label="Buscar na biblioteca" value={query} onChange={setQuery} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select aria-label="Área" value={category} onChange={(e) => setCategory(e.target.value)} className="sm:w-64">
          <option value="">Todas as áreas</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <FilterChips
          label="Filtro"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'todos', label: 'Todos' },
            { value: 'favoritos', label: 'Favoritos', count: data.topics.filter((t) => t.favorite).length },
            { value: 'proprios', label: 'Meus temas', count: data.topics.filter((t) => t.origin === 'propria').length },
          ]}
        />
      </div>
      <p className="text-sm text-muted">{visible.length === 1 ? '1 tema' : `${visible.length} temas`}</p>
      {visible.length === 0 ? (
        <p className="text-muted">Nenhum tema encontrado com esses filtros.</p>
      ) : (
        <RowList>
          {visible.map((t) => {
            const status = topicStatus(data.sessions, t.id)
            return (
              <li key={t.id}>
                <ListRow
                  to={`/discovery/tema/${t.id}`}
                  title={
                    <>
                      {t.favorite && <span className="mr-1.5 text-[#F2B84B]" aria-label="Favorito">★</span>}
                      {t.title}
                    </>
                  }
                  meta={t.origin === 'propria' ? `${t.category}, tema próprio` : t.category}
                  trailing={status && status !== 'sugerido' ? <Badge tone={status === 'concluido' ? 'ok' : 'luz'}>{STATUS_LABEL[status]}</Badge> : undefined}
                />
              </li>
            )
          })}
        </RowList>
      )}
    </div>
  )
}

function MyInvestigations() {
  const data = useLiveQuery(async () => {
    const [topics, sessions, notes] = await Promise.all([db.discoveryTopics.toArray(), db.discoverySessions.toArray(), db.discoveryNotes.toArray()])
    const byId = new Map(topics.map((t) => [t.id, t]))
    const ids = [...new Set(sessions.filter((s) => s.status !== 'sugerido').map((s) => s.topicId))]
    const items = ids
      .map((id) => ({ topic: byId.get(id)!, status: topicStatus(sessions, id)!, notes: notes.filter((n) => n.topicId === id).length }))
      .filter((i) => i.topic)
    return items
  }, [])
  if (!data) return null
  if (data.length === 0)
    return <EmptyState title="Nenhuma investigação ainda">Abra um tema e toque em "Iniciar investigação" ou "Salvar para depois". Seus temas em andamento, salvos e concluídos aparecem aqui.</EmptyState>

  const groups: { status: 'investigando' | 'salvo' | 'concluido'; label: string }[] = [
    { status: 'investigando', label: 'Em investigação' },
    { status: 'salvo', label: 'Salvos para depois' },
    { status: 'concluido', label: 'Concluídos' },
  ]
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => {
        const items = data.filter((i) => i.status === g.status)
        if (!items.length) return null
        return (
          <section key={g.status}>
            <h3 className="mb-1 text-sm font-medium text-muted">
              {g.label} ({items.length})
            </h3>
            <RowList>
              {items.map((i) => (
                <li key={i.topic.id}>
                  <ListRow to={`/discovery/tema/${i.topic.id}`} title={i.topic.title} meta={`${i.topic.category}${i.notes ? `, ${i.notes} ${i.notes === 1 ? 'anotação' : 'anotações'}` : ''}`} />
                </li>
              ))}
            </RowList>
          </section>
        )
      })}
    </div>
  )
}

function History() {
  const data = useLiveQuery(async () => {
    const [topics, sessions] = await Promise.all([db.discoveryTopics.toArray(), db.discoverySessions.toArray()])
    const byId = new Map(topics.map((t) => [t.id, t]))
    return sessions
      .filter((s) => s.weekKey)
      .sort((a, b) => b.weekKey!.localeCompare(a.weekKey!))
      .map((s) => ({ session: s, topic: byId.get(s.topicId) }))
      .filter((x) => x.topic)
  }, [])
  if (!data) return null
  return (
    <RowList>
      {data.map(({ session, topic }) => (
        <li key={session.id}>
          <ListRow
            to={`/discovery/tema/${topic!.id}`}
            title={topic!.title}
            meta={`${weekLabel(session.weekKey!)}, ${topic!.category}`}
            trailing={session.status !== 'sugerido' ? <Badge tone={session.status === 'concluido' ? 'ok' : 'luz'}>{STATUS_LABEL[session.status]}</Badge> : undefined}
          />
        </li>
      ))}
    </RowList>
  )
}

function weekLabel(weekKey: string) {
  const [year, w] = weekKey.split('-W')
  return weekKey === isoWeekKey(new Date()) ? 'Esta semana' : `Semana ${Number(w)} de ${year}`
}

function normalize(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}
