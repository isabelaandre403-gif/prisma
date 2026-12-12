# PRISMA
## Observe. Investigue. Crie. Evolua.

### Documento de arquitetura, requisitos e desenvolvimento

Você será responsável por desenvolver o PRISMA, um aplicativo pessoal de aprendizagem, organização acadêmica, investigação criativa e desenvolvimento profissional.

O objetivo não é criar apenas uma agenda ou um organizador de tarefas. O PRISMA deve funcionar como um ambiente pessoal de desenvolvimento intelectual e criativo, ajudando a transformar curiosidade em conhecimento, conhecimento em prática e prática em projetos que possam compor um portfólio profissional.

O aplicativo deve acompanhar a evolução da usuária ao longo do tempo, registrando estudos, descobertas, referências, exercícios, observações visuais, projetos e competências desenvolvidas.

---

# 1. IDENTIDADE DO PRODUTO

**Nome:** PRISMA  
**Conceito:** Ambiente pessoal de aprendizado e criação.  
**Frase:** Observe. Investigue. Crie. Evolua.

### Objetivos principais

- Organizar a vida acadêmica e os estudos.
- Desenvolver repertório cultural, visual e intelectual.
- Estimular curiosidade e pensamento crítico.
- Exercitar criatividade e pensamento estratégico.
- Desenvolver habilidades em publicidade e propaganda, marketing, branding, planejamento e direção criativa.
- Registrar referências, observações e ideias.
- Transformar exercícios e experiências em projetos de portfólio.
- Construir e atualizar um currículo profissional com base nas informações registradas.
- Acompanhar a evolução pessoal e profissional.

### Público e utilização

O aplicativo será utilizado individualmente, como ferramenta pessoal.

Não haverá necessidade de múltiplos usuários, login, perfis públicos ou funcionalidades sociais.

---

# 2. PLATAFORMA E REQUISITOS TÉCNICOS

### Plataforma

Desenvolver primeiro para Android, utilizando uma aplicação web instalável (PWA).

A experiência deve ser pensada prioritariamente para celular, com interface responsiva e adaptação para computadores.

A usuária utilizará o Claude Code no computador para desenvolver o projeto e o celular Android para acompanhar, testar e utilizar o aplicativo.

### Tecnologias sugeridas

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React
- IndexedDB
- Dexie.js
- Zod
- React Hook Form
- Vite PWA Plugin
- Vitest
- Playwright

Escolha bibliotecas adicionais somente quando forem realmente necessárias.

### Armazenamento

O PRISMA deve funcionar com arquitetura local-first.

Isso significa:

- Todos os dados pessoais devem permanecer no dispositivo.
- Não deve existir sistema de login.
- Não deve existir backend próprio.
- Não deve existir banco de dados em nuvem.
- Não deve existir sincronização automática com servidores externos.
- Fotos, áudios, textos, projetos e documentos devem ser armazenados localmente.

Utilize IndexedDB com Dexie.js para persistência dos dados.

Arquivos de mídia devem ser armazenados como Blobs, com metadados organizados no banco local.

O aplicativo deve funcionar offline após sua instalação e carregamento inicial.

A hospedagem dos arquivos estáticos da aplicação, caso necessária para instalação da PWA, não deve transmitir os dados pessoais da usuária para o servidor.

### Backup e restauração

Criar um sistema de backup completo, permitindo:

- Exportar todos os registros.
- Exportar imagens e áudios.
- Exportar projetos e referências.
- Exportar configurações.
- Gerar um arquivo ZIP contendo os dados e arquivos de mídia.
- Restaurar um backup anteriormente criado.
- Validar a integridade dos arquivos antes da restauração.
- Solicitar confirmação antes de substituir ou importar dados.

Também deve existir uma opção para excluir todos os dados, com confirmação explícita.

### Armazenamento e segurança

- Solicitar armazenamento persistente quando o navegador oferecer esse recurso.
- Informar quando o espaço disponível estiver ficando baixo.
- Evitar perda silenciosa de registros.
- Implementar versionamento do banco de dados.
- Implementar migrações para futuras atualizações.
- Tratar erros de gravação e leitura.
- Não apagar dados automaticamente.

---

# 3. IDENTIDADE VISUAL E EXPERIÊNCIA

### Direção visual

O PRISMA deve apresentar uma estética tecnológica, moderna, minimalista e editorial.

