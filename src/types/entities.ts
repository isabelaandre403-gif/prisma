/**
 * Modelo de dados do PRISMA.
 *
 * Todo registro tem `id` (UUID), `createdAt` e `updatedAt` (ISO 8601).
 * Campos opcionais ficam vazios quando a usuária não os preencheu:
 * o app nunca completa informações por conta própria.
 *
 * Os tipos abaixo são a base da Etapa 2. Cada módulo pode acrescentar campos
 * na Etapa 3 sem migração, pois o IndexedDB só exige migração quando um
 * índice muda.
 */

export type Id = string
export type IsoDate = string // "2026-12-11T19:48:00.000Z"
export type IsoDay = string // "2026-12-11"

export interface BaseRecord {
  id: Id
  createdAt: IsoDate
  updatedAt: IsoDate
}

/**
 * Reservado para a sincronização entre aparelhos (fase 6): dono do registro e
 * marcação de exclusão. Ainda não usados pelo app.
 */
export interface SyncFields {
  ownerId?: Id
  deletedAt?: IsoDate
}

/** Origem do conteúdo, sempre visível para a usuária. */
export type ContentOrigin = 'biblioteca' | 'propria' | 'ia'

// ---------------------------------------------------------------- Áreas

/**
 * Área de interesse (Física, Marketing, Matemática…). Organiza formações,
 * trilhas, disciplinas e assuntos. Uma pessoa pode ter várias.
 */
export interface Area extends BaseRecord {
  name: string
  description?: string
  /** O que a pessoa quer alcançar nesta área. */
  goal?: string
  level?: Difficulty
  archived?: boolean
}

/** Dados que a usuária informa ao criar um registro (sem id e datas). */
export type NewRecord<T extends BaseRecord> = Omit<T, keyof BaseRecord>

// ---------------------------------------------------------------- Academia

export interface Institution extends BaseRecord {
  name: string
  notes?: string
}

export type CourseStatus = 'cursando' | 'trancado' | 'concluido' | 'pretendido' | 'interrompido'

/** Formação formal (curso numa instituição) ou trilha independente criada pela própria pessoa. */
export type CourseKind = 'formal' | 'independente'

export interface Course extends BaseRecord {
  /** Vazio em registros antigos: vale como formal. */
  kind?: CourseKind
  areaId?: Id
  institutionId?: Id
  name: string
  modality?: string // presencial, EAD, híbrido…
  period?: string // "3º semestre"
  status: CourseStatus
  startDate?: IsoDay
  expectedEndDate?: IsoDay
  notes?: string
}

export interface Subject extends BaseRecord {
  courseId?: Id
  areaId?: Id
  name: string
  /** Antigo: lista de conteúdos em texto. Desde a versão 4 do banco, os conteúdos são assuntos (`StudyTopic` com `subjectId`). */
  contents?: string[]
  notes?: string
  archived?: boolean
}

export type AcademicTaskKind = 'tarefa' | 'prova' | 'trabalho' | 'leitura' | 'material'

export interface AcademicTask extends BaseRecord {
  subjectId?: Id
  kind: AcademicTaskKind
  title: string
  dueDate?: IsoDay
  done: boolean
  doneAt?: IsoDate
  url?: string
  notes?: string
  /** Assunto do Quadro de Estudos a que a atividade (leitura, material…) pertence. */
  studyTopicId?: Id
}

export type StudyPlanScope = 'semanal' | 'mensal' | 'objetivo'

export interface StudyPlan extends BaseRecord {
  scope: StudyPlanScope
  title: string
  periodStart?: IsoDay
  periodEnd?: IsoDay
  priorities?: string[]
  availableSlots?: string[]
  notes?: string
}

export interface StudySession extends BaseRecord {
  subjectId?: Id
  /** Assunto do Quadro de Estudos estudado nesta sessão. */
  studyTopicId?: Id
  /** Compromisso do Calendário de onde a sessão começou. */
  eventId?: Id
  taskId?: Id
  /** Dia da sessão (o do início, quando veio do cronômetro). */
  date: IsoDay
  minutes: number
  notes?: string
  /** Início e fim reais, quando a sessão veio do cronômetro. Sessões antigas e manuais não têm. */
  startedAt?: IsoDate
  endedAt?: IsoDate
  /** Tempo efetivo em segundos, sem as pausas. */
  activeSeconds?: number
  pauses?: { start: IsoDate; end: IsoDate }[]
  origin?: 'cronometro' | 'manual'
}

