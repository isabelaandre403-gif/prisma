import type { StudySession } from '@/types/entities'
import { repositories } from '@/database/repositories'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { Button } from '@/components/ui/Button'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { sessionFields, withOptions } from './data'
import { useStudyTopicOptions, useSubjectOptions } from './hooks'

/** Registrar ou editar uma sessão de estudo (Academia e Quadro de Estudos). */
export function SessionSheet({
  open,
  onClose,
  record,
  hideTopic,
  title,
  intro,
}: {
  open: boolean
  onClose: () => void
  record?: Partial<StudySession> & { id?: string }
  /** Na página de um assunto, o vínculo já está definido. */
  hideTopic?: boolean
  /** Título próprio (por exemplo, depois do cronômetro). */
  title?: string
  intro?: string
}) {
  const subjectOptions = useSubjectOptions(true)
  const topicOptions = useStudyTopicOptions(record?.studyTopicId)
  const remove = useDeleteAction()
  const id = record?.id
  let fields = withOptions(withOptions(sessionFields, 'subjectId', subjectOptions), 'studyTopicId', topicOptions)
  if (hideTopic) fields = fields.filter((f) => f.name !== 'studyTopicId')

  return (
    <EntityFormSheet
      open={open}
      onClose={onClose}
      title={title ?? (id ? 'Editar sessão' : 'Registrar sessão de estudo')}
      description={intro}
      fields={fields}
      record={record}
      submitLabel={id ? 'Salvar' : 'Registrar'}
      successMessage={id ? 'Sessão atualizada.' : 'Sessão registrada.'}
      onSubmit={async (d) => {
        // O assunto fixado pela página do Mapa entra mesmo sem aparecer no formulário.
        const data = hideTopic ? { ...d, studyTopicId: record?.studyTopicId } : d
        if (id) await repositories.studySessions.update(id, data)
        else await repositories.studySessions.create({ ...data, origin: 'manual' } as Omit<StudySession, 'id' | 'createdAt' | 'updatedAt'>)
      }}
      secondaryAction={
        id ? (
          <Button
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              if (await remove({ title: 'Excluir sessão?', message: 'Esta sessão de estudo será excluída.', run: () => repositories.studySessions.remove(id) })) onClose()
            }}
          >
            Excluir
          </Button>
        ) : undefined
      }
    />
  )
}
