import type { FieldDef } from '@/components/form/fields'
import { DISCOVERY_CATEGORIES } from '@/data/discovery'

export const topicFields: FieldDef[] = [
  { name: 'title', label: 'Título', type: 'text', required: true },
  { name: 'category', label: 'Área', type: 'select', required: true, options: DISCOVERY_CATEGORIES.map((c) => ({ value: c, label: c })) },
  { name: 'context', label: 'Contextualização', type: 'textarea', rows: 3 },
  { name: 'question', label: 'Pergunta provocativa', type: 'text' },
  { name: 'whyInteresting', label: 'Por que é interessante', type: 'textarea', rows: 3 },
  { name: 'whatToInvestigate', label: 'O que investigar', type: 'list' },
  { name: 'connections', label: 'Relações com outras áreas', type: 'list' },
  { name: 'applications', label: 'Aplicações em publicidade, comunicação ou criação', type: 'list' },
  { name: 'observationIdeas', label: 'Sugestões de observação', type: 'list' },
]
