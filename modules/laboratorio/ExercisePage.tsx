import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Layers, Pencil, Play, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { CreativeExercise, ExerciseAttempt } from '@/types/entities'
import { DIFFICULTY_LABEL } from '@/data/exercises'
import { BackLink, Badge, BulletList } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { Field, TextArea } from '@/components/ui/Field'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { MediaField, MediaImage, useMedia } from '@/components/media/Media'
import { RelatedPanel } from '@/components/media/Links'
import { useToast } from '@/components/feedback/ToastProvider'
import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { AUTOSAVE_LABEL, useAutosave } from '@/hooks/useAutosave'
import { assignMediaOwner } from '@/services/media'
import { deleteWithDependents } from '@/services/entities'
import { attemptToProject, EXERCISE_STATUS_LABEL, exerciseStatus, startAttempt, syncExercises } from '@/services/laboratorio'
import { formatDateTime } from '@/utils/dates'
import { nowIso } from '@/utils/ids'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { exerciseFields } from './fields'

export function ExercisePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const remove = useDeleteAction()
  const [editing, setEditing] = useState(false)
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    void syncExercises().finally(() => setSynced(true))
  }, [])

  const data = useLiveQuery(async () => {
    if (!synced) return undefined
    const exercise = await db.creativeExercises.get(id)
    if (!exercise) return { exercise: null }
    const attempts = (await db.exerciseAttempts.where('exerciseId').equals(id).toArray()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return { exercise, attempts }
  }, [id, synced])

  useEffect(() => {
    if (data?.exercise) document.title = `${data.exercise.name} · PRISMA`
  }, [data?.exercise])

  if (!data) return null
  if (!data.exercise) return <NotFoundPage />
  const { exercise, attempts = [] } = data
  const open = attempts.find((a) => a.status === 'em-andamento')
  const done = attempts.filter((a) => a.status === 'concluido')
  const status = exerciseStatus(attempts, exercise.id)

  return (
    <article>
      <BackLink to="/laboratorio" label="Laboratório" />
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        {exercise.category}
        {exercise.origin === 'propria' && <Badge>Exercício próprio</Badge>}
        {status !== 'pendente' && <Badge tone={status === 'concluido' ? 'ok' : 'luz'}>{EXERCISE_STATUS_LABEL[status]}</Badge>}
      </p>
      <h1 className="mt-2 font-display text-2xl font-normal tracking-[-0.01em] lg:text-3xl">{exercise.name}</h1>
      <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-1.5">
          <dt className="text-muted">Nível</dt>
          <dd>{DIFFICULTY_LABEL[exercise.difficulty]}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted">Tempo</dt>
          <dd>{exercise.estimatedMinutes} min</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-muted">Habilidade</dt>
          <dd>{exercise.skill}</dd>
        </div>
      </dl>

      <div className="mt-6 flex max-w-[68ch] flex-col gap-5">
        {exercise.goal && (
          <section>
            <h2 className="text-sm font-semibold text-muted">Objetivo</h2>
            <p className="mt-1">{exercise.goal}</p>
          </section>
        )}
        {exercise.context && (
          <section>
            <h2 className="text-sm font-semibold text-muted">Contexto</h2>
            <p className="mt-1">{exercise.context}</p>
          </section>
        )}
        <section className="rounded-lg border border-line bg-surface p-5">
          <h2 className="text-sm font-semibold text-accent">Desafio</h2>
          <p className="mt-2 font-display text-lg leading-snug">{exercise.challenge}</p>
        </section>
        {exercise.instructions.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-muted">Instruções</h2>
            <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5 marker:text-muted">
              {exercise.instructions.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ol>
          </section>
        )}
        {exercise.materials?.length ? (
          <section>
            <h2 className="text-sm font-semibold text-muted">Materiais</h2>
            <div className="mt-1">
              <BulletList items={exercise.materials} />
            </div>
          </section>
        ) : null}
      </div>

      <section className="mt-8 border-t border-line pt-6" aria-labelledby="resposta">
        <h2 id="resposta" className="text-lg font-semibold">
          Sua resposta
        </h2>
        {open ? (
          <AttemptEditor key={open.id} exercise={exercise} attempt={open} />
        ) : (
          <div className="mt-3 flex flex-col items-start gap-3">
            <p className="text-muted">{done.length ? 'Você já concluiu este exercício. Pode fazer de novo quando quiser.' : 'Quando começar, sua resposta é salva automaticamente enquanto escreve.'}</p>
            <Button
              icon={<Play />}
              onClick={async () => {
                try {
                  await startAttempt(exercise.id)
                } catch {
                  toast.show({ tone: 'erro', message: 'Não foi possível começar o exercício.' })
                }
              }}
            >
              {done.length ? 'Fazer de novo' : 'Começar exercício'}
            </Button>
          </div>
        )}
      </section>

      {done.length > 0 && (
        <section className="mt-8 border-t border-line pt-6">
          <h2 className="text-lg font-semibold">Respostas concluídas</h2>
          <ul className="mt-3 flex flex-col gap-4">
            {done.map((a) => (
              <CompletedAttempt key={a.id} exercise={exercise} attempt={a} />
            ))}
          </ul>
        </section>
      )}

      <RelatedPanel type="creativeExercise" id={exercise.id} allow={['studyTopic', 'discoveryTopic', 'reference', 'visualEntry', 'portfolioProject']} />

      {exercise.origin === 'propria' && (
        <div className="mt-6 flex gap-2 border-t border-line pt-5">
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar exercício
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={<Trash2 />}
            className="text-danger"
            onClick={async () => {
              const ok = await remove({
                title: 'Excluir exercício próprio?',
                message: 'O exercício e todas as respostas e imagens dele serão excluídos.',
                run: () =>
                  deleteWithDependents('creativeExercise', 'creativeExercises', exercise.id, async () => {
                    const attempts = await db.exerciseAttempts.where('exerciseId').equals(exercise.id).toArray()
                    await db.mediaAssets.bulkDelete(attempts.flatMap((a) => a.mediaIds ?? []))
                    await db.exerciseAttempts.where('exerciseId').equals(exercise.id).delete()
                  }),
              })
              if (ok) navigate('/laboratorio')
            }}
          >
            Excluir
          </Button>
        </div>
      )}
      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar exercício"
        fields={exerciseFields}
        record={exercise}
        onSubmit={async (d) => {
          await repositories.creativeExercises.update(exercise.id, { goal: '', context: '', instructions: [], materials: undefined, ...(definedOnly(d) as Partial<CreativeExercise>) })
        }}
      />
    </article>
  )
}

