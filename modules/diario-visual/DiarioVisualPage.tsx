import { useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Mic, Pencil, Plus, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import type { MediaAsset, VisualEntry } from '@/types/entities'
import { PageHeader } from '@/components/layout/PageHeader'
import { BackLink, Badge, FilterChips, SearchInput } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { MediaAudio, MediaImage, useMedia } from '@/components/media/Media'
import { RelatedPanel } from '@/components/media/Links'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { deleteWithDependents } from '@/services/entities'
import { formatDay } from '@/utils/dates'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { EntryEditor } from './EntryEditor'

export function DiarioVisualPage() {
  return (
    <Routes>
      <Route index element={<DiarioHome />} />
      <Route path=":id" element={<EntryPage />} />
    </Routes>
  )
}

type View = 'galeria' | 'linha'

function DiarioHome() {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const creatingFromParams = params.get('novo') === '1'
  const topicId = params.get('tema') ?? undefined
  const [creating, setCreating] = useState(creatingFromParams)
  const [view, setView] = useState<View>('galeria')
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState('')

  const data = useLiveQuery(async () => {
    const entries = await db.visualEntries.orderBy('date').reverse().toArray()
    const covers = await db.mediaAssets.bulkGet(entries.map((e) => e.mediaIds[0]).filter(Boolean) as string[])
    const coverMap = new Map(covers.filter(Boolean).map((m) => [m!.id, m!]))
    return { entries, coverMap }
  }, [])

  const tags = useMemo(() => {
    const count = new Map<string, number>()
    for (const e of data?.entries ?? []) for (const t of e.tags) count.set(t, (count.get(t) ?? 0) + 1)
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [data])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data?.entries ?? []).filter((e) => (!tag || e.tags.includes(tag)) && (!q || `${e.title} ${e.text ?? ''} ${e.category ?? ''} ${e.tags.join(' ')}`.toLowerCase().includes(q)))
  }, [data, query, tag])

  const closeEditor = () => {
    setCreating(false)
    if (creatingFromParams) setParams({}, { replace: true })
  }

  return (
    <>
      <PageHeader
        title="Diário Visual"
        description="Observações do dia a dia em foto, áudio e texto."
        action={
          <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Novo registro
          </Button>
        }
      />
      {data && data.entries.length === 0 ? (
        <EmptyState title="Nenhum registro ainda" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Fazer o primeiro registro</Button>}>
          Registre algo que chamou sua atenção hoje: uma cor, um letreiro, um gesto, um som. Fotografe, grave um áudio ou escreva, e anote por que aquilo importa.
        </EmptyState>
      ) : (
        data && (
          <div className="flex flex-col gap-4">
            <SearchInput label="Buscar registros" value={query} onChange={setQuery} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterChips
                label="Visualização"
                value={view}
                onChange={setView}
                options={[
                  { value: 'galeria', label: 'Galeria' },
                  { value: 'linha', label: 'Linha do tempo' },
                ]}
              />
            </div>
            {tags.length > 0 && (
              <FilterChips
                label="Filtrar por tag"
                value={tag}
                onChange={setTag}
                options={[{ value: '', label: 'Todas as tags' }, ...tags.map(([t, n]) => ({ value: t, label: `#${t}`, count: n }))]}
              />
            )}
            {visible.length === 0 && <p className="text-muted">Nenhum registro com esses filtros.</p>}
            {view === 'galeria' ? <Gallery entries={visible} covers={data.coverMap} /> : <Timeline entries={visible} covers={data.coverMap} />}
          </div>
        )
      )}
      <EntryEditor open={creating} onClose={closeEditor} topicId={topicId} onSaved={(id) => topicId && navigate(`/diario/${id}`)} />
    </>
  )
}

