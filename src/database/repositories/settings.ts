import { z } from 'zod'
import { db, type PrismaDB } from '../db'
import { guard } from '../errors'
import { nowIso } from '@/utils/ids'

/**
 * Preferências guardadas no aparelho. Cada chave tem um esquema e um valor
 * padrão; um valor inválido (por exemplo, vindo de um backup antigo) é
 * ignorado e o padrão é usado, sem apagar o que estava salvo.
 */
export const settingsSchema = {
  theme: z.enum(['escuro', 'claro']).default('escuro'),
  persistenceAsked: z.boolean().default(false),
  dismissedSuggestions: z.array(z.string()).default([]),
  lastBackupAt: z.string().nullable().default(null),
  /** Assuntos da biblioteca do Quadro de Estudos que a usuária excluiu (não voltam sozinhos). */
  studyMapRemovedLibraryKeys: z.array(z.string()).default([]),
  /** Pacotes de assuntos prontos ativos no Quadro de Estudos (por exemplo, "marketing"). */
  studyLibraryPacks: z.array(z.string()).default([]),
  /** Pacotes de exercícios do Laboratório escolhidos (os já presentes no banco valem sempre). */
  labPacks: z.array(z.string()).default(['estudo', 'criatividade']),
  /** Primeiros passos concluídos ou dispensados. */
  onboardingDone: z.boolean().default(false),
  /** Como a pessoa quer ser chamada no Início (opcional). */
  userName: z.string().default(''),
} as const

export type SettingKey = keyof typeof settingsSchema
export type SettingValue<K extends SettingKey> = z.output<(typeof settingsSchema)[K]>

export function createSettingsRepository(database: PrismaDB = db) {
  return {
    async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
      const row = await guard('ler', () => database.settings.get(key))
      const parsed = settingsSchema[key].safeParse(row?.value)
      return (parsed.success ? parsed.data : settingsSchema[key].parse(undefined)) as SettingValue<K>
    },

    async set<K extends SettingKey>(key: K, value: SettingValue<K>): Promise<void> {
      const valid = settingsSchema[key].parse(value)
      await guard('salvar', () => database.settings.put({ key, value: valid, updatedAt: nowIso() }))
    },
  }
}

export const settingsRepository = createSettingsRepository()
