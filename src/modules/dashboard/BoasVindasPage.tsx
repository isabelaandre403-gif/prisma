import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus, X } from 'lucide-react'
import { db } from '@/database/db'
import { nameKey } from '@/database/migrations/v4'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { useToast } from '@/components/feedback/ToastProvider'
import { DatabaseError } from '@/database/errors'
import { EXERCISE_LIBRARY, EXERCISE_PACKS, exercisePackOf, type ExercisePackId } from '@/data/exercises'
import { STUDY_PACKS } from '@/data/study-map'
import { completeOnboarding, dismissOnboarding } from '@/services/onboarding'
import { cx } from '@/utils/cx'

/** Sugestões de áreas: só nomes, para tocar em vez de digitar. Nada é criado sem escolher. */
const SUGGESTED_AREAS = [
  'Matemática',
  'Física',
  'Química',
  'Biologia',
  'História',
  'Geografia',
  'Língua Portuguesa e Literatura',
  'Idiomas',
  'Programação',
  'Engenharia',
  'Saúde',
  'Direito',
  'Economia',
  'Administração',
  'Psicologia',
  'Filosofia',
  'Artes',
  'Design',
  'Música',
  'Fotografia',
  'Marketing e Publicidade',
]

/** Primeiros passos: nome, áreas de interesse e conteúdos prontos opcionais. */
export function BoasVindasPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const existing = useLiveQuery(async () => (await db.areas.toArray()).map((a) => a.name), []) ?? []
  const [name, setName] = useState('')
  const [areas, setAreas] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const [studyPacks, setStudyPacks] = useState<string[]>([])
  const [labPacks, setLabPacks] = useState<ExercisePackId[]>([])
  const [busy, setBusy] = useState(false)

  const has = (list: string[], n: string) => list.some((a) => nameKey(a) === nameKey(n))
  const toggleArea = (n: string) => setAreas((list) => (has(list, n) ? list.filter((a) => nameKey(a) !== nameKey(n)) : [...list, n]))
  const addDraft = (e?: FormEvent) => {
    e?.preventDefault()
    const n = draft.replace(/\s+/g, ' ').trim()
    if (!n) return
    if (!has(areas, n)) setAreas((list) => [...list, n])
    setDraft('')
  }
  const optionalLabPacks = EXERCISE_PACKS.filter((p) => !p.default)

  const finish = async () => {
    setBusy(true)
    try {
      const pending = draft.trim() && !has(areas, draft) ? [...areas, draft.trim()] : areas
      await completeOnboarding({ name, areas: pending, studyPacks, exercisePacks: labPacks })
      toast.show({ message: 'Tudo pronto. Um bom começo é pôr no Quadro os assuntos que você quer estudar.' })
      navigate('/quadro')
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível salvar. Tente de novo.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Primeiros passos"
        description="O PRISMA serve para estudar qualquer coisa. Conte o que você quer estudar e ele se organiza a partir disso. Tudo pode ser mudado depois."
      />

      <div className="flex max-w-2xl flex-col gap-10">
        <section aria-labelledby="pp-nome" className="flex flex-col gap-3">
          <h2 id="pp-nome" className="font-display text-xl">
            Como quer ser chamado no Início?
          </h2>
          <Field label="Seu nome" optional hint="Aparece só na saudação. Fica guardado neste aparelho.">
            {(props) => <Input {...props} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={60} />}
          </Field>
        </section>

        <section aria-labelledby="pp-areas" className="flex flex-col gap-3">
          <h2 id="pp-areas" className="font-display text-xl">
            O que você quer estudar?
          </h2>
          <p className="text-sm text-muted">Escolha suas áreas de interesse ou escreva outras. Cada área junta as disciplinas, os assuntos e as trilhas dela.</p>
          <form onSubmit={addDraft} className="flex gap-2">
            <div className="flex-1">
              <Field label="Outra área">
                {(props) => <Input {...props} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ex.: Engenharia Aeroespacial" maxLength={80} />}
              </Field>
            </div>
            <Button type="submit" variant="secondary" icon={<Plus />} className="mt-7 self-start" disabled={!draft.trim()}>
              Adicionar
            </Button>
          </form>
          <div role="group" aria-label="Sugestões de áreas" className="flex flex-wrap gap-2">
            {SUGGESTED_AREAS.map((a) => {
              const on = has(areas, a)
              const already = has(existing, a)
              return (
                <button
                  key={a}
                  type="button"
                  aria-pressed={on || already}
                  disabled={already}
                  onClick={() => toggleArea(a)}
                  className={cx(
                    'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors',
                    on || already ? 'border-accent bg-accent-soft text-ink' : 'border-line text-muted hover:text-ink',
                    already && 'opacity-60',
                  )}
                >
                  {(on || already) && <Check className="size-3.5" aria-hidden />}
                  {a}
                </button>
              )
            })}
          </div>
          {areas.length > 0 && (
            <div>
              <p className="mb-2 text-sm text-muted">Suas áreas ({areas.length})</p>
              <ul className="flex flex-wrap gap-2">
                {areas.map((a) => (
                  <li key={a} className="inline-flex h-9 items-center gap-1 rounded-full bg-raised pr-1 pl-3.5 text-sm">
                    {a}
                    <button type="button" aria-label={`Tirar ${a}`} onClick={() => toggleArea(a)} className="inline-flex size-7 items-center justify-center rounded-full text-muted hover:text-ink">
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {existing.length > 0 && <p className="text-sm text-muted">Você já tem: {existing.join(', ')}.</p>}
        </section>

        <section aria-labelledby="pp-pacotes" className="flex flex-col gap-3">
          <h2 id="pp-pacotes" className="font-display text-xl">
            Conteúdos prontos
          </h2>
          <p className="text-sm text-muted">
            Opcionais. O Laboratório já vem com exercícios de estudo ativo e de criatividade, que servem para qualquer área. Estes outros também podem ser acrescentados depois, no Quadro e no Laboratório.
          </p>
          {STUDY_PACKS.map((p) => (
            <label key={p.id} className="flex items-start gap-3 rounded-lg bg-surface p-4">
              <input
                type="checkbox"
                className="mt-1 size-5 accent-[var(--accent)]"
                checked={studyPacks.includes(p.id)}
                onChange={(e) => setStudyPacks((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))}
              />
              <span>
                <span className="block font-medium">Quadro de Estudos: {p.name}</span>
                <span className="block text-sm text-muted">{p.description} Entram na biblioteca, fora do quadro.</span>
              </span>
            </label>
          ))}
          {optionalLabPacks.map((p) => (
            <label key={p.id} className="flex items-start gap-3 rounded-lg bg-surface p-4">
              <input
                type="checkbox"
                className="mt-1 size-5 accent-[var(--accent)]"
                checked={labPacks.includes(p.id)}
                onChange={(e) => setLabPacks((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))}
              />
              <span>
                <span className="block font-medium">Laboratório: {p.name}</span>
                <span className="block text-sm text-muted">
                  {EXERCISE_LIBRARY.filter((e) => exercisePackOf(e.key) === p.id).length} exercícios. {p.description}
                </span>
              </span>
            </label>
          ))}
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-6">
          <Button onClick={finish} loading={busy}>
            Concluir
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              await dismissOnboarding()
              navigate('/')
            }}
          >
            Agora não
          </Button>
        </div>
      </div>
    </>
  )
}
