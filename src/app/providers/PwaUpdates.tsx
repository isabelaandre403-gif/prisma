import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useToast } from '@/components/feedback/ToastProvider'

/**
 * Registra o service worker e avisa quando:
 * - o app ficou pronto para funcionar offline (primeira instalação);
 * - existe uma versão nova. Ela só é aplicada quando a usuária tocar em
 *   "Atualizar", para não recarregar a tela no meio de um registro.
 */
export function PwaUpdates() {
  const toast = useToast()
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.warn('[PRISMA] Service worker não registrado:', error)
    },
  })

  useEffect(() => {
    if (!offlineReady) return
    toast.show({ tone: 'info', message: 'O PRISMA está pronto para funcionar sem internet.' })
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady, toast])

  useEffect(() => {
    if (!needRefresh) return
    toast.show({
      tone: 'aviso',
      message: 'Há uma versão nova do PRISMA. Salve o que estiver editando e atualize.',
      action: { label: 'Atualizar', onClick: () => void updateServiceWorker(true) },
    })
    setNeedRefresh(false)
  }, [needRefresh, setNeedRefresh, toast, updateServiceWorker])

  return null
}
