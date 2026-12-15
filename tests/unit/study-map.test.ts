// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import Dexie from 'dexie'
import { PrismaDB } from '@/database/db'
import { migrations } from '@/database/migrations'
import { createRepository } from '@/database/repositories/createRepository'
import { createSettingsRepository } from '@/database/repositories/settings'
import { STUDY_LIBRARY, STUDY_LIBRARY_ITEMS } from '@/data/study-map'
import { exportBackup, parseBackup, restoreBackup } from '@/services/backup'
import {
  addDiscoveryTopicToMap,
  addLogEntry,
  computeStudyMapStats,
  computeWallChanges,
  createChallengeFromTopic,
  createStudyTopic,
  deleteStudyTopic,
  markWallSynced,
  moveStudyTopic,
  setMastery,
  STAGES,
  syncStudyLibrary,
  updateStudyTopic,
} from '@/services/studyMap'

const open: PrismaDB[] = []
let db: PrismaDB

async function fresh() {
  const d = new PrismaDB(`mapa-${Math.random().toString(36).slice(2)}`)
  await d.open()
  open.push(d)
  return d
}

beforeEach(async () => {
  db = await fresh()
})
afterEach(async () => {
  for (const d of open.splice(0)) {
    d.close()
    await Dexie.delete(d.name)
  }
})

const tick = () => new Promise((r) => setTimeout(r, 5))

describe('etapas', () => {
  it('tem as seis etapas com os nomes da parede, na ordem', () => {
    expect(STAGES.map((s) => s.label)).toEqual(['Quero aprender', 'Na fila', 'Estudando agora', 'Preciso praticar', 'Já aprendi', 'Preciso revisar'])
  })
})

describe('biblioteca inicial', () => {
  it('cadastra as 12 áreas e todos os assuntos, fora do quadro e sem duplicar', async () => {
    expect(STUDY_LIBRARY).toHaveLength(12)
    expect(new Set(STUDY_LIBRARY_ITEMS.map((i) => i.key)).size).toBe(STUDY_LIBRARY_ITEMS.length)
    await syncStudyLibrary(db)
    await syncStudyLibrary(db)
    const all = await db.studyTopics.toArray()
    expect(all).toHaveLength(STUDY_LIBRARY_ITEMS.length)
    expect(all.every((t) => t.origin === 'biblioteca' && !t.stage)).toBe(true)
    expect(all.find((t) => t.title === 'Análise SWOT')?.area).toBe('Planejamento Estratégico')
  })

  it('títulos de post-it são curtos', () => {
    for (const i of STUDY_LIBRARY_ITEMS) expect((i.postIt ?? i.title).length, i.title).toBeLessThanOrEqual(30)
  })

  it('não altera assuntos editados nem traz de volta os excluídos', async () => {
    await syncStudyLibrary(db)
    const swot = (await db.studyTopics.filter((t) => t.title === 'Análise SWOT').first())!
    await updateStudyTopic(swot.id, { notes: 'Minhas notas', stage: 'estudando' }, db)
    const bcg = (await db.studyTopics.filter((t) => t.title === 'Matriz BCG').first())!
    await deleteStudyTopic(bcg.id, db)
    await syncStudyLibrary(db)
    expect((await db.studyTopics.get(swot.id))?.notes).toBe('Minhas notas')
    expect(await db.studyTopics.filter((t) => t.title === 'Matriz BCG').count()).toBe(0)
  })
})

describe('movimentação', () => {
  it('é livre e registra o histórico', async () => {
    const t = await createStudyTopic({ title: 'Semiótica aplicada', area: 'Direção Criativa', stage: 'quero-aprender' }, db)
    expect(t.history).toHaveLength(1)
    await moveStudyTopic(t.id, 'aprendi', db) // pula etapas: permitido
    await moveStudyTopic(t.id, 'quero-aprender', db) // volta: permitido
    await moveStudyTopic(t.id, 'quero-aprender', db) // mesma etapa: não registra
    const after = (await db.studyTopics.get(t.id))!
    expect(after.stage).toBe('quero-aprender')
    expect(after.history.map((m) => [m.from, m.to])).toEqual([
      [undefined, 'quero-aprender'],
      ['quero-aprender', 'aprendi'],
      ['aprendi', 'quero-aprender'],
    ])
  })
})