A interface precisa transmitir a sensação de um laboratório pessoal de conhecimento e criação.

Evitar aparência de agenda corporativa, aplicativo escolar infantil ou dashboard administrativo genérico.

### Tema

- Modo escuro como padrão.
- Opção de alternar para modo claro.
- Preferência de tema salva localmente.

### Diretrizes de interface

- Interface limpa e organizada.
- Hierarquia visual bem definida.
- Tipografia moderna e legível.
- Cards com informações relevantes.
- Ícones simples e consistentes.
- Animações discretas.
- Navegação intuitiva.
- Boa utilização do espaço da tela.
- Botões acessíveis para utilização com uma mão.
- Formulários simples e agradáveis.
- Estados vazios que orientem a usuária.
- Feedback visual para ações importantes.

A experiência mobile deve ser prioridade.

---

# 4. ESTRUTURA DE NAVEGAÇÃO

O aplicativo deverá possuir as seguintes áreas principais:

1. Início
2. Academia
3. Discovery
4. Laboratório Criativo
5. Diário Visual
6. Repertório
7. Portfólio Vivo
8. Carreira
9. Evolução
10. Configurações

A navegação pode utilizar uma barra inferior no celular e uma estrutura lateral ou adaptada no desktop.

Evite colocar todas as funcionalidades na tela inicial. Cada módulo deve possuir sua própria organização.

---

# 5. MÓDULO: INÍCIO

O Início será o painel principal do PRISMA.

Deve apresentar uma visão resumida da atividade da usuária.

### Elementos

- Saudação e data.
- Tema da semana.
- Prioridades atuais.
- Próximas atividades acadêmicas.
- Projetos em andamento.
- Exercícios criativos recentes.
- Últimos registros do Diário Visual.
- Referências adicionadas recentemente.
- Tempo de estudo registrado na semana.
- Atalhos para criar novos registros.

### Personalização

A tela deve priorizar informações úteis, sem excesso de indicadores.

Não utilizar gamificação punitiva, cobranças ou sequências obrigatórias de uso.

O aplicativo deve incentivar a continuidade, não gerar pressão.

---

# 6. MÓDULO: ACADEMIA

Área destinada à organização acadêmica e ao planejamento dos estudos.

Deve permitir acompanhar a formação atual, possibilidades de ingresso em outras instituições e atividades de aprendizagem.

### Formação acadêmica

Permitir cadastrar:

- Instituição.
- Curso.
- Modalidade.
- Período.
- Situação acadêmica.
- Data de início.
- Previsão de conclusão.
- Observações.

Deve ser possível cadastrar mais de uma formação ou instituição.

### Organização de estudos

- Matérias e disciplinas.
- Conteúdos.
- Tarefas.
- Prazos.
- Provas.
- Trabalhos.
- Leituras.
- Materiais de estudo.
- Sessões de estudo.
- Tempo dedicado a cada atividade.

### Planejamento

Criar uma área para organizar:

- Objetivos de aprendizagem.
- Plano semanal.
- Plano mensal.
- Horários disponíveis.
- Conteúdos prioritários.
- Progresso dos estudos.

### Preparação para processos seletivos

Permitir organizar estudos para vestibulares, ENEM e outros processos seletivos.

Cada processo poderá conter:

- Instituição.
- Curso pretendido.
- Data da prova.
- Conteúdos exigidos.
- Plano de preparação.
- Simulados.
- Resultados.
- Observações.

O sistema não deve depender de informações externas para funcionar.

---

# 7. MÓDULO: DISCOVERY

Este módulo será um dos elementos centrais do PRISMA.

Sua função é estimular a curiosidade, ampliar o repertório e apresentar assuntos que a usuária talvez não procurasse espontaneamente.

## Tema da Semana

Toda semana, o aplicativo deverá apresentar um tema selecionado de uma biblioteca interna.

A seleção deve funcionar offline.

### Categorias da biblioteca

A biblioteca inicial deverá conter temas de diferentes áreas:

