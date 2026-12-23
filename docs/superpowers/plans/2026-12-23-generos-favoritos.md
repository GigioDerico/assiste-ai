# Gêneros favoritos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (sem subagentes, escolha do usuário). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A pessoa escolhe de 1 a 5 gêneros e a Bilheteria mostra a faixa "Para você".

**Architecture:** Duas colunas em `profiles`. A faixa usa a ação `discover` da função `tmdb`, com um modo novo "qualquer um dos gêneros". A filtragem e a mistura ficam em `src/dominio/generos.ts`.

**Spec:** `docs/04-TRD-V2.md`, seção 4.

## Global Constraints

- Regras do `CLAUDE.md`.
- De 1 a 5 gêneros, na ordem de escolha; a faixa tem no máximo 20 títulos.
- A busca atual não muda: sem `genreMode`, o `discover` continua unindo gêneros com `,`.
- Publicar em produção só com autorização. Nunca commitar `docs/assiste-ai-telas`. Sem push.
- Todo commit termina com `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`.

## Review Focus

1. `usePerfil` pede colunas que ainda não existem: o perfil inteiro quebra. A migration vai antes do código do app (Task 3 antes da Task 4).
2. Erro ao ler o perfil não pode mandar a pessoa para a tela de gêneros (Task 4).
3. Só gêneros sem série (ex.: Terror) não pode trazer séries de qualquer gênero (Task 2).
4. Quem abre a tela pela Carteirinha vê os gêneros já marcados e volta para a Carteirinha (Task 4).
5. Com o filtro Filmes ou Séries da Bilheteria, a faixa mostra só esse tipo (Task 4).

---

### Task 1: Regras da faixa

**Files:** Modify `src/dominio/generos.ts`; Test `src/dominio/__tests__/generos.test.ts`

**Produces:**
- `MAX_GENEROS_FAVORITOS = 5`
- `alternarGeneroFavorito(ids: readonly string[], id: string): string[]` — marca no fim da ordem, desmarca, e ignora o sexto.
- `montarFaixaParaVoce<T extends { kind: string; id: number }>(resultados: readonly T[], estados: MapaEstadosUsuario, limite: number): T[]` — tira repetidos (tipo e id), pessoas, assistidos e itens de Quero assistir; intercala filme e série mantendo a ordem de cada tipo.

- [ ] Testes que falham: ordem de escolha; sexto ignorado; repetido sai; assistido e `naLista` saem; `[m1,m2,m3,s1]` vira `[m1,s1,m2,m3]`; respeita o limite.
- [ ] `npx jest src/dominio/__tests__/generos.test.ts` → falha; implementar; passa.
- [ ] Commit `feat(generos): regras da faixa Para você`.

### Task 2: Banco e função `tmdb`

**Files:** Create `supabase/migrations/20261223150000_generos_favoritos.sql` (SQL da seção 4 do TRD); Modify `supabase/functions/tmdb/index.ts` e o teste; Test `src/dominio/__tests__/generos.test.ts`

**Produces:** `discover` aceita `genreMode?: 'any'`; com ele, os ids vão unidos por `%7C`.

- [ ] Testes que falham: com `genreMode: 'any'` a URL tem `with_genres=27%7C35`; sem ele, `27,35`; só Terror com `filter: 'all'` não chama `/discover/tv`; a lista de ids do `check` na migration é igual a `GENEROS_UNIFICADOS`.
- [ ] Implementar; `deno test --no-lock --allow-env --allow-net supabase/functions` e `npx jest` passam.
- [ ] `supabase db start`, conferir que as migrations aplicam e que 6 gêneros ou um id inventado são recusados; `supabase stop`.
- [ ] Commit `feat(generos): colunas no perfil e discover por qualquer gênero`.

### Task 3: Publicação (autorização do usuário)

- [ ] `supabase db push --linked --dry-run` lista só `20261223150000_generos_favoritos.sql`; se listar outra, parar.
- [ ] `supabase db push --linked` e depois `supabase functions deploy tmdb`.

### Task 4: Tela de gêneros, Carteirinha e Bilheteria

**Files:**
- Create: `app/generos.tsx`, `app/__tests__/generos.test.tsx`
- Modify: `app/_layout.tsx`, `app/(abas)/perfil.tsx`, `app/(abas)/index.tsx`, `src/dados/consultas/perfil.ts`, `src/dados/consultas/busca.ts` e os testes de cada um

**Produces:**
- `usePerfil` devolve `favoriteGenres: string[]` e `genresPromptedAt: string | null`; `useAtualizarPerfil` aceita os dois.
- `useParaVoce(generos: string[], filtro: FiltroBusca)` — `discover` com `genreMode: 'any'`, `staleTime` de 1 hora; se a faixa ficar vazia, pede a página 2 uma vez; erro some sem aviso.

Comportamento:
- `app/generos.tsx`: 18 chips de 44 px, contador "n de 5", botões Salvar (desativado sem escolha) e Pular (no primeiro acesso) ou Voltar (vindo da Carteirinha). Salvar e Pular gravam `genres_prompted_at`. Falha ao gravar mostra erro e não sai da tela.
- `_layout.tsx`: com sessão, perfil carregado sem erro e `genresPromptedAt` vazio, vai para `/generos`, menos a partir de `senha` e `entrar`. Vale também para os membros atuais, uma vez.
- Carteirinha: linha "Gêneros favoritos" com os nomes e o botão Editar.
- Bilheteria: faixa "Para você" depois de Vistos por último e antes de Próximas atrações; some sem gênero, sem resultado ou com erro.

- [ ] Testes que falham para cada item acima; implementar.
- [ ] `npx jest`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check` passam.
- [ ] Commit `feat(generos): tela de escolha e faixa Para você`.
