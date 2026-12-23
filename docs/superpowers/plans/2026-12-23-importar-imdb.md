# Importar do IMDb (item 5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Trazer CSV de notas, Watchlist e listas do IMDb para Assistidos e Quero assistir.

**Architecture:** O aparelho lê o CSV (`src/dominio/importacaoImdb.ts`) e manda lotes de 50 à função nova `importar_imdb`, que resolve cada id no TMDB (com cache em `imdb_map`) e grava com o token da pessoa. O app preenche `titles` pela ação `title` que já existe.

**Tech Stack:** Expo, expo-document-picker, expo-file-system, Supabase (Postgres, Edge Functions), Jest, Deno.

**Spec:** `docs/04-TRD-V2.md`, seção 5.

## Global Constraints

- Regras do `CLAUDE.md`. Textos: "Importar do IMDb", "Trocar pelas notas do IMDb", "Não achei a coluna de id do IMDb neste arquivo".
- Lotes de até 50 linhas, um por vez; até 5 chamadas simultâneas ao TMDB.
- Sem a opção de trocar, nada que já existe muda. Comentários e selos nunca são tocados.
- O arquivo não sobe para o Storage. Os testes usam só linhas inventadas.

## Decisões além do TRD

- Cabeçalho do CSV de notas confirmado em um arquivo real (136 linhas): `Const, Your Rating, Date Rated, Title, Title Type, Year`, data `AAAA-MM-DD`.
- `Title Type` vem traduzido ("Filme", "Série de TV", "Minissérie de televisão", "Curta"). Quem decide filme ou série é o TMDB; o texto só serve para contar episódios (`/epis[óo]d/i`).
- Lista: destino padrão "Quero assistir". Em "Assistidos sem nota", `watched_on` é hoje.
- A função não grava `titles`. O app chama `tmdb`/`title` para os importados (5 por vez), porque a tela de listas só preenche 6 títulos ausentes por carga.
- `expo-document-picker` na web e no app; só a leitura do texto muda (`lerArquivo.ts` / `.web.ts`).
- Não há CSV real de Watchlist nem de lista: as colunas são achadas pelo nome (`Const`, `Title`, `Title Type`).

## Review Focus

1. `import_id` de outra pessoa: a função recusa.
2. Trocar notas ligado: só `score` e `watched_on` mudam.
3. Importar nota de série que está "Em exibição": o gatilho tira da lista. Comportamento aceito, igual a marcar assistido no app.
4. Linha repetida no mesmo arquivo: conta uma vez.
5. Arquivo com BOM, `;` não, aspas com quebra de linha.

### Task 1: Leitura do CSV

**Files:** `src/dominio/importacaoImdb.ts`, `src/dominio/__tests__/importacaoImdb.test.ts`

**Interfaces:**
- `interface LinhaImdb { imdbId: string; titulo: string; nota: number | null; data: string | null; episodio: boolean }`
- `lerCsvImdb(texto: string, tipo: TipoImportacao): { linhas: LinhaImdb[]; erros: { linha: number; titulo: string; motivo: string }[] } | null` (`null` sem coluna `Const`)
- `type TipoImportacao = 'ratings' | 'watchlist' | 'list'`

- [ ] Testes: aspas e vírgula no campo, quebra de linha entre aspas, BOM, colunas em outra ordem, sem `Const` → `null`, id inválido, nota 0 e 11 viram erro (só em `ratings`), episódio marcado, repetida conta uma vez. FAIL, implementar, PASS, commit.

### Task 2: Banco e função

**Files:** `supabase/migrations/20261223220000_importar_imdb.sql`, `supabase/functions/importar_imdb/index.ts` e `index.test.ts`, `src/tipos/database.ts`

**Interfaces:**
- Tabelas `imdb_map` e `imdb_imports` como no TRD; `imdb_imports` com políticas de dono para `select` e `insert`.
- Pedido: `{ importId: string; substituir: boolean; linhas: { imdbId; titulo; nota; data }[] }`
- Resposta: `{ importados: { mediaType; tmdbId }[]; pulados: number; falhas: { imdbId; titulo; motivo }[] }`
- O destino vem da linha de `imdb_imports`, não do pedido.

- [ ] Testes Deno: sem login 401; importação de outra pessoa 404; mais de 50 linhas 400; id em cache não chama o TMDB; `not_found` vira falha; episódio é pulado; existente não muda; `substituir` envia só `score` e `watched_on`; Watchlist pula já assistido.
- [ ] Migration no banco local: outra pessoa não lê `imdb_imports`; `authenticated` não lê `imdb_map`.
- [ ] Commit. Publicar: `supabase db push --linked` (dry run antes) e `supabase functions deploy importar_imdb` (autorização pedida).

### Task 3: Hooks, tela e linha em Bastidores

**Files:** `src/dados/consultas/importacao.ts`, `src/dados/lerArquivo.ts`, `src/dados/lerArquivo.web.ts`, `app/importar.tsx`, `app/_layout.tsx`, `app/(abas)/ajustes.tsx`

**Interfaces:**
- `resumirPrevia(linhas: LinhaImdb[], estados: MapaEstadosUsuario, mapa: Map<string, {mediaType; tmdbId}>): { filmesESeries: number; episodios: number; jaNoApp: number }` — "já no app" só é conhecido para ids em cache; antes de importar, mostra títulos e episódios, e "já no app" sai no resumo final.
- `useImportarImdb()` → `{ importar(params), progresso: { feitos; total }, resumo, erro, tentarDeNovo() }`
- `useHistoricoImportacoes()`

- [ ] Testes: lotes de 50 em sequência; falha para a barra e "Tentar de novo" recomeça no lote que falhou; após o lote chama `title` para os importados; arquivo errado mostra a mensagem e desabilita Importar; resumo lista as puladas.
- [ ] `npx jest`, `tsc`, lint, format, Deno PASS. Commit.
