import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ImageIcon, Pencil, Plus, Star, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { PortfolioProject, ProjectSection, ProjectSectionKey } from '@/types/entities'
import { BackLink, Badge } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly, type FieldDef } from '@/components/form/fields'
import { FileChip, MediaField, MediaImage, useMedia } from '@/components/media/Media'
import { RelatedPanel } from '@/components/media/Links'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { useToast } from '@/components/feedback/ToastProvider'
import { assignMediaOwner } from '@/services/media'
import { deleteWithDependents } from '@/services/entities'
import { NATURE_LABEL, SECTION_LABEL, SECTION_ORDER } from '@/services/portfolio'
import { formatDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { projectFields, STATUS_LABEL } from './fields'

export const EVIDENCE_LABEL = { real: 'Resultado comprovado', esperado: 'Resultado esperado', hipotese: 'Hipótese' } as const

const SECTION_HINTS: Partial<Record<ProjectSectionKey, string>> = {
  resultados: 'Descreva só resultados que você pode comprovar. Se forem previsões, marque como esperado ou hipótese.',
  publico: 'Quem o projeto pretende alcançar.',
  conceito: 'A ideia central em poucas frases.',
}

export function ProjectPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const toast = useToast()
  const [editingMeta, setEditingMeta] = useState(false)
  const [editingSection, setEditingSection] = useState<{ key: ProjectSectionKey; section?: ProjectSection } | null>(null)

  const data = useLiveQuery(async () => {
    const project = await db.portfolioProjects.get(id)
    if (!project) return { project: null }
    const sections = await db.projectSections.where('projectId').equals(id).toArray()
    return { project, sections }
  }, [id])
  const media = useMedia(data?.project?.mediaIds)

  if (!data) return null
  if (!data.project) return <NotFoundPage />
  const { project: p, sections = [] } = data
  const byKey = new Map(sections.map((s) => [s.key, s]))
  const images = media?.filter((m) => m.kind === 'imagem') ?? []
  const files = media?.filter((m) => m.kind !== 'imagem') ?? []
  const filled = SECTION_ORDER.filter((k) => byKey.get(k)?.text)
  const empty = SECTION_ORDER.filter((k) => !byKey.get(k)?.text)

  const setMedia = async (ids: string[]) => {
    const cover = p.coverMediaId && ids.includes(p.coverMediaId) ? p.coverMediaId : undefined
    await repositories.portfolioProjects.update(p.id, { mediaIds: ids, coverMediaId: cover })
    await assignMediaOwner(ids, { type: 'portfolioProject', id: p.id })
  }

  const sectionFields: FieldDef[] = editingSection
    ? [
        { name: 'text', label: SECTION_LABEL[editingSection.key], type: 'textarea', rows: 8, hint: SECTION_HINTS[editingSection.key] },
        ...(editingSection.key === 'resultados'
          ? [
              {
                name: 'evidence',
                label: 'Natureza do resultado',
                type: 'select' as const,
                required: true,
                options: [
                  { value: '', label: 'Escolha' },
                  { value: 'real', label: 'Comprovado (aconteceu e posso mostrar)' },
                  { value: 'esperado', label: 'Esperado (previsão do projeto)' },
                  { value: 'hipotese', label: 'Hipótese (ainda não testado)' },
                ],
              },
            ]
          : []),
      ]
    : []

  return (
    <article>
      <BackLink to="/portfolio" label="Portfólio" />
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="luz">{NATURE_LABEL[p.nature]}</Badge>
        <Badge>{STATUS_LABEL[p.status]}</Badge>
        {p.createdFrom === 'sugestao-aprovada' && <Badge>Criado a partir de sugestão</Badge>}
      </div>
      <div className="mt-3 flex items-start gap-2">
        <h1 className="min-w-0 flex-1 font-display text-2xl font-normal lg:text-3xl">{p.name}</h1>
        <button
          aria-pressed={Boolean(p.featured)}
          aria-label={p.featured ? 'Tirar do destaque' : 'Colocar em destaque'}
          title={p.featured ? 'Tirar do destaque' : 'Colocar em destaque'}
          onClick={() => void repositories.portfolioProjects.update(p.id, { featured: !p.featured })}
          className={cx('inline-flex size-11 items-center justify-center rounded-full hover:bg-raised', p.featured ? 'text-[#F2B84B]' : 'text-muted')}
        >
          <Star className="size-5" fill={p.featured ? 'currentColor' : 'none'} />
        </button>
      </div>
      <p className="mt-1 text-muted">{[p.category, p.projectType, p.date && formatDay(p.date)].filter(Boolean).join(', ')}</p>
      <div className="mt-4">
        <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditingMeta(true)}>
          Editar dados do projeto
        </Button>
      </div>

      {images.length > 0 && (
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {images.map((m) => (
            <div key={m.id} className="relative">
              <MediaImage asset={m} alt={p.name} className={cx('aspect-[4/3] w-full rounded-md', p.coverMediaId === m.id && 'ring-2 ring-accent')} />
              {p.coverMediaId === m.id ? (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">Capa</span>
              ) : (
                <button
                  onClick={() => void repositories.portfolioProjects.update(p.id, { coverMediaId: m.id }).then(() => toast.show({ message: 'Capa definida.' }))}
                  className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white"
                >
                  <ImageIcon className="size-3" /> Usar como capa
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="mt-3 flex flex-col gap-2">
          {files.map((f) => (
            <FileChip key={f.id} asset={f} />
          ))}
        </div>
      )}
      <div className="mt-4">
        <MediaField label="Imagens e anexos" value={p.mediaIds ?? []} onChange={(ids) => void setMedia(ids)} allow={{ camera: true, gallery: true, files: true }} />
      </div>

      <div className="mt-8 flex max-w-[68ch] flex-col">
        {filled.map((key) => {
          const s = byKey.get(key)!
          return (
            <section key={key} className="border-t border-line py-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-muted">{SECTION_LABEL[key]}</h2>
                <button className="rounded-full p-2 text-muted hover:text-ink" aria-label={`Editar ${SECTION_LABEL[key]}`} onClick={() => setEditingSection({ key, section: s })}>
                  <Pencil className="size-4" />
                </button>
              </div>
              {key === 'resultados' && s.evidence && (
                <p className="mt-1">
                  <Badge tone={s.evidence === 'real' ? 'ok' : 'alerta'}>{EVIDENCE_LABEL[s.evidence]}</Badge>
                </p>
              )}
              <p className="mt-2 whitespace-pre-line">{s.text}</p>
            </section>
          )
        })}
      </div>

      {empty.length > 0 && (
        <section className="mt-2 border-t border-line pt-5">
          <h2 className="text-sm font-semibold text-muted">{filled.length ? 'Seções ainda vazias' : 'Monte o projeto por seções'}</h2>
          <p className="mt-1 text-sm text-muted">Preencha só o que fizer sentido. Seções vazias não aparecem na apresentação.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {empty.map((key) => (
              <button key={key} onClick={() => setEditingSection({ key, section: byKey.get(key) })} className="inline-flex h-9 items-center gap-1 rounded-full border border-dashed border-line px-3 text-sm text-muted hover:text-ink">
                <Plus className="size-3.5" />
                {SECTION_LABEL[key]}
              </button>
            ))}
          </div>
        </section>
      )}

      <RelatedPanel type="portfolioProject" id={p.id} allow={['studyTopic', 'reference', 'creativeExercise', 'discoveryTopic', 'visualEntry', 'skill']} />

      <div className="mt-2 flex gap-2 border-t border-line pt-5">
        <Button
          variant="ghost"
          size="sm"
          icon={<Trash2 />}
          className="text-danger"
          onClick={async () => {
            const ok = await remove({
              title: 'Excluir projeto?',
              message: 'O projeto, suas seções e imagens serão excluídos. Exercícios, referências e registros ligados a ele continuam salvos.',
              run: () =>
                deleteWithDependents('portfolioProject', 'portfolioProjects', p.id, async () => {
                  await db.mediaAssets.bulkDelete(p.mediaIds ?? [])
                  await db.projectSections.where('projectId').equals(p.id).delete()
                }),
            })
            if (ok) navigate('/portfolio')
          }}
        >
          Excluir projeto
        </Button>
      </div>

      <EntityFormSheet
        open={editingMeta}
        onClose={() => setEditingMeta(false)}
        title="Dados do projeto"
        fields={projectFields}
        record={p}
        onSubmit={async (d) => {
          await repositories.portfolioProjects.update(p.id, { category: undefined, projectType: undefined, date: undefined, ...(definedOnly(d) as Partial<PortfolioProject>) })
        }}
      />
      <EntityFormSheet
        open={editingSection !== null}
        onClose={() => setEditingSection(null)}
        title={editingSection ? SECTION_LABEL[editingSection.key] : ''}
        fields={sectionFields}
        record={editingSection?.section ? { id: editingSection.section.id, text: editingSection.section.text, evidence: editingSection.section.evidence ?? '' } : { id: editingSection?.key, evidence: '' }}
        onSubmit={async (d) => {
          if (!editingSection) return
          const text = (d.text as string | undefined) ?? ''
          const evidence = d.evidence as ProjectSection['evidence']
          if (editingSection.section) {
            if (!text) await repositories.projectSections.remove(editingSection.section.id)
            else await repositories.projectSections.update(editingSection.section.id, { text, evidence })
          } else if (text) {
            await repositories.projectSections.create({ projectId: p.id, key: editingSection.key, text, evidence })
          }
          await repositories.portfolioProjects.update(p.id, {})
        }}
      />
    </article>
  )
}
