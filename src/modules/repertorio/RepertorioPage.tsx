import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, FolderPlus, Pencil, Plus, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Collection, MediaAsset, Reference } from '@/types/entities'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { BackLink, Badge, FavoriteButton, FilterChips, ListRow, RowList, SearchInput, Tabs, TextBlock, useTab } from '@/components/ui/Collection'
import { Select } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import type { FieldDef } from '@/components/form/fields'
import { FileChip, MediaField, MediaImage, useDraftMedia, useMedia } from '@/components/media/Media'
import { RelatedPanel } from '@/components/media/Links'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { useOnline } from '@/hooks/useOnline'
import { deleteWithDependents } from '@/services/entities'
import { formatDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { NotFoundPage } from '@/app/router/NotFoundPage'

export const REFERENCE_CATEGORIES = [
  'Livro',
  'Artigo',
  'Vídeo',
  'Aula ou curso',
  'Podcast',
  'Filme',
  'Série',
  'Documentário',
  'Fotografia',
  'Obra de arte',
  'Música',
  'Design',
  'Arquitetura',
  'Campanha publicitária',
  'Marca',
  'Identidade visual',
  'Conceito',
  'Ideia',
  'Estudo de caso',
  'Pessoa ou instituição',
  'Site ou ferramenta',
  'Outro',
]

const referenceFields: FieldDef[] = [
  { name: 'title', label: 'Título', type: 'text', required: true },
  { name: 'category', label: 'Categoria', type: 'select', required: true, options: REFERENCE_CATEGORIES.map((c) => ({ value: c, label: c })) },
  { name: 'author', label: 'Autor ou responsável', type: 'text', half: true },
  { name: 'brand', label: 'Marca ou instituição', type: 'text', half: true },
  { name: 'url', label: 'Link externo', type: 'url', hint: 'Abrir o link exige internet. O resto da referência fica salvo no aparelho.' },
  { name: 'description', label: 'Descrição', type: 'textarea', rows: 3 },
  { name: 'highlight', label: 'O que chamou atenção', type: 'textarea', rows: 3 },
  { name: 'learning', label: 'O que pode ser aprendido', type: 'textarea', rows: 3 },
  { name: 'notes', label: 'Anotações pessoais', type: 'textarea', rows: 3 },
  { name: 'tags', label: 'Tags', type: 'tags' },
]

const collectionFields: FieldDef[] = [
  { name: 'name', label: 'Nome da coleção', type: 'text', required: true, placeholder: 'Leituras para as férias' },
  { name: 'description', label: 'Descrição', type: 'textarea', rows: 2 },
]

export function RepertorioPage() {
  return (
    <Routes>
      <Route index element={<RepertorioHome />} />
      <Route path="colecao/:id" element={<CollectionPage />} />
      <Route path=":id" element={<ReferencePage />} />
    </Routes>
  )
}

const TABS = [
  { value: 'referencias', label: 'Referências' },
  { value: 'colecoes', label: 'Coleções' },
] as const

function RepertorioHome() {
  const [tab, setTab] = useTab(
    TABS.map((t) => t.value),
    'referencias',
  )
  const [params, setParams] = useSearchParams()
  const [creating, setCreatingState] = useState(params.get('novo') === '1')
  const setCreating = (v: boolean) => {
    setCreatingState(v)
    if (!v && params.get('novo')) setParams({}, { replace: true })
  }
  const navigate = useNavigate()
  return (
    <>
      <PageHeader
        title="Repertório"
        description="Sua biblioteca de referências: livros, artigos, vídeos, filmes, obras, exemplos e ideias."
        action={
          <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Nova referência
          </Button>
        }
      />
      <Tabs label="Seções do Repertório" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === 'referencias' ? <ReferenceList onCreate={() => setCreating(true)} /> : <Collections />}
      <ReferenceEditor open={creating} onClose={() => setCreating(false)} onSaved={(id) => navigate(`/repertorio/${id}`)} />
    </>
  )
}

