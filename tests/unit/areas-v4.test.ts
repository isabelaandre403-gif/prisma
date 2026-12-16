// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { CURRENT_SCHEMA_VERSION, migrations } from '@/database/migrations'
import { normalizeToV4 } from '@/database/migrations/v4'
import { createSettingsRepository } from '@/database/repositories/settings'
import { deleteSafetyCopy, readSafetyCopy, snapshotBeforeUpgrade } from '@/database/safetyCopy'
import { createArea, deleteArea, ensureArea, updateArea } from '@/services/areas'
import { buildBackupZip, exportBackup, parseBackup, restoreBackup, safetyCopyToZip } from '@/services/backup'
import { addSubtopic, createStudyTopic, deleteStudyTopic, enableStudyPack, syncStudyLibrary, updateStudyTopic } from '@/services/studyMap'
import { STUDY_LIBRARY, STUDY_LIBRARY_ITEMS } from '@/data/study-map'

const opened: Dexie[] = []
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2)}`

async function fresh(name = uid('v4')) {
  const d = new PrismaDB(name)
  await d.open()
  opened.push(d)
  return d
}

afterEach(async () => {
  for (const d of opened.splice(0)) {
    d.close()
    await Dexie.delete(d.name)
  }
  await deleteSafetyCopy()
})

const T = '2026-12-01T10:00:00.000Z'

/** Banco como estava num aparelho com a versão 3 do app. */
async function makeV3(name: string) {
  const old = new Dexie(name)
  for (const m of migrations.filter((x) => x.version <= 3)) old.version(m.version).stores(m.stores)
  await old.open()
  await old.table('studyTopics').bulkAdd([
    { id: 't1', createdAt: T, updatedAt: T, origin: 'propria', title: 'Mecânica Clássica', area: 'Física', subtopics: ['Leis de Newton', 'Energia'], history: [], stage: 'estudando', references: ['Halliday, vol. 1'], exercises: ['Lista 2'], notes: 'Rever vetores.' },
    { id: 't2', createdAt: T, updatedAt: T, origin: 'propria', title: 'Óptica', area: ' física ', subtopics: [], history: [] },
    { id: 'lib', createdAt: T, updatedAt: T, origin: 'biblioteca', libraryKey: 'fundamentos-conceitos', title: 'Conceitos de Marketing', area: 'Fundamentos de Marketing', subtopics: [], history: [] },
  ])
  await old.table('subjects').add({ id: 's1', createdAt: T, updatedAt: T, name: 'Cálculo I', contents: ['Limites', 'Derivadas', 'Limites'] })
  await old.table('courses').add({ id: 'c1', createdAt: T, updatedAt: T, name: 'Engenharia Aeroespacial', status: 'cursando' })
  await old.table('studySessions').add({ id: 'ss1', createdAt: T, updatedAt: T, date: '2026-12-01', minutes: 50, studyTopicId: 't1' })
  old.close()
}

describe('migração da versão 3 para a 4', () => {
  it('cria áreas, liga assuntos e converte subtemas, conteúdos e textos antigos sem perder nada', async () => {
    const name = uid('mig')
    await makeV3(name)
    const db = await fresh(name)
    expect(db.verno).toBe(CURRENT_SCHEMA_VERSION)

    // Áreas: "Física" e " física " são a mesma.
    const areas = await db.areas.toArray()
    expect(areas.map((a) => a.name).sort((x, y) => x.localeCompare(y, 'pt-BR'))).toEqual(['Física', 'Fundamentos de Marketing'])
    const fisica = areas.find((a) => a.name === 'Física')!

    const t1 = (await db.studyTopics.get('t1'))!
    expect(t1).toMatchObject({ areaId: fisica.id, area: 'Física', stage: 'estudando', subtopics: [] })
    expect((await db.studyTopics.get('t2'))?.areaId).toBe(fisica.id)

    // Subtemas viram assuntos filhos, fora do quadro.
    const children = await db.studyTopics.where('parentId').equals('t1').toArray()
    expect(children.map((c) => c.title).sort()).toEqual(['Energia', 'Leis de Newton'])
    expect(children.every((c) => !c.stage && c.areaId === fisica.id)).toBe(true)

    // Textos antigos do cartão foram para as anotações.
    expect(t1.notes).toContain('Rever vetores.')
    expect(t1.notes).toContain('- Halliday, vol. 1')
    expect(t1.notes).toContain('- Lista 2')
    expect('references' in t1).toBe(false)

    // Conteúdos da disciplina viram assuntos (sem duplicar "Limites").
    const fromSubject = await db.studyTopics.where('subjectId').equals('s1').toArray()
    expect(fromSubject.map((t) => t.title).sort()).toEqual(['Derivadas', 'Limites'])
    expect((await db.subjects.get('s1'))?.contents).toBeUndefined()

    // Formação antiga é formal; sessão continua ligada.
    expect((await db.courses.get('c1'))?.kind).toBe('formal')
    expect((await db.studySessions.get('ss1'))?.studyTopicId).toBe('t1')

    // Assunto da biblioteca não ganha "edição" (a mesclagem de backups depende disso).
    expect((await db.studyTopics.get('lib'))?.updatedAt).toBe(T)

    // Quem já usava o app continua com o pacote de Marketing.
    expect(await createSettingsRepository(db).get('studyLibraryPacks')).toEqual(['marketing'])
  })

  it('a conversão é idempotente', async () => {
    const name = uid('idem')
    await makeV3(name)
    const db = await fresh(name)
    const before = await db.studyTopics.count()
    const report = await db.transaction('rw', [db.areas, db.studyTopics, db.subjects, db.courses], () => normalizeToV4((n) => db.table(n)))
    expect(report).toEqual({ areasCreated: 0, topicsLinked: 0, subtopicsConverted: 0, contentsConverted: 0, notesMoved: 0 })
    expect(await db.studyTopics.count()).toBe(before)
    expect(await db.areas.count()).toBe(2)
  })
})

describe('pacotes de assuntos', () => {
  it('instalação nova começa sem a biblioteca de Marketing', async () => {
    const db = await fresh()
    await syncStudyLibrary(db)
    expect(await db.studyTopics.count()).toBe(0)
    expect(await db.areas.count()).toBe(0)
  })

  it('ativar o pacote cadastra os assuntos, cada um ligado à sua área', async () => {
    const db = await fresh()
    await enableStudyPack('marketing', db)
    expect(await db.studyTopics.count()).toBe(STUDY_LIBRARY_ITEMS.length)
    expect(await db.areas.count()).toBe(STUDY_LIBRARY.length)
    const topics = await db.studyTopics.toArray()
    expect(topics.every((t) => t.areaId && !t.stage)).toBe(true)
  })
})

describe('áreas', () => {
  it('não duplica nomes e reaproveita a área existente ao criar assuntos', async () => {
    const db = await fresh()
    const a = await createArea({ name: 'Física' }, db)
    await expect(createArea({ name: ' fisica' }, db)).rejects.toThrow(/Já existe/)
    const t = await createStudyTopic({ title: 'Termodinâmica', area: 'FÍSICA' }, db)
    expect(t.areaId).toBe(a.id)
    expect(t.area).toBe('Física')
    const n = await createStudyTopic({ title: 'Cálculo', area: 'Matemática' }, db)
    expect((await db.areas.get(n.areaId!))?.name).toBe('Matemática')
  })

  it('renomear a área atualiza o nome nos assuntos', async () => {
    const db = await fresh()
    const t = await createStudyTopic({ title: 'Propulsão', area: 'Aero' }, db)
    await updateArea(t.areaId!, { name: 'Engenharia Aeroespacial' }, db)
    expect((await db.studyTopics.get(t.id))?.area).toBe('Engenharia Aeroespacial')
  })

  it('mudar a área de um assunto liga à área com esse nome', async () => {
    const db = await fresh()
    const t = await createStudyTopic({ title: 'Branding', area: 'Marketing' }, db)
    const u = await updateStudyTopic(t.id, { area: 'Design' }, db)
    expect(u.areaId).not.toBe(t.areaId)
    expect((await db.areas.get(u.areaId!))?.name).toBe('Design')
  })

  it('área em uso não é excluída; área vazia é', async () => {
    const db = await fresh()
    const t = await createStudyTopic({ title: 'Cinemática', area: 'Física' }, db)
    await expect(deleteArea(t.areaId!, db)).rejects.toThrow(/arquive/)
    const vazia = await ensureArea('Química', db)
    await deleteArea(vazia!.id, db)
    expect(await db.areas.get(vazia!.id)).toBeUndefined()
  })
})

describe('subtemas', () => {
  it('são assuntos filhos; excluir o assunto mantém os subtemas soltos', async () => {
    const db = await fresh()
    const t = await createStudyTopic({ title: 'Aerodinâmica', area: 'Aero', stage: 'na-fila', subtopics: ['Sustentação'] }, db)
    const extra = await addSubtopic(t.id, 'Arrasto', db)
    expect(extra).toMatchObject({ parentId: t.id, areaId: t.areaId, origin: 'propria' })
    expect(extra.stage).toBeUndefined()
    expect(await db.studyTopics.where('parentId').equals(t.id).count()).toBe(2)
    await deleteStudyTopic(t.id, db)
    const left = await db.studyTopics.toArray()
    expect(left.map((x) => x.title).sort()).toEqual(['Arrasto', 'Sustentação'])
    expect(left.every((x) => !x.parentId)).toBe(true)
  })
})

describe('backup e restauração com áreas', () => {
  it('restaura um backup da versão 3 aplicando a conversão', async () => {
    const records = {
      studyTopics: [{ id: 'x', createdAt: T, updatedAt: T, origin: 'propria', title: 'Ondas', area: 'Física', subtopics: ['Interferência'], history: [] }],
      subjects: [{ id: 'sx', createdAt: T, updatedAt: T, name: 'Física I', contents: ['Cinemática'] }],
    }
    const { blob } = await buildBackupZip({ records, settings: [], schemaVersion: 3 })
    const db = await fresh()
    await restoreBackup(await parseBackup(blob), 'substituir', db)
    expect((await db.areas.toArray()).map((a) => a.name)).toEqual(['Física'])
    expect((await db.studyTopics.where('parentId').equals('x').first())?.title).toBe('Interferência')
    expect((await db.studyTopics.where('subjectId').equals('sx').first())?.title).toBe('Cinemática')
  })

  it('ao mesclar, áreas com o mesmo nome viram uma só', async () => {
    const a = await fresh()
    const ta = await createStudyTopic({ title: 'Óptica', area: 'Física' }, a)
    const { blob } = await exportBackup(a)

    const b = await fresh()
    const tb = await createStudyTopic({ title: 'Mecânica', area: 'física' }, b)
    await restoreBackup(await parseBackup(blob), 'mesclar', b)
    expect(await b.areas.count()).toBe(1)
    expect((await b.studyTopics.get(ta.id))?.areaId).toBe(tb.areaId)
  })
})

describe('cópia automática antes da atualização', () => {
  it('copia o banco antigo e vira um backup restaurável', async () => {
    const name = uid('copia')
    await makeV3(name)
    expect(await snapshotBeforeUpgrade(name, 4)).toBe('feita')
    const copy = await readSafetyCopy()
    expect(copy).toMatchObject({ fromVersion: 3, toVersion: 4 })
    expect(copy?.tables.studyTopics).toHaveLength(3)

    const db = await fresh(name) // atualiza para a 4
    expect(await snapshotBeforeUpgrade(name, 4)).toBe('desnecessaria')

    const zip = await safetyCopyToZip()
    const parsed = await parseBackup(zip!.blob)
    expect(parsed.manifest.schemaVersion).toBe(3)
    const target = await fresh()
    await restoreBackup(parsed, 'substituir', target)
    expect((await target.studyTopics.get('t1'))?.title).toBe('Mecânica Clássica')
    expect(await target.areas.count()).toBe(2)
    db.close()
  })

  it('não cria banco quando o app nunca foi aberto', async () => {
    const name = uid('nunca')
    expect(await snapshotBeforeUpgrade(name, 4)).toBe('desnecessaria')
    // O Dexie ainda cria o banco do zero normalmente (com os metadados iniciais).
    const db = await fresh(name)
    expect(await db.databaseMetadata.get('banco')).toBeTruthy()
  })
})
