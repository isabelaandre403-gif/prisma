import { useRouteError } from 'react-router-dom'
import { Wordmark } from '@/components/ui/Spectrum'
import { Button } from '@/components/ui/Button'

/** Tela mostrada se uma página falhar. Os dados já salvos não são afetados. */
export function RouteError() {
  const error = useRouteError()
  console.error('[PRISMA] Erro na tela:', error)
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6">
      <Wordmark />
      <h1 className="font-display text-2xl">Esta tela encontrou um erro</h1>
      <p className="text-muted">Seus registros já salvos continuam guardados neste aparelho. Volte ao Início ou recarregue para continuar.</p>
      <div className="flex gap-2">
        <Button onClick={() => window.location.assign('#/')}>Voltar ao Início</Button>
        <Button variant="secondary" onClick={() => window.location.reload()}>
          Recarregar
        </Button>
      </div>
      {error instanceof Error && <p className="text-xs text-muted">Detalhe técnico: {error.message}</p>}
    </main>
  )
}
