import { DB_NAME } from './db'
import { CURRENT_SCHEMA_VERSION } from './migrations'

/**
 * Cópia de segurança automática feita ANTES de o banco ser atualizado para uma
 * versão nova (por exemplo, da 3 para a 4).
 *
 * A atualização do IndexedDB já é atômica (se falhar, nada muda). Esta cópia
 * protege contra outro risco: a conversão funcionar, mas de um jeito que a
 * usuária não queria. Ela fica num banco separado, no próprio aparelho, e pode
 * ser baixada como backup em Configurações (no mesmo formato ZIP, restaurável).
 *
 * Só a cópia mais recente é guardada. Usa a API do IndexedDB diretamente,
 * porque precisa ler o banco antigo sem que o Dexie o atualize.
 */

export const SAFETY_DB = 'prisma-copia-seguranca'
const STORE = 'copias'
const KEY = 'antes-da-atualizacao'

export interface SafetyCopy {
  id: typeof KEY
  createdAt: string
  fromVersion: number
  toVersion: number
  tables: Record<string, unknown[]>
}

export interface SafetyCopyInfo {
  createdAt: string
  fromVersion: number
  toVersion: number
  records: number
}

const req = <T>(r: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })

/** Abre um banco existente sem criar nem atualizar. Devolve null se ele não existe. */
function openExisting(name: string): Promise<IDBDatabase | null> {
  return new Promise((resolve, reject) => {
    let created = false
    const r = indexedDB.open(name)
    r.onupgradeneeded = () => {
      // O banco não existia: desfaz a criação.
      created = true
      r.transaction?.abort()
    }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => (created ? resolve(null) : reject(r.error))
    r.onblocked = () => resolve(null)
  })
}

function openSafetyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(SAFETY_DB, 1)
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' })
    }
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

/**
 * Se o banco do aparelho for de uma versão anterior à atual, copia tudo
 * para o banco de segurança antes de o app abrir (e atualizar) o banco.
 * Nunca lança erro: se a cópia falhar, o app segue (a atualização em si é atômica).
 */
export async function snapshotBeforeUpgrade(name: string = DB_NAME, target: number = CURRENT_SCHEMA_VERSION): Promise<'feita' | 'desnecessaria' | 'falhou'> {
  if (typeof indexedDB === 'undefined') return 'desnecessaria'
  let source: IDBDatabase | null = null
  try {
    source = await openExisting(name)
    if (!source) return 'desnecessaria'
    // O Dexie grava a versão multiplicada por 10.
    const fromVersion = Math.round(source.version / 10)
    const stores = Array.from(source.objectStoreNames)
    if (fromVersion >= target || stores.length === 0) return 'desnecessaria'

    const tx = source.transaction(stores, 'readonly')
    const tables: Record<string, unknown[]> = {}
    for (const store of stores) tables[store] = await req(tx.objectStore(store).getAll())
    source.close()
    source = null

    const hasContent = Object.entries(tables).some(([t, rows]) => t !== 'databaseMetadata' && t !== 'settings' && rows.length > 0)
    if (!hasContent) return 'desnecessaria'

    const copy: SafetyCopy = { id: KEY, createdAt: new Date().toISOString(), fromVersion, toVersion: target, tables }
    const safety = await openSafetyDb()
    try {
      await req(safety.transaction(STORE, 'readwrite').objectStore(STORE).put(copy))
    } finally {
      safety.close()
    }
    return 'feita'
  } catch (error) {
    console.warn('[PRISMA] Cópia de segurança antes da atualização falhou:', error)
    return 'falhou'
  } finally {
    source?.close()
  }
}

export async function readSafetyCopy(): Promise<SafetyCopy | null> {
  if (typeof indexedDB === 'undefined') return null
  const existing = await openExisting(SAFETY_DB)
  if (!existing) return null
  try {
    if (!existing.objectStoreNames.contains(STORE)) return null
    return ((await req(existing.transaction(STORE, 'readonly').objectStore(STORE).get(KEY))) as SafetyCopy | undefined) ?? null
  } finally {
    existing.close()
  }
}

export async function safetyCopyInfo(): Promise<SafetyCopyInfo | null> {
  const copy = await readSafetyCopy()
  if (!copy) return null
  const records = Object.entries(copy.tables)
    .filter(([t]) => t !== 'databaseMetadata' && t !== 'settings')
    .reduce((a, [, rows]) => a + rows.length, 0)
  return { createdAt: copy.createdAt, fromVersion: copy.fromVersion, toVersion: copy.toVersion, records }
}

export async function deleteSafetyCopy(): Promise<void> {
  if (typeof indexedDB === 'undefined') return
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.deleteDatabase(SAFETY_DB)
    r.onsuccess = () => resolve()
    r.onerror = () => reject(r.error)
    r.onblocked = () => resolve()
  })
}
