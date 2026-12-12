// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import JSZip from 'jszip'
import { PrismaDB } from '@/database/db'
import { createRepository } from '@/database/repositories/createRepository'
import { syncLibrary, setTopicStatus } from '@/services/discovery'
import { BackupError, blobBytes, deleteAllData, exportBackup, parseBackup, restoreBackup } from '@/services/backup'

let db: PrismaDB
let name: string
const open: PrismaDB[] = []

async function fresh() {
  const n = `backup-${Math.random().toString(36).slice(2)}`
  const d = new PrismaDB(n)
  await d.open()
  open.push(d)
  return d
}

beforeEach(async () => {
  db = await fresh()
  name = db.name
})
afterEach(async () => {
  for (const d of open.splice(0)) {
    d.close()
    await Dexie.delete(d.name)
  }
})

async function seed(d: PrismaDB) {
  await createRepository(d.goals).create({ title: 'Ler Barthes' })
  const media = await createRepository(d.mediaAssets).create({ kind: 'imagem', mimeType: 'image/png', size: 4, blob: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/png' }) })
  await createRepository(d.visualEntries).create({ title: 'Letreiro', date: '2026-12-12', tags: ['rua'], mediaIds: [media.id] })
  await d.settings.put({ key: 'theme', value: 'claro', updatedAt: new Date().toISOString() })
  return media
}

async function toFile(blob: Blob) {
  return new Blob([await blob.arrayBuffer()], { type: 'application/zip' })
}

describe('backup', () => {
  it('exporta e restaura tudo, inclusive mídias e preferências', async () => {
    const media = await seed(db)
    const { blob, manifest } = await exportBackup(db)
    expect(manifest.tables.goals?.count).toBe(1)
    expect(manifest.media).toHaveLength(1)

    const target = await fresh()
    const parsed = await parseBackup(await toFile(blob))
    expect(parsed.checksumsVerified).toBe(true)
    await restoreBackup(parsed, 'substituir', target)

    expect((await target.goals.toArray())[0]?.title).toBe('Ler Barthes')
    const restored = await target.mediaAssets.get(media.id)
    expect(await blobBytes(restored!.blob)).toEqual(new Uint8Array([1, 2, 3, 4]))
    expect(restored).not.toHaveProperty('file')
    expect((await target.settings.get('theme'))?.value).toBe('claro')
    expect(name).toBeTruthy()
  })

  it('substituir apaga o que havia antes', async () => {
    await seed(db)
    const { blob } = await exportBackup(db)
    const target = await fresh()
    await createRepository(target.goals).create({ title: 'Meta só do outro aparelho' })
    await restoreBackup(await parseBackup(await toFile(blob)), 'substituir', target)
    expect((await target.goals.toArray()).map((g) => g.title)).toEqual(['Ler Barthes'])
  })

  it('mesclar mantém o que havia e acrescenta o do backup', async () => {
    await seed(db)
    const { blob } = await exportBackup(db)
    const target = await fresh()
    await createRepository(target.goals).create({ title: 'Meta só do outro aparelho' })
    await restoreBackup(await parseBackup(await toFile(blob)), 'mesclar', target)
    expect((await target.goals.toArray()).map((g) => g.title).sort()).toEqual(['Ler Barthes', 'Meta só do outro aparelho'])
  })

  it('mesclar reconhece temas da biblioteca com ids diferentes e mantém as anotações ligadas', async () => {
    await syncLibrary(db)
    const topic = (await db.discoveryTopics.toArray())[0]!
    await setTopicStatus(topic.id, 'investigando', db)
    await createRepository(db.discoveryNotes).create({ topicId: topic.id, kind: 'descoberta', text: 'Achado' })
    const { blob } = await exportBackup(db)

    const target = await fresh()
    await syncLibrary(target) // biblioteca com outros ids
    const localTopic = await target.discoveryTopics.where('libraryKey').equals(topic.libraryKey!).first()
    expect(localTopic?.id).not.toBe(topic.id)

    await restoreBackup(await parseBackup(await toFile(blob)), 'mesclar', target)
    expect(await target.discoveryTopics.count()).toBe(await db.discoveryTopics.count())
    const note = (await target.discoveryNotes.toArray())[0]
    expect(note?.topicId).toBe(localTopic?.id)
  })

  it('recusa arquivo que não é ZIP', async () => {
    await expect(parseBackup(new Blob(['não é zip']))).rejects.toBeInstanceOf(BackupError)
  })

  it('recusa ZIP sem manifesto', async () => {
    const zip = new JSZip()
    zip.file('qualquer.txt', 'oi')
    await expect(parseBackup(await zip.generateAsync({ type: 'blob' }))).rejects.toThrow(/manifesto/)
  })

  it('detecta arquivo alterado e não muda nada', async () => {
    await seed(db)
    const { blob } = await exportBackup(db)
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    zip.file('dados/goals.json', JSON.stringify([{ id: 'x', title: 'adulterado', createdAt: '', updatedAt: '' }]))
    const tampered = await zip.generateAsync({ type: 'blob' })
    const err = await parseBackup(tampered).catch((e) => e)
    expect(err).toBeInstanceOf(BackupError)
    expect((err as BackupError).problems.join(' ')).toMatch(/alterado|danificado/)
  })

  it('detecta mídia faltando', async () => {
    await seed(db)
    const { blob, manifest } = await exportBackup(db)
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    zip.remove(manifest.media[0]!.file)
    await expect(parseBackup(await zip.generateAsync({ type: 'blob' }))).rejects.toThrow(/incompleto ou danificado/)
  })

  it('recusa backup de versão mais nova do banco', async () => {
    await seed(db)
    const { blob } = await exportBackup(db)
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    const manifest = JSON.parse(await zip.file('manifesto.json')!.async('string'))
    manifest.schemaVersion = 99
    zip.file('manifesto.json', JSON.stringify(manifest))
    await expect(parseBackup(await zip.generateAsync({ type: 'blob' }))).rejects.toThrow(/versão mais nova/)
  })

  it('excluir tudo apaga registros, mídias e preferências', async () => {
    await seed(db)
    await deleteAllData(db)
    expect(await db.goals.count()).toBe(0)
    expect(await db.mediaAssets.count()).toBe(0)
    expect(await db.settings.count()).toBe(0)
  })
})
