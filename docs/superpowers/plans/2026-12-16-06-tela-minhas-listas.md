# Tela 6 · Minhas Listas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar a Tela 6 (*Minhas listas*) com as abas *Assistidos* (ordenado por data decrescente, resumo com quantidade e média, suporte a séries avaliadas só por temporada como `"T2 · nota 8"`) e *Quero assistir* (ordenado por inclusão decrescente, com ação de remover), além de exibir o estado do usuário nos cards da Busca (`B3`) e da Filmografia (`P3`).

**Architecture:** `src/dominio/listas.ts` consolida registros de `watch_entries` por obra (regra da série com/sem nota da série inteira), calcula quantidade e média das notas (ignorando assistidos sem nota na média), e resolve o badge de estado (`Assistido · sua nota 9`, `Assistido`, `Na lista Quero assistir`) por `(mediaType, tmdbId)`. `src/dados/consultas/listas.ts` busca `watch_entries` e `watchlist` com join em `titles` e expõe `useAssistidos`, `useQueroAssistir` e `useEstadoTitulosUsuario`.

**Tech Stack:** Supabase Postgres (`watch_entries`, `watchlist`, `titles`), TanStack Query, Expo Router, Jest + RNTL.

**Spec:** [2026-12-16-assiste-ai-mvp-design.md](../specs/2026-12-16-assiste-ai-mvp-design.md)

## Global Constraints

- As duas abas são fixas: *Assistidos* e *Quero assistir* (`L1`); nenhuma funcionalidade de criar/renomear/apagar listas.
- A nota da série inteira **nunca** é calculada pela média das temporadas; se existir apenas nota de temporada (ex.: Temporada 2 = 8), mostrar `"T2 · nota 8"` (`L2`).
- Cada item em *Assistidos* e *Quero assistir* navega para `/titulo/[tipo]/[id]` (`L4`).
- Remover de *Quero assistir* funciona direto na aba sem precisar abrir o título (`L3`).

## Review Focus

- **Série com nota da série inteira + notas de temporada:** deve aparecer uma única vez na lista *Assistidos* usando a nota da série inteira (não duplicar por temporada) e a data mais recente relevante. Teste na Task 1.
- **Série avaliada apenas por temporada (sem registro `season_number: null`):** deve entrar em *Assistidos* mostrando `"T2 · nota 8"` (temporada avaliada mais recente/alta) e não quebrar o cálculo da média. Teste na Task 1.
- **Assistidos sem nota (`score === null`):** entram na contagem de títulos assistidos, exibem `–` no badge de nota e **não** puxam a média para baixo. Teste na Task 1.
- **Média com lista vazia:** quando há 0 notas numéricas, não exibir `NaN`; omitir média ou mostrar apenas `"0 títulos assistidos"`. Teste na Task 1 e Task 3.
- **Estado `B3` sincronizado após ação no título:** quando o usuário inclui/remove de *Quero assistir* ou dá nota na Tela 3/5, ao voltar à aba *Busca* ou *Pessoa* os badges atualizam via invalidação de query. Teste na Task 2 e Task 4.

---

## File Structure

- Create: `src/dominio/listas.ts` & `src/dominio/__tests__/listas.test.ts` — consolidação de *Assistidos*, cálculo de média, ordenação e resolução de badges `B3`/`P3`.
- Create: `src/dados/consultas/listas.ts` & `src/dados/consultas/__tests__/listas.test.tsx` — hooks `useAssistidos`, `useQueroAssistir`, `useEstadoTitulosUsuario`.
- Modify: `app/(abas)/listas.tsx` & create `app/(abas)/__tests__/listas.test.tsx` — Tela 6 (*Minhas listas*).
- Modify: `app/(abas)/index.tsx` — exibir badge `B3` (*Assistido · sua nota N* / *Na lista Quero assistir*) nos resultados da Busca e em *Vistos por último*.
- Modify: `app/pessoa/[id].tsx` — exibir `Sua nota N` / `Assistido` / `Quero assistir` em cada linha da filmografia (`P3`).

---

### Task 1: Regras de domínio de listas e consolidação de séries (`src/dominio/listas.ts`)

**Files:**
- Create: `src/dominio/listas.ts`
- Test: `src/dominio/__tests__/listas.test.ts`

