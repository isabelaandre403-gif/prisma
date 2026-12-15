import { useState } from 'react'
import { Check, Undo2 } from 'lucide-react'
import type { StudyStage, StudyTopic } from '@/types/entities'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/feedback/ToastProvider'
import { isMastered, MASTERY_ITEMS, moveStudyTopic, postItTitle, setMastery, stageLabel, STAGES } from '@/services/studyMap'
import { cx } from '@/utils/cx'

type MoverState = { topic: StudyTopic; step: 'escolher' } | { topic: StudyTopic; step: 'confirmar-aprendi' }

/**
 * Movimentação de cartões. A escolha é livre: qualquer etapa, em qualquer ordem.
 * Ao ir para "Já aprendi", pergunta (sem bloquear) quais das três condições já valem.
 */
export function useMover() {
  const toast = useToast()
  const [state, setState] = useState<MoverState | null>(null)

  const doMove = async (topic: StudyTopic, to: StudyStage | undefined) => {
    try {
      await moveStudyTopic(topic.id, to)
      toast.show({
        message: to ? `"${postItTitle(topic)}" foi para ${stageLabel(to)}.` : `"${postItTitle(topic)}" voltou para a biblioteca.`,
        action: { label: 'Desfazer', onClick: () => void moveStudyTopic(topic.id, topic.stage) },
      })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível mover o assunto.' })
    }
  }

  /** Move direto (arrastar e soltar) ou abre a confirmação de "Já aprendi". */
  const move = (topic: StudyTopic, to: StudyStage | undefined) => {
    if (to === topic.stage) return
    if (to === 'aprendi' && !isMastered(topic.mastery)) setState({ topic, step: 'confirmar-aprendi' })
    else void doMove(topic, to)
  }

  const sheet = state ? (
    <MoverSheet
      key={state.topic.id + state.step}
      state={state}
      onClose={() => setState(null)}
      onChoose={(to) => {
        if (to === 'aprendi' && !isMastered(state.topic.mastery)) setState({ topic: state.topic, step: 'confirmar-aprendi' })
        else {
          setState(null)
          void doMove(state.topic, to)
        }
      }}
      onConfirmLearned={async (mastery) => {
        setState(null)
        try {
          await setMastery(state.topic.id, mastery)
        } catch {
          // A movimentação continua valendo mesmo se a confirmação falhar.
        }
        await doMove(state.topic, 'aprendi')
      }}
    />
  ) : null

  return { move, open: (topic: StudyTopic) => setState({ topic, step: 'escolher' }), sheet }
}

function MoverSheet({
  state,
  onClose,
  onChoose,
  onConfirmLearned,
}: {
  state: MoverState
  onClose: () => void
  onChoose: (to: StudyStage | undefined) => void
  onConfirmLearned: (m: { explain: boolean; recognize: boolean; apply: boolean }) => void
}) {
  const { topic } = state
  const [checks, setChecks] = useState({ explain: Boolean(topic.mastery?.explain), recognize: Boolean(topic.mastery?.recognize), apply: Boolean(topic.mastery?.apply) })

  if (state.step === 'confirmar-aprendi') {
    const all = checks.explain && checks.recognize && checks.apply
    return (
      <Sheet
        open
        onClose={onClose}
        title={`Mover "${postItTitle(topic)}" para Já aprendi`}
        description="Marque o que já é verdade. Você pode mover de qualquer jeito, mas o assunto só conta como dominado na Evolução com as três confirmações."
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancelar
            </Button>
            <Button icon={<Check />} onClick={() => onConfirmLearned(checks)}>
              Mover para Já aprendi
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-1">
          {MASTERY_ITEMS.map((m) => (
            <li key={m.key}>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  className="size-5 accent-[var(--accent)]"
                  checked={checks[m.key]}
                  onChange={(e) => setChecks((c) => ({ ...c, [m.key]: e.target.checked }))}
                />
                <span>{m.label}</span>
              </label>
            </li>
          ))}
        </ul>
        {!all && <p className="mt-3 text-sm text-muted">Sem as três, o cartão vai para a coluna, mas não entra como dominado.</p>}
      </Sheet>
    )
  }

  return (
    <Sheet open onClose={onClose} title={`Mover "${postItTitle(topic)}"`} description={`Agora em: ${stageLabel(topic.stage)}. Escolha qualquer etapa.`}>
      <ul role="list" className="flex flex-col gap-1.5">
        {STAGES.map((s) => {
          const current = s.value === topic.stage
          return (
            <li key={s.value}>
              <button
                type="button"
                disabled={current}
                onClick={() => onChoose(s.value)}
                className={cx(
                  'flex min-h-12 w-full items-center gap-3 rounded-md border px-3.5 text-left transition-colors',
                  current ? 'border-accent bg-accent-soft' : 'border-line hover:border-muted',
                )}
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-raised text-sm tabular-nums">{s.number}</span>
                <span className="flex-1">{s.label}</span>
                {current && <span className="text-sm text-muted">etapa atual</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {topic.stage && (
        <Button variant="ghost" size="sm" icon={<Undo2 />} className="mt-4" onClick={() => onChoose(undefined)}>
          Tirar do quadro (volta para a biblioteca)
        </Button>
      )}
    </Sheet>
  )
}
