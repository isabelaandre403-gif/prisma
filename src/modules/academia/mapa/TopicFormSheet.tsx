import { useNavigate } from 'react-router-dom'
import type { StudyStage, StudyTopic } from '@/types/entities'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { createStudyTopic, updateStudyTopic, type StudyTopicInput } from '@/services/studyMap'
import { useStudyAreas } from './hooks'
import { topicFields } from './fields'

/** Formulário de criação e edição de assunto. */
export function TopicFormSheet({
  open,
  onClose,
  topic,
  defaultStage,
  openAfterCreate = true,
}: {
  open: boolean
  onClose: () => void
  topic?: StudyTopic
  defaultStage?: StudyStage
  openAfterCreate?: boolean
}) {
  const navigate = useNavigate()
  const areas = useStudyAreas()
  const fields = topicFields(areas)
  return (
    <EntityFormSheet
      open={open}
      onClose={onClose}
      title={topic ? 'Editar assunto' : 'Novo assunto'}
      description={topic ? undefined : 'Só o nome e a área são obrigatórios. O resto pode ser preenchido aos poucos.'}
      fields={fields}
      record={topic ?? { stage: defaultStage ?? 'quero-aprender' }}
      submitLabel={topic ? 'Salvar' : 'Adicionar assunto'}
      successMessage={topic ? 'Assunto salvo.' : 'Assunto adicionado.'}
      onSubmit={async (d) => {
        // Campos vazios apagam o valor anterior (a usuária limpou o campo).
        const data = { ...d, subtopics: (d.subtopics as string[] | undefined) ?? [] } as Partial<StudyTopicInput>
        if (topic) await updateStudyTopic(topic.id, data)
        else {
          const created = await createStudyTopic(data as StudyTopicInput)
          if (openAfterCreate) navigate(`/academia/mapa/${created.id}`)
        }
      }}
    />
  )
}
