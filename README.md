# PRISMA

Observe. Investigue. Crie. Evolua.

O PRISMA é um aplicativo pessoal de aprendizado, organização acadêmica, investigação criativa e desenvolvimento profissional. Funciona como um aplicativo web instalável (PWA), pensado primeiro para Android, com todos os dados guardados no próprio aparelho.

A especificação completa está em [`docs/especificacao.md`](docs/especificacao.md). O andamento do desenvolvimento está em [`DEVELOPMENT.md`](DEVELOPMENT.md).

## Tecnologias

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Lucide, Dexie 4 (IndexedDB), Zod 4, React Hook Form, JSZip, vite-plugin-pwa (Workbox), Vitest e Playwright. As fontes (Newsreader e Hanken Grotesk) vêm empacotadas no app, sem chamadas ao Google Fonts.

## Pré-requisitos

- Node.js 20.19 ou mais recente (recomendado: 22 LTS). Confira com `node -v`.
- npm 10 ou mais recente.
- Para os testes de ponta a ponta: o navegador do Playwright, instalado uma vez com `npx playwright install chromium`.

## Instalação e execução

```bash
npm install          # instala as dependências
npm run dev          # servidor de desenvolvimento em http://localhost:5173
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Desenvolvimento com recarga automática. O service worker fica desligado aqui. |
| `npm run dev:rede` | Igual, mas acessível por outros aparelhos na mesma rede Wi-Fi. |
| `npm run build` | Confere os tipos e gera a versão final em `dist/`, com service worker. |
| `npm run preview` | Serve a versão de `dist/` em http://localhost:4173, com PWA e modo offline. |
| `npm run preview:rede` | Igual, acessível pela rede Wi-Fi. |
| `npm run typecheck` | Só confere os tipos. |
| `npm test` | Testes unitários (Vitest). |
| `npm run test:e2e` | Testes de ponta a ponta (Playwright), em celular e desktop. Gera o build antes. |

## Estrutura de pastas

```
src/
  app/            entrada do app, rotas, navegação e provedores (tema, banco, PWA)
  components/     ui/ (botões, campos, painéis), layout/ (estrutura, cabeçalhos), feedback/ (avisos, confirmações)
  modules/        uma pasta por área: dashboard, academia (inclui o Quadro de Estudos), calendario, discovery,
                  laboratorio, diario-visual, repertorio, portfolio, carreira, evolucao, configuracoes
  database/       db.ts (Dexie), migrations/ (versões do banco), repositories/ (leitura e gravação), errors.ts
  services/       armazenamento persistente e espaço disponível
  hooks/ utils/ types/
  data/           conteúdo offline: 64 temas do Discovery, 45 exercícios do Laboratório em 3 pacotes e o pacote de assuntos de Marketing
  styles/         tokens visuais e estilos globais
public/icons/     ícones da PWA
tests/unit/       Vitest
tests/e2e/        Playwright
docs/             especificação do produto
```

## PWA

- Manifesto e service worker são gerados pelo `vite-plugin-pwa` a partir de `vite.config.ts`.
- O service worker guarda só os arquivos do app (HTML, JS, CSS, fontes, ícones). Nenhum dado pessoal passa por ele.
- Atualizações não são aplicadas sozinhas: quando há versão nova, o app mostra um aviso com o botão **Atualizar**, para não recarregar a tela no meio de um registro.
- As rotas usam `#` (por exemplo `#/academia`), então o app funciona em qualquer hospedagem estática sem configuração de servidor.

## Publicar no GitHub Pages

O PRISMA é publicado no **GitHub Pages**: gratuito, com HTTPS (exigido pelo Android para instalar e funcionar offline) e atualizado sozinho a cada envio de código. O arquivo `.github/workflows/publicar.yml` faz tudo: instala, roda os testes, gera o build e publica.

O GitHub só recebe o **código do app**. Seus registros, fotos e áudios nunca saem do celular.

### Primeira publicação (uma vez só)

1. Crie uma conta em github.com, se ainda não tiver.
2. Crie um repositório novo chamado `prisma`, **público** e vazio (sem README). No plano gratuito, o GitHub Pages só funciona em repositório público. O que fica público é o código; nenhum dado pessoal está nele.
3. Na pasta do projeto, envie o código. Pelo Claude Code, basta pedir "envie o PRISMA para o repositório https://github.com/SEU-USUARIO/prisma". Pelo terminal:
   ```bash
   git init
   git add .
   git commit -m "PRISMA"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/prisma.git
   git push -u origin main
   ```
4. No repositório, abra **Settings > Pages** e, em **Build and deployment > Source**, escolha **GitHub Actions**.
5. Abra a aba **Actions** e aguarde o fluxo "Publicar no GitHub Pages" ficar verde (cerca de 2 minutos). Se ele rodou antes do passo 4, clique em **Run workflow** para rodar de novo.
6. O endereço do app será `https://SEU-USUARIO.github.io/prisma/`.

