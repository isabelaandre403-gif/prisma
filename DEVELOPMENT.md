# Acompanhamento do desenvolvimento

## Etapa atual

**Fase 4 da auditoria (app para qualquer área) concluída em 16/12/2026** (versão 0.5.0, banco versão 5). Antes dela: fase 3 (Calendário), em 16/12/2026; fases 1 e 2, em 15/12/2026.

Plano das fases (auditoria de 15/12/2026): 1 correções; 2 modelo de dados com áreas; 3 integração Academia, Quadro, Calendário e Cronômetro; 4 app para qualquer área; 5 Caderno; 6 contas, sincronização e IA sem custo; 7 Testes de Conhecimento; 8 Evolução, Discovery e Repertório; 9 Laboratório e Projetos; 10 Currículo; 11 refinamento.

Decisões de 15/12/2026: custo zero; sincronização futura pelo Google Drive de cada pessoa, com login pela conta Google; IA só pelo caminho "Copiar para sua IA"; Minha Parede removida; biblioteca de Marketing como pacote opcional; Diário Visual vai virar um tipo de nota do Caderno (fase 5).

**Próxima: fase 5** (Caderno: notas de estudo, com o Diário Visual virando um tipo de nota).

## Etapa 1 — Análise e planejamento (concluída em 11/12/2026)

- Computador da usuária: Windows (x64). A pasta `Documentos` estava vazia, então o projeto foi criado em `Documentos\PRISMA`.
- Construção e testes feitos em um ambiente Linux com Node 22.23 e npm 10.9, com acesso ao registro do npm.
- A versão do Node instalada no Windows não pôde ser conferida de fora. O projeto exige Node 20.19 ou mais recente (`node -v`).
- Limitação identificada: para instalar a PWA e usar offline no Android, o app precisa ser servido por HTTPS. Isso pede uma decisão sobre hospedagem (veja "Decisões pendentes").
- O disco do computador estava com 92% de uso (cerca de 19 GB livres). Suficiente para o projeto, mas vale acompanhar.

## Etapa 2 — Fundação técnica (concluída em 11/12/2026)

### Feito e verificado

- [x] Vite 8 + React 19 + TypeScript (modo estrito) + Tailwind 4 + React Router 7 + Lucide.
- [x] Estrutura de pastas da especificação (seção 17), com pequenos ajustes registrados abaixo.
- [x] Design system: tokens de cor dos temas escuro e claro, escala tipográfica, botões, campos de formulário, painel modal (Sheet), estado vazio, cabeçalho de página, avisos (toasts) e confirmação para ações destrutivas.
- [x] Tema escuro por padrão, alternância para claro, preferência salva no banco local e aplicada antes do primeiro desenho (sem piscar).
- [x] Navegação: barra inferior com 4 áreas + "Mais" no celular; menu lateral com as 10 áreas a partir de 1024 px.
- [x] Banco local com Dexie: as 30 tabelas do modelo de dados, versionamento, registro de migrações em `databaseMetadata`, repositório genérico com id e datas automáticos, mensagens de erro claras.
- [x] Armazenamento persistente pedido na primeira abertura; aviso de espaço baixo; painel de armazenamento em Configurações.
- [x] PWA: manifesto, ícones (incluindo maskable), service worker com cache dos arquivos do app, aviso de versão nova com botão "Atualizar". O Chrome não reporta erros de instalabilidade.
- [x] Início com saudação, data, espaço do Tema da Semana e tempo de estudo da semana (lido do banco, hoje zero).
- [x] Configurações com tema, armazenamento, contagem de registros por área, privacidade e informações do app.
- [x] As demais áreas mostram com honestidade o que vão fazer e que chegam na Etapa 3. Nada nelas finge funcionar.

### Testes

- `npm test`: 19 testes unitários passando (banco, migrações, persistência ao reabrir, repositório, preferências, datas, armazenamento, mensagens de erro).
- `npm run test:e2e`: 10 testes passando (5 cenários × celular Pixel 7 e desktop): abertura, navegação por todas as áreas, tema que continua após recarregar, dados que continuam após fechar e reabrir, funcionamento offline.
- `npm run build`: sem erros de tipo.
- Telas conferidas visualmente em 412 × 915 (celular) e 1440 × 900 (desktop), nos dois temas.

### Problemas encontrados e corrigidos

