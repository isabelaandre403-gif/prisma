import { useEffect, useMemo, useState } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Dices, PackagePlus, Plus } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { CreativeExercise, Difficulty } from '@/types/entities'
import { DIFFICULTY_LABEL, EXERCISE_CATEGORIES, EXERCISE_LIBRARY, EXERCISE_PACKS, exercisePackOf, SKILL_TYPES } from '@/data/exercises'
import { PageHeader } from '@/components/layout/PageHeader'
import { Badge, FilterChips, ListRow, RowList, SearchInput } from '@/components/ui/Collection'
import { Select } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { definedOnly } from '@/components/form/fields'
import { useToast } from '@/components/feedback/ToastProvider'
import { activeExercisePacks, enableExercisePack, EXERCISE_STATUS_LABEL, exerciseStatus, syncExercises, type ExerciseStatus } from '@/services/laboratorio'
import { ExercisePage } from './ExercisePage'
import { exerciseFields } from './fields'

export function LaboratorioPage() {
  return (
    <Routes>
      <Route index element={<LabHome />} />
      <Route path="exercicio/:id" element={<ExercisePage />} />
    </Routes>
  )
}

type TimeFilter = 'todos' | 'curto' | 'medio' | 'longo'
type StatusFilter = 'todos' | ExerciseStatus

const TIME_OPTIONS: { value: TimeFilter; label: string; test: (m: number) => boolean }[] = [
  { value: 'todos', label: 'Qualquer tempo', test: () => true },
  { value: 'curto', label: 'Até 30 min', test: (m) => m <= 30 },
  { value: 'medio', label: '31 a 60 min', test: (m) => m > 30 && m <= 60 },
  { value: 'longo', label: 'Mais de 1 h', test: (m) => m > 60 },
]

