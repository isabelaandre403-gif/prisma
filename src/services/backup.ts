import JSZip from 'jszip'
import { z } from 'zod'
import { CONTENT_TABLES, db as defaultDb, type PrismaDB } from '@/database/db'
import { CURRENT_SCHEMA_VERSION } from '@/database/migrations'
import { nameKey, normalizeToV4 } from '@/database/migrations/v4'
import { deleteSafetyCopy, readSafetyCopy } from '@/database/safetyCopy'
import { DatabaseError, describeDatabaseError } from '@/database/errors'
import type { Id, MediaAsset, Setting } from '@/types/entities'
import { readTimer, writeTimer, type RunningTimer } from './studyTimer'

/**
 * Backup completo do PRISMA em ZIP.
 *
 * Estrutura do arquivo:
 *   manifesto.json        versões, data, contagens e somas de verificação
 *   dados/<tabela>.json   registros de cada tabela (texto legível)
 *   midias/<id>.<ext>     fotos, áudios e anexos, como arquivos originais
 *   configuracoes.json    preferências (tema etc.)
 *   LEIA-ME.txt           explicação em português
 *
 * Tudo é gerado e lido no aparelho. Nada é enviado para servidores.
 */

export const BACKUP_FORMAT = 'prisma-backup'
export const BACKUP_FORMAT_VERSION = 1

const manifestSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  formatVersion: z.number().int().min(1),
  appVersion: z.string(),
  schemaVersion: z.number().int().min(1),
  exportedAt: z.string(),
  tables: z.record(z.string(), z.object({ file: z.string(), count: z.number().int().min(0), sha256: z.string().optional() })),
  settings: z.object({ file: z.string(), sha256: z.string().optional() }),
  media: z.array(z.object({ id: z.string(), file: z.string(), size: z.number().int().min(0), mimeType: z.string(), sha256: z.string().optional() })),
})

export type BackupManifest = z.infer<typeof manifestSchema>

export class BackupError extends Error {
  readonly problems: string[]
  constructor(message: string, problems: string[] = []) {
    super(message)
    this.name = 'BackupError'
    this.problems = problems
  }
}

/* --------------------------------------------------------------- Utilidades */

async function sha256(data: Uint8Array): Promise<string | undefined> {
  // crypto.subtle só existe em contexto seguro (HTTPS ou localhost).
  if (!globalThis.crypto?.subtle) return undefined
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data as BufferSource)
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export async function blobBytes(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') return new Uint8Array(await blob.arrayBuffer())
  // Alguns ambientes devolvem um Blob sem arrayBuffer(): lê pelo FileReader.
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer))
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(blob)
  })
}

function extensionFor(mime: string, name?: string): string {
  const fromName = name?.match(/\.([a-z0-9]{1,6})$/i)?.[1]
  if (fromName) return fromName.toLowerCase()
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'audio/webm': 'webm',
    'audio/mp4': 'm4a',
    'audio/ogg': 'ogg',
    'audio/mpeg': 'mp3',
    'application/pdf': 'pdf',
  }
  return map[mime.split(';')[0] ?? ''] ?? 'bin'
}

export function backupFileName(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `PRISMA-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}h${pad(date.getMinutes())}.zip`
}

const README = `BACKUP DO PRISMA

Este arquivo contém todos os seus registros do PRISMA: estudos, temas,
exercícios, registros do Diário Visual, referências, projetos, carreira,
reflexões, fotos, áudios, anexos e preferências.

Para restaurar: abra o PRISMA, vá em Configurações > Backup e restauração >
Restaurar backup e escolha este arquivo. O app confere a integridade do
arquivo e mostra um resumo antes de alterar qualquer coisa.

Guarde este arquivo em um lugar seguro (por exemplo, no seu computador ou em
um serviço de armazenamento de sua confiança). Ele contém dados pessoais.

Os dados estão em formato JSON na pasta "dados" e as mídias na pasta "midias".
`

/* ---------------------------------------------------------------- Exportar */

export interface ExportProgress {
  stage: 'lendo' | 'compactando'
  percent: number
}

