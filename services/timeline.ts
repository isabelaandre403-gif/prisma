import { db } from '@/database/db'
import type { IsoDate } from '@/types/entities'
import { formatMinutes } from '@/utils/dates'
import { isMastered, stageLabel } from './studyMap'

export type TimelineKind = 'estudo' | 'mapa' | 'tema' | 'exercicio' | 'projeto' | 'referencia' | 'registro' | 'competencia' | 'meta' | 'reflexao'

export const TIMELINE_KIND_LABEL: Record<TimelineKind, string> = {
  estudo: 'Estudo',
  mapa: 'Mapa de Estudos',
  tema: 'Tema investigado',
  exercicio: 'Exercício',
  projeto: 'Projeto',
  referencia: 'Referência',
  registro: 'Diário Visual',
  competencia: 'Competência',
  meta: 'Meta alcançada',
  reflexao: 'Reflexão',
}

export interface TimelineItem {
  at: IsoDate
  kind: TimelineKind
  title: string
  path?: string
}

/**
 * A linha do tempo é montada a partir dos próprios registros, em vez de um
 * log separado: assim nada fica de fora e nada precisa ser mantido em dobro.
 */
export async function buildTimeline(): Promise<TimelineItem[]> {
  const studyTopics = await db.studyTopics.toArray()
  const topicName = new Map(studyTopics.map((t) => [t.id, t.title]))
  const [sessions, subjects, dSessions, topics, attempts, exercises, projects, refs, entries, skills, goals, reflections] = await Promise.all([
    db.studySessions.toArray(),
    db.subjects.toArray(),
    db.discoverySessions.toArray(),
    db.discoveryTopics.toArray(),
    db.exerciseAttempts.toArray(),
    db.creativeExercises.toArray(),
    db.portfolioProjects.toArray(),
    db.references.toArray(),
    db.visualEntries.toArray(),
    db.skills.toArray(),
    db.goals.toArray(),
    db.reflections.toArray(),
  ])
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]))
  const topicById = new Map(topics.map((t) => [t.id, t]))
  const exById = new Map(exercises.map((e) => [e.id, e]))
  const items: TimelineItem[] = []

  // Estudo: uma linha por dia, somando as sessões.
  const byDay = new Map<string, { minutes: number; subjects: Set<string> }>()
  for (const s of sessions) {
    const d = byDay.get(s.date) ?? { minutes: 0, subjects: new Set<string>() }
    d.minutes += s.minutes
    if (s.subjectId && subjectName.get(s.subjectId)) d.subjects.add(subjectName.get(s.subjectId)!)
    else if (s.studyTopicId && topicName.get(s.studyTopicId)) d.subjects.add(topicName.get(s.studyTopicId)!)
    byDay.set(s.date, d)
  }
  for (const [day, d] of byDay) {
    items.push({ at: `${day}T12:00:00.000Z`, kind: 'estudo', title: `${formatMinutes(d.minutes)} de estudo${d.subjects.size ? `: ${[...d.subjects].join(', ')}` : ''}`, path: '/academia?aba=estudo' })
  }

  // Mapa de Estudos: cada movimentação e cada confirmação de domínio.
  for (const t of studyTopics) {
    const path = `/academia/mapa/${t.id}`
    for (const m of t.history ?? []) {
      if (m.to) items.push({ at: m.at, kind: 'mapa', title: `"${t.title}" foi para ${stageLabel(m.to)}`, path })
      else items.push({ at: m.at, kind: 'mapa', title: `"${t.title}" saiu do quadro`, path })
    }
    if (isMastered(t.mastery) && t.mastery?.updatedAt) items.push({ at: t.mastery.updatedAt, kind: 'mapa', title: `Confirmou que domina "${t.title}"`, path })
  }

  for (const s of dSessions) {
    const t = topicById.get(s.topicId)
    if (!t) continue
    if (s.startedAt) items.push({ at: s.startedAt, kind: 'tema', title: `Começou a investigar "${t.title}"`, path: `/discovery/tema/${t.id}` })
    if (s.completedAt) items.push({ at: s.completedAt, kind: 'tema', title: `Concluiu o tema "${t.title}"`, path: `/discovery/tema/${t.id}` })
  }
  for (const a of attempts) {
    const e = exById.get(a.exerciseId)
    if (e && a.status === 'concluido' && a.completedAt) items.push({ at: a.completedAt, kind: 'exercicio', title: `Concluiu o exercício "${e.name}"`, path: `/laboratorio/exercicio/${e.id}` })
  }
  for (const p of projects) items.push({ at: p.createdAt, kind: 'projeto', title: `Criou o projeto "${p.name}"`, path: `/portfolio/${p.id}` })
  for (const r of refs) items.push({ at: r.createdAt, kind: 'referencia', title: `Adicionou a referência "${r.title}"`, path: `/repertorio/${r.id}` })
  for (const v of entries) items.push({ at: v.createdAt, kind: 'registro', title: `Registrou "${v.title}"`, path: `/diario/${v.id}` })
  for (const s of skills) items.push({ at: s.createdAt, kind: 'competencia', title: `Passou a registrar a competência ${s.name}`, path: '/carreira?aba=competencias' })
  for (const g of goals) if (g.achievedAt) items.push({ at: g.achievedAt, kind: 'meta', title: `Alcançou: ${g.title}`, path: '/evolucao?aba=metas' })
  for (const r of reflections) items.push({ at: r.createdAt, kind: 'reflexao', title: 'Escreveu uma reflexão', path: '/evolucao?aba=reflexoes' })

  return items.sort((a, b) => b.at.localeCompare(a.at))
}

export interface Indicators {
  studyMinutes: number
  topics: number
  exercises: number
  projects: number
  references: number
  entries: number
  skills: number
}

/** Totais desde uma data (ou desde sempre). Informativos, sem metas impostas. */
export async function computeIndicators(sinceDay?: string): Promise<Indicators> {
  const since = sinceDay ?? '0000'
  const [sessions, dSessions, attempts, projects, refs, entries, skills, experiences, relations] = await Promise.all([
    db.studySessions.toArray(),
    db.discoverySessions.toArray(),
    db.exerciseAttempts.toArray(),
    db.portfolioProjects.toArray(),
    db.references.toArray(),
    db.visualEntries.toArray(),
    db.skills.toArray(),
    db.experiences.toArray(),
    db.relations.toArray(),
  ])
  const usedSkills = new Set<string>([...experiences.flatMap((e) => e.skillIds ?? []), ...relations.filter((r) => r.toType === 'skill').map((r) => r.toId)])
  return {
    studyMinutes: sessions.filter((s) => s.date >= since).reduce((a, s) => a + s.minutes, 0),
    topics: new Set(dSessions.filter((s) => s.status !== 'sugerido' && (s.startedAt ?? s.updatedAt) >= since).map((s) => s.topicId)).size,
    exercises: attempts.filter((a) => a.status === 'concluido' && (a.completedAt ?? '') >= since).length,
    projects: projects.filter((p) => p.createdAt >= since).length,
    references: refs.filter((r) => r.createdAt >= since).length,
    entries: entries.filter((e) => e.createdAt >= since).length,
    skills: sinceDay ? skills.filter((s) => s.createdAt >= since).length : skills.filter((s) => usedSkills.has(s.id)).length || skills.length,
  }
}
