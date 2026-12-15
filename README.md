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
  modules/        uma pasta por área: dashboard, academia, discovery, laboratorio, diario-visual,
                  repertorio, portfolio, carreira, evolucao, configuracoes
  database/       db.ts (Dexie), migrations/ (versões do banco), repositories/ (leitura e gravação), errors.ts
  services/       armazenamento persistente e espaço disponível
  hooks/ utils/ types/
  data/           conteúdo offline: 64 temas do Discovery e 35 exercícios do Laboratório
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

## Mapa de Estudos

Em **Academia > Mapa de Estudos**, a versão digital do mural de cartolinas, com as seis etapas: Quero aprender, Na fila, Estudando agora, Preciso praticar, Já aprendi e Preciso revisar.

- **Quadro:** Kanban com as seis colunas no computador (arrastar e soltar ou botão Mover). No celular, uma etapa por vez, com as etapas numa faixa rolável e setas.
- **Biblioteca:** catálogo permanente com 152 assuntos em 12 áreas (A a L), mais os assuntos próprios. Os da biblioteca ficam fora do quadro até você escolher a etapa.
- **Minha Parede:** as cartolinas com os post-its e a lista do que escrever, mover ou retirar na parede física desde a última vez que você tocou em "Já atualizei a parede".
- **Página do assunto:** todos os campos do cartão, diário de estudo (o que estudei, aulas, dúvidas), sessões com cronômetro, leituras e materiais, confirmação de domínio, ligações e histórico de movimentações.
- **Integrações:** desafio prático no Laboratório, projeto no Portfólio, "Adicionar ao Mapa de Estudos" no Discovery e números reais na Evolução.

## Cronômetro de estudo

No Início, em **Academia > Estudo** e na página de cada assunto do Mapa.

- Escolha um assunto do Mapa de Estudos ou uma disciplina (ou estudo livre) e toque em **Começar**.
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
- Versão atual do banco: **3**. A versão 3 criou a tabela `studyTopics` (Mapa de Estudos) e o índice `studyTopicId` em `studySessions` e `academicTasks`.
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
