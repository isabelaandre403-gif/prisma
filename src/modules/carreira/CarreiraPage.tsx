import { useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { FileText, Pencil, Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { CareerProfile, Certification, Experience, Language, Skill } from '@/types/entities'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { Badge, BulletList, ListRow, RowList, Tabs, TextBlock, useTab } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly, type FieldDef } from '@/components/form/fields'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatDay } from '@/utils/dates'
import { courseStatusLabel } from '@/modules/academia/data'
import { certificationFields, experienceFields, languageFields, profileFields, SKILL_CATEGORIES, skillFields, skillIdsFromNames } from './data'
import { ResumeBuilder, ResumeList } from './Resumes'

export function CarreiraPage() {
  return (
    <Routes>
      <Route index element={<CarreiraHome />} />
      <Route path="curriculo/:id" element={<ResumeBuilder />} />
    </Routes>
  )
}

const TABS = [
  { value: 'perfil', label: 'Perfil' },
  { value: 'experiencias', label: 'Experiências' },
  { value: 'formacao', label: 'Formação e cursos' },
  { value: 'competencias', label: 'Competências' },
  { value: 'curriculos', label: 'Currículos' },
] as const

function CarreiraHome() {
  const [tab, setTab] = useTab(
    TABS.map((t) => t.value),
    'perfil',
  )
  return (
    <>
      <PageHeader title="Carreira" description="Suas informações profissionais e currículos montados só com o que você cadastrou." />
      <Tabs label="Seções da Carreira" tabs={[...TABS]} value={tab} onChange={setTab} />
      {tab === 'perfil' && <ProfileTab />}
      {tab === 'experiencias' && <ExperiencesTab />}
      {tab === 'formacao' && <EducationTab />}
      {tab === 'competencias' && <SkillsTab />}
      {tab === 'curriculos' && <ResumeList />}
    </>
  )
}

/* ------------------------------------------------------------------ Perfil */

