import { Link } from 'react-router-dom'
import { ArrowLeftRight } from 'lucide-react'
import type { PostItColor, StudyTopic } from '@/types/entities'
import { isMastered, postItColor, postItTitle } from '@/services/studyMap'
import { cx } from '@/utils/cx'

/** Classes fixas por cor (o Tailwind precisa dos nomes completos). */
export const POSTIT_SOFT: Record<PostItColor, string> = {
  verde: 'bg-postit-verde/30 border-postit-verde',
  azul: 'bg-postit-azul/30 border-postit-azul',
  amarelo: 'bg-postit-amarelo/30 border-postit-amarelo',
  rosa: 'bg-postit-rosa/30 border-postit-rosa',
  roxo: 'bg-postit-roxo/30 border-postit-roxo',
}

export const POSTIT_SOLID: Record<PostItColor, string> = {
  verde: 'bg-postit-verde',
  azul: 'bg-postit-azul',
  amarelo: 'bg-postit-amarelo',
  rosa: 'bg-postit-rosa',
  roxo: 'bg-postit-roxo',
}

/** Etiqueta da área: a categoria é identificada por etiqueta, não pela cor. */
export function AreaTag({ area, className }: { area: string; className?: string }) {
  return <span className={cx('inline-block max-w-full rounded-md border border-line bg-surface/70 px-2 py-0.5 text-xs leading-snug text-muted', className)}>{area}</span>
}

/** Cartão do quadro: título curto, área e pouca coisa mais. */
export function TopicCard({ topic, onMove, draggable, subtopics = 0 }: { topic: StudyTopic; onMove: () => void; draggable?: boolean; subtopics?: number }) {
  const title = postItTitle(topic)
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', topic.id)
        e.dataTransfer.effectAllowed = 'move'
      }}
      className={cx('group relative rounded-md border-l-4 p-3 pr-11', POSTIT_SOFT[postItColor(topic)], draggable && 'cursor-grab active:cursor-grabbing')}
    >
      <Link to={`/academia/mapa/${topic.id}`} draggable={false} className="block after:absolute after:inset-0 after:content-['']" aria-label={`${topic.title}, ${topic.area}`}>
        <span className="block leading-snug font-medium">{title}</span>
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {topic.area && <AreaTag area={topic.area} />}
        {topic.priority === 'alta' && <span className="rounded-full bg-ink/10 px-2 py-0.5 text-xs font-medium">Prioridade alta</span>}
        {isMastered(topic.mastery) && <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">Dominado</span>}
        {subtopics > 0 && <span className="text-xs text-muted">{subtopics === 1 ? '1 subtema' : `${subtopics} subtemas`}</span>}
      </div>
      <button
        type="button"
        onClick={onMove}
        aria-label={`Mover ${title}`}
        title="Mover para outra etapa"
        className="absolute top-1.5 right-1.5 z-10 grid size-9 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
      >
        <ArrowLeftRight className="size-4" />
      </button>
    </div>
  )
}
