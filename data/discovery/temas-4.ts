import type { LibraryTopic } from './types'

/* Natureza, Meio ambiente, Geografia, Astronomia, Inovação, Consumo, Linguagem, Criatividade */

export const temas4: LibraryTopic[] = [
  {
    key: 'biomimetica',
    title: 'Copiar a natureza',
    category: 'Natureza',
    context:
      'Biomimética é a prática de buscar soluções na natureza. Um exemplo clássico é o velcro, inventado pelo engenheiro suíço George de Mestral depois de observar carrapichos presos ao pelo do seu cachorro, nos anos 1940.',
    question: 'Que problema seu a natureza já resolveu?',
    whyInteresting:
      'A natureza testou soluções por milhões de anos. A biomimética inspira design, arquitetura e engenharia, e é um ótimo método criativo: procurar analogias fora da própria área.',
    whatToInvestigate: ['A história do velcro.', 'O trem-bala japonês Shinkansen e o bico do martim-pescador.', 'O trabalho de Janine Benyus e do Biomimicry Institute.'],
    connections: ['Design: forma e função', 'Inovação: analogias', 'Arquitetura: ventilação natural'],
    applications: ['Usar analogias com a natureza em sessões de criação.', 'Criar conceitos visuais a partir de formas naturais.', 'Contar histórias de origem de produtos.'],
    observationIdeas: ['Observe uma folha, uma concha ou uma teia por cinco minutos e desenhe sua estrutura.', 'Procure na rua um objeto que lembre uma forma da natureza.'],
  },
  {
    key: 'padroes-naturais',
    title: 'Espirais, fractais e Fibonacci',
    category: 'Natureza',
    context:
      'Padrões matemáticos aparecem na natureza: espirais em girassóis e pinhas relacionadas à sequência de Fibonacci, ramificações fractais em árvores e rios. Algumas associações populares, como a "proporção áurea" em tudo, são exageradas.',
    question: 'Por que certos padrões se repetem em coisas tão diferentes?',
    whyInteresting:
      'O tema une matemática, biologia e estética, e é um bom exercício de separar padrão real de mito repetido. A proporção áurea, por exemplo, aparece muito em textos de design sem comprovação.',
    whatToInvestigate: ['A filotaxia e as espirais de Fibonacci em plantas.', 'Fractais e o trabalho de Benoit Mandelbrot.', 'Mitos sobre a proporção áurea em arte e logotipos.'],
    connections: ['Design: proporção', 'Ciência: matemática', 'Pensamento crítico: verificar fontes'],
    applications: ['Usar padrões naturais em direção de arte.', 'Questionar justificativas pseudocientíficas em apresentações.', 'Criar texturas e grafismos a partir de fractais.'],
    observationIdeas: ['Conte as espirais de uma pinha ou do miolo de um girassol.', 'Fotografe galhos de árvore contra o céu e observe as ramificações.'],
  },
  {
    key: 'greenwashing',
    title: 'Pintar de verde',
    category: 'Meio ambiente',
    context:
      'Greenwashing é quando empresas exageram ou inventam benefícios ambientais na comunicação: embalagens verdes, folhas no logotipo, termos vagos como "eco" ou "natural" sem evidências. Órgãos de autorregulação e leis vêm tratando do tema em vários países, inclusive no Brasil.',
    question: 'Como saber se uma promessa ambiental é verdadeira?',
    whyInteresting:
      'O tema está diretamente ligado à ética da publicidade. Comunicar sustentabilidade exige provas e precisão, e o público está cada vez mais atento.',
    whatToInvestigate: ['As regras do CONAR sobre apelos de sustentabilidade.', 'Os "sete pecados do greenwashing" (TerraChoice).', 'Selos e certificações e o que cada um garante.'],
    connections: ['Publicidade: ética', 'Consumo: consumo consciente', 'Branding: credibilidade'],
    applications: ['Revisar afirmações ambientais com evidências.', 'Criar comunicação de sustentabilidade específica e verificável.', 'Analisar campanhas com olhar crítico.'],
    observationIdeas: ['No supermercado, procure três produtos com apelo "natural" e veja o que o rótulo comprova.', 'Observe a cor verde em embalagens. Ela sempre indica algo ambiental?'],
  },
  {
    key: 'economia-circular',
    title: 'Do lixo ao recurso',
    category: 'Meio ambiente',
    context:
      'A economia circular propõe substituir o modelo "extrair, produzir, descartar" por ciclos em que materiais são mantidos em uso pelo maior tempo possível, por meio de reparo, reuso, remanufatura e reciclagem.',
    question: 'O que acontece com a embalagem do produto que você usou hoje?',
    whyInteresting:
      'A ideia muda design de produto, embalagem, logística e modelos de negócio, como aluguel e recompra. Abre espaço para comunicação que valoriza durabilidade e cuidado.',
    whatToInvestigate: ['Os princípios da Fundação Ellen MacArthur.', 'A Política Nacional de Resíduos Sólidos e a logística reversa no Brasil.', 'Marcas com programas de recompra ou reparo.'],
    connections: ['Tecnologia: obsolescência programada', 'Design: design para desmontagem', 'Consumo: segunda mão'],
    applications: ['Comunicar programas de devolução e reparo.', 'Propor embalagens reutilizáveis em projetos.', 'Criar campanhas sobre o ciclo de vida do produto.'],
    observationIdeas: ['Acompanhe por uma semana o que vai para o lixo na sua casa.', 'Visite um brechó ou loja de conserto e observe o que circula.'],
  },
  {
    key: 'mapas-mentem',
    title: 'Todo mapa distorce',
    category: 'Geografia',
    context:
      'Representar uma esfera numa superfície plana sempre distorce algo. A projeção de Mercator, de 1569, preserva ângulos, útil para navegação, mas aumenta muito as áreas perto dos polos: a Groenlândia parece do tamanho da África, que é cerca de catorze vezes maior.',
    question: 'Que imagem do mundo você carrega por causa de um mapa?',
    whyInteresting:
      'Mapas são escolhas: o que fica no centro, em cima, maior. O tema é uma ótima porta para pensar como toda representação, inclusive gráficos e infográficos, carrega um ponto de vista.',
    whatToInvestigate: ['Diferentes projeções: Mercator, Gall-Peters, Robinson.', 'O mapa "América Invertida", de Joaquín Torres García.', 'Como gráficos podem distorcer dados.'],
    connections: ['Design: visualização de dados', 'Política e sociedade: centro e periferia', 'Comunicação: enquadramento'],
    applications: ['Criar infográficos honestos.', 'Usar inversões de perspectiva como conceito criativo.', 'Questionar a escala de dados em apresentações.'],
    observationIdeas: ['Compare em um site de tamanhos reais a área do Brasil e da Europa.', 'Observe o mapa do metrô ou ônibus da sua cidade. O que ele simplifica?'],
  },
  {
    key: 'cidade-15-minutos',
    title: 'A cidade de 15 minutos',
    category: 'Geografia',
    context:
      'O urbanista Carlos Moreno propôs a ideia de cidades em que moradia, trabalho, comércio, saúde, escola e lazer estejam a até 15 minutos a pé ou de bicicleta. A proposta ganhou espaço em planos urbanos de Paris e outras cidades e também gerou controvérsias.',
    question: 'O que você consegue fazer em 15 minutos a pé de onde mora?',
    whyInteresting:
      'O conceito liga geografia urbana, mobilidade, comércio local e qualidade de vida. Para a comunicação, fala de bairro, proximidade e comunidade.',
    whatToInvestigate: ['A proposta de Carlos Moreno e sua aplicação em Paris.', 'Desigualdades de acesso entre bairros de uma mesma cidade.', 'Críticas e desinformação em torno do conceito.'],
    connections: ['Arquitetura: espaço público', 'Meio ambiente: mobilidade', 'Marketing: comunicação local'],
    applications: ['Criar campanhas hiperlocais para comércio de bairro.', 'Mapear serviços próximos ao público de um projeto.', 'Pensar a vizinhança como tema de marca.'],
    observationIdeas: ['Caminhe 15 minutos a partir de casa e anote os serviços que encontrar.', 'Compare o seu bairro com outro da cidade.'],
  },
  {
    key: 'pale-blue-dot',
    title: 'O pálido ponto azul',
    category: 'Astronomia',
    context:
      'Em 1990, a sonda Voyager 1, a cerca de 6 bilhões de quilômetros, fotografou a Terra a pedido de Carl Sagan. Na imagem, o planeta aparece como um pontinho de luz. Sagan escreveu depois um texto famoso sobre a fragilidade e a pequenez do nosso mundo.',
    question: 'O que muda quando você olha a sua vida de muito longe?',
    whyInteresting:
      'A imagem mostra o poder de uma mudança de escala para provocar reflexão. Mudar o ponto de vista é também uma técnica criativa: aproximar muito ou afastar muito.',
    whatToInvestigate: ['A história da foto e o texto de Carl Sagan.', 'O "efeito visão geral" relatado por astronautas.', 'Outras imagens que mudaram percepções, como "Nascer da Terra" (1968).'],
    connections: ['Filosofia: perspectiva', 'Fotografia: escala', 'Comunicação: imagens icônicas'],
    applications: ['Usar mudança de escala como conceito visual.', 'Criar narrativas que conectem o pequeno ao enorme.', 'Explorar imagens científicas em direção de arte.'],
    observationIdeas: ['Fotografe o mesmo assunto muito de perto e muito de longe.', 'Observe o céu à noite e tente identificar um planeta.'],
  },
  {
    key: 'ceu-e-calendario',
    title: 'O céu que organiza o tempo',
    category: 'Astronomia',
    context:
      'Calendários de muitas culturas nasceram da observação do céu: ciclos da Lua, posição do Sol, aparecimento de estrelas. Solstícios e equinócios marcam festas em várias tradições, e povos indígenas brasileiros têm suas próprias constelações e calendários.',
    question: 'Que eventos do céu ainda organizam a sua vida sem você perceber?',
    whyInteresting:
      'O tema conecta ciência, cultura e história. Mostra que datas comemorativas, estações e até o fim de semana têm origens que vale conhecer.',
    whatToInvestigate: ['Por que existem estações do ano.', 'Constelações indígenas brasileiras, como a Ema e o Homem Velho.', 'A origem dos dias da semana e dos meses.'],
    connections: ['História: tempo padronizado', 'Cultura: festas sazonais', 'Antropologia: cosmologias'],
    applications: ['Criar calendários editoriais inspirados em ciclos naturais.', 'Explorar referências astronômicas em identidades visuais.', 'Construir campanhas sazonais com mais significado.'],
    observationIdeas: ['Observe a Lua por uma semana e desenhe sua forma a cada noite.', 'Repare em que horário o sol se põe ao longo de um mês.'],
  },
  {
    key: 'dilema-do-inovador',
    title: 'O dilema do inovador',
    category: 'Inovação',
    context:
      'Em 1997, Clayton Christensen descreveu como empresas bem-sucedidas podem perder espaço para inovações que, no início, parecem piores e servem mercados pequenos. Ele chamou isso de inovação disruptiva.',
    question: 'O que hoje parece "pior" mas pode tomar o lugar do que existe?',
    whyInteresting:
      'O conceito virou jargão e é muito usado de forma imprecisa. Entender o original ajuda a ler o mercado e a criticar o uso exagerado da palavra "disruptivo".',
    whatToInvestigate: ['O livro "O Dilema da Inovação" e o caso dos discos rígidos.', 'A diferença entre inovação incremental, sustentadora e disruptiva.', 'Críticas ao conceito, como as de Jill Lepore.'],
    connections: ['Tecnologia: plataformas', 'Marketing: novos públicos', 'Economia: competição'],
    applications: ['Analisar o posicionamento de startups com mais precisão.', 'Evitar o uso vazio de "disruptivo" em textos.', 'Identificar públicos ignorados pelos líderes de mercado.'],
    observationIdeas: ['Pense em uma tecnologia que você usava e que foi substituída por outra "mais simples".', 'Observe um serviço novo que atende quem antes não era cliente.'],
  },
  {
    key: 'possivel-adjacente',
    title: 'O possível adjacente',
    category: 'Inovação',
    context:
      'O biólogo Stuart Kauffman propôs o conceito de "possível adjacente": a cada momento, só algumas novidades são possíveis, as que estão a um passo do que já existe. Steven Johnson usou a ideia para explicar por que invenções parecidas surgem ao mesmo tempo em lugares diferentes.',
    question: 'Que ideia sua só se tornou possível por causa de algo que surgiu recentemente?',
    whyInteresting:
      'O conceito desmonta o mito do gênio isolado: ideias novas são combinações do que está disponível. Isso valoriza repertório, conexões e ambientes de troca.',
    whatToInvestigate: ['O livro "De Onde Vêm as Boas Ideias", de Steven Johnson.', 'Invenções simultâneas, como o cálculo (Newton e Leibniz).', 'Como redes e cafés favoreceram trocas de ideias na história.'],
    connections: ['Criatividade: combinação', 'História: imprensa', 'Ciência: serendipidade'],
    applications: ['Organizar repertório para facilitar combinações.', 'Criar sessões de ideias com pessoas de áreas diferentes.', 'Mapear tecnologias novas que abrem formatos de comunicação.'],
    observationIdeas: ['Liste três coisas que só passaram a existir depois do celular com câmera.', 'Observe uma conversa entre pessoas de áreas diferentes e anote uma ideia que surgiu.'],
  },
  {
    key: 'consumo-conspicuo',
    title: 'Consumir para ser visto',
    category: 'Consumo',
    context:
      'Em 1899, o economista Thorstein Veblen descreveu o "consumo conspícuo": gastar de forma visível para exibir status. Ele observou que alguns bens se tornam mais desejados justamente porque são caros, os chamados bens de Veblen.',
    question: 'O que você compra também para que os outros vejam?',
    whyInteresting:
      'Logotipos grandes, edições limitadas e filas de lançamento são expressões contemporâneas da ideia. Há também o movimento oposto: o luxo discreto, que se exibe sem marca visível.',
    whatToInvestigate: ['O livro "A Teoria da Classe Ociosa".', 'O conceito de "luxo silencioso".', 'Como redes sociais ampliaram a exibição do consumo.'],
    connections: ['Sociologia: distinção', 'Branding: marcas de luxo', 'Economia: preço e desejo'],
    applications: ['Entender o papel simbólico de produtos premium.', 'Desenhar comunicação de luxo discreto.', 'Analisar criticamente o consumo de status.'],
    observationIdeas: ['Conte quantos logotipos visíveis você vê em um vagão ou ônibus.', 'Observe um produto em que a marca aparece pequena ou escondida.'],
  },
  {
    key: 'efeito-diderot',
    title: 'O efeito Diderot',
    category: 'Consumo',
    context:
      'O filósofo Denis Diderot ganhou um roupão luxuoso e, a partir dele, achou seus outros objetos pobres demais. Foi trocando tudo para combinar com o roupão. O antropólogo Grant McCracken chamou de efeito Diderot essa espiral de consumo.',
    question: 'Que compra sua puxou outras compras?',
    whyInteresting:
      'O efeito ajuda a entender ecossistemas de produtos, coleções e acessórios, e também a pensar consumo de forma mais consciente.',
    whatToInvestigate: ['O ensaio de Diderot sobre o roupão velho.', 'O trabalho de Grant McCracken sobre consumo e cultura.', 'Estratégias de ecossistema de produtos.'],
    connections: ['Comportamento humano: coerência', 'Marketing: venda cruzada', 'Meio ambiente: consumo consciente'],
    applications: ['Pensar a experiência completa em torno de um produto.', 'Criar campanhas que valorizem o que a pessoa já tem.', 'Analisar coleções e linhas de produto.'],
    observationIdeas: ['Escolha um objeto novo da sua casa e veja se ele "pediu" outras mudanças.', 'Observe vitrines que montam ambientes completos.'],
  },
  {
    key: 'sapir-whorf',
    title: 'A língua molda o pensamento?',
    category: 'Linguagem',
    context:
      'A hipótese de Sapir-Whorf sugere que a língua que falamos influencia como percebemos o mundo. A versão forte, de que a língua determina o pensamento, é hoje rejeitada; versões fracas têm apoio em estudos sobre cores, orientação espacial e tempo.',
    question: 'Que coisa você só consegue perceber porque tem uma palavra para ela?',
    whyInteresting:
      'O tema interessa a quem trabalha com nomes, slogans e tradução. Dar nome a algo pode torná-lo visível, e criar vocabulário é parte do trabalho de marca.',
    whatToInvestigate: ['Estudos sobre línguas com termos absolutos de direção (norte, sul) em vez de esquerda e direita.', 'Pesquisas sobre nomes de cores e percepção.', 'O debate entre relativismo e universalismo linguístico.'],
    connections: ['Cultura: palavras intraduzíveis', 'Branding: naming', 'Antropologia: cosmovisões'],
    applications: ['Criar nomes que tornem visível uma necessidade.', 'Cuidar da adaptação de campanhas entre línguas.', 'Construir vocabulário próprio de marca.'],
    observationIdeas: ['Anote palavras novas que você aprendeu e passou a usar para perceber algo.', 'Observe como pessoas de outra região do Brasil nomeiam a mesma coisa.'],
  },
  {
    key: 'palavras-intraduziveis',
    title: 'Saudade e outras palavras sem tradução',
    category: 'Linguagem',
    context:
      '"Saudade" é frequentemente citada como palavra sem tradução exata. Outras línguas também têm termos difíceis de traduzir, como o japonês "komorebi" (luz do sol filtrada pelas folhas) e o dinamarquês "hygge" (aconchego).',
    question: 'Que sentimento seu ainda não tem nome?',
    whyInteresting:
      'Palavras intraduzíveis mostram como culturas recortam a experiência de formas diferentes. "Hygge" virou até tendência de consumo, o que mostra como um conceito pode virar mercado.',
    whatToInvestigate: ['A origem da palavra saudade.', 'Como "hygge" se tornou tendência internacional.', 'Livros e projetos que colecionam palavras intraduzíveis.'],
    connections: ['Cultura: identidade nacional', 'Marketing: conceitos de tendência', 'Literatura: poesia'],
    applications: ['Criar conceitos de campanha a partir de palavras com carga cultural.', 'Inventar palavras para sentimentos do público.', 'Pensar naming com raízes culturais.'],
    observationIdeas: ['Fotografe uma cena de "komorebi" (luz entre folhas).', 'Pergunte a alguém de outra cultura qual palavra da língua dele é difícil de traduzir.'],
  },
  {
    key: 'pensamento-divergente',
    title: 'Quantos usos tem um tijolo?',
    category: 'Criatividade',
    context:
      'O psicólogo J. P. Guilford distinguiu, nos anos 1950, pensamento convergente (buscar a única resposta certa) e divergente (gerar muitas respostas possíveis). Um teste clássico de divergência pede usos alternativos para um objeto comum, como um tijolo.',
    question: 'Quantas utilidades você consegue imaginar para uma caneta em dois minutos?',
    whyInteresting:
      'Processos criativos alternam as duas formas de pensar: abrir possibilidades e depois escolher. Saber em qual fase se está evita matar ideias cedo demais.',
    whatToInvestigate: ['O teste de usos alternativos de Guilford.', 'Fluência, flexibilidade, originalidade e elaboração como medidas.', 'O modelo de duplo diamante (divergir e convergir).'],
    connections: ['Design: duplo diamante', 'Psicologia: criatividade', 'Resolução de problemas: brainstorming'],
    applications: ['Separar momentos de gerar e de avaliar ideias em reuniões.', 'Treinar fluência com exercícios diários.', 'Apresentar várias rotas antes de recomendar uma.'],
    observationIdeas: ['Escolha um objeto e liste dez usos diferentes do original.', 'Observe em uma reunião quando as ideias são julgadas cedo demais.'],
  },
  {
    key: 'restricoes-criativas',
    title: 'Criar com limites',
    category: 'Criatividade',
    context:
      'O grupo francês Oulipo, fundado em 1960, criava literatura a partir de regras rígidas. Georges Perec escreveu "La Disparition" (1969), um romance inteiro sem a letra "e". Para eles, a restrição estimula a invenção.',
    question: 'Que limite poderia deixar seu próximo trabalho mais interessante?',
    whyInteresting:
      'Briefings são feitos de restrições: prazo, verba, formato. Encarar limites como ponto de partida, e não só como obstáculo, é uma habilidade criativa valiosa.',
    whatToInvestigate: ['O Oulipo e suas regras (lipograma, S+7).', 'O Dogma 95 no cinema.', 'Exemplos de campanhas feitas com recursos mínimos.'],
    connections: ['Literatura: experimentação', 'Cinema: Dogma 95', 'Publicidade: briefing'],
    applications: ['Criar exercícios com restrições para destravar ideias.', 'Transformar limitações de verba em conceito.', 'Definir regras de linguagem para uma marca.'],
    observationIdeas: ['Escreva um parágrafo sobre seu dia sem usar a letra "a".', 'Fotografe dez imagens usando só uma cor como tema.'],
  },
]