- Psicologia.
- Sociologia.
- Filosofia.
- História.
- Antropologia.
- Ciência.
- Tecnologia.
- Inteligência artificial.
- Comportamento humano.
- Neurociência.
- Economia.
- Política e sociedade.
- Arte.
- Fotografia.
- Cinema.
- Literatura.
- Arquitetura.
- Design.
- Publicidade.
- Comunicação.
- Marketing.
- Branding.
- Cultura.
- Música.
- Natureza.
- Meio ambiente.
- Geografia.
- Astronomia.
- Inovação.
- Consumo.
- Linguagem.
- Criatividade.

A biblioteca inicial deve conter uma quantidade relevante de temas, evitando que o recurso se torne repetitivo rapidamente.

### Estrutura de cada tema

Cada tema deverá apresentar:

1. Título.
2. Categoria.
3. Pequena contextualização.
4. Pergunta provocativa.
5. Por que esse assunto é interessante?
6. O que investigar?
7. Relações com outras áreas.
8. Possíveis aplicações em publicidade, comunicação ou criação.
9. Sugestões de observação.
10. Espaço para anotações pessoais.

### Interação

A usuária poderá:

- Iniciar uma investigação.
- Salvar um tema.
- Marcar como concluído.
- Registrar descobertas.
- Adicionar referências.
- Relacionar o tema a projetos.
- Criar uma observação no Diário Visual.
- Adicionar um tema próprio.
- Consultar temas anteriores.

### Regras de seleção

- Selecionar um tema novo semanalmente.
- Evitar repetir os temas apresentados recentemente.
- Permitir sortear outro tema.
- Manter histórico.
- Permitir favoritar.
- Permitir filtrar por categoria.
- Permitir pesquisar na biblioteca.

O conteúdo dos temas deve ser previamente armazenado no aplicativo. Não depender de uma API externa para gerar o tema semanal.

---

# 8. MÓDULO: LABORATÓRIO CRIATIVO

O Laboratório Criativo será um ambiente de prática.

O objetivo é desenvolver habilidades por meio de desafios, exercícios e projetos.

Não deve funcionar como uma biblioteca passiva de aulas.

A experiência precisa estimular a execução.

### Categorias de exercícios

- Criatividade.
- Publicidade.
- Branding.
- Planejamento estratégico.
- Direção criativa.
- Direção de arte.
- Fotografia.
- Design.
- Comunicação.
- Comportamento do consumidor.
- Pesquisa.
- Escrita criativa.
- Narrativa.
- Posicionamento de marca.
- Análise de campanhas.
- Resolução de problemas.
- Pensamento crítico.

### Estrutura de cada exercício

Cada exercício deverá conter:

- Nome.
- Categoria.
- Objetivo.
- Contexto.
- Desafio.
- Instruções.
- Materiais necessários, quando houver.
- Tempo estimado.
- Espaço para resposta.
- Campo para anexar imagens.
- Campo para reflexão final.

### Exemplos de desafios

- Criar um posicionamento para uma marca fictícia.
- Analisar a comunicação de uma marca conhecida.
- Criar uma campanha a partir de um problema cotidiano.
- Fotografar um objeto comum de três maneiras diferentes.
- Identificar oportunidades de comunicação em um ambiente público.
- Criar uma identidade visual conceitual.
- Desenvolver uma estratégia para um produto.
- Criar uma narrativa visual sem utilizar palavras.
- Observar o comportamento de consumidores em um ambiente e registrar padrões.
- Transformar um tema do Discovery em uma proposta criativa.

### Evolução dos exercícios

Permitir filtrar por:

- Nível de dificuldade.
- Categoria.
- Tempo estimado.
- Tipo de habilidade.
- Exercícios concluídos.
- Exercícios pendentes.

A usuária poderá transformar um exercício em projeto de portfólio.

---

# 9. MÓDULO: DIÁRIO VISUAL

O Diário Visual será um espaço de observação e registro do cotidiano.

A proposta é desenvolver um olhar mais atento para imagens, ambientes, pessoas, objetos, comportamentos, cores, formas e situações.

Não deve ser apenas uma galeria de fotos.

Cada registro deve permitir uma reflexão sobre aquilo que foi observado.

### Formas de registro

A usuária poderá criar registros utilizando:

- Câmera do celular.
- Galeria de imagens.
- Gravação de áudio.
- Texto escrito.

Deve ser possível combinar diferentes formatos em um único registro.

### Estrutura de um registro

- Título.
- Data.
- Fotografias.
- Áudio.
- Texto.
- Categoria.
- Tags.
- Tema relacionado.
- Referências relacionadas.
- Projeto relacionado.

