/**
 * Armazenamento do navegador: pedido de armazenamento persistente e
 * acompanhamento do espaço usado.
 *
 * Sem armazenamento persistente, o Android pode limpar os dados de sites
 * quando falta espaço. Com ele, os dados só saem se a usuária apagar.
 */

export type PersistenceState = 'persistente' | 'nao-persistente' | 'indisponivel'

export async function getPersistenceState(): Promise<PersistenceState> {
  if (!navigator.storage?.persisted) return 'indisponivel'
  return (await navigator.storage.persisted()) ? 'persistente' : 'nao-persistente'
}

export async function requestPersistence(): Promise<PersistenceState> {
  if (!navigator.storage?.persist) return 'indisponivel'
  const granted = await navigator.storage.persist()
  return granted ? 'persistente' : 'nao-persistente'
}

export interface StorageInfo {
  usage: number
  quota: number
  free: number
  ratio: number
  low: boolean
}

/** Abaixo destes limites, o app avisa que o espaço está ficando baixo. */
export const LOW_SPACE_BYTES = 300 * 1024 * 1024
export const LOW_SPACE_RATIO = 0.85

export async function getStorageInfo(): Promise<StorageInfo | null> {
  if (!navigator.storage?.estimate) return null
  const { usage = 0, quota = 0 } = await navigator.storage.estimate()
  if (!quota) return null
  return evaluateStorage(usage, quota)
}

export function evaluateStorage(usage: number, quota: number): StorageInfo {
  const free = Math.max(quota - usage, 0)
  const ratio = quota ? usage / quota : 0
  return { usage, quota, free, ratio, low: free < LOW_SPACE_BYTES || ratio > LOW_SPACE_RATIO }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: value < 10 ? 1 : 0 })} ${units[unit]}`
}
