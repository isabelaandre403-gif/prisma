import { cx } from '@/utils/cx'

/** A faixa espectral do PRISMA. Use com parcimônia: é o elemento-assinatura. */
export function SpectrumRule({ className, animated }: { className?: string; animated?: boolean }) {
  return <div aria-hidden className={cx('spectrum h-0.5 rounded-full', animated && 'anim-refract', className)} />
}

/** Marca: prisma sólido com quatro raios. */
export function PrismMark({ className }: { className?: string }) {
  return (
    <svg viewBox="4 10 54 40" className={className} aria-hidden>
      <g strokeWidth="4" strokeLinecap="round">
        <line x1="36" y1="26" x2="54" y2="19" stroke="#8B7CF6" />
        <line x1="38.5" y1="31" x2="56" y2="28" stroke="#4FC3D9" />
        <line x1="41" y1="36" x2="56" y2="37" stroke="#F2B84B" />
        <line x1="43.5" y1="41" x2="54" y2="46" stroke="#EE6F8A" />
      </g>
      <path d="M24 12 L42 48 L6 48 Z" fill="currentColor" />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5 text-ink', className)}>
      <PrismMark className="h-5 w-auto" />
      <span className="text-[0.9375rem] font-semibold tracking-[0.22em]">PRISMA</span>
    </span>
  )
}
