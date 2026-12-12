import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { settingsRepository } from '@/database/repositories'
import type { ProjectNature } from '@/types/entities'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { EntityFormSheet } from '@/components/form/EntityForm'
import { useToast } from '@/components/feedback/ToastProvider'
import { LINKABLE, type LinkableType } from '@/services/entities'
import { computeSuggestions, createProjectDraft, SECTION_LABEL, type ProjectSuggestion } from '@/services/portfolio'
import { natureOptions } from './fields'

/**
 * Modo assistido: o PRISMA junta materiais relacionados e sugere projetos.
 * A sugestão nunca é publicada: a usuária revisa, escolhe a classificação e
 * aprova; só então nasce um rascunho que ela continua editando.
 */
export function SuggestionsTab() {
  const toast = useToast()
  const navigate = useNavigate()
  const [reviewing, setReviewing] = useState<ProjectSuggestion | null>(null)
  const suggestions = useLiveQuery(async () => {
    await Promise.all([db.relations.count(), db.exerciseAttempts.count(), db.discoveryNotes.count(), db.settings.count()])
    return computeSuggestions(await settingsRepository.get('dismissedSuggestions'))
  }, [])

  if (!suggestions) return null
  if (suggestions.length === 0)
    return (
      <EmptyState title="Nenhuma sugestão por enquanto">
        As sugestões aparecem quando você conclui exercícios no Laboratório ou investiga temas do Discovery com anotações e itens relacionados (referências, registros do Diário Visual). O PRISMA junta esses materiais, mas só você decide se viram projeto.
      </EmptyState>
    )

  const dismiss = async (key: string) => {
    const current = await settingsRepository.get('dismissedSuggestions')
    await settingsRepository.set('dismissedSuggestions', [...current, key])
    toast.show({ message: 'Sugestão dispensada.' })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted">Sugestões montadas só com o que você escreveu e registrou. Nada vira projeto sem a sua aprovação.</p>
      <ul className="flex flex-col gap-3">
        {suggestions.map((s) => (
          <li key={s.key} className="rounded-lg bg-surface p-5">
            <p className="text-sm text-muted">{s.reason}</p>
            <p className="mt-1 font-display text-lg">{s.title}</p>
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {s.items.map((i) => (
                <li key={`${i.type}-${i.id}`} className="rounded-full border border-line px-2.5 py-0.5 text-xs">
                  <span className="text-muted">{LINKABLE[i.type as LinkableType]?.label}:</span> {i.title}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setReviewing(s)}>
                Revisar e criar rascunho
              </Button>
              <Button size="sm" variant="ghost" onClick={() => void dismiss(s.key)}>
                Dispensar
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <EntityFormSheet
        open={reviewing !== null}
        onClose={() => setReviewing(null)}
        title="Revisar sugestão"
        description="Confira o nome, escolha a classificação e veja o que será copiado. Depois você edita tudo no projeto."
        fields={[
          { name: 'name', label: 'Nome do projeto', type: 'text', required: true },
          { name: 'nature', label: 'Classificação', type: 'select', required: true, options: natureOptions, hint: 'Exercícios e estudos pessoais não são projetos profissionais reais.' },
        ]}
        record={reviewing ? { id: reviewing.key, name: reviewing.title, nature: '' } : undefined}
        submitLabel="Aprovar e criar rascunho"
        successMessage="Rascunho criado. Revise as seções antes de apresentar."
        extra={
          reviewing && (
            <div className="rounded-md bg-raised p-4 text-sm">
              <p className="font-medium">Será copiado para o rascunho</p>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {Object.entries(reviewing.sections)
                  .filter(([, v]) => v && v.trim())
                  .map(([k]) => (
                    <li key={k}>{SECTION_LABEL[k as keyof typeof SECTION_LABEL]}</li>
                  ))}
                {reviewing.mediaIds.length > 0 && <li>{reviewing.mediaIds.length} imagens</li>}
                <li>Ligações com os {reviewing.items.length} itens de origem</li>
              </ul>
              <p className="mt-2 text-muted">Resultados ficam em branco: preencha só o que puder comprovar.</p>
            </div>
          )
        }
        onSubmit={async (d) => {
          if (!reviewing) return
          const id = await createProjectDraft({
            name: d.name as string,
            nature: d.nature as ProjectNature,
            category: reviewing.category,
            createdFrom: 'sugestao-aprovada',
            sections: reviewing.sections,
            mediaIds: reviewing.mediaIds,
            links: reviewing.items.map((i) => ({ type: i.type, id: i.id })),
          })
          navigate(`/portfolio/${id}`)
        }}
      />
    </div>
  )
}
