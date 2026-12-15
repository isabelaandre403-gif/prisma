import type { FieldDef } from '@/components/form/fields'
import { DIFFICULTY_LABEL } from '@/data/exercises'
import { POSTIT_COLORS, PRIORITY_LABEL, STAGES } from '@/services/studyMap'

/** Campos do cartão de um assunto. Só o nome e a área são obrigatórios. */
export function topicFields(areas: string[]): FieldDef[] {
  return [
    { name: 'title', label: 'Nome do assunto', type: 'text', required: true },
    {
      name: 'postItTitle',
      label: 'Título do post-it',
      type: 'text',
      maxLength: 30,
      hint: 'Curto, para escrever no post-it da parede. Se ficar vazio, vale o nome do assunto.',
    },
    { name: 'area', label: 'Área de conhecimento', type: 'combo', required: true, options: areas.map((a) => ({ value: a, label: a })), hint: 'Escolha uma da lista ou escreva uma nova.' },
    {
      name: 'stage',
      label: 'Etapa',
      type: 'select',
      half: true,
      emptyLabel: 'Só na biblioteca (fora do quadro)',
      options: STAGES.map((s) => ({ value: s.value, label: `${s.number}. ${s.label}` })),
    },
    { name: 'priority', label: 'Prioridade', type: 'select', half: true, options: (['baixa', 'media', 'alta'] as const).map((p) => ({ value: p, label: PRIORITY_LABEL[p] })) },
    {
      name: 'level',
      label: 'Nível de conhecimento',
      type: 'select',
      half: true,
      options: (['iniciante', 'intermediario', 'avancado'] as const).map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] })),
    },
    { name: 'color', label: 'Cor do post-it', type: 'select', half: true, emptyLabel: 'Automática', options: POSTIT_COLORS, hint: 'Use a mesma cor do post-it da parede. A cor não indica a área.' },
    { name: 'description', label: 'Descrição', type: 'textarea', rows: 2 },
    { name: 'subtopics', label: 'Subtemas', type: 'list', hint: 'Um subtema por linha.' },
    { name: 'goals', label: 'O que desejo aprender sobre esse assunto', type: 'textarea', rows: 3 },
    { name: 'doubts', label: 'Dúvidas que tenho', type: 'textarea', rows: 3 },
    { name: 'notes', label: 'Anotações pessoais', type: 'textarea', rows: 4 },
    { name: 'references', label: 'Referências e materiais de estudo', type: 'list', hint: 'Livros, apostilas, aulas… um por linha.' },
    { name: 'links', label: 'Links de cursos, artigos e vídeos', type: 'list', hint: 'Um endereço por linha, começando com https://' },
    { name: 'exercises', label: 'Exercícios relacionados', type: 'list', hint: 'Um por linha. Desafios do Laboratório aparecem em "Relacionado a".' },
    { name: 'projects', label: 'Projetos relacionados', type: 'list', hint: 'Um por linha. Projetos do Portfólio aparecem em "Relacionado a".' },
  ]
}
