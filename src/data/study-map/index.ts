/**
 * Biblioteca inicial do Quadro de Estudos.
 *
 * É um catálogo, não um cronograma: os assuntos entram no banco fora do quadro
 * (sem etapa) e a usuária escolhe quais levar para a parede e quando.
 * Cada assunto tem uma chave estável (`key`) para que backups e atualizações
 * reconheçam o mesmo item em aparelhos diferentes.
 *
 * `postIt` é o título curto para o post-it, usado quando o nome é longo.
 */

export interface StudyLibraryItem {
  key: string
  title: string
  postIt?: string
}

/**
 * Pacotes de assuntos prontos. Nenhum é obrigatório: a pessoa escolhe quais
 * adicionar ao seu Quadro de Estudos (Biblioteca > Pacotes de assuntos).
 */
export interface StudyPack {
  id: string
  name: string
  description: string
}

export const STUDY_PACKS: StudyPack[] = [
  {
    id: 'marketing',
    name: 'Marketing e Publicidade',
    description: '152 assuntos em 12 áreas: fundamentos, planejamento, branding, publicidade, consumidor, digital, mídia, dados, direção criativa e mais.',
  },
]

export interface StudyLibraryArea {
  /** Pacote a que a área pertence. */
  pack: string
  id: string
  letter: string
  name: string
  items: StudyLibraryItem[]
}

const area = (id: string, letter: string, name: string, items: [string, string, string?][]): StudyLibraryArea => ({
  pack: 'marketing',
  id,
  letter,
  name,
  items: items.map(([key, title, postIt]) => ({ key: `${id}-${key}`, title, ...(postIt ? { postIt } : {}) })),
})

