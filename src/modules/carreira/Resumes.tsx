import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus, Printer, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Id, ResumeVersion } from '@/types/entities'
import { BackLink, ListRow, RowList, FilterChips } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { Field, Input, TextArea } from '@/components/ui/Field'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { useAutosave, AUTOSAVE_LABEL } from '@/hooks/useAutosave'
import { NATURE_LABEL } from '@/services/portfolio'
import { courseStatusLabel } from '@/modules/academia/data'
import { formatDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { RESUME_OBJECTIVES, suggestForObjective } from './data'

export function ResumeList() {
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()
  const resumes = useLiveQuery(() => db.resumes.orderBy('updatedAt').reverse().toArray(), [])
  if (!resumes) return null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
          Novo currículo
        </Button>
      </div>
      {resumes.length === 0 ? (
        <EmptyState title="Nenhum currículo ainda" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Montar currículo</Button>}>
          Escolha um objetivo (estágio, pesquisa, uma área de atuação…) e o PRISMA sugere quais experiências, projetos e competências destacar. Tudo vem do que você cadastrou; nada é inventado. Você revisa antes de exportar em PDF.
        </EmptyState>
      ) : (
        <RowList>
          {resumes.map((r) => (
            <li key={r.id}>
              <ListRow to={`/carreira/curriculo/${r.id}`} title={r.title} meta={`Objetivo: ${r.objective}, atualizado ${formatDay(r.updatedAt.slice(0, 10))}`} />
            </li>
          ))}
        </RowList>
      )}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo currículo"
        fields={[
          {
            name: 'objective',
            label: 'Objetivo',
            type: 'select',
            required: true,
            options: RESUME_OBJECTIVES.map((o) => ({ value: o.value, label: o.value })),
          },
          { name: 'title', label: 'Nome desta versão', type: 'text', placeholder: 'Currículo para estágio em agência', hint: 'Só para você identificar. Não aparece no currículo.' },
        ]}
        record={{ objective: 'Marketing' }}
        submitLabel="Montar"
        successMessage="Currículo criado. Revise as seleções."
        onSubmit={async (d) => {
          const objective = d.objective as string
          const [experiences, skills, projects, profile, certs, courses, languages] = await Promise.all([
            db.experiences.toArray(),
            db.skills.toArray(),
            db.portfolioProjects.toArray(),
            db.careerProfile.toArray(),
            db.certifications.toArray(),
            db.courses.filter((c) => c.kind !== 'independente').toArray(),
            db.languages.toArray(),
          ])
          const s = suggestForObjective(objective, { experiences, skills, projects })
          const created = await repositories.resumes.create({
            title: (d.title as string) || `Currículo para ${objective.toLowerCase()}`,
            objective,
            summary: profile[0]?.summary,
            template: 'classico',
            ...s,
            certificationIds: certs.map((c) => c.id),
            courseIds: courses.filter((c) => c.status !== 'pretendido').map((c) => c.id),
            languageIds: languages.map((l) => l.id),
          })
          navigate(`/carreira/curriculo/${created.id}`)
        }}
      />
    </div>
  )
}

