import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { db } from '@/database/db'
import type { StudyStage, StudyTopic } from '@/types/entities'
import { Button, IconButton } from '@/components/ui/Button'
import { SearchInput } from '@/components/ui/Collection'
import { Select } from '@/components/ui/Field'
import { useToast } from '@/components/feedback/ToastProvider'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { isMastered, STAGE_BY_VALUE, STAGES, syncStudyLibrary } from '@/services/studyMap'
import { cx } from '@/utils/cx'
import { useMover } from './Mover'
import { TopicCard } from './TopicCard'
import { TopicFormSheet } from './TopicFormSheet'
import { LibraryView } from './LibraryView'
import { useStudyAreas, useSubtopicCounts } from './hooks'

const VIEWS = [
  { value: 'quadro', label: 'Quadro' },
  { value: 'biblioteca', label: 'Biblioteca' },
] as const
type View = (typeof VIEWS)[number]['value']

const PRIORITY_ORDER = { alta: 0, media: 1, baixa: 2 } as const

export function matchesQuery(t: StudyTopic, q: string) {
  if (!q) return true
  const text = [t.title, t.postItTitle, t.description, t.area, ...t.subtopics].filter(Boolean).join(' ')
  return normalize(text).includes(normalize(q))
}
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

function sortCards(a: StudyTopic, b: StudyTopic) {
  const pa = a.priority ? PRIORITY_ORDER[a.priority] : 3
  const pb = b.priority ? PRIORITY_ORDER[b.priority] : 3
  return pa - pb || (b.stageAt ?? b.updatedAt).localeCompare(a.stageAt ?? a.updatedAt)
}

