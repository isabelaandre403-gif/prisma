import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { AcademicTask } from '@/types/entities'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { BackLink, BulletList, TextBlock } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatMinutes } from '@/utils/dates'
import { deleteSubject, sortTasks, subjectFields, withOptions } from './data'
import { useCourseOptions, useTaskFields } from './hooks'
import { TaskList } from './TaskList'
import { NotFoundPage } from '@/app/router/NotFoundPage'

export function SubjectPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [addingTask, setAddingTask] = useState(false)
  const courseOptions = useCourseOptions()
  const taskFields = useTaskFields()
  const remove = useDeleteAction()

  const data = useLiveQuery(async () => {
    const subject = await db.subjects.get(id)
    if (!subject) return { subject: null }
    const [tasks, sessions] = await Promise.all([db.academicTasks.where('subjectId').equals(id).toArray(), db.studySessions.where('subjectId').equals(id).toArray()])
    return { subject, tasks, minutes: sessions.reduce((s, x) => s + x.minutes, 0), sessions: sessions.length }
  }, [id])

  if (!data) return null
  if (!data.subject) return <NotFoundPage />
  const { subject, tasks = [], minutes = 0, sessions = 0 } = data

  return (
    <>
      <BackLink to="/academia?aba=disciplinas" label="Disciplinas" />
      <PageHeader
        title={subject.name}
        description={sessions ? `${formatMinutes(minutes)} de estudo em ${sessions} ${sessions === 1 ? 'sessão' : 'sessões'}` : 'Nenhuma sessão de estudo registrada'}
        action={
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar
          </Button>
        }
      />
      <Section title="Conteúdos">
        {subject.contents?.length ? <BulletList items={subject.contents} /> : <p className="text-sm text-muted">Nenhum conteúdo listado. Use Editar para adicionar.</p>}
      </Section>
      {subject.notes && <TextBlock label="Anotações">{subject.notes}</TextBlock>}
      <Section
        title="Atividades"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setAddingTask(true)}>
            Adicionar
          </Button>
        }
      >
        {tasks.length ? <TaskList tasks={[...sortTasks(tasks.filter((t) => !t.done)), ...tasks.filter((t) => t.done)]} showSubject={false} /> : <p className="text-sm text-muted">Nenhuma atividade nesta disciplina.</p>}
      </Section>

      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar disciplina"
        fields={withOptions(subjectFields, 'courseId', courseOptions)}
        record={subject}
        onSubmit={async (d) => {
          await repositories.subjects.update(subject.id, d)
        }}
        secondaryAction={
          <Button
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              const ok = await remove({
                title: 'Excluir disciplina?',
                message: 'A disciplina será excluída. Atividades e sessões de estudo ligadas a ela continuam salvas, sem disciplina.',
                run: () => deleteSubject(subject.id),
              })
              if (ok) navigate('/academia?aba=disciplinas')
            }}
          >
            Excluir
          </Button>
        }
      />
      <EntityFormSheet
        open={addingTask}
        onClose={() => setAddingTask(false)}
        title={`Nova atividade em ${subject.name}`}
        fields={taskFields.filter((f) => f.name !== 'subjectId')}
        submitLabel="Adicionar"
        successMessage="Atividade adicionada."
        onSubmit={async (d) => {
          await repositories.academicTasks.create({ ...(d as Omit<AcademicTask, 'id' | 'createdAt' | 'updatedAt' | 'done'>), subjectId: subject.id, done: false })
        }}
      />
    </>
  )
}