- O nome do erro de espaço cheio (`QuotaExceededError`) não era reconhecido quando o navegador o entregava como `DOMException`. Corrigido em `src/database/errors.ts`.
- Se o tema fosse trocado antes de a preferência salva terminar de carregar, a tela voltava ao tema antigo. Corrigido em `ThemeProvider`.
- O ícone inicial lembrava uma capa de disco conhecida; foi redesenhado como um prisma sólido com quatro raios.

## Etapa 3 — Módulos principais (concluída em 11/12/2026)

### Base comum
- Formulários gerados por configuração (`src/components/form`): validação com Zod via React Hook Form, erros por campo, confirmação ao descartar alterações, campos vazios nunca preenchidos automaticamente.
- Listas, filtros, abas guardadas no endereço (o botão Voltar funciona), busca.
- Mídia (`src/components/media`, `src/services/media.ts`): câmera, galeria, arquivos e gravação de áudio (MediaRecorder), com tratamento de permissão negada e aparelho sem suporte. Fotos são reduzidas para no máximo 2048 px em JPEG. Mídias adicionadas num formulário cancelado são apagadas.
- Ligações entre módulos (`src/services/entities.ts`, painel "Relacionado a"): temas, exercícios, registros visuais, referências, projetos e competências.
- Salvamento automático de textos longos (respostas de exercícios, resumo do currículo), inclusive ao esconder ou fechar o app.
- Tela de erro amigável se alguma página falhar.

### Módulos
- **Academia:** agenda de atividades (tarefa, prova, trabalho, leitura, material) com prazos; disciplinas com conteúdos; sessões de estudo com cronômetro que continua contando com o app fechado; totais da semana e do mês e por disciplina; planos semanais, mensais e objetivos com estudo registrado no período; formações (várias instituições); processos seletivos com conteúdos, plano, simulados e resultado.
- **Discovery:** biblioteca interna com 64 temas (2 por área, 32 áreas), todos com os 10 elementos da especificação. Tema da semana sorteado offline, sem repetir as últimas 26 semanas e evitando as 4 áreas mais recentes; sortear outro; investigar, salvar, concluir; anotações e descobertas; favoritos; busca e filtro por área; temas próprios; histórico; ligação com Diário Visual, referências, exercícios e projetos.
- **Laboratório Criativo:** biblioteca com 35 exercícios em 17 categorias (inclui os 10 desafios de exemplo); filtros por categoria, habilidade, dificuldade, tempo e situação; "escolher um para mim"; resposta com imagens e reflexão; exercícios próprios; transformar em projeto de portfólio.
- **Diário Visual:** registros com fotos (câmera e galeria), áudio e texto combinados; perguntas orientadoras opcionais; categoria e tags; galeria e linha do tempo; busca e filtro por tag; ligação com temas, referências e projetos.
- **Repertório:** 16 categorias; autor, marca, link, imagem, anexos, descrição, o que chamou atenção, o que pode ser aprendido, anotações, tags; favoritas; coleções; ordem por data de adição; ligações.
- **Portfólio Vivo:** modo manual e modo assistido (sugestões a partir de exercícios concluídos e temas investigados, usando só textos da usuária; nada vira projeto sem revisão e escolha da classificação). Classificação obrigatória e sempre visível. Seções da especificação; resultados exigem indicar se são comprovados, esperados ou hipótese. Capa, imagens, anexos, destaque, ordem, apresentação e PDF pelo navegador.
- **Carreira:** perfil, experiências (com competências vinculadas), formação vinda da Academia, cursos e certificações, competências por categoria, idiomas. Currículos por objetivo, com sugestão de relevância por palavras-chave, revisão item a item, dois modelos visuais e PDF pelo navegador. Seções sem dados não aparecem; nada é inventado.
- **Evolução:** indicadores (30 dias ou desde o começo), linha do tempo montada a partir dos registros, reflexões com as perguntas da especificação, metas opcionais.
- **Configurações:** além do que já existia, contagem de currículos e preferência de sugestões dispensadas.
- **Início:** saudação com o primeiro nome do perfil, atalhos, tema da semana, estudo da semana, prioridades (prazos dos próximos 7 dias e foco do plano atual), próximas provas, projetos em andamento, exercícios recentes, últimos registros visuais e referências. Blocos vazios não aparecem.

### Banco
- Migração para a **versão 2**: nova tabela `resumes` (versões de currículo). Testada com um banco da versão 1 com dados, que são mantidos.
- Novos campos opcionais (sem migração): `AcademicTask.doneAt` e `url`, `PortfolioProject.mediaIds`.