### Atualizações

Cada `git push` para a branch `main` publica a nova versão. No celular, o PRISMA mostra o aviso "Há uma versão nova" com o botão **Atualizar**; nada recarrega sozinho no meio de um registro.

### Instalar no Android

1. No celular, abra `https://SEU-USUARIO.github.io/prisma/` no **Chrome**.
2. Toque no menu ⋮ e em **Instalar app** (ou **Adicionar à tela inicial**).
3. Abra o PRISMA pelo ícone. Ele funciona sem internet a partir daí.
4. Em **Configurações > Armazenamento**, confira se o armazenamento persistente está ativo; se não estiver, toque em "Pedir armazenamento persistente".

**Importante:** os dados ficam ligados ao endereço. Use sempre o mesmo. Se um dia mudar o nome do repositório ou o endereço, exporte um backup antes e restaure no endereço novo.

### Teste rápido sem publicar

`npm run preview:rede` mostra o app pela rede Wi-Fi em `http://IP-DO-COMPUTADOR:4173`. Serve para olhar a interface, mas sem HTTPS o Chrome não instala nem ativa o modo offline, e os dados ficam separados dos do app publicado.

## Primeiros passos

Num aparelho sem nada cadastrado, o Início mostra o cartão **Comece por aqui**. Ele leva a **Primeiros passos** (`#/boas-vindas`): nome para a saudação (opcional), áreas de interesse (sugestões ou nomes livres) e conteúdos prontos opcionais. "Agora não" esconde o cartão. A mesma página abre a qualquer momento em Configurações > Preferências, sem apagar nada.

## Laboratório

Exercícios em pacotes. **Estudo ativo** (10 exercícios para qualquer matéria: explicar com palavras simples, perguntas de prova, lembrar sem consultar, mapa de conceitos, resolver antes de olhar e outros) e **Criatividade e resolução de problemas** (11) vêm em toda instalação. **Comunicação, publicidade e marca** (24) é opcional e entra com "Adicionar pacote", no fim da tela do Laboratório. Quem já usava o app continua com todos os exercícios que tinha.

## Áreas de interesse

Em **Academia > Áreas e trilhas**. O PRISMA não é só para uma área: cada pessoa cria as suas (Física, Marketing, Matemática, Engenharia Aeroespacial…).

- **Área:** nome, objetivo e nível. A página da área junta os assuntos no quadro (por etapa), as disciplinas, as formações e trilhas e o tempo de estudo.
- **Formação acadêmica ou trilha independente:** a formação é um curso numa instituição (entra no currículo); a trilha é um caminho que a pessoa monta sozinha.
- **Disciplina:** pertence a uma área e, se quiser, a uma formação ou trilha. Os assuntos dela são assuntos do Quadro de Estudos.
- Área com conteúdo não é excluída: pode ser arquivada, sem perder nada.

## Quadro de Estudos

No menu principal, **Quadro** (endereço `#/quadro`), com as seis etapas: Quero aprender, Na fila, Estudando agora, Preciso praticar, Já aprendi e Preciso revisar.

- **Quadro:** Kanban com as seis colunas no computador (arrastar e soltar ou botão Mover). No celular, uma etapa por vez, com as etapas numa faixa rolável e setas.
- **Biblioteca:** todos os assuntos, próprios e de pacotes prontos, agrupados por área. Ficam fora do quadro até você escolher a etapa.
- **Pacotes de assuntos prontos:** opcionais. O de Marketing e Publicidade tem 152 assuntos em 12 áreas e entra com o botão "Adicionar pacote". Instalações novas começam sem pacote; quem já usava o app continua com ele.
- **Assunto:** área, disciplina (opcional), etapa, prioridade, nível, descrição, dúvidas, anotações, links, diário de estudo, sessões com cronômetro, leituras e materiais, confirmação de domínio, ligações e histórico.
- **Subtemas:** cada subtema é um assunto próprio (com etapa, sessões e anotações), listado na página do assunto principal.
- **Integrações:** desafio prático no Laboratório, projeto no Portfólio, "Adicionar ao Quadro de Estudos" no Discovery, agendamento no Calendário e números reais na Evolução.

## Calendário

No menu principal, **Calendário** (endereço `#/calendario`), com visão da semana e do mês.

- **Compromisso de estudo:** assunto do Quadro e/ou disciplina (ou só um nome), dia, horário, duração e repetição: não repete, todo dia, toda semana no mesmo dia ou de segunda a sexta, com data final opcional.
- **Em cada dia:** estudar agora (começa o cronômetro), marcar como feito, reagendar só aquele dia, excluir só aquele dia, editar todos os dias ou excluir todos.
- Ao encerrar o cronômetro iniciado pelo compromisso, a sessão fica registrada e o dia, marcado como feito.
- Os prazos das atividades da Academia aparecem nos dias deles.
- O Início mostra o que está agendado para hoje. A página de cada assunto e de cada disciplina tem "Agendar no Calendário".

