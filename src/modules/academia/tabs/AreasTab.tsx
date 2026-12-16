import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { db } from '@/database/db'
import type { NewRecord, Area } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { ListRow, RowList } from '@/components/ui/Collection'
import { Section } from '@/components/layout/PageHeader'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { createArea } from '@/services/areas'
import { areaFields } from '../data'
import { FormacaoTab } from './FormacaoTab'

/** Áreas de interesse e, abaixo, formações e trilhas. */
export function AreasTab() {
  const [creating, setCreating] = useState(false)
  const [showArchived, setShowArchived] = useState(false)
  const data = useLiveQuery(async () => {
    const [areas, topics, subjects, courses] = await Promise.all([db.areas.toArray(), db.studyTopics.toArray(), db.subjects.toArray(), db.courses.toArray()])
    const count = (rows: { areaId?: string }[]) => {
      const m = new Map<string, number>()
      for (const r of rows) if (r.areaId) m.set(r.areaId, (m.get(r.areaId) ?? 0) + 1)
      return m
    }
    return {
      areas: areas.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      onBoard: count(topics.filter((t) => t.stage)),
      topics: count(topics),
      subjects: count(subjects),
      courses: count(courses),
    }
  }, [])
  if (!data) return null
  const active = data.areas.filter((a) => !a.archived)
  const archived = data.areas.filter((a) => a.archived)

  const row = (a: Area) => (
    <li key={a.id}>
      <ListRow
        to={`/academia/area/${a.id}`}
        title={a.name}
        meta={
          [
            data.onBoard.get(a.id) ? `${data.onBoard.get(a.id)} no quadro` : null,
            data.topics.get(a.id) ? `${data.topics.get(a.id)} assuntos` : null,
            data.subjects.get(a.id) ? `${data.subjects.get(a.id)} disciplinas` : null,
            data.courses.get(a.id) ? `${data.courses.get(a.id)} formações e trilhas` : null,
          ]
            .filter(Boolean)
            .join(' · ') || 'Ainda vazia'
        }
      />
    </li>
  )

  return (
    <div className="flex flex-col gap-8">
      <Section
        title="Áreas de interesse"
        aside={
          <Button size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Nova área
          </Button>
        }
      >
        {data.areas.length === 0 ? (
          <EmptyState title="Nenhuma área ainda" action={<Button icon={<Plus />} onClick={() => setCreating(true)}>Criar área</Button>}>
            Áreas organizam tudo o que você estuda: Física, Marketing, Matemática, Engenharia Aeroespacial… Você pode ter quantas quiser, cada uma com suas formações, trilhas, disciplinas e assuntos.
          </EmptyState>
        ) : (
          <RowList>{active.map(row)}</RowList>
        )}
        {archived.length > 0 && (
          <div className="mt-3">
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
      </Section>

      <Section title="Formações e trilhas">
        <FormacaoTab />
      </Section>

      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Nova área de interesse"
        fields={areaFields}
        submitLabel="Criar área"
        successMessage="Área criada."
        onSubmit={async (d) => {
          await createArea(d as NewRecord<Area>)
        }}
      />
    </div>
  )
}
