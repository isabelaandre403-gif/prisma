import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import type { Course } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Collection'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useDeleteAction } from '@/hooks/useDeleteAction'
import { formatDay } from '@/utils/dates'
import { courseFields, courseKindLabel, courseStatusLabel, deleteCourse, saveCourse, withOptions } from '../data'
import { useAreaOptions } from '../hooks'

/** Formações acadêmicas e trilhas independentes. Com `areaId`, mostra só as da área. */
export function FormacaoTab({ areaId }: { areaId?: string } = {}) {
  const areaOptions = useAreaOptions()
  const [form, setForm] = useState<{ record?: Course & { institutionName?: string } } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [all, institutions, areas] = await Promise.all([db.courses.toArray(), db.institutions.toArray(), db.areas.toArray()])
    const courses = areaId ? all.filter((c) => c.areaId === areaId) : all
    const order = ['cursando', 'pretendido', 'trancado', 'concluido', 'interrompido']
    return {
      areas: new Map(areas.map((a) => [a.id, a.name])),
      courses: courses.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)),
      inst: new Map(institutions.map((i) => [i.id, i.name])),
    }
  }, [areaId])
  if (!data) return null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setForm({})}>
          Nova formação ou trilha
        </Button>
      </div>
      {data.courses.length === 0 ? (
        <EmptyState title="Nenhuma formação ou trilha" action={<Button icon={<Plus />} onClick={() => setForm({})}>Cadastrar</Button>}>
          Formação acadêmica é um curso numa instituição (entra no currículo). Trilha independente é um caminho de estudo que você mesma monta, como "Física por conta própria".
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.courses.map((c) => (
            <li key={c.id}>
              <button
                onClick={() => setForm({ record: { ...c, institutionName: c.institutionId ? data.inst.get(c.institutionId) : '' } })}
                className="w-full rounded-lg bg-surface p-4 text-left transition-colors hover:bg-raised"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg">{c.name}</p>
                    <p className="text-muted">
                      {[courseKindLabel(c.kind), c.institutionId ? data.inst.get(c.institutionId) : null, !areaId && c.areaId ? data.areas.get(c.areaId) : null].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <Badge tone={c.status === 'cursando' ? 'luz' : c.status === 'concluido' ? 'ok' : 'neutro'}>{courseStatusLabel(c.status)}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted">
                  {[c.modality, c.period, c.startDate && `início ${formatDay(c.startDate)}`, c.expectedEndDate && `conclusão prevista ${formatDay(c.expectedEndDate)}`].filter(Boolean).join(', ')}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
      <EntityFormSheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.record ? 'Editar formação ou trilha' : 'Nova formação ou trilha'}
        fields={withOptions(courseFields, 'areaId', areaOptions)}
        record={form?.record ?? { kind: 'formal', status: 'cursando', ...(areaId ? { areaId } : {}) }}
        submitLabel={form?.record ? 'Salvar' : 'Cadastrar'}
        successMessage="Salvo."
        onSubmit={(d) => saveCourse(d, form?.record?.id)}
        secondaryAction={
          form?.record ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record!.id
                if (await remove({ title: 'Excluir?', message: 'A formação ou trilha será excluída. As disciplinas ligadas a ela continuam salvas.', run: () => deleteCourse(id) })) setForm(null)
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