### Testes
- `npm test`: 36 testes unitários (banco e migração 1→2, repositórios, preferências, biblioteca e sorteio do Discovery, biblioteca e tentativas do Laboratório, datas, armazenamento).
- `npm run test:e2e`: 17 cenários × celular e desktop = 34 testes, cobrindo todos os módulos: criação, edição, validação, conclusão, persistência ao recarregar, foto da galeria, gravação de áudio com microfone simulado, limpeza de mídia ao cancelar, exercício → projeto, sugestão aprovada, currículo sem dados inventados, linha do tempo, Início e modo offline.

### Problemas encontrados e corrigidos na Etapa 3
- Criar tema próprio sem preencher as listas quebrava a tela (campos vazios sobrescreviam os padrões). Corrigido com `definedOnly`.
- Formulários recarregavam os valores originais quando a tela de trás se atualizava, o que apagaria o texto digitado. Agora só recarregam ao abrir.
- Contagem de registros incluía a sugestão automática do tema da semana; agora conta só anotações do Discovery.

### Ainda não testado em aparelho real
- Câmera traseira (`capture="environment"`) e gravação de áudio no Chrome do Android: testados em navegador automatizado, faltam no celular.
- Janela de impressão/PDF no Android.

## Etapa 5 — Backup e exportação (concluída em 12/12/2026)

### Feito e verificado
- `src/services/backup.ts`: exportação completa em ZIP (todas as tabelas, mídias como arquivos, preferências, manifesto com contagens e SHA-256, LEIA-ME). Leitura numa transação só, para o retrato ficar consistente.
- Validação antes de restaurar: ZIP válido, CRC, manifesto (Zod), versão do formato e do banco, arquivos presentes, SHA-256 de cada arquivo (quando o navegador oferece, ou seja, em HTTPS/localhost), JSON legível, contagens e ids. Qualquer problema recusa o arquivo e lista o que está errado.
- Restauração em uma única transação, em dois modos: substituir ou mesclar. Ao mesclar, temas e exercícios da biblioteca são reconhecidos pela chave (os ids diferem entre aparelhos) e as anotações, respostas e relações são religadas.
- Excluir todos os dados: confirmação digitando EXCLUIR, com atalho para exportar antes; limpa também o cronômetro e o espelho do tema.
- Tela em Configurações: progresso da exportação, baixar ou compartilhar (Web Share API), data do último backup, resumo antes de restaurar, confirmação em duas etapas dentro do mesmo painel.
- PDF do portfólio e do currículo já existiam desde a Etapa 3 (impressão do navegador).

### Hospedagem
- **GitHub Pages**, escolhido por ser gratuito, ter HTTPS e publicar sozinho a cada envio (`.github/workflows/publicar.yml`: `npm ci`, testes unitários, build, publicação).
- Simulado localmente: app servido numa subpasta (`/prisma/`), como no GitHub Pages. O Chrome não reporta erros de instalabilidade, o service worker assume o controle e o app abre offline.
- O GitHub não estava conectado a esta sessão; a criação do repositório e o primeiro envio ficam com a usuária (passo a passo no README).
- Exige repositório público no plano gratuito. Só o código fica público; os dados nunca saem do aparelho.

### Testes
- `npm test`: 46 testes (10 novos de backup: ida e volta com mídia e preferências, substituir, mesclar, mesclar com biblioteca de ids diferentes, arquivo que não é ZIP, ZIP sem manifesto, arquivo adulterado, mídia faltando, backup de versão mais nova, excluir tudo).
- `npm run test:e2e`: 19 cenários × celular e desktop = 38 testes. Novos: exportar, excluir tudo, restaurar substituindo e conferir a foto de volta; arquivo inválido recusado.
- Instalação do zero com `npm ci` numa cópia limpa, como o GitHub fará.

### Problemas encontrados e corrigidos
- Confirmação aberta por cima do painel de restauração não recebia o toque em alguns casos. Trocada por confirmação em duas etapas dentro do mesmo painel.

## Atualização — Mapa de Estudos (concluída em 15/12/2026)

Versão digital do mural físico de seis cartolinas, dentro de Academia (aba "Mapa de Estudos").