### Perguntas orientadoras

O aplicativo poderá apresentar perguntas como:

- O que chamou sua atenção?
- Qual detalhe poderia passar despercebido?
- Por que você decidiu registrar isso?
- O que essa imagem comunica?
- Que sensação esse ambiente transmite?
- Quais elementos visuais se destacam?
- Existe alguma relação com publicidade, design ou comportamento?
- Como essa observação poderia se transformar em uma ideia?

As perguntas devem funcionar como estímulos, não como campos obrigatórios.

### Funcionalidades

- Criar registros.
- Editar registros.
- Excluir registros.
- Adicionar múltiplas imagens.
- Gravar e reproduzir áudios.
- Pesquisar registros.
- Filtrar por tags.
- Visualizar em formato de galeria.
- Visualizar em formato de linha do tempo.
- Relacionar registros a temas e projetos.

### Requisitos técnicos

Utilizar APIs disponíveis no navegador para câmera, galeria e gravação de áudio.

A gravação de áudio deverá utilizar MediaRecorder quando suportado.

A aplicação deve tratar permissões negadas e dispositivos incompatíveis sem travar.

As mídias devem ser armazenadas localmente.

A localização geográfica não deve ser obrigatória. Caso seja implementada futuramente, deverá ser opcional e depender de autorização explícita.

---

# 10. MÓDULO: REPERTÓRIO

O Repertório será uma biblioteca pessoal de referências.

O objetivo é organizar materiais que possam contribuir para a formação intelectual e criativa da usuária.

### Categorias

- Campanhas publicitárias.
- Marcas.
- Identidades visuais.
- Fotografias.
- Filmes.
- Séries.
- Livros.
- Artigos.
- Vídeos.
- Obras de arte.
- Design.
- Arquitetura.
- Conceitos.
- Ideias.
- Estudos de caso.
- Outros.

### Cadastro de referências

Cada referência poderá conter:

- Título.
- Categoria.
- Autor ou responsável.
- Marca ou instituição.
- Link externo.
- Imagem.
- Arquivo anexado, quando aplicável.
- Descrição.
- Anotações pessoais.
- O que chamou atenção.
- O que pode ser aprendido.
- Tags.
- Tema relacionado.
- Projeto relacionado.

### Organização

- Pesquisa.
- Filtros.
- Favoritos.
- Coleções personalizadas.
- Tags.
- Histórico de adição.
- Relação com projetos e exercícios.

O sistema deve permitir construir uma biblioteca de repertório ao longo do tempo.

---

# 11. MÓDULO: PORTFÓLIO VIVO

Este módulo deverá transformar os registros, exercícios e projetos em um portfólio profissional organizado.

O portfólio terá dois modos de criação.

## Modo 1 — Assistido

O sistema poderá identificar registros relacionados e sugerir possíveis projetos a partir de:

- Exercícios concluídos.
- Registros do Diário Visual.
- Referências.
- Investigações do Discovery.
- Estudos.
- Projetos já cadastrados.

Exemplo:

A usuária registra observações sobre a comunicação visual de uma marca, realiza um exercício de posicionamento e adiciona referências relacionadas.

O sistema poderá sugerir a organização desses materiais em um estudo ou projeto.

A sugestão nunca deverá ser publicada automaticamente.

A usuária precisa revisar, editar e aprovar qualquer conteúdo.

## Modo 2 — Manual

Permitir criar projetos do zero, sem depender de sugestões automáticas.

### Estrutura de projeto

Cada projeto poderá conter:

1. Nome.
2. Categoria.
3. Tipo de projeto.
4. Contexto.
5. Problema ou oportunidade.
6. Objetivo.
7. Público.
8. Pesquisa.
9. Diagnóstico.
10. Estratégia.
11. Conceito criativo.
12. Direção de arte.
13. Solução desenvolvida.
14. Resultados reais ou esperados.
15. Aprendizados.
16. Imagens.
17. Referências.
18. Anexos.
19. Data.
20. Status.

### Classificação obrigatória

Os projetos deverão ser classificados como:

- Projeto profissional real.
- Projeto acadêmico.
- Projeto autoral.
- Projeto experimental.
- Estudo de caso.
- Exercício criativo.

Essa classificação deverá ficar visível para evitar confusão sobre a natureza de cada trabalho.