## Cronômetro de estudo

No Início, em **Academia > Sessões**, na página de cada assunto do Quadro e a partir dos compromissos do Calendário. Enquanto conta, aparece numa barra no alto de todas as telas.

- Escolha um assunto do Quadro de Estudos ou uma disciplina (ou estudo livre) e toque em **Começar**.
- **Pausar** e **Continuar**: o tempo pausado não conta. O cronômetro continua com o app fechado ou depois de recarregar.
- **Encerrar** grava a sessão na hora, com dia, horário de início e fim, pausas e tempo efetivo. O formulário que abre depois serve só para anotar o que estudou ou ajustar; fechar sem salvar não apaga a sessão.
- O cronômetro em andamento entra no backup.

## Banco local

- IndexedDB, acessado com Dexie. Nome do banco: `prisma`.
- Todo registro tem `id` (UUID), `createdAt` e `updatedAt`.
- As versões do banco ficam em `src/database/migrations/index.ts`. Para mudar índices ou tabelas, acrescente uma versão nova no fim da lista; nunca edite uma versão já publicada.
- A tabela `databaseMetadata` registra a versão atual, a data de criação e quando cada migração foi aplicada.
- Fotos, áudios e anexos ficam como `Blob` na tabela `mediaAssets`, com o dono indicado em `ownerType` e `ownerId`.
- Relações entre módulos (tema ↔ exercício, referência ↔ projeto, assunto do Mapa ↔ desafio etc.) ficam na tabela `relations`.
- Versão atual do banco: **5**. A versão 5 criou a tabela `studyEvents` (compromissos do Calendário). A versão 3 criou a tabela `studyTopics` (Quadro de Estudos, antes chamado Mapa de Estudos). A versão 4 criou a tabela `areas` e ligou formações, disciplinas e assuntos a elas (`areaId`), assuntos a disciplinas (`subjectId`) e subtemas ao assunto principal (`parentId`). A conversão está em `src/database/migrations/v4.ts` e também é aplicada a backups antigos ao restaurar.
- **Cópia antes de atualizar:** quando o banco do aparelho é de uma versão anterior, o app copia tudo para um banco separado (`prisma-copia-seguranca`) antes de atualizar. Em Configurações > Backup, a cópia pode ser baixada como backup (restaurável) ou apagada. "Excluir todos os dados" também a apaga.
- Erros de leitura e gravação viram mensagens claras para a usuária (`src/database/errors.ts`), por exemplo quando acaba o espaço.

## Política de armazenamento

- Nada é enviado para servidores: não há login, backend, nuvem ou sincronização.
- Na primeira abertura, o app pede armazenamento persistente ao navegador. Com ele, o Android não apaga os dados para liberar espaço. O Chrome costuma conceder com mais facilidade depois que o app é instalado.
- O app avisa quando o espaço livre fica baixo (menos de 300 MB ou mais de 85% da cota usada).
- Nenhum dado é apagado automaticamente.

## Backup e restauração

Em **Configurações > Backup e restauração**:

- **Exportar backup:** gera um ZIP com todos os registros, fotos, áudios, anexos e preferências. No Android, dá para baixar (vai para Downloads) ou compartilhar com outro app.
- **Restaurar backup:** o arquivo é conferido antes de qualquer alteração (formato, versão, presença de todos os arquivos, CRC do ZIP e SHA-256 de cada arquivo). Um resumo mostra o que há no backup. Depois você escolhe:
  - **Mesclar:** acrescenta o que falta e atualiza o que estiver mais recente no backup; nada é apagado.
  - **Substituir tudo:** apaga os dados atuais e deixa só os do backup.
  A restauração acontece numa única transação: se falhar no meio, nada muda.
- **Excluir todos os dados:** pede para digitar EXCLUIR e oferece exportar um backup antes.

Estrutura do ZIP: `manifesto.json` (versões, data, contagens e somas de verificação), `dados/<tabela>.json`, `midias/<id>.<extensão>`, `configuracoes.json` e `LEIA-ME.txt`. Backups de versões anteriores do banco são aceitos; backups feitos por uma versão mais nova do app são recusados com aviso.

## Limitações conhecidas

- Sem HTTPS, o celular não instala o app nem funciona offline (veja "Publicar no GitHub Pages").
- O foco é Android/Chrome. iPhone não foi testado.
- Câmera, gravação de áudio e PDF foram testados em navegador automatizado; falta testar no celular.
- PDF do portfólio e do currículo usa a impressão do navegador (Imprimir > Salvar como PDF).
