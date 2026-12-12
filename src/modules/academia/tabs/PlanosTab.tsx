import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { StudyPlan, StudyPlanScope } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge, BulletList, FilterChips } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatDay, formatMinutes, toIsoDay } from '@/utils/dates'
import { PLAN_SCOPES, planFields } from '../data'

type Filter = 'todos' | StudyPlanScope

export function PlanosTab() {
  const [filter, setFilter] = useState<Filter>('todos')
  const [form, setForm] = useState<{ record?: StudyPlan } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [plans, sessions] = await Promise.all([db.studyPlans.toArray(), db.studySessions.toArray()])
    return { plans: plans.sort((a, b) => (b.periodStart ?? b.createdAt).localeCompare(a.periodStart ?? a.createdAt)), sessions }
  }, [])
  if (!data) return null

  const today = toIsoDay(new Date())
  const visible = data.plans.filter((p) => filter === 'todos' || p.scope === filter)
  const studied = (p: StudyPlan) =>
    p.periodStart && p.periodEnd ? data.sessions.filter((s) => s.date >= p.periodStart! && s.date <= p.periodEnd!).reduce((a, s) => a + s.minutes, 0) : null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <FilterChips<Filter> label="Tipo de plano" value={filter} onChange={setFilter} options={[{ value: 'todos', label: 'Todos' }, ...PLAN_SCOPES.map((s) => ({ value: s.value, label: s.label.replace('Plano ', '').replace(' de aprendizagem', 's') }))]} />
        <Button size="sm" icon={<Plus />} onClick={() => setForm({})} className="shrink-0">
          Novo
        </Button>
      </div>
      {data.plans.length === 0 ? (
        <EmptyState title="Nenhum plano ainda" action={<Button icon={<Plus />} onClick={() => setForm({})}>Criar plano</Button>}>
          Monte planos da semana ou do mês com conteúdos prioritários e horários livres, ou registre objetivos de aprendizagem de prazo mais longo. Com datas definidas, o plano mostra quanto você estudou no período.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((p) => {
            const current = p.periodStart && p.periodEnd && p.periodStart <= today && today <= p.periodEnd
            const minutes = studied(p)
            return (
              <li key={p.id}>
                <button onClick={() => setForm({ record: p })} className="w-full rounded-lg bg-surface p-4 text-left transition-colors hover:bg-raised">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={current ? 'luz' : 'neutro'}>{current ? 'Em andamento' : PLAN_SCOPES.find((s) => s.value === p.scope)?.label}</Badge>
                    {p.periodStart && (
                      <span className="text-sm text-muted">
                        {formatDay(p.periodStart)}
                        {p.periodEnd ? ` a ${formatDay(p.periodEnd)}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 font-display text-lg">{p.title}</p>
                  {p.priorities?.length ? (
                    <div className="mt-2 text-sm">
                      <BulletList items={p.priorities.slice(0, 5)} />
                    </div>
                  ) : null}
                  {minutes !== null && <p className="mt-3 text-sm text-muted">Estudo registrado no período: {formatMinutes(minutes)}</p>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record ? 'Editar plano' : 'Novo plano'}
        fields={planFields}
        record={form?.record ?? (filter !== 'todos' ? { scope: filter } : undefined)}
        submitLabel={form?.record ? 'Salvar' : 'Criar'}
        successMessage="Plano salvo."
        onSubmit={async (d) => {
          if (form?.record) await repositories.studyPlans.update(form.record.id, d)
          else await repositories.studyPlans.create(d as Omit<StudyPlan, 'id' | 'createdAt' | 'updatedAt'>)
        }}
        secondaryAction={
          form?.record ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record!.id
                if (await remove({ title: 'Excluir plano?', message: `"${form.record!.title}" será excluído.`, run: () => repositories.studyPlans.remove(id) })) setForm(null)
              }}
            >
              Excluir
            </Button>
          ) : undefined
        }
      />
    </div>
  )
}