### Regras de integridade

O sistema nunca poderá inventar:

- Clientes.
- Marcas atendidas.
- Resultados.
- Métricas.
- Experiências profissionais.
- Participações em projetos.
- Premiações.
- Responsabilidades.

Quando uma informação não existir, deverá permanecer vazia ou ser identificada como hipótese, proposta ou resultado esperado.

### Apresentação

Criar uma área para visualizar os projetos em formato de portfólio.

Permitir:

- Editar projetos.
- Organizar a ordem.
- Definir projetos em destaque.
- Adicionar capa.
- Visualizar detalhes.
- Exportar projetos em PDF.
- Selecionar quais projetos entrarão em uma apresentação.

A exportação deverá acontecer localmente.

---

# 12. MÓDULO: CARREIRA

O módulo Carreira será responsável por organizar as informações profissionais da usuária.

Também deverá permitir gerar diferentes versões de currículo.

### Perfil profissional

Cadastrar:

- Nome.
- Informações de contato.
- Cidade.
- Resumo profissional.
- Objetivos profissionais.
- Áreas de interesse.
- Formação acadêmica.
- Experiências.
- Projetos.
- Competências.
- Ferramentas.
- Idiomas.
- Cursos.
- Certificações.

### Experiências

Cada experiência deverá permitir:

- Empresa ou instituição.
- Cargo.
- Tipo de vínculo.
- Período.
- Atividades realizadas.
- Responsabilidades.
- Resultados comprováveis.
- Competências utilizadas.

### Competências

Organizar habilidades em categorias:

- Estratégia.
- Planejamento.
- Comunicação.
- Criatividade.
- Design.
- Marketing.
- Ferramentas.
- Pesquisa.
- Gestão.
- Idiomas.

Permitir adicionar novas competências.

### Gerador de currículo

O sistema deverá permitir criar versões diferentes de currículo de acordo com o objetivo profissional.

Exemplos:

- Marketing.
- Planejamento estratégico.
- Branding.
- Publicidade e propaganda.
- Projetos criativos.
- Direção de arte.
- Estágio.
- Assistente.

O conteúdo deverá ser adaptado com base nas informações cadastradas.

O sistema poderá sugerir quais experiências e competências são mais relevantes para cada objetivo.

A usuária deverá revisar o conteúdo antes de exportar.

### Exportação

Permitir gerar currículo em PDF.

Criar modelos visuais profissionais, organizados e legíveis.

Não inventar informações para preencher lacunas.

---

# 13. MÓDULO: EVOLUÇÃO

O módulo Evolução deverá apresentar o desenvolvimento da usuária ao longo do tempo.

A intenção é permitir que ela visualize o caminho percorrido.

### Linha do tempo

Registrar eventos como:

- Estudos realizados.
- Temas investigados.
- Exercícios concluídos.
- Projetos criados.
- Referências adicionadas.
- Registros visuais.
- Competências desenvolvidas.
- Metas alcançadas.
- Reflexões pessoais.

### Indicadores

Apresentar dados como:

- Horas de estudo.
- Temas investigados.
- Exercícios realizados.
- Projetos desenvolvidos.
- Referências organizadas.
- Registros no Diário Visual.
- Competências trabalhadas.

### Reflexões

Permitir criar registros periódicos com perguntas como:

- O que aprendi recentemente?
- O que mudou na minha forma de pensar?
- Qual habilidade estou desenvolvendo?
- O que quero investigar?
- Qual projeto quero realizar?
- O que ainda preciso melhorar?

Não utilizar rankings, punições, metas obrigatórias ou sequências que gerem pressão.

A evolução deve ser apresentada de forma positiva e informativa.

---

# 14. MÓDULO: CONFIGURAÇÕES

Deverá permitir:

- Alternar entre tema escuro e claro.
- Consultar informações do aplicativo.
- Consultar espaço utilizado.
- Consultar quantidade de registros.
- Exportar backup completo.
- Restaurar backup.
- Gerenciar preferências.
- Excluir dados.
- Consultar informações sobre privacidade.

Todas as preferências deverão ser armazenadas localmente.

---

# 15. MODELO DE DADOS

Organize o banco local de forma modular, utilizando Dexie.js.

Considere as seguintes entidades:

### Academia
- Institutions
- Courses
- Subjects
- AcademicTasks
- StudyPlans
- StudySessions
- Exams