export async function exportBackup(database: PrismaDB = defaultDb, onProgress?: (p: ExportProgress) => void): Promise<{ blob: Blob; manifest: BackupManifest }> {
  let records: Record<string, unknown[]>
  let settings: Setting[]
  try {
    // Leitura numa só transação: o retrato fica consistente.
    ;({ records, settings } = await database.transaction('r', [...CONTENT_TABLES.map((t) => database.table(t)), database.settings], async () => {
      const out: Record<string, unknown[]> = {}
      for (const name of CONTENT_TABLES) out[name] = await database.table(name).toArray()
      return { records: out, settings: await database.settings.toArray() }
    }))
  } catch (error) {
    throw new DatabaseError(describeDatabaseError(error, 'ler'), error)
  }
  // O cronômetro em andamento fica fora do banco (no armazenamento local); vai junto no backup.
  const running = readTimer()
  if (running) settings = [...settings, { key: RUNNING_TIMER_SETTING, value: running, updatedAt: new Date().toISOString() }]
  return buildBackupZip({ records, settings, schemaVersion: CURRENT_SCHEMA_VERSION, onProgress })
}

/**
 * Monta o ZIP no formato de backup a partir de registros já lidos.
 * Usado pela exportação e pela cópia automática feita antes de atualizar o banco
 * (que pode ser de uma versão anterior: `schemaVersion` diz qual).
 */
export async function buildBackupZip({
  records: input,
  settings,
  schemaVersion,
  onProgress,
}: {
  records: Record<string, unknown[]>
  settings: Setting[]
  schemaVersion: number
  onProgress?: (p: ExportProgress) => void
}): Promise<{ blob: Blob; manifest: BackupManifest }> {
  const zip = new JSZip()
  const tables: BackupManifest['tables'] = {}
  const media: BackupManifest['media'] = []
  const records: Record<string, unknown[]> = {}
  for (const name of CONTENT_TABLES) records[name] = input[name] ?? []

  onProgress?.({ stage: 'lendo', percent: 10 })

  const assets = records.mediaAssets as MediaAsset[]
  const mediaRows: unknown[] = []
  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i]!
    const { blob, ...meta } = asset
    const file = `midias/${asset.id}.${extensionFor(asset.mimeType, asset.name)}`
    const bytes = await blobBytes(blob)
    zip.file(file, bytes, { binary: true, compression: 'STORE' })
    media.push({ id: asset.id, file, size: bytes.byteLength, mimeType: asset.mimeType, sha256: await sha256(bytes) })
    mediaRows.push({ ...meta, file })
    onProgress?.({ stage: 'lendo', percent: 10 + Math.round((i / Math.max(1, assets.length)) * 50) })
  }
  records.mediaAssets = mediaRows

  for (const name of CONTENT_TABLES) {
    const file = `dados/${name}.json`
    const bytes = encoder.encode(JSON.stringify(records[name], null, 1))
    zip.file(file, bytes)
    tables[name] = { file, count: records[name]!.length, sha256: await sha256(bytes) }
  }
  const settingsBytes = encoder.encode(JSON.stringify(settings, null, 1))
  zip.file('configuracoes.json', settingsBytes)

  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'desconhecida',
    schemaVersion,
    exportedAt: new Date().toISOString(),
    tables,
    settings: { file: 'configuracoes.json', sha256: await sha256(settingsBytes) },
    media,
  }
  zip.file('manifesto.json', JSON.stringify(manifest, null, 2))
  zip.file('LEIA-ME.txt', README)

  // Mídias (JPEG, áudio) já são comprimidas e vão sem recompressão; os dados em texto são compactados.
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 }, mimeType: 'application/zip' }, (m) =>
    onProgress?.({ stage: 'compactando', percent: 60 + Math.round(m.percent * 0.4) }),
  )
  return { blob, manifest }
}

/* ----------------------------------------------------------------- Validar */

export interface ParsedBackup {
  manifest: BackupManifest
  records: Record<string, Record<string, unknown>[]>
  settings: Setting[]
  mediaBlobs: Map<Id, Blob>
  /** Somas de verificação conferidas (false quando o navegador não oferece SHA-256). */
  checksumsVerified: boolean
}

/**
 * Lê e confere um arquivo de backup sem alterar nada no banco. Verifica:
 * formato e versão, presença de todos os arquivos, CRC do ZIP, SHA-256 de cada
 * arquivo (quando disponível), JSON válido, contagens e ids dos registros.
 */
