import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { db } from '@/database/db'
import type { Area, NewRecord } from '@/types/entities'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { BackLink, Badge, ListRow, RowList, TextBlock } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useToast } from '@/components/feedback/ToastProvider'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { DatabaseError } from '@/database/errors'
import { deleteArea, updateArea } from '@/services/areas'
import { isMastered, STAGES } from '@/services/studyMap'
import { DIFFICULTY_LABEL } from '@/data/exercises'
import { formatMinutes } from '@/utils/dates'
import { NotFoundPage } from '@/app/router/NotFoundPage'
import { areaFields } from './data'
import { FormacaoTab } from './tabs/FormacaoTab'
import { TopicFormSheet } from './mapa/TopicFormSheet'

/** Página de uma área: progresso, assuntos por etapa, disciplinas, formações e trilhas. */
export function AreaPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const remove = useDeleteAction()
  const [editing, setEditing] = useState(false)
  const [addingTopic, setAddingTopic] = useState(false)

  const data = useLiveQuery(async () => {
    const area = await db.areas.get(id)
    if (!area) return { area: null }
    const [topics, subjects] = await Promise.all([db.studyTopics.where('areaId').equals(id).toArray(), db.subjects.where('areaId').equals(id).toArray()])
    const topicIds = new Set(topics.map((t) => t.id))
    const sessions = await db.studySessions.where('studyTopicId').anyOf([...topicIds]).toArray()
    return {
      area,
      topics,
      subjects: subjects.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      minutes: sessions.reduce((a, s) => a + s.minutes, 0),
    }
  }, [id])

  useEffect(() => {
    if (data?.area) document.title = `${data.area.name} · PRISMA`
  }, [data?.area])

  if (!data) return null
  if (!data.area) return <NotFoundPage />
  const { area, topics = [], subjects = [], minutes = 0 } = data
  const onBoard = topics.filter((t) => t.stage)
  const mastered = topics.filter((t) => isMastered(t.mastery)).length

  const toggleArchive = async () => {
    await updateArea(area.id, { archived: !area.archived })
    toast.show({ message: area.archived ? 'Área reativada.' : 'Área arquivada. Nada foi apagado.' })
  }

  return (
    <>
      <BackLink to="/academia?aba=formacao" label="Áreas e trilhas" />
      <PageHeader
        title={area.name}
        description={[
          onBoard.length ? `${onBoard.length} no quadro` : 'Nada no quadro',
          `${topics.length} ${topics.length === 1 ? 'assunto' : 'assuntos'}`,
          mastered ? `${mastered} dominados` : null,
          minutes ? `${formatMinutes(minutes)} de estudo` : null,
        ]
          .filter(Boolean)
          .join(' · ')}
        action={
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar
          </Button>
        }
      />
      <div className="-mt-3 mb-4 flex flex-wrap gap-2">
        {area.archived && <Badge>Arquivada</Badge>}
        {area.level && <Badge>{DIFFICULTY_LABEL[area.level]}</Badge>}
      </div>
      <div className="max-w-[68ch]">
        <TextBlock label="Objetivo">{area.goal}</TextBlock>
        <TextBlock label="Descrição">{area.description}</TextBlock>
      </div>

      <Section
        title="Assuntos no quadro"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setAddingTopic(true)}>
            Novo assunto
          </Button>
        }
      >
        {onBoard.length === 0 ? (
          <p className="text-sm text-muted">
            Nenhum assunto desta área no quadro.{' '}
            {topics.length > 0 && (
              <Link to={`/academia?aba=mapa&vista=biblioteca&area=${encodeURIComponent(area.name)}`} className="text-accent underline-offset-2 hover:underline">
                Ver os {topics.length} assuntos na biblioteca
              </Link>
            )}
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {STAGES.map((s) => {
              const items = onBoard.filter((t) => t.stage === s.value)
              if (!items.length) return null
              return (
                <div key={s.value}>
                  <h3 className="mb-1 text-sm font-medium text-muted">
                    {s.number}. {s.label} <span className="tabular-nums">{items.length}</span>
                  </h3>
                  <RowList>
                    {items.map((t) => (
                      <li key={t.id}>
                        <ListRow to={`/academia/mapa/${t.id}`} title={t.title} trailing={isMastered(t.mastery) ? <Badge tone="ok">Dominado</Badge> : undefined} />
                      </li>
                    ))}
                  </RowList>
                </div>
              )
            })}
            <Link to={`/academia?aba=mapa&area=${encodeURIComponent(area.name)}`} className="text-sm text-accent underline-offset-2 hover:underline">
              Abrir o quadro só com esta área
            </Link>
          </div>
        )}
      </Section>

      <Section title="Disciplinas">
        {subjects.length ? (
          <RowList>
            {subjects.map((s) => (
              <li key={s.id}>
                <ListRow to={`/academia/disciplina/${s.id}`} title={s.name} muted={s.archived} />
              </li>
            ))}
          </RowList>
        ) : (
          <p className="text-sm text-muted">Nenhuma disciplina nesta área. Ao cadastrar uma disciplina, escolha esta área.</p>
        )}
      </Section>

      <Section title="Formações e trilhas">
        <FormacaoTab areaId={area.id} />
      </Section>

      <div className="mt-8 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" icon={area.archived ? <ArchiveRestore /> : <Archive />} onClick={toggleArchive}>
          {area.archived ? 'Reativar área' : 'Arquivar área'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          icon={<Trash2 />}
          onClick={async () => {
            try {
              if (await remove({ title: 'Excluir área?', message: 'Só é possível excluir uma área vazia. Áreas com conteúdo podem ser arquivadas.', run: () => deleteArea(area.id) }))
                navigate('/academia?aba=formacao')
            } catch (e) {
              toast.show({ tone: 'erro', message: e instanceof DatabaseError ? e.userMessage : 'Não foi possível excluir.' })
            }
          }}
        >
          Excluir
        </Button>
      </div>

      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar área"
        fields={areaFields}
        record={area}
        successMessage="Área salva."
        onSubmit={async (d) => {
          await updateArea(area.id, d as Partial<NewRecord<Area>>)
        }}
      />
      <TopicFormSheet open={addingTopic} onClose={() => setAddingTopic(false)} defaults={{ area: area.name }} openAfterCreate={false} />
    </>
  )
}
