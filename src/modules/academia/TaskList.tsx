import { useState } from 'react'
import { Check, ExternalLink } from 'lucide-react'
import type { AcademicTask } from '@/types/entities'
import { RowList, Badge } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { Button } from '@/components/ui/Button'
import { repositories } from '@/database/repositories'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatDay, toIsoDay, daysBetween } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { taskKindLabel, toggleTask } from './data'
import { useStudyTopicNames, useSubjectNames, useTaskFields } from './hooks'

/** Lista de tarefas com marcação de concluída e edição em painel. */
export function TaskList({ tasks, showSubject = true, showTopic = true }: { tasks: AcademicTask[]; showSubject?: boolean; showTopic?: boolean }) {
  const [editing, setEditing] = useState<AcademicTask | null>(null)
  const names = useSubjectNames()
  const topicNames = useStudyTopicNames()
  const fields = useTaskFields(true, editing?.studyTopicId)
  const remove = useDeleteAction()
  const today = toIsoDay(new Date())

  return (
    <>
      <RowList>
        {tasks.map((task) => {
          const diff = task.dueDate ? daysBetween(today, task.dueDate) : undefined
          return (
            <li key={task.id} className="flex items-center gap-1">
              <button
                role="checkbox"
                aria-checked={task.done}
                aria-label={task.done ? `Reabrir ${task.title}` : `Concluir ${task.title}`}
                onClick={() => void toggleTask(task)}
                className="-ml-2.5 grid size-11 shrink-0 place-items-center"
              >
                <span className={cx('grid size-5 place-items-center rounded-full border-2 transition-colors', task.done ? 'border-success bg-success text-bg' : 'border-muted')}>
                  {task.done && <Check className="size-3" strokeWidth={3} />}
                </span>
              </button>
              <button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left" onClick={() => setEditing(task)}>
                <span className="min-w-0 flex-1">
                  <span className={cx('block', task.done && 'text-muted line-through decoration-line')}>{task.title}</span>
                  <span className="mt-0.5 block text-sm text-muted">
                    {taskKindLabel(task.kind)}
                    {showSubject && task.subjectId && names.get(task.subjectId) ? ` em ${names.get(task.subjectId)}` : ''}
                    {showTopic && task.studyTopicId && topicNames.get(task.studyTopicId) ? ` · ${topicNames.get(task.studyTopicId)}` : ''}
                  </span>
                </span>
                {task.dueDate && !task.done && (
                  <Badge tone={diff !== undefined && diff < 0 ? 'alerta' : diff !== undefined && diff <= 2 ? 'luz' : 'neutro'}>
                    {diff !== undefined && diff < 0 ? `prazo foi ${formatDay(task.dueDate)}` : formatDay(task.dueDate)}
                  </Badge>
                )}
              </button>
              {task.url && (
                <a href={task.url} target="_blank" rel="noreferrer" aria-label="Abrir link (precisa de internet)" className="grid size-11 place-items-center text-muted hover:text-ink">
                  <ExternalLink className="size-4" />
                </a>
              )}
            </li>
          )
        })}
      </RowList>
      <EntityFormSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Editar atividade"
        fields={fields}
        record={editing ?? undefined}
        onSubmit={async (data) => {
          if (editing) await repositories.academicTasks.update(editing.id, data)
        }}
        secondaryAction={
          <Button
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              if (!editing) return
              const ok = await remove({ title: 'Excluir atividade?', message: `"${editing.title}" será excluída.`, run: () => repositories.academicTasks.remove(editing.id) })
              if (ok) setEditing(null)
            }}
          >
            Excluir
          </Button>
        }
      />
    </>
  )
}