export async function parseBackup(file: Blob): Promise<ParsedBackup> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(file, { checkCRC32: true })
  } catch {
    throw new BackupError('O arquivo não é um ZIP válido ou está corrompido.')
  }

  const manifestFile = zip.file('manifesto.json')
  if (!manifestFile) throw new BackupError('Este ZIP não é um backup do PRISMA (falta o manifesto.json).')

  let manifest: BackupManifest
  try {
    manifest = manifestSchema.parse(JSON.parse(await manifestFile.async('string')))
  } catch {
    throw new BackupError('O manifesto do backup está ilegível ou incompleto.')
  }
  if (manifest.formatVersion > BACKUP_FORMAT_VERSION || manifest.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new BackupError(
      `Este backup foi feito por uma versão mais nova do PRISMA (banco versão ${manifest.schemaVersion}). Atualize o app antes de restaurar.`,
    )
  }

  const problems: string[] = []
  const canHash = Boolean(globalThis.crypto?.subtle)
  const readChecked = async (path: string, expected?: string): Promise<Uint8Array | null> => {
    const entry = zip.file(path)
    if (!entry) {
      problems.push(`Arquivo ausente: ${path}`)
      return null
    }
    let bytes: Uint8Array
    try {
      bytes = await entry.async('uint8array')
    } catch {
      problems.push(`Arquivo corrompido: ${path}`)
      return null
    }
    if (canHash && expected) {
      const actual = await sha256(bytes)
      if (actual !== expected) problems.push(`Conteúdo alterado ou danificado: ${path}`)
    }
    return bytes
  }

  const records: ParsedBackup['records'] = {}
  for (const [name, info] of Object.entries(manifest.tables)) {
    if (!(CONTENT_TABLES as readonly string[]).includes(name)) {
      problems.push(`Tabela desconhecida no backup: ${name}`)
      continue
    }
    const bytes = await readChecked(info.file, info.sha256)
    if (!bytes) continue
    try {
      const rows = JSON.parse(decoder.decode(bytes)) as unknown
      if (!Array.isArray(rows)) throw new Error()
      if (rows.length !== info.count) problems.push(`Quantidade diferente do esperado em ${name}`)
      if (rows.some((r) => !r || typeof r !== 'object' || typeof (r as { id?: unknown }).id !== 'string')) problems.push(`Registro sem identificador em ${name}`)
      records[name] = rows as Record<string, unknown>[]
    } catch {
      problems.push(`Dados ilegíveis em ${info.file}`)
    }
  }

  let settings: Setting[] = []
  const settingsBytes = await readChecked(manifest.settings.file, manifest.settings.sha256)
  if (settingsBytes) {
    try {
      settings = JSON.parse(decoder.decode(settingsBytes)) as Setting[]
      if (!Array.isArray(settings)) throw new Error()
    } catch {
      problems.push('Preferências ilegíveis')
    }
  }

  const mediaBlobs = new Map<Id, Blob>()
  for (const m of manifest.media) {
    const bytes = await readChecked(m.file, m.sha256)
    if (!bytes) continue
    if (bytes.byteLength !== m.size) problems.push(`Tamanho diferente do esperado: ${m.file}`)
    mediaBlobs.set(m.id, new Blob([bytes as BlobPart], { type: m.mimeType }))
  }

  const mediaRows = records.mediaAssets ?? []
  for (const row of mediaRows) if (!mediaBlobs.has(row.id as string)) problems.push(`Mídia sem arquivo: ${String(row.id)}`)

  if (problems.length) throw new BackupError('O backup está incompleto ou danificado. Nada foi alterado.', problems)
  return { manifest, records, settings, mediaBlobs, checksumsVerified: canHash }
}

export function summarize(parsed: ParsedBackup) {
  const c = (t: string) => parsed.records[t]?.length ?? 0
  const libraryCount = (t: string) => (parsed.records[t] ?? []).filter((r) => r.origin === 'propria').length
  return [
    { label: 'Academia', count: ['institutions', 'courses', 'subjects', 'academicTasks', 'studyPlans', 'studySessions', 'exams'].reduce((a, t) => a + c(t), 0) },
    { label: 'Áreas de interesse', count: c('areas') },
    { label: 'Compromissos do Calendário', count: c('studyEvents') },
    { label: 'Quadro de Estudos (assuntos no quadro e próprios)', count: (parsed.records.studyTopics ?? []).filter((r) => r.stage || r.origin === 'propria').length },
    { label: 'Discovery (anotações e temas próprios)', count: c('discoveryNotes') + libraryCount('discoveryTopics') },
    { label: 'Laboratório (respostas e exercícios próprios)', count: c('exerciseAttempts') + libraryCount('creativeExercises') },
    { label: 'Diário Visual', count: c('visualEntries') },
    { label: 'Repertório', count: c('references') + c('collections') },
    { label: 'Portfólio', count: c('portfolioProjects') },
    { label: 'Carreira', count: ['careerProfile', 'experiences', 'skills', 'certifications', 'languages', 'resumes'].reduce((a, t) => a + c(t), 0) },
    { label: 'Evolução', count: c('goals') + c('reflections') },
    { label: 'Fotos, áudios e anexos', count: c('mediaAssets') },
  ]
}