describe('Evolução', () => {
  it('não considera aprendido só porque mudou de coluna', async () => {
    const t = await createStudyTopic({ title: 'CRM', area: 'CRM e Relacionamento', stage: 'aprendi' }, db)
    let stats = await computeStudyMapStats(db)
    expect(stats.byStage.aprendi).toBe(1)
    expect(stats.mastered).toBe(0)
    expect(stats.studied).toBe(0)

    await setMastery(t.id, { explain: true, recognize: true }, db)
    expect((await computeStudyMapStats(db)).mastered).toBe(0)
    await setMastery(t.id, { explain: true, recognize: true, apply: true }, db)
    await addLogEntry(t.id, 'aula', 'Aula 1 do curso', db)
    await createRepository(db.studySessions).create({ date: '2026-12-15', minutes: 45, studyTopicId: t.id })
    stats = await computeStudyMapStats(db)
    expect(stats.mastered).toBe(1)
    expect(stats.studied).toBe(1)
    expect(stats.studyMinutes).toBe(45)
    expect(stats.byArea[0]).toMatchObject({ area: 'CRM e Relacionamento', onBoard: 1, mastered: 1, minutes: 45 })
  })

  it('conta desafios concluídos e projetos ligados ao assunto', async () => {
    const t = await createStudyTopic({ title: 'CRM', area: 'CRM e Relacionamento', stage: 'praticar' }, db)
    const ex = await createChallengeFromTopic(
      t.id,
      { name: 'Desafio: CRM', category: 'Comunicação', skill: 'Estratégia', difficulty: 'intermediario', estimatedMinutes: 60, goal: '', context: '', challenge: 'Estruturar um fluxo de relacionamento para uma loja virtual', instructions: [] },
      db,
    )
    expect(await db.relations.count()).toBe(1)
    await createRepository(db.exerciseAttempts).create({ exerciseId: ex.id, status: 'concluido', completedAt: new Date().toISOString() })
    const project = await createRepository(db.portfolioProjects).create({ name: 'Fluxo da loja', nature: 'exercicio-criativo', status: 'rascunho', order: 1 })
    await createRepository(db.relations).create({ fromType: 'portfolioProject', fromId: project.id, toType: 'creativeExercise', toId: ex.id })
    const stats = await computeStudyMapStats(db)
    expect(stats.challengesDone).toBe(1)
    expect(stats.projects).toBe(1)
    expect(stats.studied).toBe(1)
  })
})

describe('Discovery → Mapa', () => {
  it('cria o assunto uma única vez, ligado ao tema', async () => {
    const topic = await createRepository(db.discoveryTopics).create({
      origin: 'propria',
      title: 'Cores na sinalização urbana',
      category: 'Design',
      context: '',
      question: 'Por que placas usam poucas cores?',
      whyInteresting: '',
      whatToInvestigate: ['Normas', 'Contraste'],
      connections: [],
      applications: [],
      observationIdeas: [],
    })
    const a = await addDiscoveryTopicToMap(topic, db)
    const b = await addDiscoveryTopicToMap(topic, db)
    expect(a.created).toBe(true)
    expect(b).toEqual({ id: a.id, created: false })
    const st = (await db.studyTopics.get(a.id))!
    expect(st).toMatchObject({ stage: 'quero-aprender', area: 'Design', subtopics: ['Normas', 'Contraste'] })
  })
})

describe('parede física', () => {
  it('lista o que escrever, mover e retirar desde a última atualização', async () => {
    const a = await createStudyTopic({ title: 'SEO', area: 'Marketing Digital', stage: 'na-fila' }, db)
    const b = await createStudyTopic({ title: 'Código de Defesa do Consumidor', postItTitle: 'CDC', area: 'Legislação', stage: 'quero-aprender' }, db)
    let changes = computeWallChanges(await db.studyTopics.toArray(), null)
    expect(changes.map((c) => c.kind)).toEqual(['escrever', 'escrever'])
    expect(changes.map((c) => c.title)).toContain('CDC')

    await tick()
    await markWallSynced(db)
    const settings = createSettingsRepository(db)
    const synced = await settings.get('studyMapWallSyncedAt')
    expect(computeWallChanges(await db.studyTopics.toArray(), synced)).toEqual([])

    await tick()
    await moveStudyTopic(a.id, 'estudando', db)
    await moveStudyTopic(a.id, 'praticar', db)
    await moveStudyTopic(b.id, undefined, db)
    const c = await createStudyTopic({ title: 'Branding', area: 'Branding', stage: 'quero-aprender' }, db)
    await deleteStudyTopic(c.id, db) // nunca foi para a parede: nada a retirar
    changes = computeWallChanges(await db.studyTopics.toArray(), synced, await settings.get('studyMapWallRemovals'))
    expect(changes).toHaveLength(2)
    expect(changes.find((x) => x.title === 'SEO')).toMatchObject({ kind: 'mover', from: 'na-fila', to: 'praticar' })
    expect(changes.find((x) => x.title === 'CDC')).toMatchObject({ kind: 'retirar', from: 'quero-aprender' })

    await deleteStudyTopic(a.id, db) // estava na parede (em "Na fila")
    expect(await settings.get('studyMapWallRemovals')).toMatchObject([{ title: 'SEO', stage: 'na-fila' }])
  })

  it('excluir mantém as sessões de estudo, só sem o vínculo', async () => {
    const t = await createStudyTopic({ title: 'GA4', area: 'Dados', stage: 'estudando' }, db)
    const s = await createRepository(db.studySessions).create({ date: '2026-12-15', minutes: 30, studyTopicId: t.id })
    await deleteStudyTopic(t.id, db)
    const after = await db.studySessions.get(s.id)
    expect(after?.minutes).toBe(30)
    expect(after?.studyTopicId).toBeUndefined()
  })
})