function Gallery({ entries, covers }: { entries: VisualEntry[]; covers: Map<string, MediaAsset> }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {entries.map((e) => {
        const cover = e.mediaIds[0] ? covers.get(e.mediaIds[0]) : undefined
        return (
          <li key={e.id}>
            <Link to={`/diario/${e.id}`} className="group block">
              {cover?.kind === 'imagem' ? (
                <MediaImage asset={cover} alt="" className="aspect-[4/5] w-full rounded-md transition-opacity group-hover:opacity-90" />
              ) : (
                <div className="flex aspect-[4/5] w-full flex-col justify-end rounded-md bg-surface p-3">
                  {cover?.kind === 'audio' && <Mic className="mb-auto size-5 text-muted" aria-label="Áudio" />}
                  <p className="line-clamp-5 font-display text-[0.9375rem] leading-snug text-muted">{e.text || 'Sem texto'}</p>
                </div>
              )}
              <p className="mt-2 truncate text-sm font-medium">{e.title}</p>
              <p className="text-xs text-muted">{formatDay(e.date)}</p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Timeline({ entries, covers }: { entries: VisualEntry[]; covers: Map<string, MediaAsset> }) {
  const groups = new Map<string, VisualEntry[]>()
  for (const e of entries) {
    const key = e.date.slice(0, 7)
    groups.set(key, [...(groups.get(key) ?? []), e])
  }
  return (
    <div className="flex flex-col gap-6">
      {[...groups.entries()].map(([month, items]) => {
        const [y, m] = month.split('-').map(Number)
        const label = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(y!, m! - 1, 1))
        return (
          <section key={month}>
            <h3 className="mb-2 text-sm font-medium text-muted first-letter:uppercase">{label}</h3>
            <ol className="relative flex flex-col gap-4 border-l border-line pl-5">
              {items.map((e) => {
                const cover = e.mediaIds[0] ? covers.get(e.mediaIds[0]) : undefined
                return (
                  <li key={e.id} className="relative">
                    <span aria-hidden className="absolute top-2 -left-[1.4rem] size-2 rounded-full bg-accent" />
                    <Link to={`/diario/${e.id}`} className="flex gap-3">
                      {cover?.kind === 'imagem' && <MediaImage asset={cover} className="size-16 shrink-0 rounded-md" />}
                      <span className="min-w-0">
                        <span className="block text-xs text-muted">{formatDay(e.date)}</span>
                        <span className="block font-medium">{e.title}</span>
                        {e.text && <span className="line-clamp-2 block text-sm text-muted">{e.text}</span>}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}

function EntryPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const [editing, setEditing] = useState(false)
  const entry = useLiveQuery(async () => (await db.visualEntries.get(id)) ?? null, [id])
  const media = useMedia(entry?.mediaIds)

  if (entry === undefined) return null
  if (entry === null) return <NotFoundPage />
  const images = media?.filter((m) => m.kind === 'imagem') ?? []
  const audios = media?.filter((m) => m.kind === 'audio') ?? []

  return (
    <article>
      <BackLink to="/diario" label="Diário Visual" />
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        {formatDay(entry.date)}
        {entry.category && <Badge>{entry.category}</Badge>}
      </p>
      <h1 className="mt-2 font-display text-2xl font-normal lg:text-3xl">{entry.title}</h1>
      {images.length > 0 && (
        <div className="-mx-5 mt-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:px-0">
          {images.map((m) => (
            <MediaImage key={m.id} asset={m} alt={entry.title} className="aspect-[4/5] w-[85%] shrink-0 snap-center rounded-md object-cover sm:w-full" />
          ))}
        </div>
      )}
      {audios.length > 0 && (
        <div className="mt-5 flex flex-col gap-2">
          {audios.map((a) => (
            <MediaAudio key={a.id} asset={a} />
          ))}
        </div>
      )}
      {entry.text && <p className="prose-serif mt-6 whitespace-pre-line">{entry.text}</p>}
      {entry.tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {entry.tags.map((t) => (
            <li key={t} className="rounded-full bg-raised px-3 py-1 text-sm text-muted">
              #{t}
            </li>
          ))}
        </ul>
      )}
      <RelatedPanel type="visualEntry" id={entry.id} allow={['discoveryTopic', 'studyTopic', 'reference', 'portfolioProject', 'creativeExercise']} />
      <div className="mt-2 flex gap-2 border-t border-line pt-5">
        <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
          Editar
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Trash2 />}
          className="text-danger"
          onClick={async () => {
            const ok = await remove({
              title: 'Excluir registro?',
              message: 'O registro, suas fotos e áudios serão excluídos deste aparelho.',
              run: () => deleteWithDependents('visualEntry', 'visualEntries', entry.id, async () => void (await db.mediaAssets.bulkDelete(entry.mediaIds))),
            })
            if (ok) navigate('/diario')
          }}
        >
          Excluir
        </Button>
      </div>
      <EntryEditor open={editing} onClose={() => setEditing(false)} entry={entry} />
    </article>
  )
}