function ReferenceList({ onCreate }: { onCreate: () => void }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [filter, setFilter] = useState<'todas' | 'favoritas'>('todas')
  const [tag, setTag] = useState('')
  const [order, setOrder] = useState<'recentes' | 'antigas' | 'titulo'>('recentes')

  const data = useLiveQuery(async () => {
    const refs = await db.references.toArray()
    const covers = await db.mediaAssets.bulkGet(refs.map((r) => r.mediaIds.find(Boolean)).filter(Boolean) as string[])
    return { refs, covers: new Map(covers.filter((c): c is MediaAsset => Boolean(c) && c!.kind === 'imagem').map((c) => [c.id, c])) }
  }, [])

  const tags = useMemo(() => {
    const count = new Map<string, number>()
    for (const r of data?.refs ?? []) for (const t of r.tags) count.set(t, (count.get(t) ?? 0) + 1)
    return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [data])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = (data?.refs ?? []).filter(
      (r) =>
        (!category || r.category === category) &&
        (filter !== 'favoritas' || r.favorite) &&
        (!tag || r.tags.includes(tag)) &&
        (!q || `${r.title} ${r.author ?? ''} ${r.brand ?? ''} ${r.description ?? ''} ${r.notes ?? ''} ${r.tags.join(' ')}`.toLowerCase().includes(q)),
    )
    return list.sort((a, b) => (order === 'titulo' ? a.title.localeCompare(b.title, 'pt-BR') : order === 'antigas' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)))
  }, [data, query, category, filter, tag, order])

  if (!data) return null
  if (data.refs.length === 0)
    return (
      <EmptyState title="Nenhuma referência ainda" action={<Button icon={<Plus />} onClick={onCreate}>Adicionar referência</Button>}>
        Guarde aqui livros, artigos, vídeos, filmes, obras, exemplos e ideias que ampliam seu repertório. Anote o que chamou atenção e o que dá para aprender com cada uma.
      </EmptyState>
    )

  return (
    <div className="flex flex-col gap-4">
      <SearchInput label="Buscar referências" value={query} onChange={setQuery} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Select aria-label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Todas as categorias</option>
          {REFERENCE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select aria-label="Ordem" value={order} onChange={(e) => setOrder(e.target.value as typeof order)}>
          <option value="recentes">Adicionadas recentemente</option>
          <option value="antigas">Adicionadas há mais tempo</option>
          <option value="titulo">Título (A a Z)</option>
        </Select>
      </div>
      <FilterChips
        label="Filtro"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'todas', label: 'Todas' },
          { value: 'favoritas', label: 'Favoritas', count: data.refs.filter((r) => r.favorite).length },
        ]}
      />
      {tags.length > 0 && <FilterChips label="Tag" value={tag} onChange={setTag} options={[{ value: '', label: 'Todas as tags' }, ...tags.map(([t, n]) => ({ value: t, label: `#${t}`, count: n }))]} />}
      <p className="text-sm text-muted">{visible.length === 1 ? '1 referência' : `${visible.length} referências`}</p>
      <RowList>
        {visible.map((r) => {
          const cover = r.mediaIds.map((id) => data.covers.get(id)).find(Boolean)
          return (
            <li key={r.id}>
              <ListRow
                to={`/repertorio/${r.id}`}
                leading={cover ? <MediaImage asset={cover} className="size-14 rounded-md" /> : <span className="grid size-14 place-items-center rounded-md bg-surface font-display text-xl text-muted">{r.title.charAt(0).toUpperCase()}</span>}
                title={
                  <>
                    {r.favorite && <span className="mr-1.5 text-[#F2B84B]" aria-label="Favorita">★</span>}
                    {r.title}
                  </>
                }
                meta={[r.category, r.author || r.brand, `adicionada ${formatDay(r.createdAt.slice(0, 10))}`].filter(Boolean).join(', ')}
              />
            </li>
          )
        })}
      </RowList>
    </div>
  )
}