### Discovery
- DiscoveryTopics
- DiscoverySessions
- DiscoveryNotes

### Laboratório
- CreativeExercises
- ExerciseAttempts

### Diário Visual
- VisualEntries
- MediaAssets

### Repertório
- References
- Collections
- Tags

### Portfólio
- PortfolioProjects
- ProjectSections
- ProjectRelations

### Carreira
- CareerProfile
- Experiences
- Skills
- Certifications
- Languages

### Evolução
- Goals
- Reflections
- TimelineEvents

### Sistema
- Settings
- Attachments
- DatabaseMetadata

Cada registro deverá possuir identificador único e datas de criação e atualização.

Criar relações entre os módulos quando necessário.

Por exemplo:

- Um tema do Discovery pode estar relacionado a um exercício.
- Um exercício pode estar relacionado a um projeto.
- Um registro visual pode estar relacionado a uma referência.
- Uma referência pode estar relacionada a vários projetos.
- Um projeto pode utilizar diversos registros e anexos.

O modelo deve ser escalável, mas sem complexidade desnecessária.

---

# 16. REGRAS DE EXPERIÊNCIA E FUNCIONAMENTO

1. Nenhuma informação deve ser perdida ao fechar o aplicativo.
2. Os dados devem permanecer disponíveis offline.
3. Formulários devem validar informações.
4. O usuário deve receber confirmação ao salvar registros.
5. Ações destrutivas devem solicitar confirmação.
6. O aplicativo deve apresentar mensagens claras de erro.
7. Os módulos devem compartilhar dados quando houver relação entre eles.
8. A usuária deve poder editar suas informações.
9. O sistema não deve criar informações profissionais fictícias.
10. A interface deve funcionar em telas pequenas.
11. O aplicativo deve ser instalável no Android.
12. O aplicativo deve oferecer backup e restauração.
13. O conteúdo inicial do Discovery e dos exercícios deve funcionar sem internet.
14. Recursos que dependam de internet devem ser identificados claramente.
15. Não implementar inteligência artificial externa como requisito para o funcionamento básico.

---

# 17. ARQUITETURA DE PASTAS SUGERIDA

Organize o projeto de maneira modular.

Uma estrutura inicial possível:

src/
  app/
    router/
    providers/
  components/
    ui/
    layout/
    feedback/
  modules/
    dashboard/
    academia/
    discovery/
    laboratorio/
    diario-visual/
    repertorio/
    portfolio/
    carreira/
    evolucao/
    configuracoes/
  database/
    db.ts
    schema.ts
    migrations/
    repositories/
  hooks/
  services/
  utils/
  types/
  data/
    discovery/
    exercises/
  styles/
  assets/

public/
  icons/
  manifest.json

tests/
  unit/
  e2e/

A estrutura poderá ser ajustada conforme as necessidades técnicas, desde que mantenha a separação de responsabilidades.

---

# 18. ETAPAS DE DESENVOLVIMENTO

Não desenvolver tudo de uma só vez.

O projeto deverá ser construído por etapas, com validação ao final de cada uma.

## ETAPA 1 — Análise e planejamento

Antes de escrever o código:

- Verificar o ambiente.
- Verificar ferramentas instaladas.
- Verificar versões de Node.js e npm.
- Analisar a estrutura da pasta.
- Identificar possíveis limitações.
- Apresentar o planejamento técnico.
- Definir a arquitetura inicial.

Não modificar arquivos existentes sem antes verificar seu conteúdo.

## ETAPA 2 — Fundação técnica

Implementar:

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- React Router.
- Lucide React.
- Dexie.js.
- Estrutura de pastas.
- Design system.
- Tema escuro.
- Navegação principal.
- Layout responsivo.
- PWA.
- Service Worker.
- Persistência local.

Ao final, validar a instalação, navegação e persistência.

## ETAPA 3 — Módulos principais

Desenvolver progressivamente:

1. Início.
2. Academia.
3. Discovery.
4. Laboratório Criativo.
5. Diário Visual.
6. Repertório.
7. Portfólio Vivo.
8. Carreira.
9. Evolução.
10. Configurações.

Cada módulo deve possuir funcionalidades reais, não apenas telas ilustrativas.

## ETAPA 4 — Integração

Implementar as relações entre os módulos.

