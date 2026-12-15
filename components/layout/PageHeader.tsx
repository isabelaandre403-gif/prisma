import { useEffect, type ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  useEffect(() => {
    document.title = title === 'Início' ? 'PRISMA' : `${title} · PRISMA`
  }, [title])

  return (
    <header className="flex items-end gap-4 pb-6 lg:pb-8">
      <div className="min-w-0 flex-1">
        <h1 className="font-display text-2xl font-normal tracking-[-0.01em] lg:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-[60ch] text-muted">{description}</p>}
      </div>
      {action}
    </header>
  )
}

interface SectionProps {
  title: string
  aside?: ReactNode
  children: ReactNode
  id?: string
}

export function Section({ title, aside, children, id }: SectionProps) {
  return (
    <section aria-labelledby={id} className="py-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