**Interfaces:**
- Produces (`src/dominio/listas.ts`):
  - `consolidarAssistidos(registros: RegistroAssistidoComTitulo[]): { itens: ItemListaAssistido[]; total: number; mediaNotas: number | null }`
  - `resolverEstadoTitulo(mediaType: 'movie' | 'tv', tmdbId: number, mapaEstados: MapaEstadosUsuario): string | null` (ex.: `'Assistido · sua nota 9'`, `'Assistido'`, `'Na lista Quero assistir'`, `null`)

- [ ] **Step 1: Escrever testes unitários para série só com temporada (`T2 · nota 8`), série inteira + temporada sem duplicar, assistido sem nota fora da média e 0 notas sem `NaN`**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/dominio/__tests__/listas.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/dominio/listas.ts`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/dominio/__tests__/listas.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/listas.ts src/dominio/__tests__/listas.test.ts
git commit -m "feat: add watched consolidation, average calculation, and status badge rules"
```

---

### Task 2: Hooks `useAssistidos`, `useQueroAssistir` e `useEstadoTitulosUsuario`

**Files:**
- Create: `src/dados/consultas/listas.ts`
- Test: `src/dados/consultas/__tests__/listas.test.tsx`

**Interfaces:**
- Consumes: `supabase`, `useSession`, `consolidarAssistidos`.
- Produces (`src/dados/consultas/listas.ts`):
  - `useAssistidos()`
  - `useQueroAssistir()`
  - `useEstadoTitulosUsuario()` (mapa rápido para Busca e Filmografia)

- [ ] **Step 1: Escrever testes dos hooks (ordenação `watched_on desc` e `added_at desc`, remoção da `watchlist`)**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/dados/consultas/__tests__/listas.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/dados/consultas/listas.ts`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/dados/consultas/__tests__/listas.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/dados/consultas/listas.ts src/dados/consultas/__tests__/listas.test.tsx
git commit -m "feat: add TanStack Query hooks for Minhas listas and user title status"
```

---

### Task 3: Construir Tela 6 · Minhas listas (`app/(abas)/listas.tsx`)

**Files:**
- Modify: `app/(abas)/listas.tsx`
- Test: `app/(abas)/__tests__/listas.test.tsx`

**Interfaces:**
- Consumes: `useAssistidos`, `useQueroAssistir`, `useToggleQueroAssistir`, `Poster`, `Cartao`, `useTema()`.
- Produces: tela `/listas` cobrindo `L1`–`L4` conforme `prototipo/Telas.dc.html` (Seção 6 · Minhas listas).

- [ ] **Step 1: Escrever testes da Tela 6 (troca entre abas `Assistidos (N)` e `Quero assistir (N)`, resumo com média, remoção de item em Quero assistir, navegação ao título)**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest app/(abas)/__tests__/listas.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `app/(abas)/listas.tsx`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest app/(abas)/__tests__/listas.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/(abas)/listas.tsx app/(abas)/__tests__/listas.test.tsx
git commit -m "feat: implement Minhas listas screen (L1-L4)"
```

---

### Task 4: Integrar badges de estado na Tela 2 (Busca `B3`) e Tela 4 (Filmografia `P3`)

**Files:**
- Modify: `app/(abas)/index.tsx`
- Modify: `app/pessoa/[id].tsx`
- Modify: `app/(abas)/__tests__/busca.test.tsx`
- Modify: `app/pessoa/__tests__/pessoa.test.tsx`

**Interfaces:**
- Consumes: `useEstadoTitulosUsuario`, `resolverEstadoTitulo`.

- [ ] **Step 1: Atualizar testes de Busca e Pessoa para afirmar exibição do badge de estado (`Assistido · sua nota 9` / `Na lista Quero assistir`)**

- [ ] **Step 2: Rodar testes para confirmar falha**

Run: `npx jest app/(abas)/__tests__/busca.test.tsx app/pessoa/__tests__/pessoa.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Conectar `useEstadoTitulosUsuario` em `app/(abas)/index.tsx` e `app/pessoa/[id].tsx`**

- [ ] **Step 4: Rodar suíte completa, `tsc` e `expo export -p web`**

Run: `npx jest && npx tsc --noEmit && npx expo export -p web`
Expected: PASS; validar no navegador que ao marcar/avaliar um título da lista *Quero assistir*, ele sai de *Quero assistir*, aparece em *Assistidos* e atualiza o status na *Busca* e na *Filmografia*.

- [ ] **Step 5: Commit**

```bash
git add app/(abas)/index.tsx app/pessoa/[id].tsx app/(abas)/__tests__/busca.test.tsx app/pessoa/__tests__/pessoa.test.tsx
git commit -m "feat: display user watch/watchlist status in Busca and Pessoa filmography (B3, P3)"
```
