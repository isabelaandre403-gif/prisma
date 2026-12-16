import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeftRight, ExternalLink, FlaskConical, Layers, Pencil, Plus, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { AcademicTask, CreativeExercise, ProjectNature, StudyLogKind, StudySession, StudyTopic } from '@/types/entities'
import { DIFFICULTY_LABEL } from '@/data/exercises'
import { BackLink, Badge, TextBlock } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { Field, Input, TextArea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { Section } from '@/components/layout/PageHeader'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { RelatedPanel } from '@/components/media/Links'
import { useToast } from '@/components/feedback/ToastProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import {
  addLogEntry,
  addSubtopic,
  createChallengeFromTopic,
  createProjectFromTopic,
  deleteStudyTopic,
  isMastered,
  LOG_KIND_LABEL,
  MASTERY_ITEMS,
  postItColor,
  postItTitle,
  PRIORITY_LABEL,
  removeLogEntry,
  setMastery,
  stageLabel,
  STAGE_BY_VALUE,
} from '@/services/studyMap'
import { NATURE_LABEL } from '@/services/portfolio'
import { formatDateTime, formatDay, formatMinutes, toIsoDay } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { exerciseFields } from '@/modules/laboratorio/fields'
import { TaskList } from '../TaskList'
import { StudyTimer } from '../StudyTimer'
import { ScheduleLine } from '@/modules/calendario/components'
import { sessionTimeLabel } from '@/services/studyTimer'
import { SessionSheet } from '../SessionSheet'
import { sortTasks } from '../data'
import { useTaskFields } from '../hooks'
import { useMover } from './Mover'
import { AreaTag, POSTIT_SOLID } from './TopicCard'
import { TopicFormSheet } from './TopicFormSheet'

