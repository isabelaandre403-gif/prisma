import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './Button'
import { cx } from '@/utils/cx'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  /** "alerta" é usado em confirmações: leitores de tela anunciam como alertdialog. */
  role?: 'dialog' | 'alertdialog'
}

/**
 * Painel modal: sobe da borda inferior no celular (alcance do polegar) e
 * aparece centralizado no computador. Usa <dialog> nativo, que já cuida do
 * foco, da tecla Esc e do bloqueio do fundo.
 */
export function Sheet({ open, onClose, title, description, children, footer, role = 'dialog' }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      className={cx(
        'm-0 mt-auto w-full max-w-none bg-transparent p-0 text-ink backdrop:bg-black/55',
        'lg:m-auto lg:max-w-lg',
      )}
    >
      {open && (
        <div className="anim-sheet safe-bottom max-h-[88dvh] overflow-y-auto rounded-t-lg border-t border-line bg-surface lg:rounded-lg lg:border">
          <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line lg:hidden" aria-hidden />
          <header className="flex items-start gap-3 px-5 pt-4 pb-2">
            <div className="flex-1 pt-1.5">
              <h2 id={titleId} className="font-display text-xl">
                {title}
              </h2>
              {description && <p className="mt-1 text-sm text-muted">{description}</p>}
            </div>
            <IconButton label="Fechar" onClick={onClose} className="-mr-2">
              <X />
            </IconButton>
          </header>
          <div className="px-5 pb-5">{children}</div>
          {footer && <footer className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