/** Quadro de Estudos: quadro das seis etapas e biblioteca de assuntos. */
export function MapaTab() {
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = (VIEWS.some((v) => v.value === params.get('vista')) ? params.get('vista') : 'quadro') as View
  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === null) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )

  const [ready, setReady] = useState(false)
  const [query, setQuery] = useState('')
  const [area, setArea] = useState(() => params.get('area') ?? '')
  const [creating, setCreating] = useState<{ stage?: StudyStage } | null>(null)
  const areas = useStudyAreas()
  const mover = useMover()
  const subtopicCounts = useSubtopicCounts()

  useEffect(() => {
    syncStudyLibrary()
      .then(() => setReady(true))
      .catch(() => {
        setReady(true)
        toast.show({ tone: 'erro', message: 'Não foi possível carregar a biblioteca do Quadro de Estudos.' })
      })
  }, [toast])

  const topics = useLiveQuery(async () => (ready ? await db.studyTopics.toArray() : undefined), [ready])
  const filtered = useMemo(() => (topics ?? []).filter((t) => (!area || t.area === area) && matchesQuery(t, query.trim())), [topics, area, query])

  if (!topics) return null
  const onBoard = topics.filter((t) => t.stage)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div role="radiogroup" aria-label="Visualização do Quadro de Estudos" className="flex w-fit gap-1 rounded-full bg-surface p-1">
          {VIEWS.map((v) => (
            <button
              key={v.value}
              role="radio"
              aria-checked={view === v.value}
              onClick={() => setParam('vista', v.value === 'quadro' ? null : v.value)}
              className={cx('h-9 rounded-full px-4 text-sm transition-colors', view === v.value ? 'bg-raised font-medium text-ink' : 'text-muted hover:text-ink')}
            >
              {v.label}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <Button icon={<Plus />} onClick={() => setCreating({})} aria-label="Adicionar assunto" className="max-sm:size-11 max-sm:px-0 max-sm:[&>span]:m-0">
            <span className="max-sm:sr-only">Adicionar assunto</span>
          </Button>
        </div>
      </div>

      <Progress topics={onBoard} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_16rem]">
        <SearchInput label="Buscar assunto ou palavra-chave" value={query} onChange={setQuery} />
        <Select aria-label="Área de conhecimento" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Todas as áreas</option>
          {areas.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </Select>
      </div>

      {view === 'quadro' && (
        <Board
          topics={filtered.filter((t) => t.stage)}
          totalOnBoard={onBoard.length}
          filtering={Boolean(query.trim() || area)}
          selected={(STAGES.find((s) => s.value === params.get('etapa'))?.value ?? 'quero-aprender') as StudyStage}
          onSelect={(s) => setParam('etapa', s === 'quero-aprender' ? null : s)}
          onMove={mover.move}
          onOpenMover={mover.open}
          onAdd={(stage) => setCreating({ stage })}
          onOpenLibrary={() => setParam('vista', 'biblioteca')}
          subtopicCounts={subtopicCounts}
        />
      )}
      {view === 'biblioteca' && <LibraryView topics={filtered} onOpenMover={mover.open} subtopicCounts={subtopicCounts} />}

      {mover.sheet}
      <TopicFormSheet open={creating !== null} onClose={() => setCreating(null)} defaultStage={creating?.stage} openAfterCreate={false} />
    </div>
  )
}

/** Visão geral: quantos assuntos em cada etapa. */
function Progress({ topics }: { topics: StudyTopic[] }) {
  const total = topics.length
  const mastered = topics.filter((t) => isMastered(t.mastery)).length
  return (
    <section aria-label="Progresso geral" className="rounded-lg bg-surface p-4">
      <p className="text-sm text-muted">
        {total === 0
          ? 'O quadro está vazio. Adicione um assunto ou escolha alguns na Biblioteca.'
          : `${total} ${total === 1 ? 'assunto' : 'assuntos'} no quadro · ${mastered} ${mastered === 1 ? 'dominado' : 'dominados'} (com as três confirmações)`}
      </p>
      {total > 0 && (
        <>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-raised" aria-hidden>
            {STAGES.map((s) => {
              const n = topics.filter((t) => t.stage === s.value).length
              return n ? <div key={s.value} className="h-full bg-accent" style={{ width: `${(n / total) * 100}%`, opacity: 0.25 + s.number * 0.125 }} /> : null
            })}
          </div>
          <dl className="mt-3 hidden grid-cols-6 gap-x-3 gap-y-2 text-sm lg:grid">
            {STAGES.map((s) => (
              <div key={s.value}>
                <dt className="truncate text-muted">{s.label}</dt>
                <dd className="font-medium tabular-nums">{topics.filter((t) => t.stage === s.value).length}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  )
}

interface BoardProps {
  topics: StudyTopic[]
  totalOnBoard: number
  filtering: boolean
  selected: StudyStage
  onSelect: (s: StudyStage) => void
  onMove: (topic: StudyTopic, to: StudyStage) => void
  onOpenMover: (topic: StudyTopic) => void
  onAdd: (stage: StudyStage) => void
  onOpenLibrary: () => void
  subtopicCounts: Map<string, number>
}

function Board(props: BoardProps) {
  const desktop = useMediaQuery('(min-width: 1024px)')
  const byStage = (s: StudyStage) => props.topics.filter((t) => t.stage === s).sort(sortCards)

  return (
    <>
      {props.filtering && (
        <p className="text-sm text-muted">
          Mostrando {props.topics.length} de {props.totalOnBoard} assuntos do quadro.
        </p>
      )}
      {desktop ? <DesktopBoard {...props} byStage={byStage} /> : <MobileBoard {...props} byStage={byStage} />}
      {props.totalOnBoard === 0 && (
        <p className="text-sm text-muted">
          Dica: a{' '}
          <button className="font-medium text-accent underline-offset-2 hover:underline" onClick={props.onOpenLibrary}>
            Biblioteca
          </button>{' '}
          guarda todos os seus assuntos fora do quadro e oferece pacotes de assuntos prontos.
        </p>
      )}
    </>
  )
}

/** Computador: as seis colunas lado a lado, com arrastar e soltar. */
function DesktopBoard({ byStage, onMove, onOpenMover, onAdd, topics, subtopicCounts }: BoardProps & { byStage: (s: StudyStage) => StudyTopic[] }) {
  const [over, setOver] = useState<StudyStage | null>(null)
  return (
    <div className="-mx-2 overflow-x-auto px-2 pb-2">
      <div className="grid min-w-[54rem] grid-cols-6 gap-2">
        {STAGES.map((s) => {
          const cards = byStage(s.value)
          return (
            <section
              key={s.value}
              aria-label={s.label}
              onDragOver={(e) => {
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (over !== s.value) setOver(s.value)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null)
              }}
              onDrop={(e) => {
                e.preventDefault()
                setOver(null)
                const topic = topics.find((t) => t.id === e.dataTransfer.getData('text/plain'))
                if (topic) onMove(topic, s.value)
              }}
              className={cx('flex min-h-64 flex-col rounded-lg border bg-surface/60 p-2.5 transition-colors', over === s.value ? 'border-accent bg-accent-soft' : 'border-line')}
            >
              <header className="mb-2 flex items-start gap-2 px-1 pt-1">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-raised text-xs tabular-nums">{s.number}</span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm leading-6 font-semibold">{s.label}</h3>
                  <p className="text-xs text-muted">{cards.length === 1 ? '1 assunto' : `${cards.length} assuntos`}</p>
                </div>
                <IconButton label={`Adicionar assunto em ${s.label}`} onClick={() => onAdd(s.value)} className="-mt-1.5 -mr-1.5 size-9 [&>svg]:size-4">
                  <Plus />
                </IconButton>
              </header>
              <div className="flex max-h-[calc(100dvh-24rem)] min-h-24 flex-col gap-2 overflow-y-auto">
                {cards.map((t) => (
                  <TopicCard key={t.id} topic={t} draggable onMove={() => onOpenMover(t)} subtopics={subtopicCounts.get(t.id)} />
                ))}
                {cards.length === 0 && <p className="rounded-md border border-dashed border-line px-3 py-6 text-center text-xs text-muted">Arraste um cartão para cá</p>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}

/** Celular: uma etapa por vez, com as etapas em faixa rolável e setas. */
function MobileBoard({ byStage, selected, onSelect, onOpenMover, onAdd, subtopicCounts }: BoardProps & { byStage: (s: StudyStage) => StudyTopic[] }) {
  const info = STAGE_BY_VALUE[selected]
  const index = info.number - 1
  const cards = byStage(selected)
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Etapas" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {STAGES.map((s) => {
          const active = s.value === selected
          return (
            <button
              key={s.value}
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(s.value)}
              className={cx('h-9 shrink-0 rounded-full border px-3.5 text-sm', active ? 'border-transparent bg-ink text-bg' : 'border-line text-muted')}
            >
              {s.label}
              <span className="ml-1.5 tabular-nums opacity-70">{byStage(s.value).length}</span>
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-1">
        <IconButton label="Etapa anterior" disabled={index === 0} onClick={() => onSelect(STAGES[index - 1]!.value)} className="disabled:opacity-30">
          <ChevronLeft />
        </IconButton>
        <div className="min-w-0 flex-1 text-center">
          <h3 className="font-display text-xl">
            {info.number}. {info.label}
          </h3>
          <p className="text-sm text-muted">{info.description}</p>
        </div>
        <IconButton label="Próxima etapa" disabled={index === STAGES.length - 1} onClick={() => onSelect(STAGES[index + 1]!.value)} className="disabled:opacity-30">
          <ChevronRight />
        </IconButton>
      </div>
      <div className="flex flex-col gap-2">
        {cards.map((t) => (
          <TopicCard key={t.id} topic={t} onMove={() => onOpenMover(t)} subtopics={subtopicCounts.get(t.id)} />
        ))}
        {cards.length === 0 && <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-sm text-muted">Nenhum assunto nesta etapa.</p>}
      </div>
      <Button variant="secondary" size="sm" icon={<Plus />} className="self-start" onClick={() => onAdd(selected)}>
        Adicionar em {info.label}
      </Button>
    </div>
  )
}