/** Processos seletivos: vestibulares, ENEM etc. */
export interface Exam extends BaseRecord {
  institution: string
  intendedCourse?: string
  examDate?: IsoDay
  requiredContents?: string[]
  preparationPlan?: string
  mockResults?: { date: IsoDay; label: string; score?: string }[]
  result?: string
  notes?: string
}

// ---------------------------------------------------------- Calendário

/** Como um compromisso de estudo se repete. */
export type StudyRepeat = 'nao' | 'diaria' | 'semanal' | 'dias-uteis'

/**
 * Compromisso de estudo no Calendário: o que estudar, em que dia e horário,
 * por quanto tempo. Pode se repetir. Cada dia em que ocorre é uma "ocorrência";
 * ocorrências feitas ou puladas ficam registradas pelo dia.
 */
export interface StudyEvent extends BaseRecord {
  /** Vazio: usa o nome do assunto ou da disciplina. */
  title?: string
  studyTopicId?: Id
  subjectId?: Id
  /** Primeiro dia (e único, quando não se repete). */
  date: IsoDay
  /** Horário de início, "HH:MM". Vazio: sem horário definido. */
  time?: string
  /** Duração planejada, em minutos. */
  minutes: number
  repeat: StudyRepeat
  /** Último dia da repetição (inclusive). Vazio: sem fim. */
  until?: IsoDay
  /** Dias em que a ocorrência foi feita. */
  doneDates?: IsoDay[]
  /** Dias em que a ocorrência foi retirada (excluída ou reagendada só naquele dia). */
  skipDates?: IsoDay[]
  notes?: string
}

// ---------------------------------------------------------- Quadro de Estudos

/** As seis etapas, com os mesmos nomes das cartolinas da parede. */
export type StudyStage = 'quero-aprender' | 'na-fila' | 'estudando' | 'praticar' | 'aprendi' | 'revisar'

export type StudyPriority = 'baixa' | 'media' | 'alta'

/** Cores de apoio dos post-its. Não indicam a área (a área é a etiqueta). */
export type PostItColor = 'verde' | 'azul' | 'amarelo' | 'rosa' | 'roxo'

export interface StudyMove {
  at: IsoDate
  /** Etapa anterior; vazio quando o assunto estava só na biblioteca. */
  from?: StudyStage
  /** Nova etapa; vazio quando o assunto voltou para a biblioteca. */
  to?: StudyStage
}

export type StudyLogKind = 'estudei' | 'aula' | 'duvida'

export interface StudyLogEntry {
  id: Id
  at: IsoDate
  kind: StudyLogKind
  text: string
}

/**
 * As três condições de "Já aprendi", confirmadas pela usuária.
 * Um assunto só conta como dominado com as três confirmadas: mudar de coluna não basta.
 */
export interface StudyMastery {
  explain?: boolean
  recognize?: boolean
  apply?: boolean
  updatedAt?: IsoDate
}

export interface StudyTopic extends BaseRecord {
  /** Identificador estável dos assuntos da biblioteca inicial; vazio nos próprios. */
  libraryKey?: string
  origin: 'biblioteca' | 'propria'
  title: string
  /** Título curto para o cartão. Vazio: usa o título. */
  postItTitle?: string
  description?: string
  /** Área a que o assunto pertence (fonte da verdade). */
  areaId?: Id
  /** Nome da área, mantido igual ao da tabela de áreas pelo serviço (para buscas e exibição). */
  area: string
  /** Disciplina a que o assunto pertence, se houver. */
  subjectId?: Id
  /** Assunto do qual este é um subtema. */
  parentId?: Id
  /** Antigo: subtemas em texto. Desde a versão 4 do banco, subtemas são assuntos com `parentId`. */
  subtopics: string[]
  level?: Difficulty
  /** Etapa atual. Vazio: o assunto está só na biblioteca, fora do quadro. */
  stage?: StudyStage
  priority?: StudyPriority
  color?: PostItColor
  goals?: string
  doubts?: string
  notes?: string
  /** Antigo: textos levados para `notes` na versão 4 do banco. Use o Repertório e as ligações. */
  references?: string[]
  links?: string[]
  exercises?: string[]
  projects?: string[]
  log?: StudyLogEntry[]
  mastery?: StudyMastery
  history: StudyMove[]
  /** Data em que entrou na etapa atual (para ordenar as colunas). */
  stageAt?: IsoDate
}

