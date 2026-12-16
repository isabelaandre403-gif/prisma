import Dexie, { type EntityTable } from 'dexie'
import type {
  AcademicTask,
  Area,
  StudyEvent,
  CareerProfile,
  Certification,
  Collection,
  Course,
  CreativeExercise,
  DatabaseMetadata,
  DiscoveryNote,
  DiscoverySession,
  DiscoveryTopic,
  Exam,
  ExerciseAttempt,
  Experience,
  Goal,
  Institution,
  Language,
  MediaAsset,
  PortfolioProject,
  ProjectSection,
  Reference,
  Reflection,
  ResumeVersion,
  Relation,
  Setting,
  Skill,
  StudyPlan,
  StudySession,
  StudyTopic,
  Subject,
  Tag,
  TimelineEvent,
  VisualEntry,
} from '@/types/entities'
import { CURRENT_SCHEMA_VERSION, migrations } from './migrations'

export const DB_NAME = 'prisma'

export class PrismaDB extends Dexie {
  areas!: EntityTable<Area, 'id'>
  institutions!: EntityTable<Institution, 'id'>
  courses!: EntityTable<Course, 'id'>
  subjects!: EntityTable<Subject, 'id'>
  academicTasks!: EntityTable<AcademicTask, 'id'>
  studyPlans!: EntityTable<StudyPlan, 'id'>
  studySessions!: EntityTable<StudySession, 'id'>
  exams!: EntityTable<Exam, 'id'>
  studyTopics!: EntityTable<StudyTopic, 'id'>
  studyEvents!: EntityTable<StudyEvent, 'id'>

  discoveryTopics!: EntityTable<DiscoveryTopic, 'id'>
  discoverySessions!: EntityTable<DiscoverySession, 'id'>
  discoveryNotes!: EntityTable<DiscoveryNote, 'id'>

  creativeExercises!: EntityTable<CreativeExercise, 'id'>
  exerciseAttempts!: EntityTable<ExerciseAttempt, 'id'>

  visualEntries!: EntityTable<VisualEntry, 'id'>
  mediaAssets!: EntityTable<MediaAsset, 'id'>

  references!: EntityTable<Reference, 'id'>
  collections!: EntityTable<Collection, 'id'>
  tags!: EntityTable<Tag, 'id'>

  portfolioProjects!: EntityTable<PortfolioProject, 'id'>
  projectSections!: EntityTable<ProjectSection, 'id'>

  careerProfile!: EntityTable<CareerProfile, 'id'>
  experiences!: EntityTable<Experience, 'id'>
  skills!: EntityTable<Skill, 'id'>
  certifications!: EntityTable<Certification, 'id'>
  languages!: EntityTable<Language, 'id'>
  resumes!: EntityTable<ResumeVersion, 'id'>

  goals!: EntityTable<Goal, 'id'>
  reflections!: EntityTable<Reflection, 'id'>
  timelineEvents!: EntityTable<TimelineEvent, 'id'>

  relations!: EntityTable<Relation, 'id'>
  settings!: EntityTable<Setting, 'key'>
  databaseMetadata!: EntityTable<DatabaseMetadata, 'key'>

  constructor(name = DB_NAME) {
    super(name)

    for (const migration of migrations) {
      const version = this.version(migration.version).stores(migration.stores)
      if (migration.upgrade) version.upgrade(migration.upgrade)
    }

    // Primeira criação do banco neste aparelho.
    this.on('populate', (tx) => {
      const now = new Date().toISOString()
      tx.table('databaseMetadata').add({
        key: 'banco',
        schemaVersion: CURRENT_SCHEMA_VERSION,
        createdAt: now,
        lastOpenedAt: now,
        migrations: migrations.map((m) => ({ version: m.version, appliedAt: now })),
      } satisfies DatabaseMetadata)
    })

    // Registra cada abertura e as versões aplicadas depois de uma atualização.
    this.on('ready', async (db) => {
      const meta = db.table<DatabaseMetadata, 'banco'>('databaseMetadata')
      const now = new Date().toISOString()
      const current = await meta.get('banco')
      if (!current) return
      const known = new Set(current.migrations.map((m) => m.version))
      const applied = migrations.filter((m) => !known.has(m.version)).map((m) => ({ version: m.version, appliedAt: now }))
      await meta.put({
        ...current,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        lastOpenedAt: now,
        migrations: [...current.migrations, ...applied],
      })
    })
  }
}

export const db = new PrismaDB()

/** Tabelas de conteúdo da usuária (exclui configurações e metadados). */
export const CONTENT_TABLES = [
  'areas',
  'institutions',
  'courses',
  'subjects',
  'academicTasks',
  'studyPlans',
  'studySessions',
  'exams',
  'studyTopics',
  'studyEvents',
  'discoveryTopics',
  'discoverySessions',
  'discoveryNotes',
  'creativeExercises',
  'exerciseAttempts',
  'visualEntries',
  'mediaAssets',
  'references',
  'collections',
  'tags',
  'portfolioProjects',
  'projectSections',
  'careerProfile',
  'experiences',
  'skills',
  'certifications',
  'languages',
  'resumes',
  'goals',
  'reflections',
  'timelineEvents',
  'relations',
] as const satisfies readonly (keyof PrismaDB)[]

export type ContentTableName = (typeof CONTENT_TABLES)[number]
