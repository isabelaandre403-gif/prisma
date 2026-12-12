import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { Check, Info, TriangleAlert, X } from 'lucide-react'
import { cx } from '@/utils/cx'

export type ToastTone = 'sucesso' | 'info' | 'aviso' | 'erro'

export interface ToastOptions {
  message: string
  tone?: ToastTone
  action?: { label: string; onClick: () => void }
  /** Em ms. Erros e avisos com ação ficam até serem fechados. */
  duration?: number
}

interface ToastItem extends Required<Pick<ToastOptions, 'message' | 'tone'>> {
  id: number
  action?: ToastOptions['action']
}

interface ToastContextValue {
  show: (options: ToastOptions) => number
  dismiss: (id: number) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const icons = { sucesso: Check, info: Info, aviso: TriangleAlert, erro: TriangleAlert }

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const counter = useRef(0)

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((t) => t.id !== id))
  }, [])

  const show = useCallback(
    ({ message, tone = 'sucesso', action, duration }: ToastOptions) => {
      const id = ++counter.current
      setItems((current) => [...current.slice(-2), { id, message, tone, action }])
      const sticky = tone === 'erro' || (tone === 'aviso' && action)
      const timeout = duration ?? (sticky ? 0 : 3800)
      if (timeout > 0) window.setTimeout(() => dismiss(id), timeout)
      return id
    },
    [dismiss],
  )

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom)+0.75rem)] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end"
      >
        {items.map((toast) => {
          const Icon = icons[toast.tone]
          return (
            <div
              key={toast.id}
              role={toast.tone === 'erro' ? 'alert' : 'status'}
              className="anim-toast pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-md border border-line bg-surface py-3 pr-2 pl-4 shadow-[var(--shadow)]"
            >
              <Icon
                aria-hidden
                className={cx(
                  'mt-0.5 size-[1.1rem] shrink-0',
                  toast.tone === 'sucesso' && 'text-success',
                  toast.tone === 'info' && 'text-accent',
                  (toast.tone === 'aviso' || toast.tone === 'erro') && 'text-danger',
                )}
              />
              <p className="flex-1 text-sm leading-snug">{toast.message}</p>
              {toast.action && (
                <button
                  className="-my-1 rounded-full px-3 py-1.5 text-sm font-semibold text-accent hover:bg-accent-soft"
                  onClick={() => {
                    toast.action?.onClick()
                    dismiss(toast.id)
                  }}
                >
                  {toast.action.label}
                </button>
              )}
              <button aria-label="Fechar aviso" className="-my-1 rounded-full p-1.5 text-muted hover:text-ink" onClick={() => dismiss(toast.id)}>
                <X className="size-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast precisa estar dentro de <ToastProvider>')
  return ctx
}
