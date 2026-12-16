import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { createRepository } from '@/database/repositories/createRepository'
import { createSettingsRepository } from '@/database/repositories/settings'
import { DatabaseError } from '@/database/errors'
import { CURRENT_SCHEMA_VERSION, migrations } from '@/database/migrations'

let db: PrismaDB
let name: string

beforeEach(async () => {
  name = `prisma-teste-${Math.random().toString(36).slice(2)}`
  db = new PrismaDB(name)
  await db.open()
})

afterEach(async () => {
  db.close()
  await Dexie.delete(name)
})

describe('banco local', () => {
  it('cria todas as tabelas previstas na versão atual', () => {
    const expected = Object.keys(migrations[migrations.length - 1]!.stores)
    const actual = db.tables.map((t) => t.name)
    for (const table of expected) expect(actual).toContain(table)
  })

  it('registra metadados na primeira abertura', async () => {
    const meta = await db.databaseMetadata.get('banco')
    expect(meta?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(meta?.migrations.map((m) => m.version)).toEqual(migrations.map((m) => m.version))
  })

  it('mantém os dados ao fechar e reabrir o banco', async () => {
    const repo = createRepository(db.institutions)
    const created = await repo.create({ name: 'Universidade de teste' })
    db.close()

    const reopened = new PrismaDB(name)
    await reopened.open()
    const found = await reopened.institutions.get(created.id)
    expect(found?.name).toBe('Universidade de teste')
    reopened.close()
  })

  it('versões de migração são crescentes e únicas', () => {
    const versions = migrations.map((m) => m.version)
    expect([...versions].sort((a, b) => a - b)).toEqual(versions)
    expect(new Set(versions).size).toBe(versions.length)
  })
})

describe('repositório genérico', () => {
  it('cria com id e datas, atualiza e exclui', async () => {
    const repo = createRepository(db.goals)
    const goal = await repo.create({ title: 'Ler sobre semiótica' })
    expect(goal.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(goal.createdAt).toBe(goal.updatedAt)

    await new Promise((r) => setTimeout(r, 5))
    const updated = await repo.update(goal.id, { title: 'Ler Barthes' })
    expect(updated.title).toBe('Ler Barthes')
    expect(updated.createdAt).toBe(goal.createdAt)
    expect(updated.updatedAt > goal.updatedAt).toBe(true)

    await repo.remove(goal.id)
    expect(await repo.get(goal.id)).toBeUndefined()
  })

  it('não permite trocar o id nem a data de criação ao atualizar', async () => {
    const repo = createRepository(db.goals)
    const goal = await repo.create({ title: 'Meta' })
    const updated = await repo.update(goal.id, { id: 'outro', createdAt: '2000-01-01' } as never)
    expect(updated.id).toBe(goal.id)
    expect(updated.createdAt).toBe(goal.createdAt)
  })

  it('avisa com mensagem clara ao atualizar um registro inexistente', async () => {
    const repo = createRepository(db.goals)
    await expect(repo.update('nao-existe', { title: 'x' })).rejects.toBeInstanceOf(DatabaseError)
    await expect(repo.update('nao-existe', { title: 'x' })).rejects.toThrow(/não foi encontrado/)
  })

  it('lista do mais recente para o mais antigo', async () => {
    const repo = createRepository(db.goals)
    await repo.create({ title: 'primeira' })
    await new Promise((r) => setTimeout(r, 5))
    await repo.create({ title: 'segunda' })
    const list = await repo.list()
    expect(list.map((g) => g.title)).toEqual(['segunda', 'primeira'])
  })

  it('guarda mídias como Blob', async () => {
    const repo = createRepository(db.mediaAssets)
    const blob = new Blob(['conteudo'], { type: 'text/plain' })
    const media = await repo.create({ kind: 'arquivo', mimeType: 'text/plain', size: blob.size, blob })
    const found = await repo.get(media.id)
    expect(found?.size).toBe(8)
    expect(found?.blob).toBeDefined()
  })
})

describe('preferências', () => {
  it('usa tema escuro por padrão e salva a escolha', async () => {
    const settings = createSettingsRepository(db)
    expect(await settings.get('theme')).toBe('escuro')
    await settings.set('theme', 'claro')
    expect(await settings.get('theme')).toBe('claro')
  })

  it('ignora valor inválido salvo e volta ao padrão sem apagar', async () => {
    await db.settings.put({ key: 'theme', value: 'roxo', updatedAt: new Date().toISOString() })
    const settings = createSettingsRepository(db)
    expect(await settings.get('theme')).toBe('escuro')
    expect((await db.settings.get('theme'))?.value).toBe('roxo')
  })

  it('recusa gravar valor inválido', async () => {
    const settings = createSettingsRepository(db)
    await expect(settings.set('theme', 'roxo' as never)).rejects.toThrow()
  })
})

describe('migração de um banco da versão 1', () => {
  it('mantém os dados existentes e cria as tabelas novas (currículos, Quadro de Estudos)', async () => {
    const legacyName = `prisma-v1-${Math.random().toString(36).slice(2)}`
    // Banco criado só com a versão 1, como estaria num aparelho antigo.
    const v1 = new Dexie(legacyName)
    v1.version(1).stores(migrations[0]!.stores)
    await v1.open()
    await v1.table('goals').add({ id: 'g1', title: 'Meta antiga', createdAt: 'x', updatedAt: 'x' })
    await v1.table('databaseMetadata').add({ key: 'banco', schemaVersion: 1, createdAt: 'x', lastOpenedAt: 'x', migrations: [{ version: 1, appliedAt: 'x' }] })
    v1.close()

    const upgraded = new PrismaDB(legacyName)
    await upgraded.open()
    expect((await upgraded.goals.get('g1'))?.title).toBe('Meta antiga')
    expect(upgraded.tables.map((t) => t.name)).toContain('resumes')
    expect(upgraded.tables.map((t) => t.name)).toContain('studyTopics')
    const meta = await upgraded.databaseMetadata.get('banco')
    expect(meta?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
    expect(meta?.migrations.map((m) => m.version)).toEqual(migrations.map((m) => m.version))
    upgraded.close()
    await Dexie.delete(legacyName)
  })
})
