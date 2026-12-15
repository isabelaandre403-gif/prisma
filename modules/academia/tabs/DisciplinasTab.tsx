import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Subject } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListRow, RowList } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { subjectFields, withOptions } from '../data'
import { useCourseOptions } from '../hooks'

export function DisciplinasTab() {
  const [creating, setCreating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const courseOptions = useCourseOptions()
  const data = useLiveQuery(async () => {
    const [subjects, tasks, courses] = await Promise.all([db.subjects.orderBy('name').toArray(), db.academicTasks.filter((t) => !t.done).toArray(), db.courses.toArray()])
    const open = new Map<string, number>()
    for (const t of tasks) if (t.subjectId) open.set(t.subjectId, (open.get(t.subjectId) ?? 0) + 1)
    return { subjects, open, courses: new Map(courses.map((c) => [c.id, c.name])) }
  }, [])

  if (!data) return null
  const active = data.subjects.filter((s) => !s.archived)
  const archived = data.subjects.filter((s) => s.archived)

  const groups = new Map<string, Subject[]>()
  for (const s of active) {
    const key = s.courseId ? (data.courses.get(s.courseId) ?? 'Outras') : 'Sem formação definida'
    groups.set(key, [...(groups.get(key) ?? []), s])
  }

  const row = (s: Subject) => (
    <li key={s.id}>
      <ListRow
        to={`/academia/disciplina/${s.id}`}
        title={s.name}
        meta={[s.contents?.length ? `${s.contents.length} conteúdos` : null, data.open.get(s.id) ? `${data.open.get(s.id)} atividades em aberto` : null].filter(Boolean).join(', ') || 'Sem atividades em aberto'}
      />
    </li>
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
          Nova disciplina
        </Button>
      </div>
      {data.subjects.length === 0 ? (
        <EmptyState title="Nenhuma disciplina cadastrada" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Adicionar disciplina</Button>}>
          Cadastre as matérias que está cursando ou estudando por conta própria, com os conteúdos de cada uma. Depois, ligue tarefas e sessões de estudo a elas.
        </EmptyState>
      ) : (
        [...groups.entries()].map(([group, subjects]) => (
          <section key={group}>
            {groups.size > 1 && <h3 className="mb-1 text-sm font-medium text-muted">{group}</h3>}
            <RowList>{subjects.map(row)}</RowList>
          </section>
        ))
      )}
      {archived.length > 0 && (
        <div>
          <button className="text-sm font-medium text-muted hover:text-ink" onClick={() => setShowArchived((v) => !v)} aria-expanded={showArchived}>
            {showArchived ? 'Ocultar arquivadas' : `Ver arquivadas (${archived.length})`}
          </button>
          {showArchived && (
            <div className="mt-2">
              <RowList>{archived.map(row)}</RowList>
            </div>
          )}
        </div>
      )}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Nova disciplina"
        fields={withOptions(subjectFields, 'courseId', courseOptions).filter((f) => f.name !== 'archived')}
        submitLabel="Adicionar"
        successMessage="Disciplina adicionada."
        onSubmit={async (data) => {
          await repositories.subjects.create(data as Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>)
        }}
      />
    </div>
  )
}
