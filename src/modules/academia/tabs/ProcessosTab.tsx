import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Exam } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListRow, RowList } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { daysBetween, formatDay, toIsoDay } from '@/utils/dates'
import { examFields } from '../data'

export function ProcessosTab() {
  const [creating, setCreating] = useState(false)
  const exams = useLiveQuery(() => db.exams.toArray(), [])
  if (!exams) return null
  const today = toIsoDay(new Date())
  const upcoming = exams.filter((e) => !e.examDate || e.examDate >= today).sort((a, b) => (a.examDate ?? '9999').localeCompare(b.examDate ?? '9999'))
  const past = exams.filter((e) => e.examDate && e.examDate < today).sort((a, b) => b.examDate!.localeCompare(a.examDate!))

  const row = (e: Exam) => {
    const days = e.examDate ? daysBetween(today, e.examDate) : undefined
    return (
      <li key={e.id}>
        <ListRow
          to={`/academia/processo/${e.id}`}
          title={e.institution}
          meta={[e.intendedCourse, e.mockResults?.length ? `${e.mockResults.length} simulados` : null, e.result ? `resultado: ${e.result}` : null].filter(Boolean).join(', ')}
          trailing={e.examDate ? (days !== undefined && days >= 0 ? (days === 0 ? 'hoje' : `em ${days} dias`) : formatDay(e.examDate)) : 'sem data'}
        />
      </li>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
          Novo processo
        </Button>
      </div>
      {exams.length === 0 ? (
        <EmptyState title="Nenhum processo seletivo" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Adicionar processo</Button>}>
          Organize a preparação para vestibulares, ENEM e outras seleções: data da prova, conteúdos exigidos, plano de estudo, simulados e resultados. As datas são as que você informar; o app não consulta editais.
        </EmptyState>
      ) : (
        <>
          {upcoming.length > 0 && <RowList>{upcoming.map(row)}</RowList>}
          {past.length > 0 && (
            <section>
              <h3 className="mb-1 text-sm font-medium text-muted">Já realizados</h3>
              <RowList>{past.map(row)}</RowList>
            </section>
          )}
        </>
      )}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo processo seletivo"
        fields={examFields}
        submitLabel="Adicionar"
        successMessage="Processo adicionado."
        onSubmit={async (d) => {
          await repositories.exams.create(d as Omit<Exam, 'id' | 'createdAt' | 'updatedAt'>)
        }}
      />
    </div>
  )
}
