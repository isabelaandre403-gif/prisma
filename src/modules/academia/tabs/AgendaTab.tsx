import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { AcademicTask, AcademicTaskKind } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { FilterChips } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { TASK_KINDS, sortTasks, taskFields, withOptions } from '../data'
import { useSubjectOptions } from '../hooks'
import { TaskList } from '../TaskList'

type Filter = 'todas' | AcademicTaskKind

export function AgendaTab() {
  const [filter, setFilter] = useState<Filter>('todas')
  const [creating, setCreating] = useState(false)
  const [showDone, setShowDone] = useState(false)
  const subjectOptions = useSubjectOptions()
  const tasks = useLiveQuery(() => db.academicTasks.toArray(), [])

  if (!tasks) return null
  const visible = tasks.filter((t) => filter === 'todas' || t.kind === filter)
  const pending = sortTasks(visible.filter((t) => !t.done))
  const done = visible.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">{pending.length === 1 ? '1 atividade em aberto' : `${pending.length} atividades em aberto`}</p>
        <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
          Nova atividade
        </Button>
      </div>
      {tasks.length > 0 && (
        <FilterChips<Filter>
          label="Tipo de atividade"
          value={filter}
          onChange={setFilter}
          options={[{ value: 'todas', label: 'Todas' }, ...TASK_KINDS.map((k) => ({ value: k.value, label: k.label, count: tasks.filter((t) => t.kind === k.value && !t.done).length }))]}
        />
      )}

      {tasks.length === 0 ? (
        <EmptyState title="Nenhuma atividade ainda" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Adicionar a primeira</Button>}>
          Registre tarefas, provas, trabalhos, leituras e materiais. As que têm prazo aparecem em ordem, das mais próximas para as mais distantes.
        </EmptyState>
      ) : pending.length === 0 ? (
        <p className="text-muted">Nada em aberto {filter === 'todas' ? '' : 'neste tipo'}.</p>
      ) : (
        <TaskList tasks={pending} />
      )}

      {done.length > 0 && (
        <div>
          <button className="text-sm font-medium text-muted hover:text-ink" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
            {showDone ? 'Ocultar concluídas' : `Ver concluídas (${done.length})`}
          </button>
          {showDone && (
            <div className="mt-2">
              <TaskList tasks={done.slice(0, 50)} />
            </div>
          )}
        </div>
      )}

      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Nova atividade"
        fields={withOptions(taskFields, 'subjectId', subjectOptions)}
        record={filter !== 'todas' ? { kind: filter } : undefined}
        submitLabel="Adicionar"
        successMessage="Atividade adicionada."
        onSubmit={async (data) => {
          await repositories.academicTasks.create({ ...(data as Omit<AcademicTask, 'id' | 'createdAt' | 'updatedAt' | 'done'>), done: false })
        }}
      />
    </div>
  )
}