function AttemptEditor({ exercise, attempt }: { exercise: CreativeExercise; attempt: ExerciseAttempt }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [answer, setAnswer] = useState(attempt.answer ?? '')
  const [reflection, setReflection] = useState(attempt.reflection ?? '')
  const { state, flush } = useAutosave({ answer, reflection }, async (v) => {
    await repositories.exerciseAttempts.update(attempt.id, { answer: v.answer || undefined, reflection: v.reflection || undefined })
  })

  const setMedia = async (ids: string[]) => {
    await repositories.exerciseAttempts.update(attempt.id, { mediaIds: ids })
    await assignMediaOwner(ids, { type: 'exerciseAttempt', id: attempt.id })
  }

  const finish = async () => {
    await flush()
    if (!answer.trim()) {
      toast.show({ tone: 'aviso', message: 'Escreva sua resposta antes de concluir.' })
      return
    }
    await repositories.exerciseAttempts.update(attempt.id, { status: 'concluido', completedAt: nowIso(), answer, reflection: reflection || undefined })
    toast.show({ message: 'Exercício concluído.' })
  }

  const discard = async () => {
    const ok = await confirm({ title: 'Descartar esta resposta?', message: 'O texto e as imagens desta tentativa serão excluídos.', confirmLabel: 'Descartar', destructive: true })
    if (!ok) return
    await db.transaction('rw', db.exerciseAttempts, db.mediaAssets, async () => {
      await db.mediaAssets.bulkDelete(attempt.mediaIds ?? [])
      await db.exerciseAttempts.delete(attempt.id)
    })
    toast.show({ message: 'Resposta descartada.' })
  }

  return (
    <div className="mt-4 flex flex-col gap-5">
      <Field label="Resposta">
        {(p) => <TextArea {...p} rows={8} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Desenvolva aqui sua resposta ao desafio." />}
      </Field>
      <MediaField label="Imagens" value={attempt.mediaIds ?? []} onChange={(ids) => void setMedia(ids)} allow={{ camera: true, gallery: true }} />
      <Field label="Reflexão final" optional hint="O que funcionou, o que você faria diferente, o que aprendeu.">
        {(p) => <TextArea {...p} rows={4} value={reflection} onChange={(e) => setReflection(e.target.value)} />}
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <p className="flex-1 text-sm text-muted" role="status">
          {AUTOSAVE_LABEL[state]}
        </p>
        <Button variant="ghost" className="text-danger" onClick={() => void discard()}>
          Descartar
        </Button>
        <Button icon={<Check />} onClick={() => void finish()}>
          Concluir exercício
        </Button>
      </div>
      <p className="sr-only">Exercício: {exercise.name}</p>
    </div>
  )
}

function CompletedAttempt({ exercise, attempt }: { exercise: CreativeExercise; attempt: ExerciseAttempt }) {
  const media = useMedia(attempt.mediaIds)
  const navigate = useNavigate()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const project = useLiveQuery(
    () =>
      db.relations
        .where('[toType+toId]')
        .equals(['creativeExercise', exercise.id])
        .filter((r) => r.fromType === 'portfolioProject')
        .first(),
    [exercise.id],
  )

  const toProject = async () => {
    setBusy(true)
    try {
      const id = await attemptToProject(exercise, attempt)
      toast.show({ message: 'Rascunho de projeto criado. Revise antes de usar no portfólio.' })
      navigate(`/portfolio/${id}`)
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível criar o projeto.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="rounded-lg bg-surface p-5">
      <p className="text-sm text-muted">Concluído em {attempt.completedAt ? formatDateTime(attempt.completedAt) : ''}</p>
      <p className="mt-2 whitespace-pre-line">{attempt.answer}</p>
      {media && media.length > 0 && (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {media.map((m) => m.kind === 'imagem' && <MediaImage key={m.id} asset={m} className="aspect-square w-full rounded-md" />)}
        </div>
      )}
      {attempt.reflection && (
        <div className="mt-3 border-t border-line pt-3">
          <p className="text-sm font-medium text-muted">Reflexão</p>
          <p className="mt-1 whitespace-pre-line">{attempt.reflection}</p>
        </div>
      )}
      <div className="mt-4">
        {project ? (
          <Button variant="secondary" size="sm" icon={<Layers />} onClick={() => navigate(`/portfolio/${project.fromId}`)}>
            Ver projeto no portfólio
          </Button>
        ) : (
          <Button variant="secondary" size="sm" icon={<Layers />} onClick={() => void toProject()} loading={busy}>
            Transformar em projeto de portfólio
          </Button>
        )}
      </div>
    </li>
  )
}
