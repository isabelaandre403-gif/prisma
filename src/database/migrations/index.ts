import type { Transaction } from 'dexie'
import { normalizeToV4 } from './v4'

/**
 * Histórico de versões do banco local.
 *
 * Regras:
 * - Nunca edite uma versão já publicada. Para mudar algo, acrescente uma nova
 *   versão no fim da lista, repetindo só as tabelas que mudaram.
 * - Remover uma tabela exige `null` explícito e um backup antes. Não remova
 *   dados automaticamente.
 * - `upgrade` roda uma única vez, na primeira abertura após a atualização.
 *
 * Sintaxe dos índices (Dexie): o primeiro campo é a chave primária,
 * `&` = único, `*` = índice de lista, `[a+b]` = índice composto.
 * Só campos usados em buscas e ordenação precisam ser indexados.
 */
export interface Migration {
  version: number
  description: string
  stores: Record<string, string | null>
  upgrade?: (tx: Transaction) => Promise<void> | void
}

const base = 'id, createdAt, updatedAt'

export const migrations: Migration[] = [
  {
    version: 1,
    description: 'Estrutura inicial de todos os módulos',
    stores: {
      // Academia
      institutions: `${base}, name`,
      courses: `${base}, institutionId, status`,
      subjects: `${base}, courseId, name`,
      academicTasks: `${base}, subjectId, kind, dueDate, done`,
      studyPlans: `${base}, scope, periodStart`,
      studySessions: `${base}, subjectId, date`,
      exams: `${base}, examDate`,

      // Discovery
      discoveryTopics: `${base}, &libraryKey, origin, category, favorite`,
      discoverySessions: `${base}, topicId, weekKey, status`,
      discoveryNotes: `${base}, topicId, sessionId`,

      // Laboratório
      creativeExercises: `${base}, &libraryKey, origin, category, difficulty, skill, estimatedMinutes`,
      exerciseAttempts: `${base}, exerciseId, status`,

      // Diário Visual
      visualEntries: `${base}, date, category, *tags`,
      mediaAssets: `${base}, kind, [ownerType+ownerId]`,

      // Repertório
      references: `${base}, category, favorite, *tags`,
      collections: `${base}, name`,
      tags: `${base}, &name`,

      // Portfólio
      portfolioProjects: `${base}, nature, status, order, featured`,
      projectSections: `${base}, projectId, [projectId+key]`,

      // Carreira
      careerProfile: base,
      experiences: `${base}, startDate`,
      skills: `${base}, category, name`,
      certifications: `${base}, kind, date`,
      languages: `${base}, name`,

      // Evolução
      goals: `${base}, achievedAt`,
      reflections: `${base}, date`,
      timelineEvents: `${base}, at, type, [entityType+entityId]`,

      // Sistema
      relations: `${base}, [fromType+fromId], [toType+toId]`,
      settings: 'key',
      databaseMetadata: 'key',
    },
  },
  {
    version: 2,
    description: 'Versões de currículo (Carreira)',
    stores: {
      resumes: `${base}, objective`,
    },
  },
  {
    version: 3,
    description: 'Mapa de Estudos: assuntos e vínculo com sessões e atividades da Academia',
    stores: {
      studyTopics: `${base}, &libraryKey, origin, area, stage, priority`,
      // Mesmos índices da versão 1, mais o assunto do Mapa.
      studySessions: `${base}, subjectId, date, studyTopicId`,
      academicTasks: `${base}, subjectId, kind, dueDate, done, studyTopicId`,
    },
  },
  {
    version: 4,
    description: 'Áreas de interesse; formações e trilhas por área; assuntos ligados a área, disciplina e assunto pai',
    stores: {
      areas: `${base}, name`,
      courses: `${base}, institutionId, status, areaId, kind`,
      subjects: `${base}, courseId, name, areaId`,
      studyTopics: `${base}, &libraryKey, origin, area, stage, priority, areaId, subjectId, parentId`,
    },
    upgrade: async (tx) => {
      await normalizeToV4((name) => tx.table(name))
      // Quem já usava o app continua com a biblioteca de Marketing; instalações novas começam sem pacote.
      const packs = await tx.table('settings').get('studyLibraryPacks')
      if (!packs) await tx.table('settings').put({ key: 'studyLibraryPacks', value: ['marketing'], updatedAt: new Date().toISOString() })
    },
  },
  {
    version: 5,
    description: 'Calendário de estudos: compromissos com dia, horário, duração e repetição',
    stores: {
      studyEvents: `${base}, date, repeat, studyTopicId, subjectId`,
    },
  },
]

export const CURRENT_SCHEMA_VERSION = migrations[migrations.length - 1]!.version
