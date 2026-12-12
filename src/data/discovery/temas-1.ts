import type { LibraryTopic } from './types'

/* Psicologia, Sociologia, Filosofia, História, Antropologia, Ciência, Tecnologia, Inteligência artificial */

export const temas1: LibraryTopic[] = [
  {
    key: 'mera-exposicao',
    title: 'Por que gostamos do que já vimos',
    category: 'Psicologia',
    context:
      'Nos anos 1960, o psicólogo Robert Zajonc mostrou que pessoas tendem a avaliar melhor estímulos aos quais foram expostas mais vezes, mesmo sem lembrar de tê-los visto. O fenômeno ficou conhecido como efeito de mera exposição.',
    question: 'Quanto do que você chama de "gosto pessoal" é, na verdade, familiaridade?',
    whyInteresting:
      'O efeito ajuda a explicar por que músicas "grudam" depois de algumas audições, por que logotipos estranhos passam a parecer naturais e por que a repetição é uma ferramenta central da comunicação. Também tem limites: o excesso cansa.',
    whatToInvestigate: [
      'Os experimentos originais de Zajonc e o que eles mediram.',
      'O ponto em que a repetição deixa de agradar e passa a irritar (saturação).',
      'Como redesenhos de marcas famosas costumam ser rejeitados antes de serem aceitos.',
    ],
    connections: ['Música: refrões e repetição', 'Branding: consistência visual', 'Neurociência: fluência de processamento'],
    applications: [
      'Planejar frequência de mídia sem cansar o público.',
      'Defender consistência de identidade visual ao longo do tempo.',
      'Introduzir uma mudança de marca de forma gradual.',
    ],
    observationIdeas: [
      'Repare em uma música que você não gostava e passou a gostar. Quantas vezes a ouviu?',
      'Observe um logotipo redesenhado recentemente. Ele ainda parece estranho?',
    ],
  },
  {
    key: 'paradoxo-da-escolha',
    title: 'Quando opções demais paralisam',
    category: 'Psicologia',
    context:
      'O psicólogo Barry Schwartz popularizou a ideia de que mais opções nem sempre trazem mais satisfação: podem gerar indecisão, arrependimento e expectativas mais altas. Estudos posteriores mostraram que o efeito existe em alguns contextos e não em outros.',
    question: 'Em que situações ter menos escolha deixaria você mais satisfeita?',
    whyInteresting:
      'O tema toca diretamente no desenho de cardápios, prateleiras, sites e planos de assinatura. E é um bom exemplo de como uma ideia famosa precisa ser lida com cuidado, porque a pesquisa é mais matizada do que a versão popular.',
    whatToInvestigate: [
      'O estudo das geleias de Iyengar e Lepper e as tentativas de replicação.',
      'A diferença entre "maximizadores" e "satisficers".',
      'Em que condições a sobrecarga de escolha aparece com mais força.',
    ],
    connections: ['Design: arquitetura de escolha', 'Consumo: decisão de compra', 'Economia: racionalidade limitada'],
    applications: [
      'Reduzir variações de produto em uma campanha.',
      'Organizar planos e preços para facilitar a decisão.',
      'Escrever chamadas para ação com uma única escolha clara.',
    ],
    observationIdeas: [
      'Conte quantas opções há em um cardápio que você frequenta. Quanto tempo você leva para decidir?',
      'Observe como um app de streaming organiza o catálogo para não sobrecarregar.',
    ],
  },
  {
    key: 'distincao-bourdieu',
    title: 'O gosto como marcador social',
    category: 'Sociologia',
    context:
      'Em "A Distinção" (1979), Pierre Bourdieu argumentou que preferências culturais, como música, comida e decoração, não são só individuais: elas marcam posições sociais e ajudam grupos a se diferenciarem uns dos outros.',
    question: 'O que suas preferências dizem sobre de onde você vem, e sobre para onde gostaria de ir?',
    whyInteresting:
      'Bourdieu oferece ferramentas para entender por que certas marcas parecem "chiques" ou "populares", e por que isso muda com o tempo. Conceitos como capital cultural ajudam a ler públicos para além de idade e renda.',
    whatToInvestigate: ['Os conceitos de habitus, capital cultural e capital social.', 'Como um produto passa de "popular" a "cult" (ou o contrário).', 'Críticas e atualizações da teoria para a era digital.'],
    connections: ['Consumo: consumo conspícuo', 'Branding: posicionamento premium', 'Cultura: legitimidade cultural'],
    applications: ['Construir personas com base em repertório cultural, não só demografia.', 'Entender como comunicar luxo sem afastar públicos.', 'Analisar a linguagem visual de marcas de nicho.'],
    observationIdeas: ['Compare a vitrine de duas lojas de roupa de públicos diferentes. O que muda na tipografia, nas cores e no espaço vazio?', 'Observe que objetos aparecem ao fundo em vídeos de influenciadores.'],
  },
  {
    key: 'sociedade-do-espetaculo',
    title: 'A vida mediada por imagens',
    category: 'Sociologia',
    context:
      'Em 1967, Guy Debord publicou "A Sociedade do Espetáculo", em que descreve um mundo em que as relações sociais passam a ser mediadas por imagens. Para ele, o espetáculo não é um conjunto de imagens, mas uma relação social entre pessoas mediada por elas.',
    question: 'Você vive uma experiência ou vive a imagem que vai fazer dela?',
    whyInteresting:
      'Escrito muito antes das redes sociais, o livro parece descrever o feed. É um texto útil para pensar criticamente sobre a própria área da comunicação, que produz boa parte desse espetáculo.',
    whatToInvestigate: ['As principais teses do livro e o contexto do Situacionismo.', 'O conceito de "détournement" (desvio) e seu uso em arte e publicidade.', 'Leituras contemporâneas de Debord aplicadas às redes sociais.'],
    connections: ['Comunicação: cultura da imagem', 'Arte: Situacionismo', 'Consumo: experiência como mercadoria'],
    applications: ['Criar campanhas que questionem a própria lógica do anúncio.', 'Usar o détournement como técnica de criação.', 'Pensar experiências de marca que não dependam de serem fotografadas.'],
    observationIdeas: ['Em um evento, conte quantas pessoas estão olhando pela tela do celular.', 'Repare em lugares desenhados para serem fotografados (paredes, letreiros, espelhos).'],
  },
  {
    key: 'navio-de-teseu',
    title: 'O navio de Teseu e a identidade que muda',
    category: 'Filosofia',
    context:
      'Plutarco registra um enigma antigo: se todas as tábuas do navio de Teseu forem trocadas, uma a uma, ele continua sendo o mesmo navio? E se as tábuas velhas forem usadas para montar outro barco, qual dos dois é o original?',
    question: 'O que precisa permanecer para que algo, ou alguém, continue sendo a mesma coisa?',
    whyInteresting:
      'O paradoxo serve para pensar identidade pessoal, cidades, bandas que trocaram todos os integrantes e marcas que mudam tudo ao longo de décadas. É um ótimo exercício de pensamento crítico sobre continuidade.',
    whatToInvestigate: ['Versões do paradoxo e as respostas de diferentes filósofos.', 'A relação com a identidade pessoal (o "eu" de dez anos atrás).', 'Casos reais de restauração de obras e edifícios.'],
    connections: ['Branding: rebranding e essência de marca', 'Arquitetura: restauro', 'Psicologia: memória e identidade'],
    applications: ['Definir o que é essencial em uma marca antes de um redesenho.', 'Estruturar a narrativa de uma marca centenária.', 'Discutir autenticidade em relançamentos.'],
    observationIdeas: ['Escolha um prédio antigo da sua cidade. O que nele ainda é original?', 'Compare uma foto sua de anos atrás com hoje. O que permaneceu?'],
  },
  {
    key: 'mito-da-caverna',
    title: 'A caverna e as sombras',
    category: 'Filosofia',
    context:
      'No livro VII de "A República", Platão descreve prisioneiros acorrentados numa caverna que só veem sombras projetadas na parede e as tomam pela realidade. Um deles se liberta, vê o mundo exterior e, ao voltar, não é acreditado.',
    question: 'Quais são as sombras na parede que você toma como realidade?',
    whyInteresting:
      'A alegoria é uma das imagens mais influentes da cultura ocidental e reaparece em filmes, livros e debates sobre mídia, algoritmos e desinformação. Ajuda a pensar o papel de quem produz imagens.',
    whatToInvestigate: ['O texto original e a teoria das ideias de Platão.', 'Releituras no cinema (como "Matrix" e "O Show de Truman").', 'A relação entre a alegoria e os debates sobre bolhas informacionais.'],
    connections: ['Cinema: realidade simulada', 'Política e sociedade: desinformação', 'Comunicação: mediação'],
    applications: ['Criar narrativas de "revelação" em campanhas.', 'Discutir a responsabilidade ética de quem produz imagens.', 'Usar a alegoria como estrutura de roteiro.'],
    observationIdeas: ['Observe sombras projetadas em uma parede. O que elas revelam e o que escondem do objeto?', 'Note um assunto em que sua opinião vem só do que viu nas redes.'],
  },
  {
    key: 'imprensa-gutenberg',
    title: 'A prensa que mudou o mundo',
    category: 'História',
    context:
      'Por volta de 1450, Johannes Gutenberg desenvolveu na Europa um sistema de tipos móveis de metal que tornou a impressão muito mais rápida e barata. Em poucas décadas, livros e panfletos se multiplicaram pelo continente.',
    question: 'Que tecnologia de hoje pode estar fazendo o que a prensa fez no século XV?',
    whyInteresting:
      'A prensa ajudou a espalhar ideias da Reforma Protestante e da ciência e criou a profissão de tipógrafo. Comparar essa revolução com a internet e a IA ajuda a perceber padrões de transformação na comunicação.',
    whatToInvestigate: ['Como funcionavam os tipos móveis e a tinta à base de óleo.', 'Tecnologias de impressão anteriores, como as da China e da Coreia.', 'O papel dos panfletos na Reforma.'],
    connections: ['Design: origem da tipografia', 'Tecnologia: revoluções da informação', 'Comunicação: mídia de massa'],
    applications: ['Inspirar peças com estética tipográfica clássica.', 'Construir argumentos sobre mudanças de mídia.', 'Estudar a origem de famílias tipográficas usadas hoje.'],
    observationIdeas: ['Olhe com atenção uma página de livro impresso. Repare no espaçamento entre letras e linhas.', 'Procure letreiros pintados à mão na sua cidade e compare com os impressos.'],
  },
  {
    key: 'tempo-padronizado',
    title: 'Quando as ferrovias inventaram o horário',
    category: 'História',
    context:
      'Até o século XIX, cada cidade usava a hora local, marcada pelo sol. Com as ferrovias, horários diferentes a poucos quilômetros viraram um problema. Fusos horários padronizados foram adotados para organizar os trens, e em 1884 uma conferência internacional definiu Greenwich como meridiano de referência.',
    question: 'Quem decide que horas são?',
    whyInteresting:
      'O tema mostra como uma convenção que parece natural foi construída por necessidades técnicas e econômicas. É um bom exemplo de como sistemas invisíveis organizam a vida cotidiana.',
    whatToInvestigate: ['A Conferência Internacional do Meridiano de 1884.', 'Os fusos horários do Brasil e o horário de verão.', 'Como o relógio mudou o trabalho nas fábricas.'],
    connections: ['Tecnologia: infraestrutura invisível', 'Sociologia: tempo e trabalho', 'Geografia: fusos e territórios'],
    applications: ['Campanhas que brincam com horários e rotinas.', 'Pensar comunicação em tempo real para públicos em vários fusos.', 'Explorar o tempo como recurso narrativo.'],
    observationIdeas: ['Anote quantos relógios você vê em um dia e se todos marcam a mesma hora.', 'Observe como a cidade muda entre 7h e 9h da manhã.'],
  },
  {
    key: 'dadiva-mauss',
    title: 'O presente que cria laços',
    category: 'Antropologia',
    context:
      'Em "Ensaio sobre a Dádiva" (1925), Marcel Mauss analisou sociedades em que trocar presentes envolvia três obrigações: dar, receber e retribuir. A troca não era só econômica; criava e mantinha relações.',
    question: 'Por que um presente pode deixar alguém em dívida?',
    whyInteresting:
      'A lógica da dádiva aparece em brindes, amostras grátis, programas de fidelidade e até na cultura de colaboração on-line. Entender a reciprocidade ajuda a criar relações de marca menos transacionais.',
    whatToInvestigate: ['O potlatch e o kula, exemplos estudados por Mauss.', 'A norma de reciprocidade na psicologia social.', 'Economia da dádiva em comunidades on-line.'],
    connections: ['Marketing: brindes e amostras', 'Comportamento humano: reciprocidade', 'Economia: trocas não monetárias'],
    applications: ['Desenhar ações de relacionamento que ofereçam algo antes de pedir.', 'Repensar brindes como gestos de vínculo.', 'Criar campanhas de datas comemorativas com mais significado.'],
    observationIdeas: ['Repare em como você se sente ao receber uma amostra grátis numa loja.', 'Observe trocas de favores entre vizinhos ou colegas.'],
  },
  {
    key: 'ritos-de-passagem',
    title: 'Ritos de passagem',
    category: 'Antropologia',
    context:
      'O antropólogo Arnold van Gennep (1909) mostrou que mudanças de condição social, como nascimento, casamento ou formatura, costumam seguir três fases: separação, margem (ou liminaridade) e agregação. Victor Turner aprofundou depois a ideia de liminaridade.',
    question: 'Que ritual marcou a última grande mudança da sua vida?',
    whyInteresting:
      'Muitos momentos de consumo são ritos: o primeiro emprego, a mudança de casa, a formatura. Marcas participam desses rituais, às vezes criando novos.',
    whatToInvestigate: ['As três fases de van Gennep com exemplos.', 'O conceito de liminaridade em Victor Turner.', 'Rituais contemporâneos, como o "chá revelação" ou a festa de 15 anos.'],
    connections: ['Cultura: rituais urbanos', 'Consumo: momentos de vida', 'Narrativa: jornada de transformação'],
    applications: ['Mapear momentos de vida do público para campanhas.', 'Criar experiências de onboarding como rito de entrada.', 'Estruturar narrativas em três atos de transformação.'],
    observationIdeas: ['Observe uma cerimônia (formatura, casamento) e identifique as três fases.', 'Repare em rituais pequenos do dia a dia, como o primeiro café.'],
  },
  {
    key: 'falseabilidade',
    title: 'Como saber se uma ideia é científica',
    category: 'Ciência',
    context:
      'O filósofo Karl Popper propôs que uma teoria só é científica se puder, em princípio, ser refutada por observações. "Todos os cisnes são brancos" é científica porque um único cisne negro a derruba.',
    question: 'Que crença sua não poderia ser desmentida por nenhum fato? Isso é bom ou ruim?',
    whyInteresting:
      'O critério ajuda a separar ciência de pseudociência e é útil no dia a dia criativo: uma hipótese boa de pesquisa é aquela que pode dar errado. Também tem críticas importantes, de Kuhn e Lakatos, entre outros.',
    whatToInvestigate: ['O problema da demarcação e a resposta de Popper.', 'As críticas de Thomas Kuhn (paradigmas) e Imre Lakatos.', 'Como testes A/B aplicam a lógica da refutação.'],
    connections: ['Pesquisa: hipóteses testáveis', 'Pensamento crítico: viés de confirmação', 'Filosofia: epistemologia'],
    applications: ['Formular hipóteses de campanha que possam ser testadas.', 'Avaliar com rigor afirmações de "resultados" em cases.', 'Estruturar pesquisas de público com perguntas que podem surpreender.'],
    observationIdeas: ['Escolha uma opinião forte que você tem e pergunte: o que me faria mudar de ideia?', 'Observe um anúncio que faz uma afirmação. Como ela poderia ser verificada?'],
  },
  {
    key: 'serendipidade',
    title: 'Descobertas por acaso',
    category: 'Ciência',
    context:
      'Em 1928, Alexander Fleming notou que um mofo havia contaminado uma de suas culturas de bactérias e impedido seu crescimento. O acaso levou à penicilina. A palavra "serendipidade" foi criada no século XVIII por Horace Walpole para descobertas felizes e inesperadas.',
    question: 'Como criar condições para que o acaso trabalhe a seu favor?',
    whyInteresting:
      'O acaso só vira descoberta para quem está atento e preparado. Pensar em serendipidade é pensar em como organizar o trabalho criativo para que surpresas sejam notadas, e não descartadas.',
    whatToInvestigate: ['A história da penicilina e o papel de Florey e Chain.', 'Outras descobertas acidentais, como o micro-ondas e o post-it.', 'A frase de Pasteur: "o acaso favorece a mente preparada".'],
    connections: ['Criatividade: exploração', 'Inovação: experimentação', 'Fotografia: o imprevisto'],
    applications: ['Reservar etapas de exploração livre nos processos criativos.', 'Manter um arquivo de ideias descartadas.', 'Contar histórias de origem de produtos.'],
    observationIdeas: ['Mude o caminho de sempre e registre algo que não teria visto.', 'Anote um erro recente que gerou uma ideia boa.'],
  },
  {
    key: 'obsolescencia-programada',
    title: 'Feito para durar pouco',
    category: 'Tecnologia',
    context:
      'Em 1924, fabricantes de lâmpadas formaram o chamado Cartel Phoebus e combinaram limitar a vida útil das lâmpadas incandescentes a cerca de mil horas. O caso é um dos exemplos mais citados de obsolescência programada.',
    question: 'Quanto tempo um objeto deveria durar?',
    whyInteresting:
      'O tema cruza tecnologia, economia, meio ambiente e comunicação: a publicidade também cria obsolescência percebida, quando faz o modelo do ano passado parecer velho. Hoje há leis e movimentos pelo direito ao reparo.',
    whatToInvestigate: ['O Cartel Phoebus e suas consequências.', 'A diferença entre obsolescência técnica e percebida.', 'O movimento pelo direito ao reparo.'],
    connections: ['Meio ambiente: lixo eletrônico', 'Consumo: desejo de novidade', 'Design: durabilidade'],
    applications: ['Comunicar durabilidade como valor de marca.', 'Discutir ética em lançamentos anuais.', 'Criar campanhas sobre conserto e reutilização.'],
    observationIdeas: ['Liste objetos da sua casa com mais de dez anos que ainda funcionam.', 'Observe vitrines de celulares: o que é apresentado como "novo"?'],
  },
  {
    key: 'efeito-de-rede',
    title: 'Quanto mais gente, mais valor',
    category: 'Tecnologia',
    context:
      'Um produto tem efeito de rede quando fica mais útil à medida que mais pessoas o usam. Um telefone sozinho não serve para nada; o valor está em quantos outros existem. Aplicativos de mensagem e redes sociais dependem disso.',
    question: 'Você usa alguma plataforma só porque todo mundo usa?',
    whyInteresting:
      'Efeitos de rede explicam por que mercados digitais tendem a ter poucos grandes vencedores e por que é tão difícil trocar de plataforma. Para a comunicação, ajudam a entender boca a boca e adesão.',
    whatToInvestigate: ['A chamada Lei de Metcalfe e suas limitações.', 'Diferença entre efeitos de rede diretos e indiretos.', 'Por que algumas redes sociais crescem e depois esvaziam.'],
    connections: ['Economia: monopólios', 'Comportamento humano: prova social', 'Marketing: indicação'],
    applications: ['Desenhar programas de indicação.', 'Planejar o lançamento de comunidades de marca.', 'Entender estratégias de plataformas antes de investir nelas.'],
    observationIdeas: ['Pergunte a três pessoas por que usam o aplicativo de mensagens que usam.', 'Observe um grupo que migrou de uma plataforma para outra. Quem foi primeiro?'],
  },
  {
    key: 'teste-de-turing',
    title: 'Uma máquina pode pensar?',
    category: 'Inteligência artificial',
    context:
      'Em 1950, Alan Turing propôs trocar a pergunta "máquinas podem pensar?" por um jogo: se uma pessoa conversando por texto não consegue distinguir a máquina de um humano, a máquina passa no teste. A proposta é debatida até hoje.',
    question: 'Parecer inteligente é o mesmo que ser inteligente?',
    whyInteresting:
      'Com modelos de linguagem que conversam com fluência, a pergunta de Turing ficou cotidiana. Ela ajuda a pensar autoria, criatividade e transparência quando conteúdos são gerados por máquinas.',
    whatToInvestigate: ['O artigo "Computing Machinery and Intelligence" (1950).', 'O argumento do Quarto Chinês, de John Searle.', 'Debates atuais sobre transparência no uso de IA em comunicação.'],
    connections: ['Filosofia: mente e consciência', 'Comunicação: autoria', 'Criatividade: o que é original'],
    applications: ['Definir regras de transparência para conteúdos feitos com IA.', 'Pensar o tom de voz de assistentes virtuais de marca.', 'Discutir o papel humano no processo criativo.'],
    observationIdeas: ['Em um atendimento on-line, tente perceber se está falando com pessoa ou robô. Que pistas você usou?', 'Observe textos que parecem escritos por máquina. O que os denuncia?'],
  },
  {
    key: 'vieses-em-dados',
    title: 'O que os dados não dizem',
    category: 'Inteligência artificial',
    context:
      'Sistemas de IA aprendem padrões a partir de dados. Se os dados refletem desigualdades ou deixam grupos de fora, o sistema tende a reproduzir isso. Houve casos documentados de reconhecimento facial com taxas de erro maiores para pessoas negras, especialmente mulheres.',
    question: 'Quem ficou de fora dos dados que descrevem o seu público?',
    whyInteresting:
      'O tema mostra que tecnologia não é neutra e que decisões sobre quais dados coletar são decisões éticas. Vale também para pesquisa de mercado: quem não responde também diz algo.',
    whatToInvestigate: ['O estudo "Gender Shades", de Joy Buolamwini e Timnit Gebru.', 'O que é viés de amostragem.', 'Como geradores de imagem representam profissões e pessoas.'],
    connections: ['Pesquisa: amostragem', 'Política e sociedade: justiça', 'Design: inclusão'],
    applications: ['Revisar bancos de imagens usados em campanhas.', 'Testar ferramentas de IA com olhar crítico antes de adotá-las.', 'Desenhar pesquisas que alcancem públicos sub-representados.'],
    observationIdeas: ['Peça a um gerador de imagens "uma pessoa CEO" e observe quem aparece.', 'Repare em quem aparece e quem não aparece nos anúncios de um shopping.'],
  },
]
