import { useState } from 'react'
import { Link, Route, Routes, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, Plus, Presentation, Star } from 'lucide-react'
import { db } from '@/database/db'
import type { MediaAsset, PortfolioProject, ProjectNature } from '@/types/entities'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, FilterChips, Tabs, useTab } from '@/components/ui/Collection'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { MediaImage } from '@/components/media/Media'
import { createProjectDraft, NATURE_LABEL } from '@/services/portfolio'
import { guard } from '@/database/errors'
import { nowIso } from '@/utils/ids'
import { cx } from '@/utils/cx'
import { ProjectPage } from './ProjectPage'
import { SuggestionsTab } from './SuggestionsTab'
import { PresentationPage } from './PresentationPage'
import { projectFields, STATUS_LABEL } from './fields'

export function PortfolioPage() {
  return (
    <Routes>
      <Route index element={<PortfolioHome />} />
      <Route path="apresentacao" element={<PresentationPage />} />
      <Route path=":id" element={<ProjectPage />} />
    </Routes>
  )
}

const TABS = [
  { value: 'projetos', label: 'Projetos' },
  { value: 'sugestoes', label: 'Sugestões' },
] as const

function PortfolioHome() {
  const [tab, setTab] = useTab(
    TABS.map((t) => t.value),
    'projetos',
  )
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  return (
    <>
      <PageHeader
        title="Portfólio Vivo"
        description="Projetos organizados a partir do que você estudou e criou. Nada é publicado sem a sua revisão."
        action={
          <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Novo projeto
          </Button>
        }
      />
      <Tabs label="Seções do Portfólio" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === 'projetos' ? <ProjectsTab onCreate={() => setCreating(true)} /> : <SuggestionsTab />}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo projeto"
        description="Escolha a classificação com cuidado: ela fica visível em todo o portfólio."
        fields={projectFields}
        record={{ nature: '', status: 'rascunho' }}
        submitLabel="Criar projeto"
        successMessage="Projeto criado."
        onSubmit={async (d) => {
          const data = definedOnly(d) as Partial<PortfolioProject>
          const id = await createProjectDraft({ name: data.name!, nature: data.nature!, category: data.category, createdFrom: 'manual', sections: {} })
          await db.portfolioProjects.update(id, { ...data, updatedAt: nowIso() })
          navigate(`/portfolio/${id}`)
        }}
      />
    </>
  )
}

function ProjectsTab({ onCreate }: { onCreate: () => void }) {
  const [nature, setNature] = useState<'todas' | ProjectNature>('todas')
  const [reordering, setReordering] = useState(false)
  const data = useLiveQuery(async () => {
    const projects = await db.portfolioProjects.orderBy('order').toArray()
    const covers = await db.mediaAssets.bulkGet(projects.map((p) => p.coverMediaId).filter(Boolean) as string[])
    return { projects, covers: new Map(covers.filter((c): c is MediaAsset => Boolean(c)).map((c) => [c.id, c])) }
  }, [])
  if (!data) return null
  if (data.projects.length === 0)
    return (
      <EmptyState
        title="Nenhum projeto ainda"
        action={
          <div className="flex flex-wrap gap-2">
            <Button icon={<Plus />} onClick={onCreate}>
              Criar do zero
            </Button>
            <Link to="/portfolio?aba=sugestoes" className="inline-flex h-11 items-center rounded-full bg-raised px-5 font-medium hover:bg-line">
              Ver sugestões
            </Link>
          </div>
        }
      >
        Crie projetos do zero ou a partir de sugestões montadas com seus exercícios, observações e referências. Cada projeto tem uma classificação visível, como acadêmico, autoral ou exercício criativo.
      </EmptyState>
    )

  const visible = data.projects.filter((p) => nature === 'todas' || p.nature === nature)

  const move = async (project: PortfolioProject, dir: -1 | 1) => {
    const list = data.projects
    const i = list.findIndex((p) => p.id === project.id)
    const other = list[i + dir]
    if (!other) return
    await guard('salvar', () =>
      db.transaction('rw', db.portfolioProjects, async () => {
        await db.portfolioProjects.update(project.id, { order: other.order })
        await db.portfolioProjects.update(other.id, { order: project.order })
      }),
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/portfolio/apresentacao" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-raised px-4 text-sm font-medium hover:bg-line">
          <Presentation className="size-4" /> Apresentação e PDF
        </Link>
        <Button variant="ghost" size="sm" onClick={() => setReordering((v) => !v)} aria-pressed={reordering}>
          {reordering ? 'Concluir ordem' : 'Organizar ordem'}
        </Button>
      </div>
      <FilterChips
        label="Classificação"
        value={nature}
        onChange={setNature}
        options={[{ value: 'todas', label: 'Todas' }, ...(Object.keys(NATURE_LABEL) as ProjectNature[]).filter((n) => data.projects.some((p) => p.nature === n)).map((n) => ({ value: n, label: NATURE_LABEL[n] }))]}
      />
      <ul className={cx(reordering ? 'flex flex-col gap-2' : 'grid grid-cols-1 gap-4 sm:grid-cols-2')}>
        {(reordering ? data.projects : visible).map((p, i) => {
          const cover = p.coverMediaId ? data.covers.get(p.coverMediaId) : undefined
          if (reordering)
            return (
              <li key={p.id} className="flex items-center gap-2 rounded-md bg-surface py-1 pr-1 pl-4">
                <span className="w-6 text-sm text-muted tabular-nums">{i + 1}</span>
                <span className="flex-1 truncate">{p.name}</span>
                <IconButton label={`Subir ${p.name}`} onClick={() => void move(p, -1)} disabled={i === 0}>
                  <ArrowUp />
                </IconButton>
                <IconButton label={`Descer ${p.name}`} onClick={() => void move(p, 1)} disabled={i === data.projects.length - 1}>
                  <ArrowDown />
                </IconButton>
              </li>
            )
          return (
            <li key={p.id}>
              <Link to={`/portfolio/${p.id}`} className="group block">
                {cover ? (
                  <MediaImage asset={cover} className="aspect-[16/10] w-full rounded-lg transition-opacity group-hover:opacity-90" />
                ) : (
                  <div className="flex aspect-[16/10] w-full items-end rounded-lg bg-surface p-4">
                    <span className="font-display text-xl leading-tight text-muted">{p.name}</span>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge tone="luz">{NATURE_LABEL[p.nature]}</Badge>
                  {p.status !== 'concluido' && <Badge>{STATUS_LABEL[p.status]}</Badge>}
                  {p.featured && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#F2B84B]">
                      <Star className="size-3.5" fill="currentColor" /> Destaque
                    </span>
                  )}
                </div>
                <p className="mt-1.5 font-medium">{p.name}</p>
                {p.category && <p className="text-sm text-muted">{p.category}</p>}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
