import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Camera, FileText, ImagePlus, Mic, Paperclip, Square, Trash2, X } from 'lucide-react'
import { db } from '@/database/db'
import type { EntityType, Id, MediaAsset } from '@/types/entities'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { assignMediaOwner, prepareFile, prepareImage, saveMedia, deleteMedia, downloadBlob } from '@/services/media'
import { formatBytes } from '@/services/storage'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/feedback/ToastProvider'
import { useConfirm } from '@/components/feedback/ConfirmProvider'
import { DatabaseError } from '@/database/errors'
import { cx } from '@/utils/cx'

export function useMedia(ids: Id[] | undefined): MediaAsset[] | undefined {
  return useLiveQuery(async () => {
    if (!ids?.length) return []
    const rows = await db.mediaAssets.bulkGet(ids)
    return rows.filter((r): r is MediaAsset => Boolean(r))
  }, [ids?.join(',')])
}

export function MediaImage({ asset, className, alt = '' }: { asset: MediaAsset; className?: string; alt?: string }) {
  const url = useObjectUrl(asset.blob)
  if (!url) return <div className={cx('bg-raised', className)} />
  return <img src={url} alt={alt} className={cx('bg-raised object-cover', className)} loading="lazy" decoding="async" />
}

export function MediaAudio({ asset }: { asset: MediaAsset }) {
  const url = useObjectUrl(asset.blob)
  return url ? <audio controls src={url} className="h-11 w-full" preload="metadata" /> : null
}

interface MediaFieldProps {
  value: Id[]
  onChange: (ids: Id[]) => void
  allow?: { camera?: boolean; gallery?: boolean; audio?: boolean; files?: boolean }
  label?: string
}

/**
 * Anexar mídias a um registro: câmera, galeria, gravação de áudio e arquivos.
 * As mídias são salvas no banco na hora; ao remover, saem também do banco.
 */