### Feito e verificado
- **Banco versão 3** (`src/database/migrations/index.ts`): tabela `studyTopics` (`&libraryKey, origin, area, stage, priority`) e índice `studyTopicId` em `studySessions` e `academicTasks`. Testado a partir de bancos das versões 1 e 2 com dados, que são mantidos.
- **Modelo** (`StudyTopic` em `src/types/entities.ts`): nome, título do post-it, descrição, área, subtemas, nível, etapa, prioridade, cor do post-it, o que desejo aprender, dúvidas, anotações, referências, links, exercícios e projetos (texto), diário de estudo (`log`), confirmação de domínio (`mastery`), histórico de movimentações (`history`), datas.
- **Biblioteca inicial** (`src/data/study-map`): 12 áreas e 152 assuntos com chave estável e título curto de post-it quando o nome é longo. Entra sem etapa (fora do quadro); é cadastrada ao abrir o Mapa, sem duplicar, sem sobrescrever edições e sem trazer de volta os excluídos (`studyMapRemovedLibraryKeys`).
- **Regras** (`src/services/studyMap.ts`): movimentação livre com histórico; excluir assunto mantém sessões e atividades (só tira o vínculo); diferença entre parede e app (`computeWallChanges`), com `studyMapWallSyncedAt` e `studyMapWallRemovals` nas preferências; números da Evolução.
- **Telas** (`src/modules/academia/mapa`): quadro (Kanban com arrastar e soltar no computador; uma etapa por vez no celular), busca, filtro por área, progresso geral, biblioteca agrupada por área, Minha Parede (cartolinas, post-its, lista de mudanças, impressão), página do assunto, formulário, mover com confirmação opcional ao ir para "Já aprendi".
- **Academia:** sessões e atividades ganharam "Assunto do Mapa de Estudos"; cronômetro reaproveitado na página do assunto (`StudyTimer.tsx`, `SessionSheet.tsx`).
- **Laboratório:** "Criar desafio prático" cria exercício próprio ligado ao assunto. Ao transformar o exercício em projeto, o projeto também fica ligado ao assunto.
- **Discovery:** "Adicionar ao Mapa de Estudos" na página do tema (cria em "Quero aprender", ligado; não duplica).
- **Portfólio:** "Criar projeto de portfólio" a partir do assunto, em rascunho, com classificação escolhida (nunca presumida) e nenhuma seção preenchida automaticamente.
- **Evolução:** bloco "Mapa de Estudos" (no quadro, estudados, dominados, para revisar, projetos, desafios, horas, por área) e eventos na linha do tempo. "Estudado" exige sessão, registro no diário ou desafio concluído; "dominado" exige as três confirmações. Mudar de coluna não conta.
- **Backup:** `studyTopics` entra no ZIP como as outras tabelas. Ao mesclar, assuntos da biblioteca são reconhecidos pela chave e mantêm o progresso; sessões e atividades são religadas. Backups antigos (sem a tabela) continuam restauráveis.
- Componentes genéricos ganharam o tipo de campo `combo` (texto com sugestões), `emptyLabel` e `maxLength` em `FieldDef`, e o hook `useMediaQuery`. O layout fica largo só na aba do Mapa.

### Testes
- `npm test`: 59 testes (13 novos em `tests/unit/study-map.test.ts`: etapas, biblioteca, movimentação, Evolução sem métricas infladas, Discovery, parede, exclusão, migração 2→3, backup substituir e mesclar).
- `npm run test:e2e`: 22 cenários × celular e desktop = 43 testes passando + 1 pulado (arrastar e soltar só no computador). Novos em `tests/e2e/mapa-estudos.spec.ts`.
- `npm run build` sem erros. Telas conferidas em 1440 × 900 e Pixel 7.

### Ainda não testado em aparelho real
- Arrastar e soltar com mouse no Windows e a navegação por etapas no Android.

## Fase 1 da auditoria — Correções e estabilização (concluída em 15/12/2026)

### Problemas encontrados na auditoria e corrigidos
- **Cronômetro perdia a sessão:** o tempo era apagado antes de a sessão ser salva; fechar o formulário sem salvar perdia tudo. Agora `finishTimer` (`src/services/studyTimer.ts`) grava a sessão no banco e só depois apaga o cronômetro. Se a gravação falhar, o cronômetro continua. O formulário que abre depois ("Sessão registrada") só complementa.
- **Sem pausa:** o cronômetro agora pausa e continua. As pausas ficam guardadas e não contam no tempo.
- **Sem horários:** a sessão guarda `startedAt`, `endedAt`, `activeSeconds`, `pauses` e `origin` (`cronometro` ou `manual`). Campos opcionais, sem mudança de índice: sem migração. Sessões antigas continuam válidas. O dia da sessão é o do início.
- **Cronômetro fora do backup:** o cronômetro em andamento vai no ZIP (em `configuracoes.json`, chave `cronometroEmAndamento`) e volta ao restaurar. Substituir: vale o do backup. Mesclar: só entra se não houver um rodando no aparelho.
- **Escolha do assunto:** o cronômetro da Academia e do Início deixa escolher um assunto do Mapa de Estudos ou uma disciplina, sem digitar de novo.
- **Início:** cronômetro no lugar do atalho "Estudar agora"; blocos "Estudando agora" e "Preciso revisar" do Mapa.
- **Formulários apagavam o que era digitado no primeiro instante:** a recarga dos valores ao abrir passou a `useLayoutEffect`. Era a causa das falhas do teste do Repertório.
- **Gravações fora de transação:** `createRepository.update`, `addLogEntry` e `removeLogEntry` agora leem e gravam numa transação só.
- Teste do Repertório agora espera o aviso de "Coleção criada" antes de navegar.

