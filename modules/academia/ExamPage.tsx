import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Plus, X } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import { PageHeader, Section } from '@/components/layout/PageHeader'
import { BackLink, BulletList, TextBlock } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { daysBetween, formatDay, toIsoDay } from '@/utils/dates'
import { addMock, examFields, mockFields, removeMock } from './data'
import { NotFoundPage } from '@/app/router/NotFoundPage'

export function ExamPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [addingMock, setAddingMock] = useState(false)
  const remove = useDeleteAction()
  const exam = useLiveQuery(async () => (await db.exams.get(id)) ?? null, [id])

  if (exam === undefined) return null
  if (exam === null) return <NotFoundPage />
  const days = exam.examDate ? daysBetween(toIsoDay(new Date()), exam.examDate) : undefined

  return (
    <>
      <BackLink to="/academia?aba=processos" label="Processos seletivos" />
      <PageHeader
        title={exam.institution}
        description={[
          exam.intendedCourse,
          exam.examDate && (days !== undefined && days > 0 ? `prova em ${formatDay(exam.examDate)} (faltam ${days} dias)` : `prova em ${formatDay(exam.examDate)}`),
        ]
          .filter(Boolean)
          .join(', ')}
        action={
          <Button variant="secondary" size="sm" icon={<Pencil />} onClick={() => setEditing(true)}>
            Editar
          </Button>
        }
      />
      {exam.result && <TextBlock label="Resultado">{exam.result}</TextBlock>}
      <Section title="Conteúdos exigidos">{exam.requiredContents?.length ? <BulletList items={exam.requiredContents} /> : <p className="text-sm text-muted">Nenhum conteúdo listado.</p>}</Section>
      <Section title="Plano de preparação">{exam.preparationPlan ? <p className="whitespace-pre-line">{exam.preparationPlan}</p> : <p className="text-sm text-muted">Sem plano escrito.</p>}</Section>
      <Section
        title="Simulados"
        aside={
          <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setAddingMock(true)}>
            Adicionar
          </Button>
        }
      >
        {exam.mockResults?.length ? (
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {exam.mockResults.map((m, i) => (
              <li key={`${m.date}-${i}`} className="flex items-center gap-3 py-3">
                <span className="flex-1">
                  {m.label}
                  <span className="block text-sm text-muted">{formatDay(m.date)}</span>
                </span>
                {m.score && <span className="font-medium tabular-nums">{m.score}</span>}
                <button aria-label={`Remover ${m.label}`} className="rounded-full p-2 text-muted hover:text-danger" onClick={() => void removeMock(exam, i)}>
                  <X className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Registre os simulados para acompanhar como está indo.</p>
        )}
      </Section>
      {exam.notes && <TextBlock label="Observações">{exam.notes}</TextBlock>}

      <EntityFormSheet
        open={editing}
        onClose={() => setEditing(false)}
        title="Editar processo"
        fields={examFields}
        record={exam}
        onSubmit={async (d) => {
          await repositories.exams.update(exam.id, d)
        }}
        secondaryAction={
          <Button
            variant="ghost"
            className="text-danger"
            onClick={async () => {
              if (await remove({ title: 'Excluir processo?', message: 'O processo e os simulados registrados serão excluídos.', run: () => repositories.exams.remove(exam.id) })) navigate('/academia?aba=processos')
            }}
          >
            Excluir
          </Button>
        }
      />
      <EntityFormSheet
        open={addingMock}
        onClose={() => setAddingMock(false)}
        title="Novo simulado"
        fields={mockFields}
        record={{ date: toIsoDay(new Date()) }}
        submitLabel="Adicionar"
        successMessage="Simulado registrado."
        onSubmit={(d) => addMock(exam, d as { date: string; label: string; score?: string })}
      />
    </>
  )
}