export function ReferenceEditor({ open, onClose, reference, onSaved }: { open: boolean; onClose: () => void; reference?: Reference; onSaved?: (id: string) => void }) {
  const media = useDraftMedia(reference?.mediaIds ?? [])
  useEffect(() => {
    if (open) media.reset(reference?.mediaIds ?? [])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, reference?.id])

  return (
    <EntityFormSheet
      open={open}
      onClose={async () => {
        const kept = await media.discard()
        if (reference && kept.length !== reference.mediaIds.length) await repositories.references.update(reference.id, { mediaIds: kept })
        onClose()
      }}
      title={reference ? 'Editar referência' : 'Nova referência'}
      fields={referenceFields}
      record={reference ?? { category: 'Livro', tags: [] }}
      submitLabel={reference ? 'Salvar' : 'Adicionar'}
      successMessage={reference ? 'Referência salva.' : 'Referência adicionada.'}
      onSubmit={async (d) => {
        const payload = { ...(d as Omit<Reference, 'id' | 'createdAt' | 'updatedAt' | 'mediaIds'>), tags: (d.tags as string[]) ?? [], mediaIds: media.ids }
        let id = reference?.id
        if (id) await repositories.references.update(id, payload)
        else id = (await repositories.references.create(payload)).id
        await media.commit({ type: 'reference', id })
        if (!reference) onSaved?.(id)
      }}
      extra={<MediaField label="Imagem e anexos" value={media.ids} onChange={media.setIds} allow={{ camera: true, gallery: true, files: true }} />}
    />
  )
}

function ReferencePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const online = useOnline()
  const [editing, setEditing] = useState(false)
  const data = useLiveQuery(async () => {
    const reference = await db.references.get(id)
    if (!reference) return { reference: null }
    const collections = await db.collections.orderBy('name').toArray()
    return { reference, collections }
  }, [id])
  const media = useMedia(data?.reference?.mediaIds)

  if (!data) return null
  if (!data.reference) return <NotFoundPage />
  const { reference: r, collections = [] } = data
  const images = media?.filter((m) => m.kind === 'imagem') ?? []
  const files = media?.filter((m) => m.kind !== 'imagem') ?? []

  const toggleCollection = async (c: Collection) => {
    const has = c.referenceIds.includes(r.id)
    await repositories.collections.update(c.id, { referenceIds: has ? c.referenceIds.filter((x) => x !== r.id) : [...c.referenceIds, r.id] })
  }

  return (
    <article>
      <BackLink to="/repertorio" label="Repertório" />
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <Badge>{r.category}</Badge>
            adicionada {formatDay(r.createdAt.slice(0, 10))}
          </p>
          <h1 className="mt-2 font-display text-2xl font-normal lg:text-3xl">{r.title}</h1>
          {(r.author || r.brand) && <p className="mt-1 text-muted">{[r.author, r.brand].filter(Boolean).join(', ')}</p>}
        </div>
        <FavoriteButton active={Boolean(r.favorite)} label={r.favorite ? 'Remover das favoritas' : 'Favoritar'} onToggle={() => void repositories.references.update(r.id, { favorite: !r.favorite })} />
      </div>
      {images.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {images.map((m) => (
            <MediaImage key={m.id} asset={m} alt={r.title} className="w-full rounded-md object-contain" />
          ))}
        </div>
      )}
      {r.url && (
        <a href={r.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-accent underline-offset-4 hover:underline">
          <ExternalLink className="size-4" />
          Abrir link {!online && '(sem internet agora)'}
        </a>
      )}
      <div className="mt-4 max-w-[68ch]">
        <TextBlock label="Descrição">{r.description}</TextBlock>
        <TextBlock label="O que chamou atenção">{r.highlight}</TextBlock>
        <TextBlock label="O que pode ser aprendido">{r.learning}</TextBlock>
        <TextBlock label="Anotações pessoais">{r.notes}</TextBlock>
      </div>
      {files.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {files.map((f) => (
            <FileChip key={f.id} asset={f} />
          ))}
        </div>
      )}
      {r.tags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {r.tags.map((t) => (
            <li key={t} className="rounded-full bg-raised px-3 py-1 text-sm text-muted">
              #{t}
            </li>
          ))}
        </ul>
      )}
      <Section title="Coleções">
        {collections.length === 0 ? (
          <p className="text-sm text-muted">Crie coleções na aba Coleções do Repertório para agrupar referências.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {collections.map((c) => {
              const has = c.referenceIds.includes(r.id)
              return (
                <li key={c.id}>
                  <button
                    aria-pressed={has}
                    onClick={() => void toggleCollection(c)}
                    className={cx('h-9 rounded-full border px-3.5 text-sm', has ? 'border-transparent bg-ink text-bg' : 'border-line text-muted hover:text-ink')}
                  >
                    {has ? '✓ ' : '+ '}
                    {c.name}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Section>
      <RelatedPanel type="reference" id={r.id} allow={['studyTopic', 'discoveryTopic', 'portfolioProject', 'creativeExercise', 'visualEntry']} />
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
              title: 'Excluir referência?',
              message: 'A referência, a imagem e os anexos dela serão excluídos deste aparelho.',
              run: () =>
                deleteWithDependents('reference', 'references', r.id, async () => {
                  await db.mediaAssets.bulkDelete(r.mediaIds)
                  const cols = await db.collections.toArray()
                  for (const c of cols.filter((c) => c.referenceIds.includes(r.id))) await db.collections.update(c.id, { referenceIds: c.referenceIds.filter((x) => x !== r.id) })
                }),
            })
            if (ok) navigate('/repertorio')
          }}
        >
          Excluir
        </Button>
      </div>
      <ReferenceEditor open={editing} onClose={() => setEditing(false)} reference={r} />
    </article>
  )
}

