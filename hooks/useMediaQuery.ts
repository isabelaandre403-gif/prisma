import { useSyncExternalStore } from 'react'

/** Verdadeiro enquanto a consulta de mídia vale (por exemplo, tela de computador). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', cb)
      return () => mql.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