export function MediaField({ value, onChange, allow = { camera: true, gallery: true }, label = 'Mídias' }: MediaFieldProps) {
  const assets = useMedia(value)
  const toast = useToast()
  const confirm = useConfirm()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const add = async (files: FileList | null, mode: 'imagem' | 'arquivo') => {
    if (!files?.length) return
    setBusy(true)
    try {
      const prepared = await Promise.all(Array.from(files).map((f) => (mode === 'imagem' && f.type.startsWith('image/') ? prepareImage(f, f.name) : prepareFile(f))))
      const ids = await saveMedia(prepared)
      onChange([...value, ...ids])
    } catch (error) {
      toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'Não foi possível adicionar o arquivo.' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (asset: MediaAsset) => {
    const ok = await confirm({ title: 'Remover mídia?', message: 'O arquivo sai deste registro e é apagado do aparelho.', confirmLabel: 'Remover', destructive: true })
    if (!ok) return
    await deleteMedia([asset.id])
    onChange(value.filter((id) => id !== asset.id))
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium">
        {label} <span className="font-normal text-muted">opcional</span>
      </p>
      {assets && assets.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {assets.filter((a) => a.kind === 'imagem').length > 0 && (
            <li className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {assets
                .filter((a) => a.kind === 'imagem')
                .map((a) => (
                  <div key={a.id} className="relative">
                    <MediaImage asset={a} className="aspect-square w-full rounded-md" />
                    <button type="button" aria-label="Remover imagem" onClick={() => void remove(a)} className="absolute top-1 right-1 rounded-full bg-black/60 p-1.5 text-white">
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
            </li>
          )}
          {assets
            .filter((a) => a.kind !== 'imagem')
            .map((a) => (
              <li key={a.id} className="flex items-center gap-2">
                <div className="min-w-0 flex-1">{a.kind === 'audio' ? <MediaAudio asset={a} /> : <FileChip asset={a} />}</div>
                <button type="button" aria-label="Remover" onClick={() => void remove(a)} className="rounded-full p-2.5 text-muted hover:text-danger">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        {allow.camera && (
          <Button variant="secondary" size="sm" icon={<Camera />} onClick={() => cameraRef.current?.click()} disabled={busy}>
            Câmera
          </Button>
        )}
        {allow.gallery && (
          <Button variant="secondary" size="sm" icon={<ImagePlus />} onClick={() => galleryRef.current?.click()} disabled={busy}>
            Galeria
          </Button>
        )}
        {allow.audio && <AudioRecorderButton onSaved={(id) => onChange([...value, id])} />}
        {allow.files && (
          <Button variant="secondary" size="sm" icon={<Paperclip />} onClick={() => fileRef.current?.click()} disabled={busy}>
            Arquivo
          </Button>
        )}
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (void add(e.target.files, 'imagem'), (e.target.value = ''))} />
      <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => (void add(e.target.files, 'imagem'), (e.target.value = ''))} />
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => (void add(e.target.files, 'arquivo'), (e.target.value = ''))} />
    </div>
  )
}

export function FileChip({ asset }: { asset: MediaAsset }) {
  return (
    <button
      type="button"
      onClick={() => downloadBlob(asset.blob, asset.name ?? 'arquivo')}
      className="flex w-full items-center gap-2 rounded-md border border-line px-3 py-2 text-left text-sm hover:bg-raised"
    >
      <FileText className="size-4 shrink-0 text-muted" />
      <span className="min-w-0 flex-1 truncate">{asset.name ?? 'Arquivo'}</span>
      <span className="text-muted">{formatBytes(asset.size)}</span>
    </button>
  )
}

/* ------------------------------------------------------------- Gravação de áudio */

type RecorderState = { status: 'parado' } | { status: 'gravando'; since: number } | { status: 'salvando' }

export function audioSupported(): boolean {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && Boolean(navigator.mediaDevices?.getUserMedia)
}

function pickAudioType(): string | undefined {
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  return types.find((t) => MediaRecorder.isTypeSupported?.(t))
}

/** Grava áudio com MediaRecorder. Trata permissão negada e aparelhos sem suporte. */
export function AudioRecorderButton({ onSaved }: { onSaved: (id: Id) => void }) {
  const [state, setState] = useState<RecorderState>({ status: 'parado' })
  const [elapsed, setElapsed] = useState(0)
  const recorder = useRef<MediaRecorder | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (state.status !== 'gravando') return
    const t = setInterval(() => setElapsed(Math.round((Date.now() - state.since) / 1000)), 500)
    return () => clearInterval(t)
  }, [state])

  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), [])

  if (!audioSupported()) {
    return <p className="self-center text-sm text-muted">Este navegador não grava áudio.</p>
  }

  const start = async () => {
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (error) {
      const denied = error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      toast.show({
        tone: 'aviso',
        message: denied
          ? 'O microfone está bloqueado para o PRISMA. Libere nas permissões do site no Chrome e tente de novo.'
          : 'Não foi encontrado um microfone disponível.',
        duration: 7000,
      })
      return
    }
    const mimeType = pickAudioType()
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
    const chunks: Blob[] = []
    const startedAt = Date.now()
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop())
      setState({ status: 'salvando' })
      try {
        const type = rec.mimeType || mimeType || 'audio/webm'
        const blob = new Blob(chunks, { type })
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
        const [id] = await saveMedia([
          { blob, kind: 'audio', mimeType: type, name: `audio-${new Date().toISOString().slice(0, 16).replace(':', 'h')}.${ext}`, durationSeconds: Math.round((Date.now() - startedAt) / 1000) },
        ])
        if (id) onSaved(id)
      } catch (error) {
        toast.show({ tone: 'erro', message: error instanceof DatabaseError ? error.userMessage : 'O áudio não pôde ser salvo.' })
      } finally {
        setState({ status: 'parado' })
        setElapsed(0)
      }
    }
    recorder.current = rec
    rec.start(1000)
    setState({ status: 'gravando', since: startedAt })
  }

  if (state.status === 'gravando') {
    return (
      <Button variant="danger" size="sm" icon={<Square />} onClick={() => recorder.current?.stop()}>
        Parar ({Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')})
      </Button>
    )
  }
  return (
    <Button variant="secondary" size="sm" icon={<Mic />} onClick={() => void start()} loading={state.status === 'salvando'}>
      Gravar áudio
    </Button>
  )
}

/**
 * Mídias de um formulário ainda não salvo. Se a usuária cancelar, as mídias
 * adicionadas nesta edição são apagadas; ao salvar, passam a pertencer ao registro.
 */
export function useDraftMedia(initial: Id[] = []) {
  const [ids, setIds] = useState<Id[]>(initial)
  const start = useRef<Id[]>(initial)
  const committed = useRef(false)

  const reset = (next: Id[] = []) => {
    start.current = next
    committed.current = false
    setIds(next)
  }

  const commit = async (owner: { type: EntityType; id: Id }) => {
    committed.current = true
    await assignMediaOwner(ids, owner)
  }

  /** Retorna os ids iniciais que ainda existem (para corrigir o registro se algo foi removido). */
  const discard = async (): Promise<Id[]> => {
    if (committed.current) return ids
    const added = ids.filter((id) => !start.current.includes(id))
    await deleteMedia(added)
    const stillThere = start.current.filter((id) => ids.includes(id))
    return stillThere
  }

  return { ids, setIds, reset, commit, discard }
}
