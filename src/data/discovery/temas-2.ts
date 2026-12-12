import type { LibraryTopic } from './types'

/* Comportamento humano, Neurociência, Economia, Política e sociedade, Arte, Fotografia, Cinema, Literatura */

export const temas2: LibraryTopic[] = [
  {
    key: 'prova-social',
    title: 'Se todo mundo está fazendo…',
    category: 'Comportamento humano',
    context:
      'Em situações de incerteza, tendemos a observar o que os outros fazem para decidir o que fazer. Robert Cialdini chamou esse atalho de prova social. Experimentos clássicos de Solomon Asch, nos anos 1950, mostraram como a pressão do grupo influencia até julgamentos simples.',
    question: 'Qual foi a última decisão que você tomou porque outras pessoas já tinham tomado?',
    whyInteresting:
      'Avaliações, filas, número de seguidores e "mais vendidos" funcionam por prova social. Entender o mecanismo ajuda a usá-lo com honestidade e a perceber quando ele está sendo usado contra você.',
    whatToInvestigate: ['Os experimentos de conformidade de Asch.', 'Os princípios de influência de Cialdini.', 'Quando a prova social sai pela culatra (ex.: "muita gente joga lixo aqui").'],
    connections: ['Psicologia: conformidade', 'Marketing: avaliações e depoimentos', 'Tecnologia: efeito de rede'],
    applications: ['Usar depoimentos reais (nunca inventados) em comunicação.', 'Escrever mensagens que mostrem o comportamento desejado como norma.', 'Analisar criticamente métricas de popularidade.'],
    observationIdeas: ['Observe uma fila em frente a um restaurante. Ela atrai mais gente?', 'Repare como você escolhe um produto quando vê avaliações com notas diferentes.'],
  },
  {
    key: 'habitos',
    title: 'Como nascem os hábitos',
    category: 'Comportamento humano',
    context:
      'Pesquisas sobre hábitos descrevem um ciclo de gatilho, rotina e recompensa. Com a repetição, comportamentos passam a acontecer quase no automático, ligados a contextos específicos como lugar, horário ou estado emocional.',
    question: 'Que gatilho dispara o primeiro gesto do seu dia?',
    whyInteresting:
      'Boa parte do consumo é habitual: o mesmo café, a mesma marca de pasta de dente. Mudar hábitos, próprios ou do público, exige entender o contexto, não só a motivação.',
    whatToInvestigate: ['Pesquisas de Wendy Wood sobre hábitos e contexto.', 'A diferença entre intenção e comportamento.', 'Por que é mais fácil mudar um hábito numa mudança de vida (casa, emprego).'],
    connections: ['Neurociência: automatização', 'Consumo: fidelidade de marca', 'Antropologia: rituais'],
    applications: ['Identificar momentos de mudança de vida como oportunidade de comunicação.', 'Desenhar produtos e mensagens ligados a gatilhos do cotidiano.', 'Planejar campanhas de mudança de comportamento (saúde, sustentabilidade).'],
    observationIdeas: ['Registre por uma manhã tudo o que você faz sem pensar.', 'Observe em que momento do dia as pessoas mais usam o celular no transporte.'],
  },
  {
    key: 'neuroplasticidade',
    title: 'O cérebro que se reorganiza',
    category: 'Neurociência',
    context:
      'Por muito tempo se pensou que o cérebro adulto era praticamente fixo. Hoje se sabe que ele muda com a experiência: conexões se fortalecem ou enfraquecem conforme o uso. Um estudo famoso mostrou diferenças no hipocampo de taxistas de Londres, que memorizam milhares de ruas.',
    question: 'O que você praticou tanto que mudou a forma como você percebe o mundo?',
    whyInteresting:
      'A neuroplasticidade dá base científica para a ideia de que repertório se constrói: olhar treinado vê mais. É também um campo cheio de exageros comerciais, o que exige leitura crítica.',
    whatToInvestigate: ['O estudo de Eleanor Maguire com taxistas de Londres.', 'A diferença entre plasticidade na infância e na vida adulta.', 'Promessas exageradas de "treino cerebral" e o que a pesquisa mostra.'],
    connections: ['Psicologia: aprendizagem', 'Criatividade: repertório', 'Comportamento humano: hábitos'],
    applications: ['Defender a prática constante de observação no processo criativo.', 'Avaliar com cuidado produtos que prometem "melhorar o cérebro".', 'Estruturar rotinas de estudo com repetição espaçada.'],
    observationIdeas: ['Escolha uma habilidade que você treina. O que você percebe hoje que não percebia no começo?', 'Desenhe de memória a fachada da sua casa e depois compare com o real.'],
  },
  {
    key: 'cegueira-por-desatencao',
    title: 'O gorila que ninguém viu',
    category: 'Neurociência',
    context:
      'Em 1999, Daniel Simons e Christopher Chabris pediram que pessoas contassem passes de bola em um vídeo. Cerca de metade não percebeu uma pessoa fantasiada de gorila atravessando a cena. O fenômeno é chamado de cegueira por desatenção.',
    question: 'O que está bem na sua frente e você não vê?',
    whyInteresting:
      'A atenção é limitada e seletiva. Isso tem implicações para o design de interfaces, sinalização, segurança no trânsito e publicidade, que disputa justamente esse recurso escasso.',
    whatToInvestigate: ['O experimento original e suas variações.', 'A diferença entre cegueira por desatenção e cegueira à mudança.', 'O conceito de "cegueira a banners" em sites.'],
    connections: ['Economia: economia da atenção', 'Design: hierarquia visual', 'Comunicação: ruído'],
    applications: ['Repensar peças que disputam atenção em ambientes saturados.', 'Usar surpresa e contraste com intenção.', 'Testar se o elemento principal de uma peça é realmente notado.'],
    observationIdeas: ['Atravesse uma rua conhecida procurando algo que nunca notou.', 'Pergunte a alguém o que havia no último outdoor por que passou.'],
  },
  {
    key: 'economia-da-atencao',
    title: 'A atenção como recurso escasso',
    category: 'Economia',
    context:
      'Em 1971, o economista Herbert Simon escreveu que a abundância de informação cria pobreza de atenção. A ideia virou base do que se chama economia da atenção: num mundo saturado de conteúdo, o que é disputado é o tempo e o foco das pessoas.',
    question: 'Quem lucra com o seu tempo de tela?',
    whyInteresting:
      'O conceito explica modelos de negócio de plataformas, a lógica de rolagem infinita e notificações, e coloca questões éticas para quem trabalha com comunicação.',
    whatToInvestigate: ['O texto de Herbert Simon e o contexto em que foi escrito.', 'Críticas ao design persuasivo de plataformas.', 'Movimentos por tecnologia mais humana.'],
    connections: ['Neurociência: atenção seletiva', 'Tecnologia: design persuasivo', 'Política e sociedade: regulação'],
    applications: ['Medir atenção de qualidade, não só alcance.', 'Criar comunicação que respeite o tempo do público.', 'Discutir ética em táticas de engajamento.'],
    observationIdeas: ['Veja o relatório de tempo de tela do seu celular. Algo surpreende?', 'Observe quantas vezes alguém ao seu lado desbloqueia o celular em dez minutos.'],
  },
  {
    key: 'ancoragem',
    title: 'O primeiro número que você vê',
    category: 'Economia',
    context:
      'Amos Tversky e Daniel Kahneman descreveram em 1974 o efeito de ancoragem: estimativas ficam influenciadas por um número apresentado antes, mesmo quando ele é irrelevante. É uma das heurísticas estudadas pela economia comportamental.',
    question: 'Um produto é caro ou só parece caro perto de outro?',
    whyInteresting:
      'A ancoragem está em preços "de" e "por", em tabelas de planos com uma opção mais cara para comparação e em negociações. Conhecer o efeito é útil para criar e para se proteger.',
    whatToInvestigate: ['O artigo "Judgment under Uncertainty" (1974).', 'O "efeito chamariz" em tabelas de preço.', 'Diferença entre persuasão e manipulação no uso de vieses.'],
    connections: ['Psicologia: heurísticas', 'Consumo: percepção de preço', 'Marketing: precificação'],
    applications: ['Organizar tabelas de preço de forma clara e honesta.', 'Analisar promoções com olhar crítico.', 'Planejar a ordem de apresentação de propostas.'],
    observationIdeas: ['Em uma loja, procure um produto caro colocado ao lado de outros mais baratos. Por que ele está ali?', 'Observe cardápios: qual é o prato mais caro e onde ele aparece?'],
  },
  {
    key: 'bolhas-de-filtro',
    title: 'Bolhas de filtro',
    category: 'Política e sociedade',
    context:
      'Em 2011, Eli Pariser chamou de "bolha de filtro" o efeito de algoritmos de personalização que mostram mais do que já concordamos e menos do que nos desafia. Pesquisas posteriores discutem o tamanho real desse efeito, que pode ser menor do que se imaginava.',
    question: 'Quando foi a última vez que você leu algo de quem pensa muito diferente?',
    whyInteresting:
      'O tema está no centro de debates sobre polarização, desinformação e responsabilidade das plataformas. Também é um bom exercício de ler pesquisas que contradizem uma ideia popular.',
    whatToInvestigate: ['O livro de Eli Pariser e o conceito original.', 'Estudos que questionam a força das bolhas.', 'A diferença entre bolha algorítmica e escolha pessoal (câmara de eco).'],
    connections: ['Filosofia: mito da caverna', 'Inteligência artificial: recomendação', 'Comunicação: segmentação'],
    applications: ['Pensar campanhas que alcancem fora do público habitual.', 'Discutir ética da segmentação extrema.', 'Ampliar repertório seguindo fontes diversas.'],
    observationIdeas: ['Compare o feed de vídeos do seu celular com o de outra pessoa.', 'Busque o mesmo assunto em dois sites com linhas editoriais diferentes.'],
  },
  {
    key: 'esfera-publica',
    title: 'Onde a sociedade conversa',
    category: 'Política e sociedade',
    context:
      'O filósofo Jürgen Habermas descreveu a esfera pública como o espaço em que cidadãos discutem assuntos comuns. Ele analisou cafés, salões e jornais dos séculos XVII e XVIII na Europa como lugares onde esse debate se formou.',
    question: 'Onde acontecem hoje as conversas que definem os rumos da sua cidade?',
    whyInteresting:
      'A pergunta sobre onde e como a sociedade debate ficou urgente com redes sociais e plataformas privadas. Marcas também participam dessa esfera quando se posicionam em temas públicos.',
    whatToInvestigate: ['O livro "Mudança Estrutural da Esfera Pública" (1962).', 'Críticas feministas e de outros autores ao conceito.', 'Praças, bibliotecas e outros espaços públicos de debate hoje.'],
    connections: ['Arquitetura: espaço público', 'Comunicação: mídia e democracia', 'Sociologia: participação'],
    applications: ['Avaliar quando uma marca deve, ou não, se posicionar.', 'Criar ações que ocupem o espaço público com respeito.', 'Pensar comunicação comunitária e local.'],
    observationIdeas: ['Passe um tempo em uma praça ou biblioteca e observe quem conversa com quem.', 'Repare em cartazes de assuntos públicos em murais do seu bairro.'],
  },
  {
    key: 'readymade',
    title: 'Um urinol no museu',
    category: 'Arte',
    context:
      'Em 1917, Marcel Duchamp inscreveu em uma exposição um urinol de porcelana assinado "R. Mutt", com o título "A Fonte". O readymade, objeto comum escolhido e apresentado como arte, questionou o que define uma obra.',
    question: 'O que transforma um objeto comum em algo digno de atenção?',
    whyInteresting:
      'Duchamp mostrou que contexto e intenção mudam o significado de um objeto. A publicidade faz algo parecido o tempo todo: tira produtos comuns do cotidiano e os apresenta sob nova luz.',
    whatToInvestigate: ['A história da "Fonte" e as discussões sobre sua autoria.', 'O dadaísmo e seu contexto.', 'A influência dos readymades na arte conceitual.'],
    connections: ['Publicidade: ressignificação de produto', 'Fotografia: enquadramento', 'Filosofia: o que é arte'],
    applications: ['Criar peças que apresentam o produto fora de contexto.', 'Usar o enquadramento como gesto criativo.', 'Explorar objetos cotidianos em direção de arte.'],
    observationIdeas: ['Fotografe um objeto banal como se fosse peça de museu.', 'Observe como lojas expõem produtos simples em vitrines.'],
  },
  {
    key: 'antropofagia',
    title: 'Antropofagia cultural',
    category: 'Arte',
    context:
      'Em 1928, Oswald de Andrade publicou o "Manifesto Antropófago", que propunha "devorar" influências estrangeiras para produzir algo próprio e brasileiro. O mesmo ano viu o "Abaporu", de Tarsila do Amaral, se tornar símbolo do movimento.',
    question: 'O que você "devora" de outras culturas e o que devolve transformado?',
    whyInteresting:
      'A antropofagia é uma das ideias mais originais da cultura brasileira e continua influenciando música (como a Tropicália), moda e publicidade. É uma forma de pensar referência sem cópia.',
    whatToInvestigate: ['O texto do Manifesto Antropófago.', 'A Semana de Arte Moderna de 1922 e o contexto do modernismo.', 'A Tropicália como herdeira da antropofagia.'],
    connections: ['Cultura: hibridismo', 'Música: Tropicália', 'Criatividade: referência e originalidade'],
    applications: ['Transformar referências internacionais em linguagem local.', 'Construir identidades visuais com raízes brasileiras.', 'Discutir originalidade em processos criativos.'],
    observationIdeas: ['Procure na sua cidade um exemplo de mistura de referências estrangeiras e locais.', 'Observe uma marca brasileira que usa estética importada. Como ela adapta?'],
  },
  {
    key: 'momento-decisivo',
    title: 'O momento decisivo',
    category: 'Fotografia',
    context:
      'Henri Cartier-Bresson associou sua fotografia à ideia de "momento decisivo": o instante em que forma e significado se alinham numa fração de segundo. O título da edição em inglês de seu livro de 1952 tornou a expressão famosa.',
    question: 'Qual foi o instante do seu dia que mereceria ter sido fotografado?',
    whyInteresting:
      'A ideia exige paciência, observação e antecipação. Serve para fotografia, mas também para pensar o timing de uma campanha ou de uma peça que acerta o momento cultural.',
    whatToInvestigate: ['Fotografias icônicas de Cartier-Bresson e a geometria nelas.', 'A fotografia de rua como prática.', 'Contrapontos: fotógrafos que trabalham com encenação.'],
    connections: ['Cinema: timing', 'Publicidade: oportunidade cultural', 'Criatividade: atenção'],
    applications: ['Planejar ações oportunas que conversem com o momento.', 'Treinar o olhar para composições espontâneas.', 'Dirigir sessões de foto buscando gestos naturais.'],
    observationIdeas: ['Escolha um cenário interessante e espere alguém passar por ele para fotografar.', 'Observe gestos de pessoas esperando o ônibus.'],
  },
  {
    key: 'regra-dos-tercos',
    title: 'Regra dos terços e quando quebrá-la',
    category: 'Fotografia',
    context:
      'A regra dos terços divide a imagem em uma grade de três por três e sugere posicionar elementos importantes nas linhas ou intersecções. É uma das orientações de composição mais ensinadas em fotografia, pintura e design.',
    question: 'O que acontece quando o assunto principal fica exatamente no centro?',
    whyInteresting:
      'Conhecer a regra permite quebrá-la com intenção. Composições centralizadas, simétricas ou com muito espaço vazio comunicam coisas diferentes: estabilidade, tensão, solidão.',
    whatToInvestigate: ['A origem da regra (John Thomas Smith, 1797).', 'Composição simétrica no cinema de Wes Anderson e Stanley Kubrick.', 'O uso de espaço negativo em publicidade.'],
    connections: ['Design: grid', 'Cinema: enquadramento', 'Arte: composição na pintura'],
    applications: ['Escolher enquadramentos que reforcem a mensagem da peça.', 'Usar espaço vazio para destacar o produto.', 'Explicar escolhas de composição ao apresentar um trabalho.'],
    observationIdeas: ['Fotografe o mesmo objeto centralizado e nos terços. Qual comunica mais?', 'Observe pôsteres de filmes: onde está o rosto principal?'],
  },
  {
    key: 'efeito-kuleshov',
    title: 'O efeito Kuleshov',
    category: 'Cinema',
    context:
      'O cineasta soviético Lev Kuleshov, nos anos 1910 e 1920, teria intercalado o mesmo plano de um ator com imagens diferentes (um prato de sopa, um caixão, uma criança). O público teria lido emoções diferentes no mesmo rosto, conforme o plano vizinho.',
    question: 'Quanto do significado de uma imagem está na imagem ao lado dela?',
    whyInteresting:
      'O efeito mostra que a montagem cria sentido. Vale para vídeo, mas também para carrosséis, vitrines e páginas: a sequência e a vizinhança mudam a leitura.',
    whatToInvestigate: ['O experimento e as discussões sobre como ele foi feito.', 'A teoria da montagem de Eisenstein.', 'Estudos recentes que testaram o efeito.'],
    connections: ['Comunicação: contexto', 'Design: sequência e ritmo', 'Psicologia: inferência'],
    applications: ['Planejar a ordem das imagens em um carrossel.', 'Montar vídeos curtos em que o corte conta a história.', 'Pensar a vizinhança de anúncios em mídia.'],
    observationIdeas: ['Monte no celular a mesma foto ao lado de duas imagens diferentes. A leitura muda?', 'Observe como um trailer combina planos para criar emoção.'],
  },
  {
    key: 'plano-sequencia',
    title: 'Sem cortes: o plano-sequência',
    category: 'Cinema',
    context:
      'Plano-sequência é uma cena filmada em uma única tomada contínua, sem cortes. A abertura de "A Marca da Maldade" (1958), de Orson Welles, é um exemplo clássico; filmes como "1917" (2019) foram construídos para parecer um único plano.',
    question: 'O que muda quando o espectador não pode piscar junto com a câmera?',
    whyInteresting:
      'A ausência de cortes cria imersão e tensão e exige planejamento minucioso de movimento, luz e atuação. É um ótimo estudo de direção.',
    whatToInvestigate: ['Exemplos famosos de planos-sequência e como foram feitos.', 'Cortes escondidos em filmes que parecem um único plano.', 'O uso de plano-sequência em vídeos publicitários e clipes.'],
    connections: ['Direção de arte: planejamento de cena', 'Fotografia: movimento', 'Narrativa: tempo real'],
    applications: ['Criar vídeos curtos em uma tomada para redes sociais.', 'Planejar storyboards com coreografia de câmera.', 'Usar o tempo real como conceito criativo.'],
    observationIdeas: ['Grave um minuto contínuo caminhando por um lugar. O que aconteceu sem planejar?', 'Assista a uma cena sem cortes e anote o que se move a cada momento.'],
  },
  {
    key: 'jornada-do-heroi',
    title: 'A jornada do herói',
    category: 'Literatura',
    context:
      'Em "O Herói de Mil Faces" (1949), Joseph Campbell propôs que muitos mitos seguem um padrão: o herói sai do mundo comum, enfrenta provações, se transforma e retorna. O modelo influenciou roteiristas de Hollywood.',
    question: 'Na história da sua marca favorita, quem é o herói: a marca ou o cliente?',
    whyInteresting:
      'O modelo é muito usado em storytelling de marca. Conhecê-lo, e suas críticas, ajuda a construir narrativas e a evitar fórmulas cansadas.',
    whatToInvestigate: ['As etapas do monomito.', 'A versão simplificada de Christopher Vogler para roteiristas.', 'Críticas: universalismo e ausência de outras estruturas narrativas.'],
    connections: ['Cinema: roteiro', 'Branding: storytelling', 'Antropologia: ritos de passagem'],
    applications: ['Estruturar cases e apresentações como narrativa.', 'Posicionar o cliente como protagonista na comunicação.', 'Criar roteiros de vídeo com arco de transformação.'],
    observationIdeas: ['Identifique as etapas da jornada no último filme que viu.', 'Observe um anúncio longo: quem se transforma nele?'],
  },
  {
    key: 'fluxo-de-consciencia',
    title: 'Escrever como se pensa',
    category: 'Literatura',
    context:
      'Fluxo de consciência é uma técnica literária que tenta reproduzir o pensamento como ele acontece, com associações, saltos e repetições. Virginia Woolf, James Joyce e, no Brasil, Clarice Lispector são autores associados a ela.',
    question: 'Como seria escrever, sem editar, tudo o que passa pela sua cabeça em cinco minutos?',
    whyInteresting:
      'A técnica mostra outra forma de narrar, menos linear e mais sensorial. Pode inspirar textos publicitários mais íntimos, roteiros e exercícios de escrita livre para destravar ideias.',
    whatToInvestigate: ['Trechos de "A Hora da Estrela" ou "Água Viva", de Clarice Lispector.', 'O monólogo interior em "Mrs. Dalloway", de Virginia Woolf.', 'A escrita livre como técnica de criatividade.'],
    connections: ['Escrita criativa: escrita livre', 'Psicologia: associação de ideias', 'Cinema: narração subjetiva'],
    applications: ['Escrever um roteiro em primeira pessoa com pensamento solto.', 'Usar escrita livre para gerar ideias antes de editar.', 'Criar manifestos de marca com voz mais íntima.'],
    observationIdeas: ['Escreva por cinco minutos, sem parar, sobre o que vê pela janela.', 'Observe uma conversa e note como os assuntos saltam.'],
  },
]
