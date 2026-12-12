/** Tema da biblioteca interna do Discovery. Conteúdo do app, não da usuária. */
export interface LibraryTopic {
  key: string
  title: string
  category: string
  context: string
  question: string
  whyInteresting: string
  whatToInvestigate: string[]
  connections: string[]
  applications: string[]
  observationIdeas: string[]
}

export const DISCOVERY_CATEGORIES = [
  'Psicologia',
  'Sociologia',
  'Filosofia',
  'História',
  'Antropologia',
  'Ciência',
  'Tecnologia',
  'Inteligência artificial',
  'Comportamento humano',
  'Neurociência',
  'Economia',
  'Política e sociedade',
  'Arte',
  'Fotografia',
  'Cinema',
  'Literatura',
  'Arquitetura',
  'Design',
  'Publicidade',
  'Comunicação',
  'Marketing',
  'Branding',
  'Cultura',
  'Música',
  'Natureza',
  'Meio ambiente',
  'Geografia',
  'Astronomia',
  'Inovação',
  'Consumo',
  'Linguagem',
  'Criatividade',
] as const
