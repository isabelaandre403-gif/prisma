import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { useToast } from '@/components/feedback/ToastProvider'
import { DatabaseError } from '@/database/errors'

/** Confirma, executa a exclusão e avisa o resultado. Retorna true se excluiu. */
export function useDeleteAction() {
  const confirm = useConfirm()
  const toast = useToast()
  return async (opts: { title: string; message: string; run: () => Promise<void>; done?: string }) => {
    const ok = await confirm({ title: opts.title, message: opts.message, confirmLabel: 'Excluir', destructive: true })
    if (!ok) return false
    try {
      await opts.run()
      toast.show({ message: opts.done ?? 'Excluído.' })
      return true
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível excluir.' })
      return false
    }
  }
}