function ProfileTab() {
  const [editing, setEditing] = useState(false)
  const profile = useLiveQuery(async () => (await db.careerProfile.toArray())[0] ?? null, [])
  if (profile === undefined) return null

  const save = async (d: Record<string, unknown>) => {
    const data = { links: undefined, interests: [], summary: undefined, goals: undefined, ...definedOnly(d) } as Partial<CareerProfile>
    if (profile) await repositories.careerProfile.update(profile.id, data)
    else await repositories.careerProfile.create(data as Omit<CareerProfile, 'id' | 'createdAt' | 'updatedAt'>)
  }

  return (
    <div>
      {!profile ? (
        <EmptyState title="Perfil ainda não preenchido" action={<Button icon={<Plus />} onClick={() => setEditing(true)}>Preencher perfil</Button>}>
          Nome, contato, cidade, resumo e objetivos. O PRISMA usa essas informações nos currículos, sem acrescentar nada que você não tenha escrito.
        </EmptyState>
      ) : (
        <div className="max-w-[68ch]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-2xl">{profile.name}</p>
              <p className="mt-1 text-muted">{[profile.city, profile.email, profile.phone].filter(Boolean).join(', ')}</p>
            </div>
            <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
              Editar
            </Button>
          </div>
          {profile.links?.length ? (
            <ul className="mt-3 flex flex-col gap-1 text-sm">
              {profile.links.map((l) => (
                <li key={l} className="truncate text-accent">
                  {l}
                </li>
              ))}
            </ul>
          ) : null}
          <TextBlock label="Resumo profissional">{profile.summary}</TextBlock>
          <TextBlock label="Objetivos profissionais">{profile.goals}</TextBlock>
          {profile.interests?.length ? (
            <div className="py-3">
              <h3 className="text-sm font-medium text-muted">Áreas de interesse</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {profile.interests.map((i) => (
                  <li key={i} className="rounded-full bg-raised px-3 py-1 text-sm">
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
      <EntityFormSheet open={editing} onClose={() => setEditing(false)} title="Perfil profissional" fields={profileFields} record={profile ?? undefined} onSubmit={save} successMessage="Perfil salvo." />
    </div>
  )
}

/* ------------------------------------------------------------ Experiências */

function ExperiencesTab() {
  const [form, setForm] = useState<{ record?: Experience & { skillNames?: string[] } } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [experiences, skills] = await Promise.all([db.experiences.toArray(), db.skills.toArray()])
    return {
      experiences: experiences.sort((a, b) => (b.current ? 1 : 0) - (a.current ? 1 : 0) || (b.startDate ?? '').localeCompare(a.startDate ?? '')),
      skillName: new Map(skills.map((s) => [s.id, s.name])),
    }
  }, [])
  if (!data) return null

  const period = (e: Experience) => [e.startDate && formatDay(e.startDate), e.current ? 'atual' : e.endDate && formatDay(e.endDate)].filter(Boolean).join(' a ')

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setForm({})}>
          Nova experiência
        </Button>
      </div>
      {data.experiences.length === 0 ? (
        <EmptyState title="Nenhuma experiência cadastrada">
          Estágios, empregos, freelas, trabalho voluntário, iniciação científica, empresa júnior. Registre só o que aconteceu de fato, com atividades e resultados que você pode comprovar.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.experiences.map((e) => (
            <li key={e.id}>
              <button
                onClick={() => setForm({ record: { ...e, skillNames: (e.skillIds ?? []).map((id) => data.skillName.get(id)).filter(Boolean) as string[] } })}
                className="w-full rounded-lg bg-surface p-5 text-left transition-colors hover:bg-raised"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {e.bond && <Badge>{e.bond}</Badge>}
                  {e.current && <Badge tone="luz">Atual</Badge>}
                  <span className="text-sm text-muted">{period(e)}</span>
                </div>
                <p className="mt-2 font-display text-lg">{e.role}</p>
                <p className="text-muted">{e.organization}</p>
                {e.activities?.length ? (
                  <div className="mt-3 text-sm">
                    <BulletList items={e.activities.slice(0, 3)} />
                  </div>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record ? 'Editar experiência' : 'Nova experiência'}
        fields={experienceFields}
        record={form?.record ?? { skillNames: [] }}
        submitLabel={form?.record ? 'Salvar' : 'Adicionar'}
        successMessage="Experiência salva."
        onSubmit={async (d) => {
          const { skillNames, ...rest } = d as Record<string, unknown> & { skillNames: string[] }
          const skillIds = await skillIdsFromNames(skillNames ?? [])
          const payload = { activities: undefined, responsibilities: undefined, provenResults: undefined, bond: undefined, startDate: undefined, endDate: undefined, ...definedOnly(rest), skillIds } as Partial<Experience>
          if (form?.record) await repositories.experiences.update(form.record.id, payload)
          else await repositories.experiences.create(payload as Omit<Experience, 'id' | 'createdAt' | 'updatedAt'>)
        }}
        secondaryAction={
          form?.record ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record!.id
                if (await remove({ title: 'Excluir experiência?', message: 'A experiência será excluída e sairá dos currículos.', run: () => repositories.experiences.remove(id) })) setForm(null)
              }}
            >
              Excluir
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}

/* ------------------------------------------------- Formação, cursos, certificações */

function EducationTab() {
  const [form, setForm] = useState<{ record?: Certification } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [courses, institutions, certs] = await Promise.all([db.courses.filter((c) => c.kind !== 'independente').toArray(), db.institutions.toArray(), db.certifications.toArray()])
    return { courses, inst: new Map(institutions.map((i) => [i.id, i.name])), certs: certs.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')) }
  }, [])
  if (!data) return null

  return (
    <div className="flex flex-col gap-2">
      <Section title="Formação acadêmica" aside={<Link to="/academia?aba=formacao" className="text-sm text-accent hover:underline">Editar na Academia</Link>}>
        {data.courses.length === 0 ? (
          <p className="text-sm text-muted">Cadastre sua formação na Academia. Ela aparece aqui e nos currículos.</p>
        ) : (
          <RowList>
            {data.courses.map((c) => (
              <li key={c.id}>
                <ListRow title={c.name} meta={[c.institutionId && data.inst.get(c.institutionId), courseStatusLabel(c.status)].filter(Boolean).join(', ')} />
              </li>
            ))}
          </RowList>
        )}
      </Section>
      <Section
        title="Cursos e certificações"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setForm({})}>
            Adicionar
          </Button>
        }
      >
        {data.certs.length === 0 ? (
          <p className="text-sm text-muted">Cursos livres, oficinas e certificações que você concluiu.</p>
        ) : (
          <RowList>
            {data.certs.map((c) => (
              <li key={c.id}>
                <ListRow onClick={() => setForm({ record: c })} title={c.name} meta={[c.kind === 'curso' ? 'Curso' : 'Certificação', c.issuer, c.date && formatDay(c.date)].filter(Boolean).join(', ')} />
              </li>
            ))}
          </RowList>
        )}
      </Section>
      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record ? 'Editar curso ou certificação' : 'Novo curso ou certificação'}
        fields={certificationFields}
        record={form?.record ?? { kind: 'curso' }}
        successMessage="Salvo."
        onSubmit={async (d) => {
          const data = { issuer: undefined, date: undefined, url: undefined, ...definedOnly(d) } as Partial<Certification>
          if (form?.record) await repositories.certifications.update(form.record.id, data)
          else await repositories.certifications.create(data as Omit<Certification, 'id' | 'createdAt' | 'updatedAt'>)
        }}
        secondaryAction={
          form?.record ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record!.id
                if (await remove({ title: 'Excluir?', message: 'Este item será excluído.', run: () => repositories.certifications.remove(id) })) setForm(null)
              }}
            >
              Excluir
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}

/* ------------------------------------------------------------- Competências */

function SkillsTab() {
  const [skillForm, setSkillForm] = useState<{ record?: Skill } | null>(null)
  const [langForm, setLangForm] = useState<{ record?: Language } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [skills, languages, experiences, relations] = await Promise.all([db.skills.orderBy('name').toArray(), db.languages.toArray(), db.experiences.toArray(), db.relations.toArray()])
    const usage = new Map<string, number>()
    for (const e of experiences) for (const id of e.skillIds ?? []) usage.set(id, (usage.get(id) ?? 0) + 1)
    for (const r of relations) if (r.toType === 'skill') usage.set(r.toId, (usage.get(r.toId) ?? 0) + 1)
    return { skills, languages, usage }
  }, [])
  if (!data) return null
  const categories = [...new Set([...SKILL_CATEGORIES, ...data.skills.map((s) => s.category)])]

  const editor = (
    kind: 'skill' | 'lang',
    open: boolean,
    close: () => void,
    record: Skill | Language | undefined,
    fields: FieldDef[],
    onSave: (d: Record<string, unknown>) => Promise<void>,
    onDelete: () => Promise<void>,
  ) => (
    <EntityFormSheet
      open={open}
      onClose={close}
      title={kind === 'skill' ? (record ? 'Editar competência' : 'Nova competência') : record ? 'Editar idioma' : 'Novo idioma'}
      fields={fields}
      record={record ?? (kind === 'skill' ? { category: 'Estratégia' } : { level: 'Intermediário' })}
      successMessage="Salvo."
      onSubmit={onSave}
      secondaryAction={
        record ? (
          <Button variant="ghost" className="text-danger" onClick={() => void onDelete()}>
            Excluir
          </Button>
        ) : undefined
      }
    />
  )

  return (
    <div className="flex flex-col gap-2">
      <Section
        title="Competências"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setSkillForm({})}>
            Adicionar
          </Button>
        }
      >
        {data.skills.length === 0 ? (
          <p className="text-sm text-muted">Organize suas habilidades por categoria: estratégia, planejamento, comunicação, criatividade, design, marketing, ferramentas, pesquisa e gestão.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {categories
              .filter((c) => data.skills.some((s) => s.category === c))
              .map((c) => (
                <div key={c}>
                  <h3 className="mb-2 text-sm font-medium text-muted">{c}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {data.skills
                      .filter((s) => s.category === c)
                      .map((s) => (
                        <li key={s.id}>
                          <button onClick={() => setSkillForm({ record: s })} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-sm hover:bg-raised">
                            {s.name}
                            {data.usage.get(s.id) ? <span className="text-xs text-muted tabular-nums">{data.usage.get(s.id)}</span> : null}
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))}
            <p className="text-xs text-muted">O número indica em quantas experiências e projetos a competência aparece.</p>
          </div>
        )}
      </Section>
      <Section
        title="Idiomas"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setLangForm({})}>
            Adicionar
          </Button>
        }
      >
        {data.languages.length === 0 ? (
          <p className="text-sm text-muted">Nenhum idioma cadastrado.</p>
        ) : (
          <RowList>
            {data.languages.map((l) => (
              <li key={l.id}>
                <ListRow onClick={() => setLangForm({ record: l })} title={l.name} trailing={l.level} />
              </li>
            ))}
          </RowList>
        )}
      </Section>
      {editor(
        'skill',
        skillForm !== null,
        () => setSkillForm(null),
        skillForm?.record,
        skillFields,
        async (d) => {
          if (skillForm?.record) await repositories.skills.update(skillForm.record.id, d)
          else await repositories.skills.create(d as Omit<Skill, 'id' | 'createdAt' | 'updatedAt'>)
        },
        async () => {
          const s = skillForm?.record
          if (!s) return
          const ok = await remove({
            title: 'Excluir competência?',
            message: 'Ela sai das experiências e currículos em que aparece.',
            run: async () => {
              await db.transaction('rw', db.skills, db.experiences, db.relations, async () => {
                const exps = await db.experiences.toArray()
                for (const e of exps.filter((e) => e.skillIds?.includes(s.id))) await db.experiences.update(e.id, { skillIds: e.skillIds!.filter((x) => x !== s.id) })
                await db.relations.where('[toType+toId]').equals(['skill', s.id]).delete()
                await db.relations.where('[fromType+fromId]').equals(['skill', s.id]).delete()
                await db.skills.delete(s.id)
              })
            },
          })
          if (ok) setSkillForm(null)
        },
      )}
      {editor(
        'lang',
        langForm !== null,
        () => setLangForm(null),
        langForm?.record,
        languageFields,
        async (d) => {
          if (langForm?.record) await repositories.languages.update(langForm.record.id, d)
          else await repositories.languages.create(d as Omit<Language, 'id' | 'createdAt' | 'updatedAt'>)
        },
        async () => {
          const l = langForm?.record
          if (l && (await remove({ title: 'Excluir idioma?', message: `${l.name} será excluído.`, run: () => repositories.languages.remove(l.id) }))) setLangForm(null)
        },
      )}
      <p className="mt-4 text-sm text-muted">
        <FileText className="mr-1 inline size-4" />
        Competências também podem ser ligadas a projetos do Portfólio, na seção "Relacionado a" de cada projeto.
      </p>
    </div>
  )
}