export const STUDY_LIBRARY: StudyLibraryArea[] = [
  area('fundamentos', 'A', 'Fundamentos de Marketing', [
    ['conceitos', 'Conceitos de Marketing'],
    ['historia', 'História e evolução do Marketing', 'História do Marketing'],
    ['tradicional-digital', 'Marketing tradicional e digital', 'Tradicional x digital'],
    ['marketing-1-5', 'Marketing 1.0, 2.0, 3.0, 4.0 e 5.0', 'Marketing 1.0 a 5.0'],
    ['4ps', 'Composto de Marketing: 4 Ps', '4 Ps'],
    ['4cs', 'Modelo dos 4 Cs', '4 Cs'],
    ['proposta-valor', 'Proposta de valor'],
    ['segmentacao', 'Segmentação de mercado'],
    ['publico-alvo', 'Público-alvo'],
    ['personas', 'Personas'],
    ['posicionamento', 'Posicionamento de mercado'],
  ]),
  area('planejamento', 'B', 'Planejamento Estratégico', [
    ['planejamento-mkt', 'Planejamento de Marketing'],
    ['estrategico-tatico', 'Planejamento estratégico e tático', 'Estratégico x tático'],
    ['swot', 'Análise SWOT'],
    ['pestel', 'Análise PESTEL'],
    ['bcg', 'Matriz BCG'],
    ['smart', 'Objetivos SMART'],
    ['concorrentes', 'Análise de concorrentes'],
    ['diagnostico', 'Diagnóstico de mercado'],
    ['inteligencia-competitiva', 'Inteligência competitiva'],
    ['comunicacao', 'Planejamento de comunicação', 'Plano de comunicação'],
    ['orcamento', 'Gestão de orçamento', 'Orçamento de marketing'],
    ['indicadores', 'Indicadores estratégicos'],
  ]),
  area('branding', 'C', 'Branding e Gestão de Marcas', [
    ['conceito', 'Conceito de Branding', 'Branding'],
    ['identidade-marca', 'Identidade de marca'],
    ['identidade-visual', 'Identidade visual'],
    ['posicionamento', 'Posicionamento de marca'],
    ['proposito', 'Propósito e valores'],
    ['personalidade', 'Personalidade de marca'],
    ['arquetipos', 'Arquétipos'],
    ['naming', 'Naming'],
    ['brand-equity', 'Brand Equity'],
    ['brand-awareness', 'Brand Awareness'],
    ['tom-de-voz', 'Tom de voz'],
    ['rebranding', 'Rebranding'],
    ['reputacao', 'Gestão de reputação'],
  ]),
  area('publicidade', 'D', 'Publicidade e Propaganda', [
    ['historia', 'História da publicidade'],
    ['diferencas', 'Publicidade x propaganda x Marketing', 'Publi x propaganda x mkt'],
    ['agencias', 'Estrutura de agências'],
    ['briefing', 'Briefing'],
    ['campanha', 'Planejamento de campanha'],
    ['conceito-criativo', 'Conceito criativo'],
    ['redacao', 'Redação publicitária'],
    ['direcao-arte', 'Direção de arte'],
    ['storytelling', 'Storytelling'],
    ['meios', 'Meios de comunicação'],
    ['integrada', 'Comunicação integrada'],
    ['campanhas', 'Campanhas publicitárias'],
  ]),
  area('consumidor', 'E', 'Comportamento e Pesquisa do Consumidor', [
    ['psicologia', 'Psicologia do consumo'],
    ['comportamento', 'Comportamento do consumidor'],
    ['fatores', 'Fatores culturais e sociais', 'Fatores culturais/sociais'],
    ['motivacao', 'Motivação e percepção'],
    ['decisao', 'Processo de decisão de compra', 'Decisão de compra'],
    ['jornada', 'Jornada do consumidor'],
    ['qualitativa', 'Pesquisa qualitativa'],
    ['quantitativa', 'Pesquisa quantitativa'],
    ['entrevistas', 'Entrevistas'],
    ['questionarios', 'Questionários'],
    ['amostragem', 'Amostragem'],
    ['neuromarketing', 'Neuromarketing e suas limitações', 'Neuromarketing'],
    ['cx', 'Experiência do consumidor (CX)', 'CX'],
    ['ux', 'Experiência do usuário (UX)', 'UX'],
  ]),
  area('crm', 'F', 'CRM e Relacionamento', [
    ['conceito', 'Conceito de CRM', 'CRM'],
    ['tipos', 'CRM estratégico, operacional e analítico', 'Tipos de CRM'],
    ['contatos', 'Gestão de contatos'],
    ['leads', 'Gestão de leads'],
    ['lead-scoring', 'Lead scoring'],
    ['pipeline', 'Pipeline de vendas'],
    ['funil', 'Funil de Marketing'],
    ['automacao', 'Automação de Marketing'],
    ['email', 'E-mail Marketing'],
    ['nutricao', 'Nutrição de leads'],
    ['segmentacao', 'Segmentação de clientes'],
    ['fidelizacao', 'Fidelização'],
    ['retencao', 'Retenção'],
    ['ltv', 'Customer Lifetime Value (LTV)', 'LTV'],
    ['cac', 'Customer Acquisition Cost (CAC)', 'CAC'],
    ['churn', 'Churn'],
  ]),
  area('digital', 'G', 'Marketing Digital', [
    ['ecossistema', 'Ecossistema digital'],
    ['inbound', 'Inbound Marketing'],
    ['outbound', 'Outbound Marketing'],
    ['conteudo', 'Marketing de conteúdo'],
    ['seo', 'SEO'],
    ['sem', 'SEM'],
    ['redes-sociais', 'Redes sociais'],
    ['canais', 'Estratégia de canais'],
    ['influencia', 'Marketing de influência'],
    ['ecommerce', 'E-commerce'],
    ['marketplace', 'Marketplace'],
    ['growth', 'Growth Marketing'],
    ['b2b-b2c', 'Marketing B2B e B2C', 'B2B e B2C'],
  ]),
  area('midia', 'H', 'Mídia e Performance', [
    ['paga-propria-espontanea', 'Mídia paga, própria e espontânea', 'Mídia paga/própria/espontânea'],
    ['planejamento', 'Planejamento de mídia'],
    ['meta-ads', 'Meta Ads'],
    ['google-ads', 'Google Ads'],
    ['segmentacao', 'Segmentação de públicos'],
    ['remarketing', 'Remarketing'],
    ['programatica', 'Mídia programática'],
    ['testes-ab', 'Testes A/B'],
    ['cpc', 'CPC'],
    ['cpm', 'CPM'],
    ['ctr', 'CTR'],
    ['cpa', 'CPA'],
    ['roi', 'ROI'],
    ['roas', 'ROAS'],
    ['conversao', 'Taxa de conversão'],
    ['otimizacao', 'Otimização de campanhas'],
  ]),
  area('dados', 'I', 'Dados e Inteligência de Mercado', [
    ['kpis', 'KPIs'],
    ['metricas', 'Métricas de Marketing'],
    ['ga4', 'Google Analytics 4', 'GA4'],
    ['search-console', 'Google Search Console', 'Search Console'],
    ['dashboards', 'Dashboards'],
    ['relatorios', 'Relatórios'],
    ['interpretacao', 'Interpretação de dados'],
    ['resultados', 'Análise de resultados'],
    ['tendencias', 'Pesquisa de tendências'],
    ['inteligencia', 'Inteligência de mercado'],
  ]),
  area('criativa', 'J', 'Direção Criativa', [
    ['processo', 'Processo criativo'],
    ['conceitual', 'Pensamento conceitual'],
    ['direcao-criativa', 'Direção criativa'],
    ['direcao-arte', 'Direção de arte'],
    ['semiotica', 'Semiótica'],
    ['linguagem-visual', 'Linguagem visual'],
    ['composicao', 'Composição'],
    ['cores', 'Teoria das cores'],
    ['tipografia', 'Tipografia'],
    ['storytelling-visual', 'Storytelling visual'],
    ['repertorio', 'Repertório cultural'],
    ['tendencias', 'Tendências criativas'],
    ['conceitos-campanha', 'Desenvolvimento de conceitos de campanha', 'Conceitos de campanha'],
    ['apresentacao', 'Apresentação e defesa de ideias', 'Defesa de ideias'],
  ]),
  area('projetos', 'K', 'Gestão de Projetos e Equipes', [
    ['gestao', 'Gestão de projetos'],
    ['entregas', 'Planejamento de entregas'],
    ['ageis', 'Metodologias ágeis'],
    ['scrum', 'Scrum'],
    ['kanban', 'Kanban'],
    ['equipes', 'Gestão de equipes'],
    ['lideranca', 'Liderança'],
    ['delegacao', 'Delegação'],
    ['fornecedores', 'Gestão de fornecedores'],
    ['prazos', 'Gestão de prazos'],
    ['orcamento', 'Gestão de orçamento', 'Orçamento de projetos'],
    ['processos-agencia', 'Processos de agência'],
    ['apresentacao', 'Apresentação de projetos'],
  ]),
  area('legislacao', 'L', 'Legislação e Novas Tecnologias', [
    ['cdc', 'Código de Defesa do Consumidor aplicado à publicidade', 'CDC na publicidade'],
    ['conar', 'CONAR'],
    ['lgpd', 'LGPD'],
    ['direitos-autorais', 'Direitos autorais'],
    ['etica', 'Ética publicitária'],
    ['ia', 'Inteligência artificial aplicada ao Marketing', 'IA no Marketing'],
    ['automacao', 'Automação'],
    ['tendencias', 'Novas tecnologias e tendências', 'Novas tecnologias'],
  ]),
]

export const STUDY_AREAS = STUDY_LIBRARY.map((a) => a.name)

/** Lista plana da biblioteca, com a área de cada assunto. */
export const STUDY_LIBRARY_ITEMS = STUDY_LIBRARY.flatMap((a) => a.items.map((i) => ({ ...i, area: a.name, pack: a.pack })))
