import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'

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
      return courses.map((c) => ({ value: c.id, label: c.institutionId ? `${c.name} — ${inst.get(c.institutionId) ?? ''}` : c.name }))
    }, []) ?? []
  )
}
