import { useNavigate } from 'react-router-dom'
import type { StudyStage, StudyTopic } from '@/types/entities'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { createStudyTopic, updateStudyTopic, type StudyTopicInput } from '@/services/studyMap'
import { useSubjectOptions } from '../hooks'
import { useStudyAreas } from './hooks'
import { topicFields } from './fields'

/** Formulário de criação e edição de assunto. */
export function TopicFormSheet({
  open,
  onClose,
  topic,
  defaultStage,
  defaults,
  openAfterCreate = true,
}: {
  open: boolean
  onClose: () => void
  topic?: StudyTopic
  defaultStage?: StudyStage
  /** Valores iniciais de um assunto novo (por exemplo, área e disciplina já escolhidas). */
  defaults?: Partial<StudyTopic>
  openAfterCreate?: boolean
}) {
  const navigate = useNavigate()
  const areas = useStudyAreas()
  const subjects = useSubjectOptions(Boolean(topic?.subjectId))
  const fields = topicFields(areas, subjects, !topic)
  return (
    <EntityFormSheet
      open={open}
      onClose={onClose}
      title={topic ? 'Editar assunto' : 'Novo assunto'}
      description={topic ? undefined : 'Só o nome e a área são obrigatórios. O resto pode ser preenchido aos poucos.'}
      fields={fields}
      record={topic ?? { stage: defaultStage ?? 'quero-aprender', ...defaults }}
      submitLabel={topic ? 'Salvar' : 'Adicionar assunto'}
      successMessage={topic ? 'Assunto salvo.' : 'Assunto adicionado.'}
      onSubmit={async (d) => {
        // Campos vazios apagam o valor anterior (a usuária limpou o campo).
        if (topic) {
          const { subtopics: _ignored, ...patch } = d
          await updateStudyTopic(topic.id, patch as Partial<StudyTopicInput>)
        } else {
          const created = await createStudyTopic({ ...d, subtopics: (d.subtopics as string[] | undefined) ?? [] } as StudyTopicInput)
          if (openAfterCreate) navigate(`/academia/mapa/${created.id}`)
        }
      }}
    />
  )
}
