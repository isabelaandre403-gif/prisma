import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronLeft, Search, Star } from 'lucide-react'
import { cx } from '@/utils/cx'

/* Peças para listas, filtros e navegação interna dos módulos. */

export function SearchInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 focus-within:border-accent">
      <Search className="size-4 shrink-0 text-muted" aria-hidden />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        enterKeyHint="search"
        className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted/80"
      />
    </label>
  )
}

interface ChipOption<T extends string> {
  value: T
  label: string
  count?: number
}

/** Filtros em linha, com rolagem horizontal no celular. */
export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: ChipOption<T>[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cx(
              'h-9 shrink-0 rounded-full border px-3.5 text-sm transition-colors',
              selected ? 'border-transparent bg-ink text-bg' : 'border-line text-muted hover:text-ink',
            )}
          >
            {o.label}
            {o.count !== undefined && <span className={cx('ml-1.5 tabular-nums', selected ? 'opacity-70' : 'opacity-60')}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

/** Abas de seção guardadas no endereço (?aba=), para o botão Voltar funcionar. */
export function useTab<T extends string>(tabs: readonly T[], fallback: T): [T, (t: T) => void] {
  const [params, setParams] = useSearchParams()
  const current = params.get('aba') as T | null
  const tab = current && tabs.includes(current) ? current : fallback
  const setTab = (t: T) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (t === fallback) next.delete('aba')
        else next.set('aba', t)
        return next
      },
      { replace: true },
    )
  return [tab, setTab]
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { value: T; label: string }[]; value: T; onChange: (t: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="-mx-5 mb-6 flex gap-6 overflow-x-auto border-b border-line px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {tabs.map((t) => {
        const selected = t.value === value
        return (
          <button
            key={t.value}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.value)}
            className={cx('relative shrink-0 pb-3 text-[0.9375rem] transition-colors', selected ? 'font-medium text-ink' : 'text-muted hover:text-ink')}
          >
            {t.label}
            {selected && <span aria-hidden className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-ink" />}
          </button>
        )
      })}
    </div>
  )
}

/** Linha de lista com filete; o padrão para coleções de registros. */
export function ListRow({
  title,
  meta,
  leading,
  trailing,
  onClick,
  to,
  muted,
}: {
  title: ReactNode
  meta?: ReactNode
  leading?: ReactNode
  trailing?: ReactNode
  onClick?: () => void
  to?: string
  muted?: boolean
}) {
  const body = (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className={cx('block', muted && 'text-muted line-through decoration-line')}>{title}</span>
        {meta && <span className="mt-0.5 block text-sm text-muted">{meta}</span>}
      </span>
      {trailing && <span className="shrink-0 text-sm text-muted">{trailing}</span>}
    </>
  )
  const cls = 'flex w-full items-center gap-3 py-3 text-left'
  if (to)
    return (
      <Link to={to} className={cls}>
        {body}
      </Link>
    )
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls}>
        {body}
      </button>
    )
  return <div className={cls}>{body}</div>
}

export function RowList({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col divide-y divide-line border-y border-line [&>li]:min-w-0">{children}</ul>
}

export function Badge({ children, tone = 'neutro' }: { children: ReactNode; tone?: 'neutro' | 'luz' | 'alerta' | 'ok' }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        tone === 'neutro' && 'bg-raised text-muted',
        tone === 'luz' && 'bg-accent-soft text-accent',
        tone === 'alerta' && 'bg-danger/15 text-danger',
        tone === 'ok' && 'bg-success/15 text-success',
      )}
    >
      {children}
    </span>
  )
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="-ml-1.5 mb-4 inline-flex h-9 items-center gap-1 rounded-full pr-3 pl-1 text-sm text-muted hover:text-ink">
      <ChevronLeft className="size-4" aria-hidden />
      {label}
    </Link>
  )
}

export function FavoriteButton({ active, onToggle, label }: { active: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className={cx('inline-flex size-11 items-center justify-center rounded-full hover:bg-raised', active ? 'text-[#F2B84B]' : 'text-muted')}
    >
      <Star className="size-5" fill={active ? 'currentColor' : 'none'} />
    </button>
  )
}

/** Bloco de texto rotulado, para páginas de detalhe. */
export function TextBlock({ label, children }: { label: string; children?: ReactNode }) {
  if (children === undefined || children === null || children === '') return null
  return (
    <div className="py-3">
      <h3 className="text-sm font-medium text-muted">{label}</h3>
      <div className="mt-1 whitespace-pre-line">{children}</div>
    </div>
  )
}

export function BulletList({ items }: { items?: string[] }) {
  if (!items?.length) return null
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-muted">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  )
}
