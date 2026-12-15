import type { FieldDef } from '@/components/form/fields'
import { DIFFICULTY_LABEL, EXERCISE_CATEGORIES, SKILL_TYPES } from '@/data/exercises'

export const exerciseFields: FieldDef[] = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  { name: 'category', label: 'Categoria', type: 'select', required: true, half: true, options: EXERCISE_CATEGORIES.map((c) => ({ value: c, label: c })) },
  { name: 'skill', label: 'Habilidade', type: 'select', required: true, half: true, options: SKILL_TYPES.map((s) => ({ value: s, label: s })) },
  {
    name: 'difficulty',
    label: 'Dificuldade',
    type: 'select',
    required: true,
    half: true,
    options: (['iniciante', 'intermediario', 'avancado'] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] })),
  },
  { name: 'estimatedMinutes', label: 'Tempo estimado (min)', type: 'number', required: true, half: true, min: 1, max: 600 },
  { name: 'goal', label: 'Objetivo', type: 'textarea', rows: 2 },
  { name: 'context', label: 'Contexto', type: 'textarea', rows: 2 },
  { name: 'challenge', label: 'Desafio', type: 'textarea', required: true, rows: 3 },
  { name: 'instructions', label: 'Instruções', type: 'list', hint: 'Um passo por linha.' },
  { name: 'materials', label: 'Materiais necessários', type: 'list' },
]
