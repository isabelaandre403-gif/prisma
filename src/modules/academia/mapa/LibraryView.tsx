import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftRight, Plus } from 'lucide-react'
import type { StudyTopic } from '@/types/entities'
import { STUDY_LIBRARY } from '@/data/study-map'
import { Badge, FilterChips } from '@/components/ui/Collection'
import { Button } from '@/components/ui/Button'
import { isMastered, postItTitle, stageLabel, STAGE_BY_VALUE } from '@/services/studyMap'

type Show = 'todos' | 'fora' | 'quadro'

/**
 * Biblioteca permanente: todos os assuntos, da biblioteca inicial e próprios,
 * agrupados por área. Daqui a usuária leva assuntos para o quadro.
 */
export function LibraryView({ topics, total, onOpenMover }: { topics: StudyTopic[]; total: number; onOpenMover: (t: StudyTopic) => void }) {
  const [show, setShow] = useState<Show>('todos')
  const visible = topics.filter((t) => show === 'todos' || (show === 'quadro' ? t.stage : !t.stage))

  const groups = useMemo(() => {
    const letters = new Map(STUDY_LIBRARY.map((a) => [a.name, a.letter]))
    const map = new Map<string, StudyTopic[]>()
    for (const t of visible) map.set(t.area, [...(map.get(t.area) ?? []), t])
    return [...map.entries()]
      .map(([area, items]) => ({ area, letter: letters.get(area), items: items.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')) }))
      .sort((a, b) => (a.letter ?? 'ZZ').localeCompare(b.letter ?? 'ZZ') || a.area.localeCompare(b.area, 'pt-BR'))
  }, [visible])

  return (
    <div className="flex flex-col gap-4">
      <FilterChips
        label="Mostrar"
        value={show}
        onChange={setShow}
        options={[
          { value: 'todos', label: 'Todos', count: topics.length },
          { value: 'fora', label: 'Fora do quadro', count: topics.filter((t) => !t.stage).length },
          { value: 'quadro', label: 'No quadro', count: topics.filter((t) => t.stage).length },
        ]}
      />
      <p className="text-sm text-muted">
        {visible.length === total ? `${total} assuntos na biblioteca.` : `${visible.length} de ${total} assuntos.`} Nada aqui tem ordem obrigatória: escolha o que levar para o quadro.
      </p>
      {groups.length === 0 && <p className="text-muted">Nenhum assunto encontrado.</p>}
      {groups.map((g) => (
        <section key={g.area} aria-labelledby={`area-${g.area}`}>
          <h3 id={`area-${g.area}`} className="mb-1 flex items-baseline gap-2 text-base font-semibold">
            {g.letter && <span className="text-sm font-normal text-muted">{g.letter}.</span>}
            {g.area}
            <span className="text-sm font-normal text-muted">{g.items.length}</span>
          </h3>
          <ul className="flex flex-col divide-y divide-line border-y border-line">
            {g.items.map((t) => (
              <li key={t.id} className="flex items-center gap-2">
                <Link to={`/academia/mapa/${t.id}`} className="min-w-0 flex-1 py-3 hover:text-accent">
                  <span className="block">{t.title}</span>
                  {postItTitle(t) !== t.title && <span className="block text-sm text-muted">Post-it: {postItTitle(t)}</span>}
                </Link>
                {isMastered(t.mastery) && <Badge tone="ok">Dominado</Badge>}
                {t.stage ? (
                  <Button variant="ghost" size="sm" icon={<ArrowLeftRight />} onClick={() => onOpenMover(t)} aria-label={`Mover ${t.title}, agora em ${stageLabel(t.stage)}`}>
                    <span className="max-w-32 truncate">
                      {STAGE_BY_VALUE[t.stage].number}. {stageLabel(t.stage)}
                    </span>
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" icon={<Plus />} onClick={() => onOpenMover(t)} aria-label={`Levar ${t.title} para o quadro`}>
                    Quadro
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
