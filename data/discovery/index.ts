import { temas1 } from './temas-1'
import { temas2 } from './temas-2'
import { temas3 } from './temas-3'
import { temas4 } from './temas-4'
import type { LibraryTopic } from './types'

export { DISCOVERY_CATEGORIES } from './types'
export type { LibraryTopic } from './types'

/**
 * Biblioteca interna do Discovery: dois temas por área, em português,
 * escritos para funcionar sem internet. Para acrescentar temas, crie um novo
 * arquivo temas-N.ts com chaves (key) inéditas e inclua aqui. Nunca troque a
 * chave de um tema existente: ela liga o tema às anotações da usuária.
 */
export const DISCOVERY_LIBRARY: LibraryTopic[] = [...temas1, ...temas2, ...temas3, ...temas4]