// ---------------------------------------------------------------- Discovery

export interface DiscoveryTopic extends BaseRecord {
  /** Identificador estável dos temas da biblioteca interna; vazio em temas próprios. */
  libraryKey?: string
  origin: 'biblioteca' | 'propria'
  title: string
  category: string
  context: string
  question: string
  whyInteresting: string
  whatToInvestigate: string[]
  connections: string[]
  applications: string[]
  observationIdeas: string[]
  favorite?: boolean
}

export type DiscoverySessionStatus = 'sugerido' | 'investigando' | 'salvo' | 'concluido'

/** Uma passagem por um tema: semana em que apareceu, investigação, conclusão. */
export interface DiscoverySession extends BaseRecord {
  topicId: Id
  weekKey?: string // "2026-W50" quando veio como Tema da Semana
  status: DiscoverySessionStatus
  startedAt?: IsoDate
  completedAt?: IsoDate
}

export interface DiscoveryNote extends BaseRecord {
  topicId: Id
  sessionId?: Id
  kind: 'anotacao' | 'descoberta'
  text: string
}

// ---------------------------------------------------------------- Laboratório

export type Difficulty = 'iniciante' | 'intermediario' | 'avancado'

export interface CreativeExercise extends BaseRecord {
  libraryKey?: string
  origin: 'biblioteca' | 'propria'
  name: string
  category: string
  skill: string
  difficulty: Difficulty
  goal: string
  context: string
  challenge: string
  instructions: string[]
  materials?: string[]
  estimatedMinutes: number
}

export interface ExerciseAttempt extends BaseRecord {
  exerciseId: Id
  status: 'em-andamento' | 'concluido'
  answer?: string
  reflection?: string
  mediaIds?: Id[]
  completedAt?: IsoDate
}

// ---------------------------------------------------------------- Diário Visual

export interface VisualEntry extends BaseRecord {
  title: string
  date: IsoDay
  text?: string
  category?: string
  tags: string[]
  mediaIds: Id[]
}

export type MediaKind = 'imagem' | 'audio' | 'arquivo'

/**
 * Arquivo binário guardado localmente como Blob.
 * Tabela única para todos os módulos (fotos do diário, capas de projeto,
 * anexos de referências), com o dono indicado em ownerType/ownerId.
 */
export interface MediaAsset extends BaseRecord {
  kind: MediaKind
  mimeType: string
  size: number
  name?: string
  blob: Blob
  ownerType?: EntityType
  ownerId?: Id
  width?: number
  height?: number
  durationSeconds?: number
}

// ---------------------------------------------------------------- Repertório

export interface Reference extends BaseRecord {
  title: string
  category: string
  author?: string
  brand?: string
  url?: string
  description?: string
  notes?: string
  highlight?: string // o que chamou atenção
  learning?: string // o que pode ser aprendido
  tags: string[]
  mediaIds: Id[]
  favorite?: boolean
}

export interface Collection extends BaseRecord {
  name: string
  description?: string
  referenceIds: Id[]
}

export interface Tag extends BaseRecord {
  name: string // único, em minúsculas
}

// ---------------------------------------------------------------- Portfólio

/** Classificação obrigatória e sempre visível. */
export type ProjectNature =
  | 'profissional-real'
  | 'academico'
  | 'autoral'
  | 'experimental'
  | 'estudo-de-caso'
  | 'exercicio-criativo'

export type ProjectStatus = 'rascunho' | 'em-andamento' | 'concluido'

