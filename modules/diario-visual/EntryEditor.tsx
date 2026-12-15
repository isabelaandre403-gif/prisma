import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Shuffle } from 'lucide-react'
import { db } from '@/database/db'
import { repositories } from '@/database/repositories'
import type { Id, VisualEntry } from '@/types/entities'
import { EntityFormSheet } from '@/components/form/EntityForm'
import type { FieldDef } from '@/components/form/fields'
import { MediaField, useDraftMedia } from '@/components/media/Media'
import { link } from '@/services/entities'
import { toIsoDay } from '@/utils/dates'

export const ENTRY_CATEGORIES = ['Ambiente', 'Pessoas e comportamento', 'Objeto', 'Cor', 'Forma e textura', 'Luz', 'Tipografia e sinalização', 'Comunicação e publicidade', 'Natureza', 'Outro']

export const GUIDING_QUESTIONS = [
  'O que chamou sua atenção?',
  'Qual detalhe poderia passar despercebido?',
  'Por que você decidiu registrar isso?',
  'O que essa imagem comunica?',
  'Que sensação esse ambiente transmite?',
  'Quais elementos visuais se destacam?',
  'Existe alguma relação com publicidade, design ou comportamento?',
  'Como essa observação poderia se transformar em uma ideia?',
]

const baseFields: FieldDef[] = [
  { name: 'title', label: 'Título', type: 'text', required: true, placeholder: 'Letreiro pintado à mão na feira' },
  { name: 'date', label: 'Data', type: 'date', required: true, half: true },
  { name: 'category', label: 'Categoria', type: 'select', half: true, options: ENTRY_CATEGORIES.map((c) => ({ value: c, label: c })) },
  { name: 'text', label: 'Texto', type: 'textarea', rows: 6 },
  { name: 'tags', label: 'Tags', type: 'tags' },
]

interface EntryEditorProps {
  open: boolean
  onClose: () => void
  entry?: VisualEntry
  /** Tema do Discovery que originou o registro, ligado automaticamente ao salvar. */
  topicId?: Id
  onSaved?: (id: Id) => void
}

/** Criar ou editar um registro do Diário Visual, com fotos, áudio e texto. */
export function EntryEditor({ open, onClose, entry, topicId, onSaved }: EntryEditorProps) {
  const media = useDraftMedia(entry?.mediaIds ?? [])
  const [question, setQuestion] = useState(0)
  const topic = useLiveQuery(async () => (topicId ? db.discoveryTopics.get(topicId) : undefined), [topicId])
  const tagSuggestions = useLiveQuery(async () => {
    const keys = await db.visualEntries.orderBy('tags').uniqueKeys()
    return keys.map(String)
  }, [])

  useEffect(() => {
    if (open) {
      media.reset(entry?.mediaIds ?? [])
      setQuestion(Math.floor(Math.random() * GUIDING_QUESTIONS.length))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry?.id])

  const fields = useMemo(
    () => baseFields.map((f) => (f.name === 'text' ? { ...f, placeholder: GUIDING_QUESTIONS[question] } : f.name === 'tags' ? { ...f, placeholder: 'rua, cor, tipografia…' } : f)),
    [question],
  )

  const close = async () => {
    const kept = await media.discard()
    if (entry && kept.length !== entry.mediaIds.length) await repositories.visualEntries.update(entry.id, { mediaIds: kept })
    onClose()
  }

  return (
    <EntityFormSheet
      open={open}
      onClose={() => void close()}
      title={entry ? 'Editar registro' : 'Novo registro'}
      description={topic ? `Ligado ao tema "${topic.title}".` : 'Fotos, áudio e texto. Nada é obrigatório além do título.'}
      fields={fields}
      record={entry ?? { date: toIsoDay(new Date()), tags: [] }}
      submitLabel={entry ? 'Salvar' : 'Criar registro'}
      successMessage={entry ? 'Registro salvo.' : 'Registro criado.'}
      onSubmit={async (d) => {
        const payload = { ...(d as Omit<VisualEntry, 'id' | 'createdAt' | 'updatedAt' | 'mediaIds'>), tags: (d.tags as string[]) ?? [], mediaIds: media.ids }
        let id = entry?.id
        if (id) await repositories.visualEntries.update(id, payload)
        else id = (await repositories.visualEntries.create(payload)).id
        await media.commit({ type: 'visualEntry', id })
        if (topicId) await link({ type: 'visualEntry', id }, { type: 'discoveryTopic', id: topicId })
        onSaved?.(id)
      }}
      extra={
        <div className="flex flex-col gap-4">
          <div className="rounded-md bg-raised px-4 py-3">
            <p className="text-xs text-muted">Pergunta para estimular o olhar (opcional)</p>
            <div className="mt-1 flex items-start gap-2">
              <p className="flex-1 font-display text-[1.0625rem] italic">{GUIDING_QUESTIONS[question]}</p>
              <button
                type="button"
                aria-label="Outra pergunta"
                title="Outra pergunta"
                className="rounded-full p-2 text-muted hover:text-ink"
                onClick={() => setQuestion((q) => (q + 1) % GUIDING_QUESTIONS.length)}
              >
                <Shuffle className="size-4" />
              </button>
            </div>
          </div>
          <MediaField label="Fotos e áudio" value={media.ids} onChange={media.setIds} allow={{ camera: true, gallery: true, audio: true }} />
          {tagSuggestions && tagSuggestions.length > 0 && <p className="text-xs text-muted">Tags já usadas: {tagSuggestions.slice(0, 12).join(', ')}</p>}
        </div>
      }
    />
  )
}