### Testes
- `npm test`: 73 testes (14 novos em `tests/unit/study-timer.test.ts`: pausas, sessão gerada, meia-noite, menos de 1 minuto, gravar antes de apagar, falha na gravação, backup do cronômetro).
- `npm run test:e2e`: 23 cenários × celular e desktop = 45 passando + 1 pulado. Novo: `tests/e2e/cronometro.spec.ts` (assunto do quadro no Início, pausa que sobrevive a recarregar, encerrar e fechar sem perder a sessão).
- `npm run build` sem erros.

## Fase 4 da auditoria — App para qualquer área (concluída em 16/12/2026)

### Feito e verificado
- **Primeiros passos** (`src/services/onboarding.ts`, `src/modules/dashboard/BoasVindasPage.tsx`, rota `/boas-vindas`): cartão "Comece por aqui" no Início só quando o aparelho não tem nada cadastrado e a pessoa ainda não concluiu nem dispensou. A página pede nome (opcional), áreas de interesse (21 sugestões de nomes ou texto livre; nomes repetidos não duplicam) e conteúdos prontos opcionais. Ao concluir, leva ao Quadro. Também abre por Configurações > Preferências.
- **Preferências novas:** `onboardingDone`, `userName` (saudação do Início; vazio usa o perfil da Carreira, como antes; editável em Configurações) e `labPacks`.
- **Laboratório em pacotes** (`EXERCISE_PACKS`, `exercisePackOf` em `src/data/exercises/index.ts`): "Estudo ativo" (novo, 10 exercícios em `estudo.ts`) e "Criatividade e resolução de problemas" (11 dos antigos) vêm por padrão; "Comunicação, publicidade e marca" (24 dos antigos) é opcional, com "Adicionar pacote" na tela. Pacotes ativos = os escolhidos + os que já têm exercício no banco, então quem já usava o app não perde nenhum exercício nem resposta, sem precisar de migração. Pacotes só acrescentam; nada é apagado.
- **Estudo ativo:** os textos não citam autores, estudos nem fontes; descrevem o que fazer e por quê em termos gerais. Nova habilidade "Compreensão".
- **Textos neutros:** Laboratório ("Laboratório Criativo" virou "Laboratório"), Repertório (categorias começam por livro, artigo, vídeo, aula, podcast; novas: aula ou curso, podcast, documentário, música, pessoa ou instituição, site ou ferramenta; nenhuma categoria antiga foi removida), Discovery ("Possíveis aplicações"), Portfólio, Carreira (categoria "Técnicas da área"; nenhuma removida), Evolução, Diário Visual e navegação. O filtro de categorias do Laboratório mostra só as que existem no aparelho.

### Testes
- `npm test`: 106 testes (novos: pacotes do Laboratório, instalação nova × banco antigo, primeiros passos).
- `npm run test:e2e`: 28 cenários × celular e desktop = 55 passando + 1 pulado. Novo: `tests/e2e/boas-vindas.spec.ts`.
- `npm run build` sem erros. Telas conferidas em 1280 × 800 e Pixel 7.

### Observações
- O conteúdo do Discovery não mudou: 64 temas em 32 áreas, dos quais 8 de Marketing, Publicidade, Branding e Consumo. O campo "aplicações" desses temas ainda fala de criação e comunicação; o rótulo ficou neutro.
- Currículo: os objetivos sugeridos ainda são de Comunicação e Marketing. Ficam para a fase 10 (Currículo).

## Fase 3 da auditoria — Calendário e integração (concluída em 16/12/2026)