export interface PortfolioProject extends BaseRecord {
  name: string
  nature: ProjectNature
  category?: string
  projectType?: string
  status: ProjectStatus
  date?: IsoDay
  coverMediaId?: Id
  /** Imagens e anexos do projeto. */
  mediaIds?: Id[]
  featured?: boolean
  order: number
  /** Projetos nascidos de sugestão só existem depois de revisados e aprovados. */
  createdFrom?: 'manual' | 'sugestao-aprovada'
}

export type ProjectSectionKey =
  | 'contexto'
  | 'problema'
  | 'objetivo'
  | 'publico'
  | 'pesquisa'
  | 'diagnostico'
  | 'estrategia'
  | 'conceito'
  | 'direcao-de-arte'
  | 'solucao'
  | 'resultados'
  | 'aprendizados'

export interface ProjectSection extends BaseRecord {
  projectId: Id
  key: ProjectSectionKey
  text: string
  /** Resultados sem comprovação ficam marcados como esperados ou hipótese. */
  evidence?: 'real' | 'esperado' | 'hipotese'
  mediaIds?: Id[]
}

// ---------------------------------------------------------------- Carreira

export interface CareerProfile extends BaseRecord {
  name?: string
  email?: string
  phone?: string
  links?: string[]
  city?: string
  summary?: string
  goals?: string
  interests?: string[]
}

export interface Experience extends BaseRecord {
  organization: string
  role: string
  bond?: string // estágio, CLT, freelance, voluntário…
  startDate?: IsoDay
  endDate?: IsoDay
  current?: boolean
  activities?: string[]
  responsibilities?: string[]
  provenResults?: string[]
  skillIds?: Id[]
}

export interface Skill extends BaseRecord {
  name: string
  category: string
}

export interface Certification extends BaseRecord {
  name: string
  issuer?: string
  kind: 'curso' | 'certificacao'
  date?: IsoDay
  url?: string
}

export interface Language extends BaseRecord {
  name: string
  level: string
}

/** Versão de currículo montada para um objetivo. Só referencia dados cadastrados. */
export interface ResumeVersion extends BaseRecord {
  title: string
  objective: string
  summary?: string
  template: 'classico' | 'moderno'
  experienceIds: Id[]
  projectIds: Id[]
  skillIds: Id[]
  certificationIds: Id[]
  courseIds: Id[]
  languageIds: Id[]
}

// ---------------------------------------------------------------- Evolução

export interface Goal extends BaseRecord {
  title: string
  description?: string
  achievedAt?: IsoDate
}

export interface Reflection extends BaseRecord {
  date: IsoDay
  prompts: { question: string; answer: string }[]
}

export interface TimelineEvent extends BaseRecord {
  at: IsoDate
  type: string // "exercicio-concluido", "projeto-criado"…
  title: string
  entityType?: EntityType
  entityId?: Id
}

// ---------------------------------------------------------------- Sistema

/** Relação genérica entre dois registros de módulos diferentes. */
export interface Relation extends BaseRecord {
  fromType: EntityType
  fromId: Id
  toType: EntityType
  toId: Id
}

export interface Setting {
  key: string
  value: unknown
  updatedAt: IsoDate
}

export interface DatabaseMetadata {
  key: 'banco'
  schemaVersion: number
  createdAt: IsoDate
  lastOpenedAt: IsoDate
  migrations: { version: number; appliedAt: IsoDate }[]
}

export type EntityType =
  | 'area'
  | 'institution'
  | 'course'
  | 'subject'
  | 'academicTask'
  | 'studyPlan'
  | 'studySession'
  | 'exam'
  | 'studyTopic'
  | 'studyEvent'
  | 'discoveryTopic'
  | 'discoverySession'
  | 'discoveryNote'
  | 'creativeExercise'
  | 'exerciseAttempt'
  | 'visualEntry'
  | 'mediaAsset'
  | 'reference'
  | 'collection'
  | 'tag'
  | 'portfolioProject'
  | 'projectSection'
  | 'careerProfile'
  | 'experience'
  | 'skill'
  | 'certification'
  | 'language'
  | 'resume'
  | 'goal'
  | 'reflection'
  | 'timelineEvent'
