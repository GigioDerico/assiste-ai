# Na sala agora (item 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Bloco "Na sala agora" na Bilheteria com o que os membros estão assistindo.

**Architecture:** Função `assistindo_agora_feed` (`security definer`) é o único caminho para ler linhas de outras pessoas. Um hook, um componente e a chave em Bastidores.

**Spec:** `docs/04-TRD-V2.md`, seção 2.

## Global Constraints

- Regras do `CLAUDE.md`. Textos: "Na sala agora", "Ver todos", "Mostrar o que estou assistindo".
- Até 20 itens no bloco, 100 em "Ver todos", últimos 7 dias, mais recente primeiro.
- Só o número do episódio, nunca o nome.
- `profiles.show_watching` já existe (migration do item 1).

## Decisões além do TRD

- Ordem da Bilheteria: "Na sala agora" logo depois da busca, antes de "Em cartaz esta semana".
- Sem o item 3, foto e pôster abrem o título.

## Review Focus

1. Pessoa sem foto: aparece a inicial.
2. Data no futuro (relógio do aparelho atrasado): "agora".
3. O próprio usuário aparece no feed, como os outros.
4. Chave desligada: some do feed, a lista continua.
5. Falha da função: só o bloco mostra erro.

### Task 1: Tempo relativo

**Files:** `src/dominio/assistindo.ts`, `src/dominio/__tests__/assistindo.test.ts`
**Interfaces:** `tempoRelativo(updatedAt: string, agora: Date): string`

- [ ] Testes: menos de 1 min ou futuro → "agora"; 5 min → "há 5 min"; 2 h → "há 2 h"; 30 h → "ontem"; 3 dias → "há 3 dias". FAIL, implementar, PASS, commit.

### Task 2: Função no banco

**Files:** `supabase/migrations/20261223200000_feed_assistindo.sql`, `src/tipos/database.ts`
**Interfaces:** `assistindo_agora_feed(limite int)` como no TRD, com `revoke` também de `anon`.

- [ ] No banco local: outro membro vê a linha; `show_watching = false` some; linha de 8 dias some; `select` direto em `watching_now` de outra pessoa devolve 0; `anon` não executa.
- [ ] Commit. `supabase db push --linked --dry-run` lista só esta; aplicar (autorização pedida).

### Task 3: Bloco, "Ver todos" e chave

**Files:**
- `src/dados/consultas/assistindo.ts`: `useAssistindoAgoraFeed(limite)` → `{ itens: ItemFeed[]; isLoading; isError; refetch }`, `staleTime` 60 s, recarrega ao voltar para a tela
- `src/componentes/NaSalaAgora.tsx` (bloco e item)
- `app/assistindo.tsx` (lista completa)
- `app/(abas)/index.tsx`, `app/(abas)/ajustes.tsx`, `src/dados/consultas/perfil.ts` (`showWatching`)

- [ ] Testes primeiro: item mostra nome, "T2 E5" ou "Filme", tempo; pôster e foto abrem o título; vazio não renderiza; erro mostra "Tentar novamente"; a chave grava `show_watching` e invalida o feed.
- [ ] `npx jest`, `tsc`, lint, format PASS. Commit.
