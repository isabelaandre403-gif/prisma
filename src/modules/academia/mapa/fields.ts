import type { FieldDef } from '@/components/form/fields'
import { DIFFICULTY_LABEL } from '@/data/exercises'
import { POSTIT_COLORS, PRIORITY_LABEL, STAGES } from '@/services/studyMap'

/**
 * Campos do cartão de um assunto. Só o nome e a área são obrigatórios.
 * Ao criar, o formulário mostra só o essencial; os demais campos aparecem ao editar.
 * Subtemas só aparecem ao criar: depois, cada subtema é um assunto próprio,
 * gerenciado na página do assunto.
 */
export function topicFields(areas: string[], subjects: { value: string; label: string }[], isNew: boolean): FieldDef[] {
  const fields: FieldDef[] = [
    { name: 'title', label: 'Nome do assunto', type: 'text', required: true },
    {
      name: 'postItTitle',
      label: 'Título curto',
      type: 'text',
      maxLength: 30,
      hint: 'Para o cartão do quadro. Se ficar vazio, vale o nome do assunto.',
    },
    { name: 'area', label: 'Área de conhecimento', type: 'combo', required: true, options: areas.map((a) => ({ value: a, label: a })), hint: 'Escolha uma da lista ou escreva uma nova.' },
    { name: 'subjectId', label: 'Disciplina', type: 'select', options: subjects, emptyLabel: 'Nenhuma', hint: 'Opcional. Liga o assunto a uma disciplina da Academia.' },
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
    { name: 'color', label: 'Cor do cartão', type: 'select', half: true, emptyLabel: 'Automática', options: POSTIT_COLORS, hint: 'Só para você reconhecer o cartão. A cor não indica a área.' },
    { name: 'description', label: 'Descrição', type: 'textarea', rows: 2 },
    { name: 'goals', label: 'O que desejo aprender sobre esse assunto', type: 'textarea', rows: 3 },
    { name: 'doubts', label: 'Dúvidas que tenho', type: 'textarea', rows: 3 },
    { name: 'notes', label: 'Anotações pessoais', type: 'textarea', rows: 4 },
    { name: 'links', label: 'Links de cursos, artigos e vídeos', type: 'list', hint: 'Um endereço por linha, começando com https://' },
  ]
  if (!isNew) return fields
  // Ao criar, só o essencial. O resto (título curto, nível, cor, dúvidas, anotações, links) fica em "Editar".
  const essential = new Set(['title', 'area', 'subjectId', 'stage', 'priority', 'goals'])
  const short = fields.filter((f) => essential.has(f.name))
  short.splice(3, 0, { name: 'subtopics', label: 'Subtemas', type: 'list', hint: 'Um por linha. Cada subtema vira um assunto, com progresso próprio.' })
  return short
}
