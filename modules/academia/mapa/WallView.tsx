import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, CheckCheck, PenLine, Printer, Trash2 } from 'lucide-react'
import type { StudyTopic } from '@/types/entities'
import { settingsRepository } from '@/database/repositories'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/feedback/ToastProvider'
import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { computeWallChanges, markWallSynced, postItColor, postItTitle, stageLabel, STAGES, type WallChange } from '@/services/studyMap'
import { formatDateTime } from '@/utils/dates'
import { cx } from '@/utils/cx'
import { POSTIT_SOLID } from './TopicCard'

const TILT = ['-rotate-1', 'rotate-1', 'rotate-0', '-rotate-2', 'rotate-2', 'rotate-0']

/**
 * Minha Parede: as seis cartolinas com os post-its, como no mural físico,
 * e a lista do que mudar na parede desde a última vez que ela foi atualizada.
 */
export function WallView({ topics }: { topics: StudyTopic[] }) {
  const toast = useToast()
  const confirm = useConfirm()
  const sync = useLiveQuery(async () => ({
    at: await settingsRepository.get('studyMapWallSyncedAt'),
    removals: await settingsRepository.get('studyMapWallRemovals'),
  }))
  if (!sync) return null
  const changes = computeWallChanges(topics, sync.at, sync.removals)

  const markDone = async () => {
    const ok = await confirm({
      title: 'A parede está igual ao app?',
      message: 'A lista de mudanças será zerada. As próximas movimentações voltam a aparecer aqui.',
      confirmLabel: 'Sim, atualizei',
      cancelLabel: 'Ainda não',
    })
    if (!ok) return
    try {
      await markWallSynced()
      toast.show({ message: 'Parede marcada como atualizada.' })
    } catch {
      toast.show({ tone: 'erro', message: 'Não foi possível salvar.' })
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="mudancas" className="no-print rounded-lg bg-surface p-5">
        <h3 id="mudancas" className="text-lg font-semibold">
          Para atualizar a parede
        </h3>
        <p className="mt-1 text-sm text-muted">
          {sync.at ? `Última atualização da parede: ${formatDateTime(sync.at)}.` : 'Você ainda não marcou a parede como atualizada. Abaixo está tudo o que está no quadro.'}
        </p>
        {changes.length === 0 ? (
          <p className="mt-3">A parede está igual ao app.</p>
        ) : (
          <>
            <ul className="mt-3 flex flex-col divide-y divide-line">
              {changes.map((c, i) => (
                <ChangeRow key={`${c.kind}-${c.title}-${i}`} change={c} />
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button icon={<CheckCheck />} onClick={() => void markDone()}>
                Já atualizei a parede
              </Button>
            </div>
          </>
        )}
      </section>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Os mesmos nomes e a mesma ordem das cartolinas. Toque num post-it para abrir o assunto.</p>
        <Button variant="ghost" size="sm" icon={<Printer />} className="no-print" onClick={() => window.print()}>
          Imprimir
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STAGES.map((s) => {
          const cards = topics.filter((t) => t.stage === s.value).sort((a, b) => postItTitle(a).localeCompare(postItTitle(b), 'pt-BR'))
          return (
            <section key={s.value} aria-label={`Cartolina ${s.number}: ${s.label}`} className="rounded-lg border border-line bg-raised/60 p-4 break-inside-avoid">
              <h3 className="font-display text-xl">
                {s.number}. {s.label}
              </h3>
              <p className="mb-3 text-xs text-muted">{cards.length === 1 ? '1 post-it' : `${cards.length} post-its`}</p>
              <ul className="flex flex-wrap gap-2.5">
                {cards.map((t, i) => (
                  <li key={t.id}>
                    <Link
                      to={`/academia/mapa/${t.id}`}
                      title={t.title}
                      className={cx(
                        'grid size-24 place-items-center rounded-sm p-2 text-center text-sm leading-tight font-medium text-postit-ink shadow-sm transition-transform hover:rotate-0',
                        POSTIT_SOLID[postItColor(t)],
                        TILT[i % TILT.length],
                      )}
                    >
                      <span className="line-clamp-4 break-words">{postItTitle(t)}</span>
                    </Link>
                  </li>
                ))}
                {cards.length === 0 && <li className="text-sm text-muted">Vazia</li>}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

function ChangeRow({ change: c }: { change: WallChange }) {
  const swatch = c.kind !== 'retirar' ? <span aria-hidden className={cx('inline-block size-3.5 shrink-0 rounded-sm', POSTIT_SOLID[c.color])} /> : null
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 text-muted">
        {c.kind === 'escrever' && <PenLine className="size-4" aria-hidden />}
        {c.kind === 'mover' && <ArrowRight className="size-4" aria-hidden />}
        {c.kind === 'retirar' && <Trash2 className="size-4" aria-hidden />}
      </span>
      <p className="min-w-0 flex-1">
        {c.kind === 'escrever' && (
          <>
            Escrever o post-it <strong className="font-semibold">{c.title}</strong> {swatch} e colar em <em className="not-italic font-medium">{stageLabel(c.to)}</em>
          </>
        )}
        {c.kind === 'mover' && (
          <>
            Mover <strong className="font-semibold">{c.title}</strong> {swatch} de {stageLabel(c.from)} para <em className="not-italic font-medium">{stageLabel(c.to)}</em>
          </>
        )}
        {c.kind === 'retirar' && (
          <>
            Retirar <strong className="font-semibold">{c.title}</strong> de {stageLabel(c.from)}
            <span className="text-muted">{c.reason === 'excluido' ? ' (assunto excluído)' : ' (voltou para a biblioteca)'}</span>
          </>
        )}
      </p>
    </li>
  )
}