describe('banco e backup', () => {
  it('migra da versão 2 para a 3 sem perder dados', async () => {
    const name = `mapa-mig-${Math.random().toString(36).slice(2)}`
    const old = new Dexie(name)
    for (const m of migrations.filter((x) => x.version <= 2)) old.version(m.version).stores(m.stores)
    await old.open()
    await old.table('studySessions').add({ id: 's1', createdAt: 'x', updatedAt: 'x', date: '2026-12-01', minutes: 40 })
    await old.table('goals').add({ id: 'g1', createdAt: 'x', updatedAt: 'x', title: 'Meta antiga' })
    old.close()

    const upgraded = new PrismaDB(name)
    await upgraded.open()
    open.push(upgraded)
    expect(upgraded.verno).toBe(3)
    expect((await upgraded.studySessions.get('s1'))?.minutes).toBe(40)
    expect((await upgraded.goals.get('g1'))?.title).toBe('Meta antiga')
    expect(await upgraded.studySessions.where('studyTopicId').equals('nada').count()).toBe(0)
    expect(await upgraded.studyTopics.count()).toBe(0)
  })

  it('o backup leva e traz os assuntos, com progresso e histórico', async () => {
    await syncStudyLibrary(db)
    const swot = (await db.studyTopics.filter((t) => t.title === 'Análise SWOT').first())!
    await moveStudyTopic(swot.id, 'estudando', db)
    await addLogEntry(swot.id, 'estudei', 'Forças e fraquezas', db)
    const own = await createStudyTopic({ title: 'Meu assunto', area: 'Outra', stage: 'na-fila', subtopics: ['a', 'b'] }, db)
    const { blob, manifest } = await exportBackup(db)
    expect(manifest.tables.studyTopics?.count).toBe(STUDY_LIBRARY_ITEMS.length + 1)

    const target = await fresh()
    await restoreBackup(await parseBackup(new Blob([await blob.arrayBuffer()])), 'substituir', target)
    expect((await target.studyTopics.get(own.id))?.subtopics).toEqual(['a', 'b'])
    const back = (await target.studyTopics.get(swot.id))!
    expect(back.stage).toBe('estudando')
    expect(back.log?.[0]?.text).toBe('Forças e fraquezas')
    expect(back.history).toHaveLength(1)
  })

  it('ao mesclar, reconhece assuntos da biblioteca com ids diferentes e mantém o progresso', async () => {
    await syncStudyLibrary(db)
    const swot = (await db.studyTopics.filter((t) => t.title === 'Análise SWOT').first())!
    await tick()
    await moveStudyTopic(swot.id, 'praticar', db)
    await createRepository(db.studySessions).create({ date: '2026-12-15', minutes: 20, studyTopicId: swot.id })
    const { blob } = await exportBackup(db)

    const other = await fresh()
    await syncStudyLibrary(other) // outro aparelho: mesmos assuntos, ids diferentes
    const localSwot = (await other.studyTopics.filter((t) => t.title === 'Análise SWOT').first())!
    expect(localSwot.id).not.toBe(swot.id)
    await restoreBackup(await parseBackup(new Blob([await blob.arrayBuffer()])), 'mesclar', other)

    expect(await other.studyTopics.count()).toBe(STUDY_LIBRARY_ITEMS.length)
    expect((await other.studyTopics.get(localSwot.id))?.stage).toBe('praticar')
    const sessions = await other.studySessions.toArray()
    expect(sessions[0]?.studyTopicId).toBe(localSwot.id)
  })
})
