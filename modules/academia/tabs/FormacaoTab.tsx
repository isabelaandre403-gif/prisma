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
import { courseFields, courseStatusLabel, deleteCourse, saveCourse } from '../data'

export function FormacaoTab() {
  const [form, setForm] = useState<{ record?: Course & { institutionName?: string } } | null>(null)
  const remove = useDeleteAction()
  const data = useLiveQuery(async () => {
    const [courses, institutions] = await Promise.all([db.courses.toArray(), db.institutions.toArray()])
    const order = ['cursando', 'pretendido', 'trancado', 'concluido', 'interrompido']
    return {
      courses: courses.sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status)),
      inst: new Map(institutions.map((i) => [i.id, i.name])),
    }
  }, [])
  if (!data) return null

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end">
        <Button size="sm" icon={<Plus />} onClick={() => setForm({})}>
          Nova formação
        </Button>
      </div>
      {data.courses.length === 0 ? (
        <EmptyState title="Nenhuma formação cadastrada" action={<Button icon={<Plus />} onClick={() => setForm({})}>Cadastrar formação</Button>}>
          Registre o curso atual e também os que pretende fazer em outras instituições. Essas informações alimentam o currículo na Carreira.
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
                    <p className="text-muted">{c.institutionId ? data.inst.get(c.institutionId) : ''}</p>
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
        title={form?.record ? 'Editar formação' : 'Nova formação'}
        fields={courseFields}
        record={form?.record}
        submitLabel={form?.record ? 'Salvar' : 'Cadastrar'}
        successMessage="Formação salva."
        onSubmit={(d) => saveCourse(d, form?.record?.id)}
        secondaryAction={
          form?.record ? (
            <Button
              variant="ghost"
              className="text-danger"
              onClick={async () => {
                const id = form.record!.id
                if (await remove({ title: 'Excluir formação?', message: 'A formação será excluída. As disciplinas ligadas a ela continuam salvas.', run: () => deleteCourse(id) })) setForm(null)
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
