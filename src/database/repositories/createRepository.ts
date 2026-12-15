import type { EntityTable } from 'dexie'
import type { BaseRecord, Id, NewRecord } from '@/types/entities'
import { DatabaseError, guard } from '../errors'
import { newId, nowIso } from '@/utils/ids'

/**
 * Operações básicas comuns a todas as tabelas de conteúdo.
 * Cada módulo cria seu repositório a partir daqui e acrescenta consultas próprias.
 */
export function createRepository<T extends BaseRecord>(table: EntityTable<T, 'id'>) {
  return {
    table,

    get(id: Id) {
      return guard('ler', () => table.get(id as never))
    },

    list() {
      return guard('ler', () => table.orderBy('createdAt').reverse().toArray())
    },

    count() {
      return guard('ler', () => table.count())
    },

    async create(data: NewRecord<T>): Promise<T> {
      const now = nowIso()
      const record = { ...data, id: newId(), createdAt: now, updatedAt: now } as T
      await guard('salvar', () => table.add(record as never))
      return record
    },

    async update(id: Id, patch: Partial<NewRecord<T>>): Promise<T> {
      // Leitura e gravação na mesma transação: nenhuma outra gravação entra no meio.
      return guard('salvar', () =>
        table.db.transaction('rw', table, async () => {
          const current = await table.get(id as never)
          if (!current) {
            throw new DatabaseError('O registro não foi encontrado. Ele pode ter sido excluído.', null)
          }
          const next = { ...current, ...patch, id, createdAt: current.createdAt, updatedAt: nowIso() } as T
          await table.put(next as never)
          return next
        }),
      )
    },

    remove(id: Id) {
      return guard('excluir', () => table.delete(id as never))
    },
  }
}

export type Repository<T extends BaseRecord> = ReturnType<typeof createRepository<T>>
