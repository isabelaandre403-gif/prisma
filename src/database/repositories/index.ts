import { db } from '../db'
import { createRepository } from './createRepository'

/**
 * Repositórios básicos de cada tabela. Os módulos da Etapa 3 vão estender
 * estes objetos com consultas próprias (por exemplo, tarefas por prazo).
 */
export const repositories = {
  areas: createRepository(db.areas),
  institutions: createRepository(db.institutions),
  courses: createRepository(db.courses),
  subjects: createRepository(db.subjects),
  academicTasks: createRepository(db.academicTasks),
  studyPlans: createRepository(db.studyPlans),
  studySessions: createRepository(db.studySessions),
  exams: createRepository(db.exams),
  studyTopics: createRepository(db.studyTopics),
  studyEvents: createRepository(db.studyEvents),

  discoveryTopics: createRepository(db.discoveryTopics),
  discoverySessions: createRepository(db.discoverySessions),
  discoveryNotes: createRepository(db.discoveryNotes),

  creativeExercises: createRepository(db.creativeExercises),
  exerciseAttempts: createRepository(db.exerciseAttempts),

  visualEntries: createRepository(db.visualEntries),
  mediaAssets: createRepository(db.mediaAssets),

  references: createRepository(db.references),
  collections: createRepository(db.collections),
  tags: createRepository(db.tags),

  portfolioProjects: createRepository(db.portfolioProjects),
  projectSections: createRepository(db.projectSections),

  careerProfile: createRepository(db.careerProfile),
  experiences: createRepository(db.experiences),
  skills: createRepository(db.skills),
  certifications: createRepository(db.certifications),
  languages: createRepository(db.languages),
  resumes: createRepository(db.resumes),

  goals: createRepository(db.goals),
  reflections: createRepository(db.reflections),
  timelineEvents: createRepository(db.timelineEvents),

  relations: createRepository(db.relations),
}

export { createRepository } from './createRepository'
export { settingsRepository, createSettingsRepository } from './settings'
