import { db } from '@/database/db'
import { guard } from '@/database/errors'
import type { EntityType, Id, MediaAsset, MediaKind } from '@/types/entities'
import { newId, nowIso } from '@/utils/ids'

/** Fotos são reduzidas para no máximo este lado, para não lotar o aparelho. */
export const MAX_IMAGE_SIDE = 2048
export const IMAGE_QUALITY = 0.85

export interface PreparedMedia {
  blob: Blob
  kind: MediaKind
  mimeType: string
  name?: string
  width?: number
  height?: number
  durationSeconds?: number
}

/**
 * Reduz fotos grandes (câmera do celular costuma gerar 3–8 MB) para JPEG de
 * até 2048 px. Se o navegador não conseguir decodificar, guarda o original.
 */
export async function prepareImage(file: Blob, name?: string): Promise<PreparedMedia> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.round(bitmap.width * scale)
    const height = Math.round(bitmap.height * scale)
    const keepOriginal = scale === 1 && file.size < 1_500_000 && file.type !== 'image/heic'
    if (keepOriginal) {
      bitmap.close()
      return { blob: file, kind: 'imagem', mimeType: file.type || 'image/jpeg', name, width, height }
    }
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('sem canvas')
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', IMAGE_QUALITY))
    if (!blob) throw new Error('falha ao comprimir')
    return { blob, kind: 'imagem', mimeType: 'image/jpeg', name, width, height }
  } catch {
    return { blob: file, kind: 'imagem', mimeType: file.type || 'application/octet-stream', name }
  }
}

export function prepareFile(file: File): PreparedMedia {
  const kind: MediaKind = file.type.startsWith('image/') ? 'imagem' : file.type.startsWith('audio/') ? 'audio' : 'arquivo'
  return { blob: file, kind, mimeType: file.type || 'application/octet-stream', name: file.name }
}

export async function saveMedia(items: PreparedMedia[], owner?: { type: EntityType; id: Id }): Promise<Id[]> {
  const now = nowIso()
  const records: MediaAsset[] = items.map((m) => ({
    id: newId(),
    createdAt: now,
    updatedAt: now,
    kind: m.kind,
    mimeType: m.mimeType,
    size: m.blob.size,
    name: m.name,
    blob: m.blob,
    width: m.width,
    height: m.height,
    durationSeconds: m.durationSeconds,
    ownerType: owner?.type,
    ownerId: owner?.id,
  }))
  await guard('salvar', () => db.mediaAssets.bulkAdd(records))
  return records.map((r) => r.id)
}

/** Liga mídias salvas antes do registro existir (ex.: fotos de um registro novo). */
export async function assignMediaOwner(ids: Id[], owner: { type: EntityType; id: Id }) {
  if (!ids.length) return
  await guard('salvar', () =>
    db.transaction('rw', db.mediaAssets, async () => {
      for (const id of ids) await db.mediaAssets.update(id, { ownerType: owner.type, ownerId: owner.id, updatedAt: nowIso() })
    }),
  )
}

export async function deleteMedia(ids: Id[]) {
  if (!ids.length) return
  await guard('excluir', () => db.mediaAssets.bulkDelete(ids))
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
