import type { FieldDef } from '@/components/form/fields'
import type { ProjectStatus } from '@/types/entities'
import { NATURE_LABEL } from '@/services/portfolio'

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  rascunho: 'Rascunho',
  'em-andamento': 'Em andamento',
  concluido: 'Concluído',
}

export const natureOptions = [
  { value: '', label: 'Escolha a classificação' },
  ...Object.entries(NATURE_LABEL).map(([value, label]) => ({ value, label })),
]

export const projectFields: FieldDef[] = [
  { name: 'name', label: 'Nome do projeto', type: 'text', required: true },
  {
    name: 'nature',
    label: 'Classificação',
    type: 'select',
    required: true,
    options: natureOptions,
    hint: 'Projeto profissional real só para trabalhos feitos de fato para clientes ou empresas.',
  },
  { name: 'category', label: 'Categoria', type: 'text', half: true, placeholder: 'Pesquisa, programação, design, fotografia…' },
  { name: 'projectType', label: 'Tipo de projeto', type: 'text', half: true, placeholder: 'Relatório, aplicativo, protótipo, identidade visual…' },
  { name: 'status', label: 'Situação', type: 'select', required: true, half: true, options: Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })) },
  { name: 'date', label: 'Data', type: 'date', half: true },
  { name: 'featured', label: 'Projeto em destaque', type: 'checkbox' },
]
