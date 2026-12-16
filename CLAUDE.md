# PRISMA — instruções para o Claude Code

Leia antes de qualquer tarefa:

1. `docs/especificacao.md`: a especificação original do produto. A seção 20 define a forma de trabalho. Onde ela conflitar com as regras abaixo (feita para uma pessoa, de Marketing, sem login), valem as regras abaixo e o plano da auditoria de 15/12/2026 (resumido no DEVELOPMENT.md).
2. `DEVELOPMENT.md`: etapa atual, o que está feito, decisões técnicas e próximos passos. Atualize ao fim de cada etapa.

## Regras do projeto

- Custo zero (decisão de 15/12/2026): o app não pode gerar custo nenhum. Nada de serviço pago, servidor próprio ou chave de API.
- Local-first: tudo funciona offline no aparelho. A sincronização entre aparelhos (fase 6) será pelo Google Drive de cada pessoa, com login pela conta Google; até lá, não há login nem nuvem.
- IA só pelo caminho "Copiar para sua IA": o app monta o pedido, a pessoa cola na IA que já usa e traz a resposta de volta. Sem chave de API no app.
- O PRISMA serve para qualquer área de conhecimento. Conteúdo pronto de uma área (como o de Marketing) é pacote opcional, nunca padrão.
- Nunca invente dados profissionais (clientes, resultados, métricas, experiências, prêmios). Campo sem informação fica vazio ou marcado como hipótese/esperado.
- Não use dados de exemplo como se fossem da usuária. Conteúdo da biblioteca (temas do Discovery, exercícios) fica em `src/data/` e é identificado como `origin: 'biblioteca'`.
- Trabalhe por etapas. Não declare pronto o que só existe visualmente.
- Interface e textos em português do Brasil, frase com inicial maiúscula, verbos claros nos botões.

## Convenções de código

- Alias `@/` aponta para `src/`.
- Banco: `src/database/db.ts`. Para mudar tabelas ou índices, acrescente uma versão em `src/database/migrations/index.ts`; nunca edite versões existentes.
- Leitura e gravação passam pelos repositórios (`src/database/repositories`), que cuidam de id, datas e mensagens de erro.
- Use `useLiveQuery` (dexie-react-hooks) para telas que mostram dados do banco.
- Formulários: descreva os campos (`FieldDef`) e use `EntityFormSheet`. Ao mesclar com padrões, use `definedOnly`.
- Mídias em formulários: `useDraftMedia` + `MediaField` (apaga o que foi adicionado se a usuária cancelar).
- Ligações entre módulos: `link`/`unlink` em `src/services/entities.ts` e o painel `RelatedPanel`.
- Exclusões com dependentes: `deleteWithDependents`.
- Avisos: `useToast()`. Ações destrutivas: `useConfirm()` antes de executar.
- Componentes visuais em `src/components/ui`; cores só pelos tokens (`bg-surface`, `text-muted`, `text-accent` etc.), nunca hex soltos.
- A faixa espectral (`spectrum`, `SpectrumRule`) é a assinatura visual: use com parcimônia.

## Comandos

- `npm run dev` · `npm run build` · `npm test` · `npm run test:e2e` · `npm run typecheck`
- Antes de encerrar uma etapa: `npm run build`, `npm test` e `npm run test:e2e` precisam passar.

## Publicação

- O app é publicado no GitHub Pages pelo fluxo `.github/workflows/publicar.yml` a cada push na branch `main`.
- O endereço deve permanecer o mesmo: os dados da usuária ficam ligados a ele no celular.
- Antes de qualquer mudança no formato do banco, garanta que backups antigos continuam restauráveis (`src/services/backup.ts` e `tests/unit/backup.test.ts`).
