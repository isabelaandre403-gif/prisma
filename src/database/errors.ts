import Dexie from 'dexie'

/** Erro de banco com uma mensagem que pode ser mostrada à usuária. */
export class DatabaseError extends Error {
  readonly userMessage: string
  readonly cause: unknown

  constructor(userMessage: string, cause: unknown) {
    super(userMessage)
    this.name = 'DatabaseError'
    this.userMessage = userMessage
    this.cause = cause
  }
}

export function describeDatabaseError(error: unknown, action: 'salvar' | 'ler' | 'excluir'): string {
  // DOMException nem sempre é instância de Error; o nome é o que importa.
  const name = nameOf(error)
  const inner = error instanceof Dexie.DexieError ? nameOf(error.inner) : ''

  if (name === 'QuotaExceededError' || inner === 'QuotaExceededError') {
    return 'O espaço de armazenamento do aparelho acabou e o registro não foi salvo. Libere espaço ou faça um backup e remova mídias grandes.'
  }
  if (name === 'ConstraintError' || inner === 'ConstraintError') {
    return 'Já existe um registro com esse identificador. Nada foi alterado.'
  }
  if (name === 'DatabaseClosedError' || name === 'VersionError') {
    return 'O banco local foi atualizado em outra aba. Recarregue o PRISMA para continuar.'
  }
  if (name === 'NotFoundError') {
    return 'O registro não foi encontrado. Ele pode ter sido excluído.'
  }
  if (name === 'InvalidStateError' || name === 'OpenFailedError') {
    return 'O navegador bloqueou o banco local. Se estiver em uma janela anônima, abra o PRISMA em uma janela normal.'
  }
  const verbo = { salvar: 'salvar', ler: 'carregar', excluir: 'excluir' }[action]
  return `Não foi possível ${verbo} os dados. Tente de novo; se continuar, faça um backup em Configurações.`
}

export async function guard<T>(action: 'salvar' | 'ler' | 'excluir', run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    if (error instanceof DatabaseError) throw error
    console.error(`[PRISMA] Falha ao ${action}:`, error)
    throw new DatabaseError(describeDatabaseError(error, action), error)
  }
}

function nameOf(error: unknown): string {
  if (error && typeof error === 'object' && 'name' in error && typeof error.name === 'string') return error.name
  return ''
}