export function StudyTopicPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const remove = useDeleteAction()
  const mover = useMover()
  const [editing, setEditing] = useState(false)
  const [session, setSession] = useState<(Partial<StudySession> & { id?: string }) | null>(null)
  const [addingTask, setAddingTask] = useState(false)
  const [challenge, setChallenge] = useState(false)
  const [project, setProject] = useState(false)
  const taskFields = useTaskFields(false, id).filter((f) => f.name !== 'studyTopicId')

  const data = useLiveQuery(async () => {
    const topic = await db.studyTopics.get(id)
    if (!topic) return { topic: null }
    const [sessions, tasks, children, parent, subject] = await Promise.all([
      db.studySessions.where('studyTopicId').equals(id).toArray(),
      db.academicTasks.where('studyTopicId').equals(id).toArray(),
      db.studyTopics.where('parentId').equals(id).toArray(),
      topic.parentId ? db.studyTopics.get(topic.parentId) : undefined,
      topic.subjectId ? db.subjects.get(topic.subjectId) : undefined,
    ])
    return {
      topic,
      sessions: sessions.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
      tasks,
      children: children.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')),
      parent,
      subject,
    }
  }, [id])

  useEffect(() => {
    if (data?.topic) document.title = `${data.topic.title} · PRISMA`
  }, [data?.topic])

  if (!data) return null
  if (!data.topic) return <NotFoundPage />
  const { topic, sessions = [], tasks = [], children = [], parent, subject } = data
  const minutes = sessions.reduce((a, s) => a + s.minutes, 0)
  const short = postItTitle(topic)

  return (
    <article>
      {parent ? <BackLink to={`/quadro/${parent.id}`} label={parent.title} /> : <BackLink to="/quadro" label="Quadro de Estudos" />}

      <div className="flex flex-wrap items-center gap-2">
        {topic.area && <AreaTag area={topic.area} />}
        {subject && (
          <Link to={`/academia/disciplina/${subject.id}`} className="rounded-md border border-line px-2 py-0.5 text-xs leading-snug text-muted hover:text-accent">
            Disciplina: {subject.name}
          </Link>
        )}
        {topic.origin === 'biblioteca' && <Badge>Pacote de assuntos</Badge>}
        {topic.level && <Badge>{DIFFICULTY_LABEL[topic.level]}</Badge>}
        {topic.priority && <Badge tone={topic.priority === 'alta' ? 'luz' : 'neutro'}>Prioridade {PRIORITY_LABEL[topic.priority].toLowerCase()}</Badge>}
        {isMastered(topic.mastery) && <Badge tone="ok">Dominado</Badge>}
      </div>
      <h1 className="mt-3 font-display text-2xl font-normal tracking-[-0.01em] lg:text-3xl">{topic.title}</h1>
      {parent && <p className="mt-1 text-sm text-muted">Subtema de {parent.title}</p>}
      <p className="mt-2 flex items-center gap-2 text-sm text-muted">
        <span aria-hidden className={cx('inline-block size-3.5 rounded-sm', POSTIT_SOLID[postItColor(topic)])} />
        Cartão: <span className="text-ink">{short}</span>
      </p>

      <div className="mt-5 flex flex-col gap-3 rounded-lg bg-surface p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <p className="text-sm text-muted">Etapa atual</p>
          <p className="font-display text-xl">{topic.stage ? `${STAGE_BY_VALUE[topic.stage].number}. ${stageLabel(topic.stage)}` : 'Fora do quadro (só na biblioteca)'}</p>
          {topic.stage && <p className="text-sm text-muted">{STAGE_BY_VALUE[topic.stage].description}</p>}
        </div>
        <Button icon={<ArrowLeftRight />} onClick={() => mover.open(topic)}>
          {topic.stage ? 'Mover' : 'Levar para o quadro'}
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
          Editar
        </Button>
        <Button variant="secondary" size="sm" icon={<FlaskConical />} onClick={() => setChallenge(true)}>
          Criar desafio prático
        </Button>
        <Button variant="secondary" size="sm" icon={<Layers />} onClick={() => setProject(true)}>
          Criar projeto de portfólio
        </Button>
      </div>

      <div className="mt-6 flex max-w-[68ch] flex-col">
        <TextBlock label="Descrição">{topic.description}</TextBlock>
        <TextBlock label="O que desejo aprender">{topic.goals}</TextBlock>
        <TextBlock label="Dúvidas que tenho">{topic.doubts}</TextBlock>
        <TextBlock label="Anotações pessoais">{topic.notes}</TextBlock>
        {topic.links?.length ? (
          <TextBlock label="Links de cursos, artigos e vídeos">
            <ul className="flex flex-col gap-1.5">
              {topic.links.map((l) =>
                /^https?:\/\//i.test(l) ? (
                  <li key={l}>
                    <a href={l} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 break-all text-accent hover:underline">
                      {l} <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    </a>
                  </li>
                ) : (
                  <li key={l}>{l}</li>
                ),
              )}
            </ul>
          </TextBlock>
        ) : null}
        {!topic.description && !topic.goals && !topic.doubts && !topic.notes && (
          <p className="py-3 text-sm text-muted">Ainda sem descrição ou anotações. Use "Editar" para preencher o que quiser.</p>
        )}
      </div>

      <SubtopicsSection topic={topic} subtopics={children} />

      <StudyLogSection topic={topic} />

      <Section title="Sessões de estudo" aside={<span className="text-sm text-muted">{minutes ? `${formatMinutes(minutes)} registrados` : ''}</span>}>
        <StudyTimer topic={{ id: topic.id, title: topic.title }} />
        <ScheduleLine topicId={topic.id} />
        {sessions.length > 0 && (
          <ul className="mt-3 flex flex-col divide-y divide-line border-y border-line">
            {sessions.map((s) => (
              <li key={s.id}>
                <button className="flex w-full items-center gap-3 py-3 text-left" onClick={() => setSession(s)}>
                  <span className="min-w-0 flex-1">
                    <span className="block">
                      {formatDay(s.date)}
                      {sessionTimeLabel(s) && <span className="text-sm text-muted"> · {sessionTimeLabel(s)}</span>}
                    </span>
                    {s.notes && <span className="block text-sm text-muted">{s.notes}</span>}
                  </span>
                  <span className="text-sm tabular-nums">{formatMinutes(s.minutes)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <Button variant="ghost" size="sm" icon={<Plus />} className="mt-2" onClick={() => setSession({ studyTopicId: topic.id, date: toIsoDay(new Date()) })}>
          Registrar sessão
        </Button>
      </Section>

      <Section
        title="Leituras, materiais e atividades"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setAddingTask(true)}>
            Adicionar
          </Button>
        }
      >
        {tasks.length ? (
          <TaskList tasks={[...sortTasks(tasks.filter((t) => !t.done)), ...tasks.filter((t) => t.done)]} showTopic={false} />
        ) : (
          <p className="text-sm text-muted">Leituras, materiais e tarefas ligados a este assunto aparecem aqui e também na Agenda da Academia.</p>
        )}
      </Section>

      <Mastery topic={topic} />

      <RelatedPanel type="studyTopic" id={topic.id} allow={['creativeExercise', 'portfolioProject', 'discoveryTopic', 'reference', 'visualEntry', 'subject']} />

      <History topic={topic} />

      <div className="mt-6 flex gap-2 border-t border-line pt-5">
        <Button
          variant="ghost"
          size="sm"
          icon={<Trash2 />}
          className="text-danger"
          onClick={async () => {
            const ok = await remove({
              title: 'Excluir assunto?',
              message: `"${topic.title}" sai do Quadro de Estudos. Sessões, atividades e compromissos ligados continuam, só sem o vínculo.`,
              run: () => deleteStudyTopic(topic.id),
            })
            if (ok) navigate('/quadro')
          }}
        >
          Excluir assunto
        </Button>
      </div>

      {mover.sheet}
      <TopicFormSheet open={editing} onClose={() => setEditing(false)} topic={topic} />
      <SessionSheet open={session !== null} onClose={() => setSession(null)} record={session ? { ...session, studyTopicId: topic.id } : undefined} hideTopic />
      <EntityFormSheet
        open={addingTask}
        onClose={() => setAddingTask(false)}
        title="Nova leitura, material ou atividade"
        fields={taskFields}
        record={{ kind: 'leitura' }}
        submitLabel="Adicionar"
        successMessage="Adicionado ao assunto."
        onSubmit={async (d) => {
          await repositories.academicTasks.create({ ...(d as Omit<AcademicTask, 'id' | 'createdAt' | 'updatedAt' | 'done'>), studyTopicId: topic.id, done: false })
        }}
      />
      <EntityFormSheet
        open={challenge}
        onClose={() => setChallenge(false)}
        title="Novo desafio prático"
        description={`O desafio vai para o Laboratório, ligado a "${topic.title}".`}
        fields={exerciseFields}
        record={{ name: `Desafio: ${topic.title}`, difficulty: 'intermediario', estimatedMinutes: 60 }}
        submitLabel="Criar desafio"
        successMessage="Desafio criado no Laboratório."
        onSubmit={async (d) => {
          const ex = await createChallengeFromTopic(topic.id, {
            goal: '',
            context: '',
            instructions: [],
            ...(definedOnly(d) as Partial<CreativeExercise>),
          } as Omit<CreativeExercise, 'id' | 'createdAt' | 'updatedAt' | 'origin'>)
          navigate(`/laboratorio/exercicio/${ex.id}`)
        }}
      />
      <ProjectSheet open={project} onClose={() => setProject(false)} topic={topic} onCreated={(pid) => navigate(`/portfolio/${pid}`)} />
    </article>
  )
}

/** Diário do assunto: o que estudei, aulas assistidas e dúvidas que surgiram. */
function StudyLogSection({ topic }: { topic: StudyTopic }) {
  const [kind, setKind] = useState<StudyLogKind>('estudei')
  const [text, setText] = useState('')
  const toast = useToast()
  const remove = useDeleteAction()
  const entries = [...(topic.log ?? [])].sort((a, b) => b.at.localeCompare(a.at))

  const add = async () => {
    if (!text.trim()) return
    try {
      await addLogEntry(topic.id, kind, text)
      setText('')
      toast.show({ message: 'Registrado no diário do assunto.' })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível salvar.' })
    }
  }

  return (
    <section className="mt-4 border-t border-line py-5" aria-labelledby="diario-assunto">
      <h2 id="diario-assunto" className="text-lg font-semibold">
        Diário de estudo
      </h2>
      <p className="mt-1 text-sm text-muted">Registre o que já estudou, as aulas que assistiu e as dúvidas que surgiram.</p>
      <div className="mt-3 rounded-lg bg-surface p-4">
        <div role="radiogroup" aria-label="Tipo de registro" className="mb-3 flex flex-wrap gap-1">
          {(Object.keys(LOG_KIND_LABEL) as StudyLogKind[]).map((k) => (
            <button
              key={k}
              role="radio"
              aria-checked={kind === k}
              onClick={() => setKind(k)}
              className={cx('h-9 rounded-full px-3.5 text-sm', kind === k ? 'bg-raised font-medium text-ink' : 'text-muted hover:text-ink')}
            >
              {LOG_KIND_LABEL[k]}
            </button>
          ))}
        </div>
        <TextArea
          aria-label={`Novo registro: ${LOG_KIND_LABEL[kind]}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={kind === 'aula' ? 'Qual aula, de qual curso, e o que ficou dela?' : kind === 'duvida' ? 'O que ainda não ficou claro?' : 'O que você estudou hoje?'}
        />
        <div className="mt-3 flex justify-end">
          <Button size="sm" onClick={() => void add()} disabled={!text.trim()}>
            Registrar
          </Button>
        </div>
      </div>
      {entries.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="mb-1 flex items-center gap-2 text-xs text-muted">
                  <Badge tone={e.kind === 'duvida' ? 'alerta' : e.kind === 'aula' ? 'luz' : 'neutro'}>{LOG_KIND_LABEL[e.kind]}</Badge>
                  {formatDateTime(e.at)}
                </p>
                <p className="whitespace-pre-line">{e.text}</p>
              </div>
              <button
                aria-label="Excluir registro"
                className="self-start rounded-full p-2 text-muted hover:text-danger"
                onClick={() => void remove({ title: 'Excluir registro?', message: 'Este registro do diário será excluído.', run: () => removeLogEntry(topic.id, e.id) })}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** As três condições de "Já aprendi", marcadas pela usuária. */
function Mastery({ topic }: { topic: StudyTopic }) {
  const toast = useToast()
  const m = topic.mastery ?? {}
  const toggle = async (key: 'explain' | 'recognize' | 'apply', value: boolean) => {
    try {
      await setMastery(topic.id, { explain: m.explain, recognize: m.recognize, apply: m.apply, [key]: value })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível salvar.' })
    }
  }
  return (
    <Section title="Já aprendi?">
      <p className="mb-2 text-sm text-muted">
        Na Evolução, o assunto só conta como dominado com as três marcadas, em qualquer etapa. Mudar o cartão de coluna não basta.
      </p>
      <ul>
        {MASTERY_ITEMS.map((item) => (
          <li key={item.key}>
            <label className="flex min-h-11 items-center gap-3">
              <input type="checkbox" className="size-5 accent-[var(--accent)]" checked={Boolean(m[item.key])} onChange={(e) => void toggle(item.key, e.target.checked)} />
              <span>{item.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function History({ topic }: { topic: StudyTopic }) {
  const moves = [...(topic.history ?? [])].reverse()
  return (
    <Section title="Histórico">
      <ol className="flex flex-col gap-2 text-sm">
        {moves.map((m, i) => (
          <li key={`${m.at}-${i}`} className="flex flex-col sm:flex-row sm:gap-3">
            <span className="shrink-0 text-muted sm:w-44">{formatDateTime(m.at)}</span>
            <span>
              {!m.from && m.to && `Entrou no quadro em ${stageLabel(m.to)}`}
              {m.from && m.to && `De ${stageLabel(m.from)} para ${stageLabel(m.to)}`}
              {m.from && !m.to && `Saiu de ${stageLabel(m.from)} e voltou para a biblioteca`}
            </span>
          </li>
        ))}
        {moves.length === 0 && <li className="text-muted">Nenhuma movimentação ainda.</li>}
      </ol>
      <p className="mt-3 text-sm text-muted">
        Criado em {formatDateTime(topic.createdAt)} · Última atualização em {formatDateTime(topic.updatedAt)}
      </p>
    </Section>
  )
}

const NATURE_FOR_STUDY: ProjectNature[] = ['academico', 'autoral', 'experimental', 'estudo-de-caso', 'exercicio-criativo', 'profissional-real']

/** Projeto do Portfólio a partir do assunto: a classificação é escolhida, nunca presumida. */
function ProjectSheet({ open, onClose, topic, onCreated }: { open: boolean; onClose: () => void; topic: StudyTopic; onCreated: (id: string) => void }) {
  const toast = useToast()
  const [name, setName] = useState(topic.title)
  const [nature, setNature] = useState<ProjectNature | ''>('')
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (open) {
      setName(topic.title)
      setNature('')
    }
  }, [open, topic.title])

  const create = async () => {
    if (!name.trim() || !nature) return
    setSaving(true)
    try {
      const id = await createProjectFromTopic(topic, name.trim(), nature)
      toast.show({ message: 'Projeto criado em rascunho no Portfólio.' })
      onClose()
      onCreated(id)
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível criar o projeto.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Criar projeto de portfólio"
      description="O projeto nasce em rascunho, ligado a este assunto. Nenhuma seção é preenchida por conta própria."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void create()} disabled={!name.trim() || !nature} loading={saving}>
            Criar projeto
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="Nome do projeto">{(p) => <Input {...p} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Classificação</legend>
          <div className="flex flex-col gap-1">
            {NATURE_FOR_STUDY.map((n) => (
              <label key={n} className="flex min-h-11 items-center gap-3">
                <input type="radio" name="natureza" className="size-5 accent-[var(--accent)]" checked={nature === n} onChange={() => setNature(n)} />
                <span>{NATURE_LABEL[n]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </Sheet>
  )
}


/** Subtemas: cada um é um assunto próprio, com etapa, sessões e anotações. */
function SubtopicsSection({ topic, subtopics }: { topic: StudyTopic; subtopics: StudyTopic[] }) {
  const toast = useToast()
  const [title, setTitle] = useState('')
  const [saving, setSaving] = useState(false)
  const add = async () => {
    if (!title.trim()) return
    setSaving(true)
    try {
      await addSubtopic(topic.id, title)
      setTitle('')
      toast.show({ message: 'Subtema adicionado.' })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível adicionar o subtema.' })
    } finally {
      setSaving(false)
    }
  }
  return (
    <Section title="Subtemas" aside={subtopics.length ? <span className="text-sm text-muted">{subtopics.length}</span> : undefined}>
      {subtopics.length > 0 && (
        <ul className="mb-3 flex flex-col divide-y divide-line border-y border-line">
          {subtopics.map((s) => (
            <li key={s.id}>
              <Link to={`/quadro/${s.id}`} className="flex items-center gap-3 py-3 hover:text-accent">
                <span className="min-w-0 flex-1">{s.title}</span>
                <span className="text-sm text-muted">{s.stage ? stageLabel(s.stage) : 'Fora do quadro'}</span>
                {isMastered(s.mastery) && <Badge tone="ok">Dominado</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <Input aria-label="Novo subtema" placeholder="Novo subtema" value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1" />
        <Button type="submit" variant="secondary" icon={<Plus />} loading={saving} disabled={!title.trim()}>
          Adicionar subtema
        </Button>
      </form>
    </Section>
  )
}