export function ResumeBuilder() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const resume = await db.resumes.get(id)
    if (!resume) return { resume: null }
    const [profile, experiences, projects, skills, certs, courses, institutions, languages] = await Promise.all([
      db.careerProfile.toArray(),
      db.experiences.toArray(),
      db.portfolioProjects.orderBy('order').toArray(),
      db.skills.toArray(),
      db.certifications.toArray(),
      db.courses.filter((c) => c.kind !== 'independente').toArray(),
      db.institutions.toArray(),
      db.languages.toArray(),
    ])
    return { resume, profile: profile[0], experiences, projects, skills, certs, courses, inst: new Map(institutions.map((i) => [i.id, i.name])), languages }
  }, [id])

  if (!data) return null
  if (!data.resume) return <NotFoundPage />
  const { resume } = data

  const toggle = (key: 'experienceIds' | 'projectIds' | 'skillIds' | 'certificationIds' | 'courseIds' | 'languageIds', itemId: Id) => {
    const list = resume[key]
    void repositories.resumes.update(resume.id, { [key]: list.includes(itemId) ? list.filter((x) => x !== itemId) : [...list, itemId] })
  }

  const missing = [!data.profile?.name && 'nome', !data.profile?.email && !data.profile?.phone && 'contato'].filter(Boolean)

  return (
    <>
      <div className="no-print">
        <BackLink to="/carreira?aba=curriculos" label="Currículos" />
        <h1 className="font-display text-2xl lg:text-3xl">{resume.title}</h1>
        <p className="mt-1 text-muted">Objetivo: {resume.objective}. A seleção abaixo é uma sugestão. Marque e desmarque o que quiser.</p>
        {missing.length > 0 && (
          <p className="mt-4 rounded-md bg-danger/10 px-4 py-3 text-sm">
            Falta {missing.join(' e ')} no seu perfil. <Link to="/carreira" className="font-medium text-accent underline">Completar perfil</Link>. O currículo não preenche lacunas sozinho.
          </p>
        )}

        <ResumeTexts resume={resume} />

        <div className="mt-6 flex flex-col gap-6">
          <Checklist title="Experiências" empty="Nenhuma experiência cadastrada." items={data.experiences.map((e) => ({ id: e.id, label: `${e.role}, ${e.organization}` }))} selected={resume.experienceIds} onToggle={(x) => toggle('experienceIds', x)} />
          <Checklist title="Formação" empty="Cadastre sua formação na Academia." items={data.courses.map((c) => ({ id: c.id, label: `${c.name}${c.institutionId ? `, ${data.inst.get(c.institutionId)}` : ''} (${courseStatusLabel(c.status)})` }))} selected={resume.courseIds} onToggle={(x) => toggle('courseIds', x)} />
          <Checklist title="Projetos do portfólio" empty="Nenhum projeto no Portfólio Vivo." items={data.projects.map((p) => ({ id: p.id, label: `${p.name} (${NATURE_LABEL[p.nature]})` }))} selected={resume.projectIds} onToggle={(x) => toggle('projectIds', x)} />
          <Checklist title="Competências" empty="Nenhuma competência cadastrada." items={data.skills.map((s) => ({ id: s.id, label: s.name }))} selected={resume.skillIds} onToggle={(x) => toggle('skillIds', x)} inline />
          <Checklist title="Cursos e certificações" empty="Nenhum curso cadastrado." items={data.certs.map((c) => ({ id: c.id, label: c.name }))} selected={resume.certificationIds} onToggle={(x) => toggle('certificationIds', x)} />
          <Checklist title="Idiomas" empty="Nenhum idioma cadastrado." items={data.languages.map((l) => ({ id: l.id, label: `${l.name} (${l.level})` }))} selected={resume.languageIds} onToggle={(x) => toggle('languageIds', x)} inline />
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6">
          <FilterChips
            label="Modelo visual"
            value={resume.template}
            onChange={(t) => void repositories.resumes.update(resume.id, { template: t })}
            options={[
              { value: 'classico', label: 'Modelo clássico' },
              { value: 'moderno', label: 'Modelo moderno' },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button icon={<Printer />} onClick={() => window.print()}>
              Salvar em PDF
            </Button>
            <Button
              variant="ghost"
              icon={<Trash2 />}
              className="text-danger"
              onClick={async () => {
                if (await remove({ title: 'Excluir esta versão?', message: 'Só esta versão de currículo é excluída. Seus dados de carreira continuam.', run: () => repositories.resumes.remove(resume.id) })) navigate('/carreira?aba=curriculos')
              }}
            >
              Excluir versão
            </Button>
          </div>
          <p className="text-sm text-muted">No Android: Salvar em PDF abre a janela de impressão; escolha "Salvar como PDF". O arquivo é gerado no aparelho.</p>
          <h2 className="mt-4 text-sm font-semibold text-muted">Prévia</h2>
        </div>
      </div>
      <ResumeDocument data={data as Required<typeof data>} />
    </>
  )
}

function ResumeTexts({ resume }: { resume: ResumeVersion }) {
  const [title, setTitle] = useState(resume.title)
  const [summary, setSummary] = useState(resume.summary ?? '')
  const { state } = useAutosave({ title, summary }, async (v) => {
    await repositories.resumes.update(resume.id, { title: v.title || resume.title, summary: v.summary || undefined })
  })
  useEffect(() => {
    setTitle(resume.title)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resume.id])
  return (
    <div className="mt-6 flex flex-col gap-4">
      <Field label="Nome desta versão" hint="Só para você. Não aparece no currículo.">
        {(p) => <Input {...p} value={title} onChange={(e) => setTitle(e.target.value)} />}
      </Field>
      <Field label="Resumo para este objetivo" optional hint="Veio do resumo do seu perfil. Ajuste o foco para este objetivo, sem acrescentar o que não fez.">
        {(p) => <TextArea {...p} rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} />}
      </Field>
      <p className="text-xs text-muted" role="status">
        {AUTOSAVE_LABEL[state]}
      </p>
    </div>
  )
}