function LabHome() {
  const toast = useToast()
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [creating, setCreating] = useState(false)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [skill, setSkill] = useState('')
  const [difficulty, setDifficulty] = useState<'todas' | Difficulty>('todas')
  const [time, setTime] = useState<TimeFilter>('todos')
  const [status, setStatus] = useState<StatusFilter>('todos')

  useEffect(() => {
    syncExercises()
      .then(() => setReady(true))
      .catch(() => toast.show({ tone: 'erro', message: 'Não foi possível carregar os exercícios. Recarregue o app.' }))
  }, [toast])

  const data = useLiveQuery(async () => (ready ? { exercises: await db.creativeExercises.toArray(), attempts: await db.exerciseAttempts.toArray() } : null), [ready])

  const visible = useMemo(() => {
    if (!data) return []
    const q = query.trim().toLowerCase()
    const t = TIME_OPTIONS.find((o) => o.value === time)!
    return data.exercises
      .filter(
        (e) =>
          (!category || e.category === category) &&
          (!skill || e.skill === skill) &&
          (difficulty === 'todas' || e.difficulty === difficulty) &&
          t.test(e.estimatedMinutes) &&
          (status === 'todos' || exerciseStatus(data.attempts, e.id) === status) &&
          (!q || `${e.name} ${e.challenge} ${e.category}`.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.category.localeCompare(b.category, 'pt-BR') || a.estimatedMinutes - b.estimatedMinutes)
  }, [data, query, category, skill, difficulty, time, status])

  const surprise = () => {
    if (!data) return
    const pending = visible.filter((e) => exerciseStatus(data.attempts, e.id) === 'pendente')
    const pool = pending.length ? pending : visible
    const pick = pool[Math.floor(Math.random() * pool.length)]
    if (pick) navigate(`/laboratorio/exercicio/${pick.id}`)
  }

  const counts = data
    ? {
        andamento: data.exercises.filter((e) => exerciseStatus(data.attempts, e.id) === 'em-andamento').length,
        concluidos: data.exercises.filter((e) => exerciseStatus(data.attempts, e.id) === 'concluido').length,
      }
    : null

  return (
    <>
      <PageHeader
        title="Laboratório"
        description="Exercícios práticos para fixar, aplicar e criar a partir do que você estuda. Escolha um, faça e registre."
        action={
          <Button variant="secondary" size="sm" icon={<Plus />} onClick={() => setCreating(true)}>
            Exercício próprio
          </Button>
        }
      />
      {data && counts && (
        <div className="mb-6 flex flex-col gap-4 rounded-lg bg-surface p-5 sm:flex-row sm:items-center">
          <p className="flex-1 text-muted">
            {counts.concluidos === 0 && counts.andamento === 0
              ? 'Nenhum exercício feito ainda. Comece por um curto ou deixe o PRISMA escolher.'
              : `${counts.concluidos} ${counts.concluidos === 1 ? 'concluído' : 'concluídos'}, ${counts.andamento} em andamento.`}
          </p>
          <Button icon={<Dices />} onClick={surprise} disabled={!visible.length}>
            Escolher um para mim
          </Button>
        </div>
      )}
      {data && (
        <div className="flex flex-col gap-4">
          <SearchInput label="Buscar exercícios" value={query} onChange={setQuery} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select aria-label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Todas as categorias</option>
              {[...new Set([...EXERCISE_CATEGORIES, ...data.exercises.map((e) => e.category)])].filter((c) => data.exercises.some((e) => e.category === c)).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select aria-label="Tipo de habilidade" value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="">Todas as habilidades</option>
              {SKILL_TYPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
          </div>
          <FilterChips
            label="Situação"
            value={status}
            onChange={setStatus}
            options={[
              { value: 'todos', label: 'Todos' },
              { value: 'pendente', label: 'Pendentes' },
              { value: 'em-andamento', label: 'Em andamento' },
              { value: 'concluido', label: 'Concluídos' },
            ]}
          />
          <FilterChips
            label="Dificuldade"
            value={difficulty}
            onChange={setDifficulty}
            options={[{ value: 'todas', label: 'Qualquer nível' }, ...(['iniciante', 'intermediario', 'avancado'] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))]}
          />
          <FilterChips label="Tempo estimado" value={time} onChange={setTime} options={TIME_OPTIONS.map(({ value, label }) => ({ value, label }))} />
          <p className="text-sm text-muted">{visible.length === 1 ? '1 exercício' : `${visible.length} exercícios`}</p>
          {visible.length === 0 ? (
            <p className="text-muted">Nenhum exercício com esses filtros.</p>
          ) : (
            <RowList>
              {visible.map((e) => {
                const st = exerciseStatus(data.attempts, e.id)
                return (
                  <li key={e.id}>
                    <ListRow
                      to={`/laboratorio/exercicio/${e.id}`}
                      title={e.name}
                      meta={`${e.category}, ${DIFFICULTY_LABEL[e.difficulty].toLowerCase()}, ${e.estimatedMinutes} min`}
                      trailing={st !== 'pendente' ? <Badge tone={st === 'concluido' ? 'ok' : 'luz'}>{EXERCISE_STATUS_LABEL[st]}</Badge> : undefined}
                    />
                  </li>
                )
              })}
            </RowList>
          )}
        </div>
      )}
      {data && <ExercisePacks />}
      <EntityFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        title="Novo exercício próprio"
        fields={exerciseFields}
        record={{ difficulty: 'intermediario', estimatedMinutes: 30 }}
        submitLabel="Criar exercício"
        successMessage="Exercício criado."
        onSubmit={async (d) => {
          const created = await repositories.creativeExercises.create({
            goal: '',
            context: '',
            instructions: [],
            ...(definedOnly(d) as Partial<CreativeExercise>),
            origin: 'propria',
          } as Omit<CreativeExercise, 'id' | 'createdAt' | 'updatedAt'>)
          navigate(`/laboratorio/exercicio/${created.id}`)
        }}
      />
    </>
  )
}

/** Pacotes de exercícios prontos que ainda não estão no Laboratório. */
function ExercisePacks() {
  const toast = useToast()
  const [busy, setBusy] = useState<string | null>(null)
  const active = useLiveQuery(() => activeExercisePacks(), [])
  if (!active) return null
  const available = EXERCISE_PACKS.filter((p) => !active.has(p.id))
  if (!available.length) return null
  return (
    <section aria-label="Pacotes de exercícios" className="mt-8 rounded-lg border border-dashed border-line p-4">
      <h2 className="font-medium">Pacotes de exercícios</h2>
      <p className="text-sm text-muted">Opcionais. Os exercícios entram no Laboratório e nada do que você já fez muda.</p>
      <ul className="mt-3 flex flex-col gap-3">
        {available.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex-1">
              <p className="font-medium">
                {p.name} <span className="text-sm font-normal text-muted">· {EXERCISE_LIBRARY.filter((e) => exercisePackOf(e.key) === p.id).length} exercícios</span>
              </p>
              <p className="text-sm text-muted">{p.description}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              icon={<PackagePlus />}
              loading={busy === p.id}
              onClick={async () => {
                setBusy(p.id)
                try {
                  await enableExercisePack(p.id)
                  toast.show({ message: `Pacote "${p.name}" adicionado ao Laboratório.` })
                } catch {
                  toast.show({ tone: 'erro', message: 'Não foi possível adicionar o pacote.' })
                } finally {
                  setBusy(null)
                }
              }}
            >
              Adicionar pacote
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
