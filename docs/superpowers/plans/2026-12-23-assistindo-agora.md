# Assistindo agora (item 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Terceira lista pessoal "Em exibição", com temporada e episódio em que a pessoa parou.

**Architecture:** Tabela `watching_now` com RLS de dono e gatilhos para a `watchlist` e o fim do título. Regras puras em `src/dominio/assistindo.ts`; hooks em `src/dados/consultas/assistindo.ts`; folha de episódio usada pelo card e pela página do título.

**Tech Stack:** Expo/React Native, TanStack Query, Supabase (Postgres, RLS), Jest.

**Spec:** `docs/04-TRD-V2.md`, seção 1.

## Global Constraints

- Regras do `CLAUDE.md`: só componentes React Native, cores e fontes do tema, regra de negócio em `src/dominio` com teste antes da tela, telas sem `fetch`, botão com alvo de 44 px e `accessibilityLabel` em botão só com ícone.
- Textos: "Assistindo agora" (ação), "Em exibição" (aba), "+1 episódio", "Parar", "parado há X dias", "Dar nota à temporada".
- Uma linha por pessoa e título. Temporada 0 fora do seletor.
- "Parado" = sem mudança há 7 dias ou mais.
- Sem chamada nova ao TMDB. Sem push sem pedido. Produção só com autorização.

## Decisões além do TRD

- Série marcada inteira como assistida (`season_number` nulo) também sai de Em exibição.
- O gatilho de fim roda no insert e quando `watched_on` muda (o app grava com `upsert`). Editar nota antiga sem mudar a data não remove.
- Ícone no card: com 4 ícones, cada um cai de 34 para 22 px no card de 120 px do celular, mantendo `hitSlop` para o alvo de toque. No desktop, 30 px.

## Review Focus

1. Título assistido por inteiro: o ícone "Assistindo agora" continua disponível (reassistir).
2. Série sem `titles.details` ainda em cache: a folha abre com campos digitáveis, sem travar.
3. +1 em temporada sem total conhecido: avança o episódio e nunca pula de temporada.
4. +1 no último episódio da última temporada: fica na temporada e só oferece a nota.
5. Toque duplo em +1: botão desabilitado enquanto grava.

---

### Task 1: Regras puras

**Files:**
- Create: `src/dominio/assistindo.ts`
- Test: `src/dominio/__tests__/assistindo.test.ts`

**Interfaces:**
- Produces:
  - `interface Ponto { temporada: number; episodio: number }`
  - `interface TemporadaEpisodios { seasonNumber: number; episodeCount: number }`
  - `proximoEpisodio(temporadas: readonly TemporadaEpisodios[], atual: Ponto | null): Ponto`
  - `avancarEpisodio(temporadas: readonly TemporadaEpisodios[], atual: Ponto): { ponto: Ponto; temporadaAcabou: boolean }`
  - `diasParado(updatedAt: string, agora: Date): number | null` (null abaixo de 7 dias)
  - `rotuloEpisodio(temporada: number, episodio: number): string`

- [ ] **Step 1: Testes**

```ts
const T = [
  { seasonNumber: 0, episodeCount: 3 },
  { seasonNumber: 1, episodeCount: 2 },
  { seasonNumber: 2, episodeCount: 8 },
];
expect(proximoEpisodio(T, null)).toEqual({ temporada: 1, episodio: 1 });
expect(proximoEpisodio(T, { temporada: 1, episodio: 2 })).toEqual({ temporada: 2, episodio: 1 });
expect(avancarEpisodio(T, { temporada: 1, episodio: 1 })).toEqual({ ponto: { temporada: 1, episodio: 2 }, temporadaAcabou: false });
// marcar o último episódio visto encerra a temporada e aponta a próxima
expect(avancarEpisodio(T, { temporada: 1, episodio: 2 })).toEqual({ ponto: { temporada: 2, episodio: 1 }, temporadaAcabou: true });
expect(avancarEpisodio(T, { temporada: 2, episodio: 8 })).toEqual({ ponto: { temporada: 2, episodio: 9 }, temporadaAcabou: true });
expect(avancarEpisodio([], { temporada: 1, episodio: 5 })).toEqual({ ponto: { temporada: 1, episodio: 6 }, temporadaAcabou: false });
const agora = new Date('2026-12-23T12:00:00Z');
expect(diasParado('2026-12-17T12:00:00Z', agora)).toBeNull();
expect(diasParado('2026-12-16T12:00:00Z', agora)).toBe(7);
expect(rotuloEpisodio(2, 5)).toBe('T2 E5');
```

- [ ] **Step 2:** `npx jest assistindo` — FAIL (módulo não existe).
- [ ] **Step 3:** Implementar as cinco assinaturas. `proximoEpisodio(t, atual)` é `avancarEpisodio(t, atual).ponto`, ou T1 E1 sem `atual`.
- [ ] **Step 4:** `npx jest assistindo` — PASS.
- [ ] **Step 5:** Commit `feat(assistindo): regras de episódio e título parado`.

### Task 2: Banco

**Files:**
- Create: `supabase/migrations/20261223180000_assistindo_agora.sql`
- Modify: `src/tipos/database.ts`

**Interfaces:**
- Produces: tabela `watching_now(user_id, media_type, tmdb_id, season_number, episode_number, started_at, updated_at)`; coluna `profiles.show_watching boolean`.

