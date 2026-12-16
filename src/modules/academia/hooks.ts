import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { taskFields, withOptions } from './data'

/** Disciplinas ativas como opções de formulário. */
export function useSubjectOptions(includeArchived = false) {
  return (
    useLiveQuery(async () => {
      const subjects = await db.subjects.orderBy('name').toArray()
      return subjects.filter((s) => includeArchived || !s.archived).map((s) => ({ value: s.id, label: s.name }))
    }, [includeArchived]) ?? []
  )
}

export function useSubjectNames() {
  return useLiveQuery(async () => new Map((await db.subjects.toArray()).map((s) => [s.id, s.name])), []) ?? new Map<string, string>()
}

export function useCourseOptions() {
  return (
    useLiveQuery(async () => {
      const [courses, institutions] = await Promise.all([db.courses.toArray(), db.institutions.toArray()])
      const inst = new Map(institutions.map((i) => [i.id, i.name]))
      return courses.map((c) => ({ value: c.id, label: c.institutionId ? `${c.name} — ${inst.get(c.institutionId) ?? ''}` : c.kind === 'independente' ? `${c.name} (trilha)` : c.name }))
    }, []) ?? []
  )
}

/**
 * Assuntos do Quadro de Estudos como opções: os que estão no quadro, os próprios
 * e todos os que já têm sessões ou atividades ligadas (para que editar uma
 * sessão nunca apague o vínculo). `include` garante um assunto específico.
 */
export function useStudyTopicOptions(include?: string) {
  return (
    useLiveQuery(async () => {
      const [topics, fromSessions, fromTasks] = await Promise.all([
        db.studyTopics.toArray(),
        db.studySessions.orderBy('studyTopicId').uniqueKeys(),
        db.academicTasks.orderBy('studyTopicId').uniqueKeys(),
      ])
      const used = new Set<unknown>([...fromSessions, ...fromTasks, include])
      return topics
        .filter((t) => t.stage || t.origin === 'propria' || used.has(t.id))
        .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
        .map((t) => ({ value: t.id, label: t.title }))
    }, [include]) ?? []
  )
}

export function useStudyTopicNames() {
  return useLiveQuery(async () => new Map((await db.studyTopics.toArray()).map((t) => [t.id, t.title])), []) ?? new Map<string, string>()
}

/** Campos de atividade com as disciplinas e os assuntos do Mapa como opções. */
export function useTaskFields(includeArchived = false, includeTopic?: string) {
  const subjects = useSubjectOptions(includeArchived)
  const topics = useStudyTopicOptions(includeTopic)
  return withOptions(withOptions(taskFields, 'subjectId', subjects), 'studyTopicId', topics)
}

/** Áreas de interesse como opções de formulário (as arquivadas só se já escolhidas). */
export function useAreaOptions(include?: string) {
  return (
    useLiveQuery(async () => {
      const areas = await db.areas.toArray()
      return areas
        .filter((a) => !a.archived || a.id === include)
        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
        .map((a) => ({ value: a.id, label: a.name }))
    }, [include]) ?? []
  )
}