Exemplos:

- Relacionar temas com exercícios.
- Relacionar registros visuais com referências.
- Transformar exercícios em projetos.
- Relacionar projetos com competências.
- Utilizar informações da carreira para gerar currículos.
- Alimentar a linha do tempo com atividades realizadas.

## ETAPA 5 — Backup e exportação

Implementar:

- Backup completo em ZIP.
- Exportação de dados.
- Inclusão de mídias.
- Restauração.
- Validação.
- Exportação de portfólio em PDF.
- Exportação de currículo em PDF.

## ETAPA 6 — Testes

Testar:

- Criação de registros.
- Edição.
- Exclusão.
- Persistência após fechar e reabrir.
- Funcionamento offline.
- Instalação no Android.
- Captura de imagens.
- Seleção de imagens da galeria.
- Gravação e reprodução de áudio.
- Criação de projetos.
- Relações entre módulos.
- Geração de currículo.
- Exportação de PDF.
- Backup.
- Restauração.
- Tratamento de erros.
- Responsividade.

Utilizar Vitest e Playwright quando aplicável.

## ETAPA 7 — Finalização

- Revisar a experiência mobile.
- Corrigir problemas encontrados.
- Verificar acessibilidade.
- Revisar desempenho.
- Verificar funcionamento offline.
- Atualizar documentação.
- Preparar instruções de instalação no Android.

---

# 19. DOCUMENTAÇÃO DO PROJETO

Manter um README.md atualizado contendo:

- Descrição do PRISMA.
- Tecnologias utilizadas.
- Pré-requisitos.
- Instalação.
- Execução local.
- Comandos de desenvolvimento.
- Execução dos testes.
- Estrutura de pastas.
- Configuração da PWA.
- Instruções para instalação no Android.
- Funcionamento do banco local.
- Política de armazenamento.
- Backup e restauração.
- Limitações conhecidas.

Criar também um arquivo de acompanhamento do desenvolvimento, como DEVELOPMENT.md, registrando:

- Etapa atual.
- Funcionalidades concluídas.
- Funcionalidades pendentes.
- Problemas identificados.
- Decisões técnicas.
- Próximos passos.

---

# 20. INSTRUÇÕES AO CLAUDE CODE

Atue como engenheiro de software responsável pelo desenvolvimento do PRISMA.

Não quero apenas um protótipo visual ou uma demonstração de interface.

Quero um aplicativo funcional, com dados persistentes, navegação real, formulários, interações, recursos offline e funcionalidades implementadas.

### Forma de trabalho

- Trabalhe de maneira incremental.
- Não tente desenvolver todos os módulos simultaneamente.
- Analise o ambiente antes de começar.
- Explique decisões técnicas importantes.
- Priorize soluções simples e sustentáveis.
- Evite dependências desnecessárias.
- Não substitua funcionalidades por elementos fictícios.
- Não utilize dados de exemplo como se fossem dados reais da usuária.
- Não invente informações.
- Não implemente recursos externos que contrariem a arquitetura local-first.
- Mantenha o código organizado.
- Crie componentes reutilizáveis.
- Atualize a documentação.
- Execute testes ao finalizar cada etapa.

### Autonomia técnica

Quando encontrar uma decisão técnica em aberto, escolha a alternativa mais simples, confiável e sustentável.

Não interrompa o desenvolvimento para perguntar sobre detalhes técnicos que possam ser resolvidos por boas práticas de engenharia.

Entretanto, informe decisões que alterem significativamente a arquitetura, a privacidade ou a experiência do produto.

### Controle de qualidade

Antes de considerar uma etapa concluída:

1. Execute a aplicação.
2. Verifique os fluxos implementados.
3. Execute os testes disponíveis.
4. Corrija os erros encontrados.
5. Informe o que foi efetivamente implementado.
6. Informe o que ainda está pendente.

Não declare uma funcionalidade concluída se ela existir apenas visualmente.

### Primeira tarefa

Comece exclusivamente pela ETAPA 1.

Analise o ambiente de desenvolvimento, verifique as ferramentas instaladas, apresente o planejamento técnico e prepare a fundação do projeto.

Não avance para a implementação de todos os módulos antes de validar a fundação técnica.

O objetivo é construir o PRISMA como um aplicativo real, confiável, instalável, offline e de uso contínuo.