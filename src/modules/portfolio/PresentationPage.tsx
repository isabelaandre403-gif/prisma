import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Printer } from 'lucide-react'
import { db } from '@/database/db'
import type { MediaAsset, PortfolioProject, ProjectSection } from '@/types/entities'
import { BackLink, Badge } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { MediaImage } from '@/components/media/Media'
import { NATURE_LABEL, SECTION_LABEL, SECTION_ORDER } from '@/services/portfolio'
import { formatDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { EVIDENCE_LABEL } from './ProjectPage'

/**
 * Apresentação: escolha quais projetos entram e salve em PDF pelo próprio
 * navegador (Imprimir > Salvar como PDF). Tudo acontece no aparelho.
 */
export function PresentationPage() {
  const data = useLiveQuery(async () => {
    const projects = await db.portfolioProjects.orderBy('order').toArray()
    const sections = await db.projectSections.toArray()
    const media = await db.mediaAssets.bulkGet(projects.flatMap((p) => p.mediaIds ?? []))
    return {
      projects,
      sections,
      media: new Map(media.filter((m): m is MediaAsset => Boolean(m)).map((m) => [m.id, m])),
    }
  }, [])
  const [selected, setSelected] = useState<Set<string> | null>(null)

  useEffect(() => {
    if (data && selected === null) {
      const featured = data.projects.filter((p) => p.featured)
      setSelected(new Set((featured.length ? featured : data.projects).map((p) => p.id)))
    }
  }, [data, selected])

  useEffect(() => {
    document.title = 'Portfólio · PRISMA'
  }, [])

  if (!data || !selected) return null
  const chosen = data.projects.filter((p) => selected.has(p.id))

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }

  return (
    <>
      <div className="no-print">
        <BackLink to="/portfolio" label="Portfólio" />
        <h1 className="font-display text-2xl lg:text-3xl">Apresentação</h1>
        <p className="mt-2 max-w-prose text-muted">
          Escolha os projetos. Para gerar o PDF, toque em "Salvar em PDF" e, na janela de impressão, escolha "Salvar como PDF". O arquivo é criado no próprio aparelho.
        </p>
        {data.projects.length === 0 ? (
          <p className="mt-6 text-muted">Crie projetos no Portfólio para montar uma apresentação.</p>
        ) : (
          <>
            <ul className="mt-5 flex flex-col divide-y divide-line border-y border-line">
              {data.projects.map((p) => (
                <li key={p.id}>
                  <button role="checkbox" aria-checked={selected.has(p.id)} onClick={() => toggle(p.id)} className="flex w-full items-center gap-3 py-3 text-left">
                    <span className={cx('grid size-5 shrink-0 place-items-center rounded border-2', selected.has(p.id) ? 'border-accent bg-accent text-accent-ink' : 'border-muted')}>
                      {selected.has(p.id) && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <span className="flex-1">{p.name}</span>
                    <span className="text-sm text-muted">{NATURE_LABEL[p.nature]}</span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center gap-3">
              <Button icon={<Printer />} onClick={() => window.print()} disabled={!chosen.length}>
                Salvar em PDF
              </Button>
              <span className="text-sm text-muted">{chosen.length} selecionados</span>
            </div>
            <h2 className="mt-10 mb-4 text-sm font-semibold text-muted">Prévia</h2>
          </>
        )}
      </div>
      <div className="print-area flex flex-col gap-10">
        {chosen.map((p) => (
          <ProjectSheet key={p.id} project={p} sections={data.sections.filter((s) => s.projectId === p.id)} media={data.media} />
        ))}
      </div>
    </>
  )
}

function ProjectSheet({ project: p, sections, media }: { project: PortfolioProject; sections: ProjectSection[]; media: Map<string, MediaAsset> }) {
  const byKey = new Map(sections.map((s) => [s.key, s]))
  const cover = p.coverMediaId ? media.get(p.coverMediaId) : undefined
  const images = (p.mediaIds ?? []).map((id) => media.get(id)).filter((m): m is MediaAsset => Boolean(m) && m!.kind === 'imagem' && m!.id !== p.coverMediaId)
  return (
    <section className="print-page rounded-lg bg-surface p-6 print:rounded-none print:p-0">
      <p>
        <Badge tone="luz">{NATURE_LABEL[p.nature]}</Badge>
      </p>
      <h2 className="mt-3 font-display text-3xl leading-tight">{p.name}</h2>
      <p className="mt-1 text-muted">{[p.category, p.projectType, p.date && formatDay(p.date)].filter(Boolean).join(', ')}</p>
      {cover && <MediaImage asset={cover} alt={p.name} className="mt-5 aspect-[16/9] w-full rounded-md" />}
      <div className="mt-5 columns-1 gap-8 md:columns-2 print:columns-2">
        {SECTION_ORDER.filter((k) => byKey.get(k)?.text).map((k) => {
          const s = byKey.get(k)!
          return (
            <div key={k} className="mb-5 break-inside-avoid">
              <h3 className="text-sm font-semibold text-muted">{SECTION_LABEL[k]}</h3>
              {k === 'resultados' && s.evidence && <p className="mt-1 text-xs font-semibold">{EVIDENCE_LABEL[s.evidence]}</p>}
              <p className="mt-1 text-[0.9375rem] whitespace-pre-line">{s.text}</p>
            </div>
          )
        })}
      </div>
      {images.length > 0 && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {images.slice(0, 6).map((m) => (
            <MediaImage key={m.id} asset={m} className="aspect-square w-full rounded-md" />
          ))}
        </div>
      )}
    </section>
  )
}