function Collections() {
  const [creating, setCreating] = useState(false)
  const cols = useLiveQuery(() => db.collections.orderBy('name').toArray(), [])
  if (!cols) return null
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button size="sm" variant="secondary" icon={<FolderPlus />} onClick={() => setCreating(true)}>
          Nova coleção
        </Button>
      </div>
      {cols.length === 0 ? (
        <EmptyState title="Nenhuma coleção">Coleções agrupam referências por assunto, projeto ou estilo, por exemplo: "física para ler nas férias" ou "tipografia brasileira".</EmptyState>
      ) : (
        <RowList>
          {cols.map((c) => (
            <li key={c.id}>
              <ListRow to={`/repertorio/colecao/${c.id}`} title={c.name} meta={c.description} trailing={`${c.referenceIds.length}`} />
            </li>
          ))}
        </RowList>
      )}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Nova coleção"
        fields={collectionFields}
        submitLabel="Criar"
        successMessage="Coleção criada."
        onSubmit={async (d) => {
          await repositories.collections.create({ ...(d as { name: string; description?: string }), referenceIds: [] })
        }}
      />
    </div>
  )
}

function CollectionPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const [editing, setEditing] = useState(false)
  const data = useLiveQuery(async () => {
    const col = await db.collections.get(id)
    if (!col) return { col: null }
    const refs = (await db.references.bulkGet(col.referenceIds)).filter(Boolean) as Reference[]
    return { col, refs }
  }, [id])
  if (!data) return null
  if (!data.col) return <NotFoundPage />
  const { col, refs = [] } = data
  return (
    <>
      <BackLink to="/repertorio?aba=colecoes" label="Coleções" />
      <PageHeader
        title={col.name}
        description={col.description}
        action={
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar
          </Button>
        }
      />
      {refs.length === 0 ? (
        <p className="text-muted">Coleção vazia. Abra uma referência e toque no nome desta coleção para adicioná-la.</p>
      ) : (
        <RowList>
          {refs.map((r) => (
            <li key={r.id}>
              <ListRow to={`/repertorio/${r.id}`} title={r.title} meta={r.category} />
            </li>
          ))}
        </RowList>
      )}
      <p className="mt-6">
        <Link to="/repertorio" className="text-sm text-accent hover:underline">
          Ver todas as referências
        </Link>
      </p>
      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar coleção"
        fields={collectionFields}
        record={col}
        onSubmit={async (d) => {
          await repositories.collections.update(col.id, d)
        }}
        secondaryAction={
          <Button
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              if (await remove({ title: 'Excluir coleção?', message: 'Só a coleção é excluída. As referências continuam no Repertório.', run: () => repositories.collections.remove(col.id) }))
                navigate('/repertorio?aba=colecoes')
            }}
          >
            Excluir
          </Button>
        }
      />
    </>
  )
}