### Feito e verificado
- **Banco versão 5:** tabela `studyEvents` (compromissos do Calendário), com índices `date`, `repeat`, `studyTopicId` e `subjectId`. Não há conversão de dados: a versão só acrescenta a tabela. A cópia automática antes de atualizar (fase 2) também vale para esta atualização.
- **Compromisso** (`src/services/calendar.ts`): assunto do Quadro e/ou disciplina (ou só um nome), dia, horário (opcional), duração, repetição (não repete, todo dia, toda semana no mesmo dia, de segunda a sexta) e data final opcional. Cada dia em que ocorre é uma ocorrência; os dias feitos e os retirados ficam em `doneDates` e `skipDates`.
- **Ações por ocorrência:** marcar e desmarcar como feito; excluir só um dia; reagendar só um dia (o dia sai da repetição e vira um compromisso avulso no novo dia e horário); editar o compromisso inteiro; excluir todos os dias. Excluir um compromisso mantém as sessões feitas, só sem o vínculo. Excluir um assunto ou uma disciplina mantém os compromissos, com o nome copiado.
- **Cronômetro ligado ao Calendário:** "Estudar agora" começa o cronômetro com o assunto do compromisso; ao encerrar, a sessão guarda `eventId` e o dia fica marcado como feito, na mesma transação.
- **Barra do cronômetro** em todas as telas enquanto ele conta (pausar, continuar, encerrar). Some nas telas que já mostram o cronômetro completo.
- **Tela do Calendário** (`/calendario`): semana (lista no celular, sete colunas no computador) e mês (grade com marcadores e o dia escolhido ao lado). Mostra também os prazos das atividades com data. Total planejado e feitos no período.
- **Navegação:** menu principal com Início, Quadro, Calendário e Academia. Discovery e Laboratório passaram para "Mais". O Quadro de Estudos (antes "Mapa de Estudos", dentro da Academia) tem endereço próprio, `/quadro` e `/quadro/:id`; os endereços antigos (`/academia?aba=mapa…` e `/academia/mapa/:id`) redirecionam.
- **Academia** com Áreas e trilhas, Disciplinas, Atividades, Sessões e Processos seletivos. Planos só aparecem para quem já tem algum (e pelo link no Calendário).
- **Início:** "Hoje no Calendário", com o botão de começar em cada compromisso; atalho "Calendário".
- **Assunto e disciplina:** "Agendar no Calendário" (abre o formulário já preenchido) e o próximo estudo agendado.
- **Formulário de assunto:** ao criar, só o essencial (nome, área, disciplina, subtemas, etapa, prioridade, o que deseja aprender). Os demais campos aparecem em "Editar".
- **Quadro mais estreito** (mínimo de 54rem): as seis colunas cabem numa tela de 1280 px sem rolagem lateral.
- **Formulários:** campo de horário (`time`). Correção: listas cujas opções chegam do banco depois de o formulário abrir agora mostram o valor já escolhido (antes podiam aparecer vazias).
- Correção: o aviso ao excluir um assunto ainda falava da parede, removida na fase 2.

### Testes
- `npm test`: 99 testes (14 novos em `tests/unit/calendar.test.ts`: repetições, ordem, validação, feito, excluir e reagendar um dia, editar todos, cronômetro marcando o dia, excluir assunto, backup).
- `npm run test:e2e`: 26 cenários × celular e desktop = 51 passando + 1 pulado. Novo: `tests/e2e/calendario.spec.ts` (agendar pelo assunto, estudar pelo compromisso com a barra, reagendar e excluir um dia, Início, endereço antigo). Ajustados: navegação, Quadro (formulário curto, título), Início (aba de atividades).
- `npm run build` sem erros. Telas conferidas em 1280 × 800 e Pixel 7.

### Observações
- Avisos de compromisso (notificação no horário) não fazem parte desta fase. Em PWA, isso depende de permissão de notificação e funciona de forma limitada com o app fechado; fica para avaliar depois.

## Fase 2 da auditoria — Áreas, trilhas e relacionamentos (concluída em 15/12/2026)

