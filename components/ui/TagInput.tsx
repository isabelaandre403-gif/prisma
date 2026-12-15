import { useState, type KeyboardEvent } from 'react'
import { X } from 'lucide-react'
import { normalizeTags } from '@/components/form/fields'

interface TagInputProps {
  id?: string
  value: string[]
  onChange: (tags: string[]) => void
  placeholder?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean
  suggestions?: string[]
}

/** Tags digitadas e confirmadas com Enter ou vírgula. */
export function TagInput({ id, value, onChange, placeholder = 'Digite e toque em Enter', suggestions = [], ...aria }: TagInputProps) {
  const [draft, setDraft] = useState('')

  const add = (text: string) => {
    const parts = text.split(',')
    const next = normalizeTags([...value, ...parts])
    onChange(next)
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && draft.trim()) {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  const open = suggestions.filter((s) => !value.includes(s) && (!draft || s.includes(draft.toLowerCase()))).slice(0, 6)

  return (
    <div>
      <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-md border border-line bg-raised px-2 py-1.5 focus-within:border-accent">
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-accent-soft py-1 pr-1 pl-2.5 text-sm">
            {tag}
            <button type="button" aria-label={`Remover ${tag}`} className="rounded-full p-0.5 text-muted hover:text-ink" onClick={() => onChange(value.filter((t) => t !== tag))}>
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          {...aria}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={value.length ? '' : placeholder}
          enterKeyHint="done"
          className="h-8 min-w-24 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-muted/70"
        />
      </div>
      {open.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {open.map((s) => (
            <button key={s} type="button" onClick={() => add(s)} className="rounded-full border border-line px-2.5 py-1 text-sm text-muted hover:text-ink">
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