/* --------------------------------------------------------------- Restaurar */

export type RestoreMode = 'substituir' | 'mesclar'

/** Campos que guardam ids de temas e exercícios da biblioteca. */
const REFERENCES_TO_LIBRARY: Record<string, string[]> = {
  studyTopics: ['parentId', 'areaId'],
  subjects: ['areaId'],
  courses: ['areaId'],
  studySessions: ['studyTopicId'],
  studyEvents: ['studyTopicId'],
  academicTasks: ['studyTopicId'],
  discoverySessions: ['topicId'],
  discoveryNotes: ['topicId'],
  exerciseAttempts: ['exerciseId'],
}

/**
 * Restaura um backup já validado, numa única transação: se qualquer parte
 * falhar, nada muda no banco.
 * - substituir: apaga os dados atuais e grava os do backup.
 * - mesclar: acrescenta o que não existe e atualiza o que estiver mais
 *   recente no backup; nada é apagado. Temas e exercícios da biblioteca são
 *   reconhecidos pela chave, para não duplicar.
 */
export async function restoreBackup(backup: ParsedBackup, mode: RestoreMode, database: PrismaDB = defaultDb): Promise<void> {
  const tables = [...CONTENT_TABLES.map((t) => database.table(t)), database.settings]
  // O cronômetro do backup não vai para o banco: volta para o armazenamento local depois.
  const timerRow = backup.settings.find((x) => x.key === RUNNING_TIMER_SETTING)
  const parsed: ParsedBackup = { ...backup, settings: backup.settings.filter((x) => x.key !== RUNNING_TIMER_SETTING) }
  /**
   * Backups de versões anteriores à 4 recebem a mesma conversão da migração
   * (áreas, subtemas e conteúdos como assuntos). A conversão é idempotente.
   */
  const afterRestore = async () => {
    await normalizeToV4((name) => database.table(name))
    const hadLibrary = (backup.records.studyTopics ?? []).some((r) => r.origin === 'biblioteca')
    if (hadLibrary && backup.manifest.schemaVersion < 4 && !(await database.settings.get('studyLibraryPacks'))) {
      await database.settings.put({ key: 'studyLibraryPacks', value: ['marketing'], updatedAt: new Date().toISOString() })
    }
  }
  try {
    await database.transaction('rw', tables, async () => {
      // Recoloca os arquivos de mídia dentro dos registros.
      const records: Record<string, Record<string, unknown>[]> = { ...parsed.records }
      records.mediaAssets = (records.mediaAssets ?? []).map(({ file: _file, ...row }) => ({ ...row, blob: parsed.mediaBlobs.get(row.id as Id) }))

      if (mode === 'substituir') {
        for (const name of CONTENT_TABLES) await database.table(name).clear()
        await database.settings.clear()
        for (const name of CONTENT_TABLES) if (records[name]?.length) await database.table(name).bulkAdd(records[name]!)
        if (parsed.settings.length) await database.settings.bulkPut(parsed.settings)
        await afterRestore()
        return
      }

      // Mesclar: ids de temas/exercícios da biblioteca podem diferir entre aparelhos.
      const remap = new Map<Id, Id>()
      for (const name of ['discoveryTopics', 'creativeExercises']) {
        const local = await database.table(name).where('origin').equals('biblioteca').toArray()
        const byKey = new Map(local.map((r: { libraryKey?: string; id: Id }) => [r.libraryKey, r.id]))
        records[name] = (records[name] ?? []).filter((r) => {
          const localId = r.libraryKey ? byKey.get(r.libraryKey as string) : undefined
          if (localId && localId !== r.id) {
            remap.set(r.id as Id, localId)
            return false // mantém o tema/exercício local (o conteúdo da biblioteca é o mesmo)
          }
          return true
        })
      }
      // Assuntos do Mapa da biblioteca guardam o progresso da usuária: em vez de
      // descartar o do backup, ele passa a usar o id local e vale o mais recente.
      // Se o assunto local nunca foi mexido (só veio da biblioteca), vale o do backup.
      const forcePut = new Set<string>()
      {
        const local = await database.studyTopics.where('origin').equals('biblioteca').toArray()
        const byKey = new Map(local.map((r) => [r.libraryKey, r]))
        records.studyTopics = (records.studyTopics ?? []).map((r) => {
          const mine = r.libraryKey ? byKey.get(r.libraryKey as string) : undefined
          if (!mine) return r
          if (mine.updatedAt === mine.createdAt) forcePut.add(mine.id)
          if (mine.id === r.id) return r
          remap.set(r.id as Id, mine.id)
          return { ...r, id: mine.id }
        })
      }
      // Áreas com o mesmo nome nos dois aparelhos viram uma só (vale a local).
      {
        const local = await database.areas.toArray()
        const byKey = new Map(local.map((a) => [nameKey(a.name), a.id]))
        records.areas = (records.areas ?? []).filter((r) => {
          const localId = byKey.get(nameKey(String(r.name ?? '')))
          if (localId && localId !== r.id) {
            remap.set(r.id as Id, localId)
            return false
          }
          return true
        })
      }
      const fix = (id: unknown) => (typeof id === 'string' && remap.has(id) ? remap.get(id)! : id)
      for (const [name, fields] of Object.entries(REFERENCES_TO_LIBRARY)) {
        records[name] = (records[name] ?? []).map((r) => {
          const copy = { ...r }
          for (const f of fields) if (f in copy) copy[f] = fix(copy[f])
          return copy
        })
      }
      records.relations = (records.relations ?? []).map((r) => ({ ...r, fromId: fix(r.fromId), toId: fix(r.toId) }))

      for (const name of CONTENT_TABLES) {
        const incoming = records[name] ?? []
        if (!incoming.length) continue
        const table = database.table(name)
        const existing = await table.bulkGet(incoming.map((r) => r.id as string))
        const toPut = incoming.filter((r, i) => {
          const cur = existing[i] as { updatedAt?: string } | undefined
          return !cur || (name === 'studyTopics' && forcePut.has(r.id as string)) || String(r.updatedAt ?? '') > String(cur.updatedAt ?? '')
        })
        if (toPut.length) await table.bulkPut(toPut)
      }
      // Preferências atuais têm prioridade; só entram as que faltam.
      for (const s of parsed.settings) if (!(await database.settings.get(s.key))) await database.settings.put(s)
      await afterRestore()
    })
  } catch (error) {
    throw new DatabaseError(describeDatabaseError(error, 'salvar'), error)
  }
  restoreRunningTimer(timerRow?.value, mode)
}

