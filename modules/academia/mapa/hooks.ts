import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/database/db'
import { STUDY_AREAS } from '@/data/study-map'

/** Áreas conhecidas: as da biblioteca e as criadas pela usuária. */
export function useStudyAreas(): string[] {
  return (
    useLiveQuery(async () => {
      const used = (await db.studyTopics.orderBy('area').uniqueKeys()) as string[]
      return [...STUDY_AREAS, ...used.filter((a) => !STUDY_AREAS.includes(a)).sort((a, b) => a.localeCompare(b, 'pt-BR'))]
    }, []) ?? STUDY_AREAS
  )
}