- [ ] **Step 1:** Escrever a migration do TRD (seção 1, "Dados"), com 4 políticas de dono iguais às de `watchlist` e os gatilhos `watching_now_set_updated_at` e `watching_now_remove_from_watchlist`.
- [ ] **Step 2:** Gatilho de fim, `after insert or update on public.watch_entries`, que em update só age se `new.watched_on is distinct from old.watched_on`; apaga de `watching_now` quando `media_type = 'movie'`, `season_number is null`, ou `season_number = titles.season_count`.
- [ ] **Step 3:** `supabase db start; supabase db reset` — aplica sem erro.
- [ ] **Step 4:** Via `docker exec -i supabase_db_assiste-ai psql -U postgres`: outro usuário não lê nem altera a linha; marcar última temporada apaga; temporada do meio não apaga; update só de nota não apaga. Depois `supabase stop`.
- [ ] **Step 5:** Atualizar `database.ts`; `npx tsc --noEmit` limpo; commit `feat(assistindo): tabela watching_now e gatilhos`.

### Task 3: Hooks

**Files:**
- Create: `src/dados/consultas/assistindo.ts`
- Test: `src/dados/consultas/__tests__/assistindo.test.tsx`
- Modify: `src/dados/consultas/avaliacoes.ts` (`invalidarConsultasTitulo` invalida `['watching_now']`)

**Interfaces:**
- Consumes: `Ponto`, `TemporadaEpisodios` (Task 1); tabela `watching_now` (Task 2).
- Produces:
  - `interface ItemAssistindo { mediaType: 'movie' | 'tv'; tmdbId: number; title: string; year: number | null; posterPath: string | null; ponto: Ponto | null; temporadas: TemporadaEpisodios[]; updatedAt: string }`
  - `useAssistindoAgora(): { itens: ItemAssistindo[]; total: number; isLoading: boolean; isError: boolean; refetch: () => void }`
  - `useMarcarAssistindo()` mutação `{ mediaType, tmdbId, ponto: Ponto | null }`
  - `usePararAssistindo()` mutação `{ mediaType, tmdbId }`

`useAvancarEpisodio` do TRD não vira hook à parte: avançar é `useMarcarAssistindo` com o ponto de `avancarEpisodio`.

- [ ] **Step 1:** Testes: marcar faz upsert com `onConflict: 'user_id,media_type,tmdb_id'` e, sem o título em `titles`, chama antes a ação `title` da função `tmdb`; filme grava temporada e episódio nulos; parar apaga só de `watching_now`; a lista vem por `updated_at` desc com temporadas lidas de `titles.details`.
- [ ] **Step 2:** `npx jest consultas/__tests__/assistindo` — FAIL.
- [ ] **Step 3:** Implementar, no padrão de `listas.ts`. Sem atualização otimista: o ícone só muda quando a gravação confirma, e a falha mostra o aviso padrão.
- [ ] **Step 4:** PASS. **Step 5:** commit `feat(assistindo): hooks da lista Em exibição`.

### Task 4: Card, folha e página do título

**Files:**
- Create: `src/componentes/FolhaEpisodio.tsx`, `src/componentes/__tests__/FolhaEpisodio.test.tsx`
- Modify: `src/componentes/CardPoster.tsx`, `src/componentes/Icones.tsx` (`IconeProjecao`), `src/dados/consultas/acoesCard.ts`, `src/componentes/IngressoTitulo.tsx`, `app/titulo/`, `app/(abas)/index.tsx`, `app/(abas)/listas.tsx`, `app/pessoa/[id].tsx`

**Interfaces:**
- Consumes: hooks (Task 3), `proximoEpisodio` (Task 1).
- Produces:
  - `FolhaEpisodio(props: { visivel: boolean; titulo: string; temporadas: TemporadaEpisodios[]; inicial: Ponto; aoConfirmar(ponto: Ponto): void; aoFechar(): void })`
  - `AcoesCardPoster` ganha `assistindo: boolean` e `onAlternarAssistindo()`
  - `useAcoesCardTitulo()` devolve também `itemEpisodio`, `confirmarEpisodio(ponto)`, `fecharEpisodio()`

- [ ] **Step 1:** Testes: folha abre no ponto inicial e confirma o escolhido; sem temporadas aceita digitar; card mostra "Marcar {título} como Assistindo agora" / "Parar de assistir {título}"; filme marca com um toque; série abre a folha.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. Folha no estilo de `ModalClassificarRapido`. Página do título: botão "Assistindo agora"; quando na lista, "T2 E5", "+1 episódio" e "Parar".
- [ ] **Step 4:** `npx jest` inteiro PASS. **Step 5:** commit `feat(assistindo): ação no card e na página do título`.

### Task 5: Aba Em exibição

**Files:**
- Modify: `app/(abas)/listas.tsx`
- Test: `app/(abas)/__tests__/listas.test.tsx`

**Interfaces:**
- Consumes: Tasks 1, 3, 4.

- [ ] **Step 1:** Testes: aba "Em exibição (n)" entre Próximas atrações e Sessões vistas; linha com pôster, "T2 E5" ou "Filme", "+1 episódio" (só série), "Parar" e "parado há 7 dias"; +1 que encerra temporada mostra "Dar nota à temporada" e leva à página do título; lista vazia com texto próprio.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar; `AbaLista` ganha `'assistindo'`. +1 desabilitado enquanto grava.
- [ ] **Step 4:** `npx jest`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check` PASS. **Step 5:** commit `feat(assistindo): aba Em exibição`.

### Task 6: Publicação (com autorização)

- [ ] **Step 1:** `supabase db push --linked --dry-run` lista só a migration nova.
- [ ] **Step 2:** `supabase db push --linked`.

Vai antes de testar no aparelho: sem a tabela, a lista e os cards dão erro.
