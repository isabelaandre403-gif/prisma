import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, Share2, Trash2, Upload } from 'lucide-react'
import { db } from '@/database/db'
import { settingsRepository } from '@/database/repositories'
import { DatabaseError } from '@/database/errors'
import { Section } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Sheet } from '@/components/ui/Sheet'
import { Field, Input } from '@/components/ui/Field'
import { useToast } from '@/components/feedback/ToastProvider'
import { downloadBlob } from '@/services/media'
import { formatBytes } from '@/services/storage'
import { BackupError, backupFileName, deleteAllData, exportBackup, parseBackup, restoreBackup, safetyCopyToZip, summarize, type ParsedBackup, type RestoreMode } from '@/services/backup'
import { deleteSafetyCopy, safetyCopyInfo } from '@/database/safetyCopy'
import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { formatDateTime } from '@/utils/dates'
import { nowIso } from '@/utils/ids'

export function BackupSection() {
  const toast = useToast()
  const lastBackup = useLiveQuery(async () => {
    await db.settings.count()
    return settingsRepository.get('lastBackupAt')
  }, [])

  const [exporting, setExporting] = useState<number | null>(null)
  const [ready, setReady] = useState<{ file: File } | null>(null)
  const [reading, setReading] = useState(false)
  const [parsed, setParsed] = useState<ParsedBackup | null>(null)
  const [problems, setProblems] = useState<{ message: string; list: string[] } | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const doExport = async () => {
    setExporting(0)
    try {
      const { blob } = await exportBackup(undefined, (p) => setExporting(p.percent))
      setReady({ file: new File([blob], backupFileName(), { type: 'application/zip' }) })
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível gerar o backup.' })
    } finally {
      setExporting(null)
    }
  }

  const markDone = async () => {
    await settingsRepository.set('lastBackupAt', nowIso())
  }

  const canShare = ready && typeof navigator.canShare === 'function' && navigator.canShare({ files: [ready.file] })

  const share = async () => {
    if (!ready) return
    try {
      await navigator.share({ files: [ready.file], title: 'Backup do PRISMA' })
      await markDone()
      toast.show({ message: 'Backup compartilhado.' })
      setReady(null)
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError') toast.show({ tone: 'erro', message: 'Não foi possível compartilhar. Use "Baixar arquivo".' })
    }
  }

  const download = async () => {
    if (!ready) return
    downloadBlob(ready.file, ready.file.name)
    await markDone()
    toast.show({ message: 'Backup baixado. Ele está na pasta Downloads do aparelho.' })
    setReady(null)
  }

  const pickFile = async (file: File | undefined) => {
    if (!file) return
    setReading(true)
    setProblems(null)
    try {
      setParsed(await parseBackup(file))
    } catch (error) {
      if (error instanceof BackupError) setProblems({ message: error.message, list: error.problems })
      else setProblems({ message: 'Não foi possível ler o arquivo.', list: [] })
    } finally {
      setReading(false)
    }
  }

  const [pendingMode, setPendingMode] = useState<RestoreMode | null>(null)

  const restore = async (mode: RestoreMode) => {
    if (!parsed) return
    setRestoring(true)
    try {
      await restoreBackup(parsed, mode)
      toast.show({ message: 'Backup restaurado. Recarregando…' })
      setTimeout(() => window.location.reload(), 900)
    } catch (error) {
      setRestoring(false)
      setPendingMode(null)
      toast.show({ tone: 'erro', message: `${error instanceof DatabaseError ? error.userMessage : 'A restauração falhou.'} Nenhum dado foi alterado.` })
    }
  }

  return (
    <Section title="Backup e restauração" id="backup">
      <div className="flex max-w-prose flex-col gap-6">
        <div>
          <p className="text-muted">
            O backup junta todos os seus registros, fotos, áudios, anexos e preferências num arquivo ZIP. Use para guardar uma cópia fora do aparelho ou levar
            os dados para outro celular ou computador.
          </p>
          <p className="mt-2 text-sm text-muted">{lastBackup ? `Último backup: ${formatDateTime(lastBackup)}.` : 'Nenhum backup feito neste aparelho ainda.'}</p>
          <Button className="mt-3" icon={<Download />} onClick={() => void doExport()} loading={exporting !== null}>
            {exporting !== null ? `Gerando backup… ${exporting}%` : 'Exportar backup'}
          </Button>
        </div>

        <SafetyCopyBlock />

        <div>
          <p className="font-medium">Restaurar backup</p>
          <p className="mt-1 text-sm text-muted">O arquivo é conferido antes. Você vê um resumo e escolhe se quer mesclar ou substituir.</p>
          <Button variant="secondary" className="mt-3" icon={<Upload />} onClick={() => fileRef.current?.click()} loading={reading}>
            {reading ? 'Conferindo arquivo…' : 'Escolher arquivo de backup'}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".zip,application/zip"
            hidden
            data-testid="restaurar-backup"
            onChange={(e) => {
              void pickFile(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {problems && (
            <div role="alert" className="mt-3 rounded-md bg-danger/10 p-4 text-sm">
              <p className="font-medium">{problems.message}</p>
              {problems.list.length > 0 && (
                <ul className="mt-2 list-disc pl-5 text-muted">
                  {problems.list.slice(0, 8).map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                  {problems.list.length > 8 && <li>e mais {problems.list.length - 8} problemas</li>}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-line pt-5">
          <p className="font-medium">Excluir todos os dados</p>
          <p className="mt-1 text-sm text-muted">Apaga definitivamente tudo o que o PRISMA guardou neste aparelho. Não dá para desfazer.</p>
          <Button variant="ghost" className="mt-2 -ml-3 text-danger" icon={<Trash2 />} onClick={() => setDeleting(true)}>
            Excluir todos os dados
          </Button>
        </div>
      </div>

      <Sheet
        open={ready !== null}
        onClose={() => setReady(null)}
        title="Backup pronto"
        description={ready ? `${ready.file.name}, ${formatBytes(ready.file.size)}` : undefined}
        footer={
          <>
            {canShare && (
              <Button variant="secondary" icon={<Share2 />} onClick={() => void share()}>
                Compartilhar
              </Button>
            )}
            <Button icon={<Download />} onClick={() => void download()}>
              Baixar arquivo
            </Button>
          </>
        }
      >
        <p className="text-muted">
          Guarde o arquivo num lugar seguro, fora deste aparelho. Ele contém seus dados pessoais.
          {canShare && ' "Compartilhar" permite enviar para outro app ou serviço que você escolher.'}
        </p>
      </Sheet>

      <Sheet
        open={parsed !== null}
        onClose={() => {
          if (restoring) return
          setPendingMode(null)
          setParsed(null)
        }}
        role={pendingMode ? 'alertdialog' : 'dialog'}
        title={pendingMode === 'substituir' ? 'Substituir todos os dados?' : pendingMode === 'mesclar' ? 'Mesclar com os dados atuais?' : 'Restaurar backup'}
        description={parsed && !pendingMode ? `Feito em ${formatDateTime(parsed.manifest.exportedAt)}, versão ${parsed.manifest.appVersion} do app.` : undefined}
        footer={
          pendingMode ? (
            <>
              <Button variant="secondary" onClick={() => setPendingMode(null)} disabled={restoring}>
                Voltar
              </Button>
              <Button variant={pendingMode === 'substituir' ? 'danger' : 'primary'} onClick={() => void restore(pendingMode)} loading={restoring}>
                {pendingMode === 'substituir' ? 'Confirmar: substituir tudo' : 'Confirmar: mesclar'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setPendingMode('mesclar')}>
                Mesclar
              </Button>
              <Button variant="danger" onClick={() => setPendingMode('substituir')}>
                Substituir tudo
              </Button>
            </>
          )
        }
      >
        {parsed && pendingMode === 'substituir' && (
          <p className="text-muted">
            Tudo o que está no PRISMA neste aparelho será apagado e trocado pelo conteúdo do backup. Se tiver dúvida, volte e exporte um backup atual antes.
          </p>
        )}
        {parsed && pendingMode === 'mesclar' && (
          <p className="text-muted">Registros do backup que não existem aqui serão acrescentados, e os que estiverem mais recentes no backup serão atualizados. Nada será apagado.</p>
        )}
        {parsed && !pendingMode && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-success">
              {parsed.checksumsVerified ? 'Arquivo conferido: todos os itens estão íntegros.' : 'Arquivo conferido pela verificação do ZIP. (A verificação extra só funciona com o app em endereço seguro.)'}
            </p>
            <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 text-[0.9375rem]">
              {summarize(parsed).map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-muted">{row.label}</dt>
                  <dd className="text-right tabular-nums">{row.count}</dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-muted">
              <strong className="text-ink">Mesclar</strong> acrescenta o que falta e mantém o que já existe. <strong className="text-ink">Substituir</strong> apaga os dados atuais e
              deixa só os do backup.
            </p>
          </div>
        )}
      </Sheet>

      <DeleteAllSheet open={deleting} onClose={() => setDeleting(false)} onExport={() => (setDeleting(false), void doExport())} />
    </Section>
  )
}

function DeleteAllSheet({ open, onClose, onExport }: { open: boolean; onClose: () => void; onExport: () => void }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const confirmed = typed.trim().toUpperCase() === 'EXCLUIR'

  const run = async () => {
    setBusy(true)
    try {
      await deleteAllData()
      toast.show({ message: 'Todos os dados foram excluídos. Recarregando…' })
      setTimeout(() => window.location.reload(), 900)
    } catch (error) {
      setBusy(false)
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível excluir.' })
    }
  }

  return (
    <Sheet
      open={open}
      onClose={() => {
        setTyped('')
        onClose()
      }}
      role="alertdialog"
      title="Excluir todos os dados?"
      footer={
        <>
          <Button variant="secondary" onClick={onExport}>
            Exportar backup antes
          </Button>
          <Button variant="danger" disabled={!confirmed} loading={busy} onClick={() => void run()}>
            Excluir tudo definitivamente
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-muted">
          Estudos, temas, exercícios, registros, fotos, áudios, referências, projetos, carreira, reflexões e preferências serão apagados deste aparelho. Isso não
          pode ser desfeito.
        </p>
        <Field label='Para confirmar, digite EXCLUIR'>
          {(p) => <Input {...p} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" />}
        </Field>
      </div>
    </Sheet>
  )
}

/**
 * Cópia automática feita antes da última atualização do banco. Aparece só
 * quando existe. Pode ser baixada como backup (restaurável) ou apagada.
 */
function SafetyCopyBlock() {
  const toast = useToast()
  const confirm = useConfirm()
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)
  const info = useLiveQuery(() => safetyCopyInfo().catch(() => null), [version])
  if (!info) return null
  return (
    <div className="rounded-lg border border-line p-4">
      <p className="font-medium">Cópia de antes da atualização</p>
      <p className="mt-1 text-sm text-muted">
        Em {formatDateTime(info.createdAt)}, antes de atualizar o banco (versão {info.fromVersion} para {info.toVersion}), o PRISMA guardou uma cópia dos seus {info.records}{' '}
        registros neste aparelho. Se algo não parecer certo depois da atualização, baixe e restaure esta cópia.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<Download />}
          loading={busy}
          onClick={async () => {
            setBusy(true)
            try {
              const zip = await safetyCopyToZip()
              if (zip) downloadBlob(zip.blob, `PRISMA-copia-antes-da-atualizacao-v${info.fromVersion}.zip`)
            } catch {
              toast.show({ tone: 'erro', message: 'Não foi possível gerar o arquivo da cópia.' })
            } finally {
              setBusy(false)
            }
          }}
        >
          Baixar como backup
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-danger"
          icon={<Trash2 />}
          onClick={async () => {
            const ok = await confirm({
              title: 'Apagar a cópia?',
              message: 'A cópia de antes da atualização será apagada deste aparelho. Seus dados atuais não mudam.',
              confirmLabel: 'Apagar cópia',
              destructive: true,
            })
            if (!ok) return
            await deleteSafetyCopy()
            setVersion((v) => v + 1)
            toast.show({ message: 'Cópia apagada.' })
          }}
        >
          Apagar cópia
        </Button>
      </div>
    </div>
  )
}
