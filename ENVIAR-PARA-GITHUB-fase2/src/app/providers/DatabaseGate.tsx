import { useEffect, useState, type ReactNode } from 'react'
import { db } from '@/database/db'
import { snapshotBeforeUpgrade } from '@/database/safetyCopy'
import { describeDatabaseError } from '@/database/errors'
import { settingsRepository } from '@/database/repositories'
import { getPersistenceState, getStorageInfo, requestPersistence, formatBytes } from '@/services/storage'
import { useToast } from '@/components/feedback/ToastProvider'
import { Wordmark } from '@/components/ui/Spectrum'
import { Button } from '@/components/ui/Button'

type GateState = { status: 'abrindo' } | { status: 'pronto' } | { status: 'falhou'; message: string }

/**
 * Abre o banco local antes de mostrar o app. Se o navegador bloquear o
 * IndexedDB (janela anônima, modo restrito), explica o que fazer em vez de
 * deixar a usuária registrar algo que não seria salvo.
 */
export function DatabaseGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GateState>({ status: 'abrindo' })
  const toast = useToast()

  useEffect(() => {
    let active = true

    // Antes de uma atualização do banco, guarda uma cópia dos dados como estavam.
    snapshotBeforeUpgrade()
      .then((copy) => {
        if (copy === 'feita') {
          toast.show({
            tone: 'info',
            message: 'O PRISMA foi atualizado. Uma cópia dos seus dados de antes da atualização está em Configurações.',
            duration: 10000,
          })
        }
        return db.open()
      })
      .then(() => active && setState({ status: 'pronto' }))
      .catch((error: unknown) => {
        console.error('[PRISMA] Banco local não abriu:', error)
        if (active) setState({ status: 'falhou', message: describeDatabaseError(error, 'ler') })
      })

    // Outra aba com uma versão mais nova do app pediu para atualizar o banco.
    const onVersionChange = () => {
      db.close()
      toast.show({
        tone: 'aviso',
        message: 'O PRISMA foi atualizado em outra aba. Recarregue para continuar com segurança.',
        action: { label: 'Recarregar', onClick: () => window.location.reload() },
      })
      return false
    }
    db.on('versionchange', onVersionChange)

    return () => {
      active = false
      db.on('versionchange').unsubscribe(onVersionChange)
    }
  }, [toast])

  // Depois de abrir: pede armazenamento persistente uma vez e confere o espaço.
  useEffect(() => {
    if (state.status !== 'pronto') return
    void (async () => {
      try {
        if ((await getPersistenceState()) === 'nao-persistente' && !(await settingsRepository.get('persistenceAsked'))) {
          await requestPersistence()
          await settingsRepository.set('persistenceAsked', true)
        }
        const info = await getStorageInfo()
        if (info?.low) {
          toast.show({
            tone: 'aviso',
            message: `O espaço disponível está baixo (${formatBytes(info.free)} livres). Faça um backup e remova mídias que não usa.`,
            duration: 9000,
          })
        }
      } catch (error) {
        console.warn('[PRISMA] Verificação de armazenamento falhou:', error)
      }
    })()
  }, [state.status, toast])

  if (state.status === 'abrindo') {
    return (
      <div className="grid min-h-dvh place-items-center" aria-busy>
        <Wordmark className="opacity-70" />
      </div>
    )
  }

  if (state.status === 'falhou') {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6">
        <Wordmark />
        <h1 className="font-display text-2xl">O banco local não pôde ser aberto</h1>
        <p className="text-muted">{state.message}</p>
        <p className="text-sm text-muted">Nenhum dado foi apagado. Seus registros continuam guardados neste aparelho.</p>
        <Button className="self-start" onClick={() => window.location.reload()}>
          Tentar de novo
        </Button>
      </main>
    )
  }

  return <>{children}</>
}