/** Chave usada só dentro do ZIP para levar o cronômetro em andamento. */
export const RUNNING_TIMER_SETTING = 'cronometroEmAndamento'

/**
 * Substituir: o cronômetro passa a ser o do backup (ou nenhum).
 * Mesclar: o do backup só entra se não houver um rodando neste aparelho.
 */
function restoreRunningTimer(value: unknown, mode: RestoreMode) {
  const fromBackup = value && typeof (value as RunningTimer).startedAt === 'number' ? (value as RunningTimer) : null
  if (mode === 'substituir') writeTimer(fromBackup)
  else if (fromBackup && !readTimer()) writeTimer(fromBackup)
}

/* ------------------------------------------------------- Excluir tudo */

/** Apaga todos os dados do PRISMA neste aparelho, numa única transação. */
export async function deleteAllData(database: PrismaDB = defaultDb): Promise<void> {
  try {
    await database.transaction('rw', [...CONTENT_TABLES.map((t) => database.table(t)), database.settings], async () => {
      for (const name of CONTENT_TABLES) await database.table(name).clear()
      await database.settings.clear()
    })
  } catch (error) {
    throw new DatabaseError(describeDatabaseError(error, 'excluir'), error)
  }
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('prisma:')) localStorage.removeItem(key)
  } catch {
    // Sem localStorage, não há o que limpar.
  }
  // A cópia automática de antes da última atualização também é dado pessoal.
  await deleteSafetyCopy().catch(() => undefined)
}

/* ------------------------------------------- Cópia automática antes de atualizar */

/** Monta um backup (ZIP restaurável) a partir da cópia feita antes da última atualização do banco. */
export async function safetyCopyToZip(): Promise<{ blob: Blob; manifest: BackupManifest } | null> {
  const copy = await readSafetyCopy()
  if (!copy) return null
  return buildBackupZip({ records: copy.tables, settings: (copy.tables.settings ?? []) as Setting[], schemaVersion: copy.fromVersion })
}