function Checklist({ title, items, selected, onToggle, empty, inline }: { title: string; items: { id: Id; label: string }[]; selected: Id[]; onToggle: (id: Id) => void; empty: string; inline?: boolean }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold text-muted">
        {title} {items.length > 0 && <span className="font-normal">({items.filter((i) => selected.includes(i.id)).length} de {items.length})</span>}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className={cx(inline ? 'flex flex-wrap gap-2' : 'flex flex-col')}>
          {items.map((i) => {
            const on = selected.includes(i.id)
            return (
              <li key={i.id}>
                <button
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => onToggle(i.id)}
                  className={cx(
                    inline ? cx('h-9 rounded-full border px-3.5 text-sm', on ? 'border-transparent bg-ink text-bg' : 'border-line text-muted') : 'flex w-full items-center gap-3 py-2 text-left',
                  )}
                >
                  {!inline && (
                    <span className={cx('grid size-5 shrink-0 place-items-center rounded border-2', on ? 'border-accent bg-accent text-accent-ink' : 'border-muted')}>
                      {on && <Check className="size-3" strokeWidth={3} />}
                    </span>
                  )}
                  <span className={cx(!inline && !on && 'text-muted')}>{i.label}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

type BuilderData = {
  resume: ResumeVersion
  profile?: import('@/types/entities').CareerProfile
  experiences: import('@/types/entities').Experience[]
  projects: import('@/types/entities').PortfolioProject[]
  skills: import('@/types/entities').Skill[]
  certs: import('@/types/entities').Certification[]
  courses: import('@/types/entities').Course[]
  inst: Map<string, string>
  languages: import('@/types/entities').Language[]
}

/** O currículo em si. Mostra apenas dados cadastrados, na ordem de relevância escolhida. */
function ResumeDocument({ data }: { data: BuilderData }) {
  const { resume: r, profile } = data
  const pickOrdered = <T extends { id: Id }>(ids: Id[], list: T[]) => ids.map((id) => list.find((x) => x.id === id)).filter((x): x is T => Boolean(x))
  const experiences = pickOrdered(r.experienceIds, data.experiences)
  const projects = pickOrdered(r.projectIds, data.projects)
  const skills = data.skills.filter((s) => r.skillIds.includes(s.id))
  const certs = data.certs.filter((c) => r.certificationIds.includes(c.id))
  const courses = data.courses.filter((c) => r.courseIds.includes(c.id))
  const languages = data.languages.filter((l) => r.languageIds.includes(l.id))
  const modern = r.template === 'moderno'
  const period = (a?: string, b?: string, current?: boolean) =>
    [a && new Date(a + 'T12:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }), current ? 'atual' : b && new Date(b + 'T12:00').toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })].filter(Boolean).join(' a ')

  const H = ({ children }: { children: string }) => (
    <h3 className={cx('mt-6 mb-2 text-[0.8125rem] font-semibold', modern ? 'text-[#4a3bc4]' : 'border-b border-[#d9dce6] pb-1 text-[#1a1d29]')}>{children}</h3>
  )

  return (
    <article className="print-page rounded-lg bg-white p-7 text-[#1a1d29] shadow-[var(--shadow)] print:rounded-none print:p-0 print:shadow-none" style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>
      {modern && <div aria-hidden className="spectrum mb-5 h-1 w-24 rounded-full" />}
      {profile?.name && <h2 className={cx(modern ? 'font-sans text-[1.75rem] font-semibold tracking-tight' : 'font-display text-[1.875rem]')}>{profile.name}</h2>}
      <p className="mt-1 text-[#555b6e]">{[profile?.city, profile?.email, profile?.phone, ...(profile?.links ?? [])].filter(Boolean).join('  |  ')}</p>
      {r.summary && <p className="mt-4 max-w-[70ch]">{r.summary}</p>}

      {experiences.length > 0 && (
        <>
          <H>Experiência</H>
          {experiences.map((e) => (
            <div key={e.id} className="mb-3 break-inside-avoid">
              <p className="font-semibold">
                {e.role}, {e.organization}
                {e.bond ? <span className="font-normal text-[#555b6e]"> ({e.bond})</span> : null}
              </p>
              <p className="text-[#555b6e]">{period(e.startDate, e.endDate, e.current)}</p>
              {[...(e.activities ?? []), ...(e.responsibilities ?? [])].length > 0 && (
                <ul className="mt-1 list-disc pl-5">
                  {[...(e.activities ?? []), ...(e.responsibilities ?? [])].map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              )}
              {e.provenResults?.length ? (
                <ul className="mt-1 list-disc pl-5">
                  {e.provenResults.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </>
      )}

      {courses.length > 0 && (
        <>
          <H>Formação</H>
          {courses.map((c) => (
            <p key={c.id} className="mb-1">
              <span className="font-semibold">{c.name}</span>
              {c.institutionId ? `, ${data.inst.get(c.institutionId)}` : ''}
              <span className="text-[#555b6e]">
                {' '}
                ({courseStatusLabel(c.status).toLowerCase()}
                {c.expectedEndDate && c.status === 'cursando' ? `, conclusão prevista ${period(c.expectedEndDate)}` : ''})
              </span>
            </p>
          ))}
        </>
      )}

      {projects.length > 0 && (
        <>
          <H>Projetos</H>
          {projects.map((p) => (
            <p key={p.id} className="mb-1">
              <span className="font-semibold">{p.name}</span>
              <span className="text-[#555b6e]">
                {' '}
                ({NATURE_LABEL[p.nature].toLowerCase()}
                {p.category ? `, ${p.category}` : ''})
              </span>
            </p>
          ))}
        </>
      )}

      {skills.length > 0 && (
        <>
          <H>Competências</H>
          <p>{skills.map((s) => s.name).join(', ')}</p>
        </>
      )}

      {certs.length > 0 && (
        <>
          <H>Cursos e certificações</H>
          {certs.map((c) => (
            <p key={c.id} className="mb-1">
              {c.name}
              <span className="text-[#555b6e]">{[c.issuer, c.date && period(c.date)].filter(Boolean).map((x) => `, ${x}`)}</span>
            </p>
          ))}
        </>
      )}

      {languages.length > 0 && (
        <>
          <H>Idiomas</H>
          <p>{languages.map((l) => `${l.name} (${l.level.toLowerCase()})`).join(', ')}</p>
        </>
      )}
    </article>
  )
}