### Feito e verificado
- **Banco versão 4** (`src/database/migrations/index.ts`): tabela `areas`; índices `areaId` e `kind` em `courses`, `areaId` em `subjects`, `areaId`, `subjectId` e `parentId` em `studyTopics`.
- **Conversão** (`src/database/migrations/v4.ts`, idempotente): cria uma área para cada nome usado nos assuntos (sem diferença de maiúsculas, acentos e espaços) e liga os assuntos; subtemas em texto viram assuntos filhos (`parentId`); conteúdos em texto das disciplinas viram assuntos (`subjectId`); os textos "Referências", "Exercícios" e "Projetos" do cartão vão para as anotações; formações antigas ficam como `formal`. Não muda o `updatedAt` dos registros existentes. A mesma conversão roda ao restaurar backups anteriores à versão 4.
- **Cópia automática antes de atualizar** (`src/database/safetyCopy.ts`): antes de o Dexie abrir um banco de versão anterior, o app copia todas as tabelas (com mídias) para o banco `prisma-copia-seguranca`. Configurações > Backup mostra a cópia, com "Baixar como backup" (ZIP no formato normal, restaurável) e "Apagar cópia". "Excluir todos os dados" também apaga a cópia.
- **Áreas** (`src/services/areas.ts`): nome único; renomear atualiza o nome copiado nos assuntos; área em uso não é excluída, só arquivada. O assunto guarda `areaId` (fonte da verdade) e `area` (nome, mantido pelo serviço para busca e exibição).
- **Telas:** aba "Áreas e trilhas" (áreas + formações e trilhas), página da área (`/academia/area/:id`), formações com tipo formal ou trilha independente e área, disciplina com área e "Assuntos da disciplina" (viram assuntos do Mapa), página da disciplina com os assuntos, assunto com disciplina e subtemas como assuntos próprios (adicionar na página), filtro do quadro por área pelo endereço (`area=`).
- **Minha Parede removida** (decisão da usuária). Nenhum assunto se perde. As preferências `studyMapWallSyncedAt` e `studyMapWallRemovals` deixaram de ser usadas.
- **Pacotes de assuntos** (`STUDY_PACKS`, preferência `studyLibraryPacks`): Marketing e Publicidade é opcional, adicionado em Biblioteca > Pacotes de assuntos prontos. Instalações novas começam sem pacote; bancos atualizados da versão 3 continuam com ele.
- **Backup:** tabela `areas` no ZIP; ao mesclar, áreas com o mesmo nome viram uma só (vale a local) e as referências são religadas.
- Carreira e currículos mostram só formações acadêmicas (trilhas independentes ficam de fora).
- Campos `ownerId` e `deletedAt` reservados no tipo `SyncFields` para a fase 6; ainda não usados.

### Testes
- `npm test`: 85 testes (13 novos em `tests/unit/areas-v4.test.ts`: migração 3→4 com dados, idempotência, pacotes, áreas sem nome duplicado, renomear, excluir só vazia, subtemas, restauração de backup da versão 3, mesclagem de áreas, cópia automática restaurável, banco nunca aberto).
- `npm run test:e2e`: 24 cenários × celular e desktop = 47 passando + 1 pulado. Novo: `tests/e2e/areas.spec.ts`. Ajustados: academia (formação com tipo, assuntos da disciplina), mapa-estudos (pacote, subtemas, sem parede), Discovery (esperar a página do tema antes de ler o título).
- `npm run build` sem erros.

### Observações
- Arrastar e soltar no quadro: em telas de 1280 × 720 as seis colunas pedem rolagem lateral, e o arraste automatizado não alcança a última coluna. O teste usa 1680 × 1050. Revisar a largura do quadro na fase 3.
- O formulário de assunto ainda é longo (16 campos). Dividir em "essencial" e "detalhes" na fase 3.

## Decisões técnicas

