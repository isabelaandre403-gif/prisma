import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'

/** Nomes das áreas em uso (não arquivadas), em ordem alfabética. */
export function useStudyAreas(): string[] {
  return (
    useLiveQuery(async () => {
      const areas = await db.areas.toArray()
      return areas
        .filter((a) => !a.archived)
        .map((a) => a.name)
        .sort((a, b) => a.localeCompare(b, 'pt-BR'))
    }, []) ?? []
  )
}

/** Quantos subtemas (assuntos filhos) cada assunto tem. */
export function useSubtopicCounts(): Map<string, number> {
  return (
    useLiveQuery(async () => {
      const counts = new Map<string, number>()
      const children = await db.studyTopics.where('parentId').above('').toArray()
      for (const c of children) counts.set(c.parentId!, (counts.get(c.parentId!) ?? 0) + 1)
      return counts
    }, []) ?? new Map<string, number>()
  )
}
