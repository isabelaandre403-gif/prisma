import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link2, Plus, X } from 'lucide-react'
import type { EntityType, Id } from '@/types/entities'
import { LINKABLE, link, listLinked, searchLinkable, unlink, type LinkableType } from '@/services/entities'
import { Sheet } from '@/components/ui/Sheet'
import { Button } from '@/components/ui/Button'
import { SearchInput, FilterChips } from '@/components/ui/Collection'
import { useToast } from '@/components/feedback/ToastProvider'
import { db } from '@/database/db'

/** Seção "Relacionado a": mostra e edita as ligações de um registro com outros módulos. */
export function RelatedPanel({ type, id, allow }: { type: EntityType; id: Id; allow: LinkableType[] }) {
  const [picking, setPicking] = useState(false)
  // Observa a tabela de relações para atualizar a lista sozinha.
  const items = useLiveQuery(async () => {
    await db.relations.count()
    return listLinked(type, id)
  }, [type, id])

  return (
    <section className="py-5" aria-labelledby={`rel-${id}`}>
      <div className="mb-2 flex items-center justify-between">
        <h2 id={`rel-${id}`} className="text-lg font-semibold">
          Relacionado a
        </h2>
        <Button variant="ghost" size="sm" icon={<Plus />} onClick={() => setPicking(true)}>
          Relacionar
        </Button>
      </div>
      {items && items.length === 0 && <p className="text-sm text-muted">Nada relacionado ainda. Ligue temas, referências, registros ou projetos que conversam com este.</p>}
      {items && items.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item.relationId} className="flex items-center rounded-full border border-line pl-3 text-sm">
              <Link to={item.path} className="flex items-center gap-1.5 py-1.5 hover:text-accent">
                <Link2 className="size-3.5 text-muted" aria-hidden />
                <span className="text-muted">{LINKABLE[item.type].label}:</span> {item.title}
              </Link>
              <button aria-label={`Desfazer relação com ${item.title}`} className="ml-1 rounded-full p-2 text-muted hover:text-ink" onClick={() => void unlink(item.relationId)}>
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <LinkPicker open={picking} onClose={() => setPicking(false)} source={{ type, id }} allow={allow} />
    </section>
  )
}

function LinkPicker({ open, onClose, source, allow }: { open: boolean; onClose: () => void; source: { type: EntityType; id: Id }; allow: LinkableType[] }) {
  const [kind, setKind] = useState<LinkableType>(allow[0]!)
  const [query, setQuery] = useState('')
  const toast = useToast()
  const results = useLiveQuery(() => (open ? searchLinkable(kind, query) : Promise.resolve([])), [open, kind, query])

  const choose = async (targetId: Id, title: string) => {
    await link(source, { type: kind, id: targetId })
    toast.show({ message: `Relacionado a "${title}".` })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Relacionar com">
      <div className="flex flex-col gap-3">
        <FilterChips label="Tipo" value={kind} onChange={setKind} options={allow.map((t) => ({ value: t, label: LINKABLE[t].plural }))} />
        <SearchInput label="Buscar pelo título" value={query} onChange={setQuery} />
        <ul className="flex max-h-[50dvh] flex-col divide-y divide-line overflow-y-auto">
          {results?.filter((r) => !(kind === source.type && r.id === source.id)).map((r) => (
            <li key={r.id}>
              <button className="w-full py-3 text-left hover:text-accent" onClick={() => void choose(r.id, r.title)}>
                {r.title}
              </button>
            </li>
          ))}
          {results && results.length === 0 && <li className="py-3 text-sm text-muted">Nenhum item encontrado em {LINKABLE[kind].plural}.</li>}
        </ul>
      </div>
    </Sheet>
  )
}