| Decisão | Motivo |
| --- | --- |
| Rotas com `#` (`createHashRouter`) | Funcionam em qualquer hospedagem estática e offline, sem configurar o servidor. |
| Atualização da PWA só quando a usuária toca em "Atualizar" | Evita recarregar a tela no meio de um registro e perder o que estava sendo digitado. |
| Uma tabela única `mediaAssets` para todas as mídias, em vez de `MediaAssets` + `Attachments` | Fotos do diário, capas e anexos têm a mesma natureza; uma tabela simplifica backup, cota e limpeza. |
| Uma tabela genérica `relations` em vez de `ProjectRelations` | As relações da especificação cruzam vários módulos (tema ↔ exercício, registro ↔ referência, referência ↔ projetos). Uma tabela cobre todas. |
| Seções de projeto com marcação `evidence` (real, esperado, hipótese) | Atende às regras de integridade do Portfólio: nada sem comprovação aparece como resultado real. |
| React Hook Form (Etapa 3) e JSZip (Etapa 5) | Instalados quando passaram a ser usados. |
| Fontes empacotadas (`@fontsource`) | Funcionam offline e não fazem chamadas a servidores externos. |
| Playwright fixado em 1.63 | Compatível com o navegador do ambiente de testes. No Windows, rode `npx playwright install chromium` uma vez. |
| Linha do tempo montada a partir dos registros, sem gravar eventos em `timelineEvents` | Nada fica de fora nem precisa ser mantido em dobro. A tabela continua disponível para eventos manuais no futuro. |
| Tags guardadas como lista em cada registro (índice multiEntry), sem tabela `Tags` separada | Mais simples e sem risco de tag órfã; sugestões saem dos registros existentes. |
| Bibliotecas do Discovery e do Laboratório copiadas para o banco com chave estável (`libraryKey`) | Permite ligar anotações, respostas e relações a cada tema/exercício. Atualizações de conteúdo preservam favoritos e respostas. |
| Imagens copiadas (não movidas) ao criar projeto a partir de exercício ou sugestão | Excluir o projeto não apaga a resposta original, e vice-versa. Custa algum espaço extra. |
| PDF do portfólio e do currículo pela impressão do navegador | Gerado no aparelho, sem biblioteca extra, com estilos próprios de impressão. |
| Backup em ZIP com JSON legível + mídias como arquivos | Qualquer pessoa consegue abrir e conferir o conteúdo; não depende do PRISMA para ler os próprios dados. |
| Restauração em uma transação | Ou restaura tudo, ou não muda nada. Evita banco pela metade. |
| GitHub Pages com GitHub Actions | Gratuito, HTTPS, publicação automática a cada envio, e o código fica guardado fora do computador. |
| Biblioteca do Mapa de Estudos fora do quadro até a usuária escolher | Evita um quadro com 152 cartões e respeita a ideia de catálogo sem sequência. |
| Histórico, diário e confirmação de domínio guardados dentro do assunto | Vão juntos no backup e na mesclagem, sem tabelas extras. |
| "Dominado" só com as três confirmações de "Já aprendi" | Pedido explícito: não considerar aprendido só por mudar de coluna. |
| Cor do post-it escolhida pela usuária (ou fixa por id), nunca pela área | A área é mostrada como etiqueta; a cor serve para casar com o post-it real. |
| Assunto guarda `areaId` e uma cópia do nome da área | A área é a fonte da verdade; o nome copiado (mantido pelo serviço ao renomear) evita mudar dezenas de telas e buscas. |
| Trilhas na mesma tabela das formações (`courses.kind`) | Mesmo formato (nome, situação, datas, área); evita tabela nova e migração de dados. |
| Subtemas e conteúdos de disciplina como assuntos | Cada um tem etapa, sessões e anotações próprias, e nada fica cadastrado em dois lugares. |
| Cópia de segurança em banco separado antes de atualizar | A atualização do IndexedDB já é atômica; a cópia protege contra uma conversão que funcione de um jeito indesejado. |
| Pacote ativo = escolhido ou já presente no banco | Quem já usava o app continua com tudo sem migração; instalações novas começam só com o que serve para qualquer área. |
| Repetição guardada como regra (`repeat`, `until`) e exceções por dia (`doneDates`, `skipDates`) | Um compromisso diário não vira centenas de registros; editar vale para todos os dias e o backup continua pequeno. |
| Reagendar um dia cria um compromisso avulso | O dia muda sem alterar a regra da repetição, e continua com o mesmo assunto. |
| Quadro de Estudos com endereço próprio (`/quadro`) | É uma das áreas mais usadas; entra no menu principal. Os endereços antigos redirecionam. |
| TypeScript 5.9 em vez do 7 | O 7 é a reescrita nativa recém-lançada; o 5.9 é o mais estável com todo o ecossistema atual. |

### Identidade visual

- Ideia central: o prisma que decompõe a luz. A faixa espectral (violeta, ciano, âmbar, rosa) é a única ousadia visual e aparece só na marca, no item ativo da navegação e no Tema da Semana.
- Escuro: noite `#12151F`, lâmina `#1B2030`, aresta `#2A3145`, papel `#E8E6F0`, névoa `#8D93A8`, luz `#A193FF`.
- Claro: fundo azulado frio `#F2F3F8` (não creme), luz `#5B4BD6`.
- Tipos: Newsreader (títulos e leitura editorial) e Hanken Grotesk (interface).
- Listas com filetes em vez de grades de cards iguais; botões em pílula, superfícies com cantos maiores, campos com cantos menores.

## Decisões pendentes

Nenhuma. A hospedagem foi definida como GitHub Pages.

## Próximos passos

1. Publicar no GitHub Pages (passo a passo no README) e instalar no celular.
2. Etapa 6 no aparelho real: câmera, galeria, gravação de áudio, PDF, backup e restauração, funcionamento offline, persistência depois de fechar o app.
3. Etapa 4: aprofundar integrações (competências sugeridas a partir de projetos, registros do Diário dentro de exercícios).
4. Etapa 7: revisão de acessibilidade, desempenho e documentação final.
