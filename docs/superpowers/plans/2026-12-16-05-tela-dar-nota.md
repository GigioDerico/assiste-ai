# Tela 5 · Dar Nota Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar a Tela 5 (*Dar nota*) em `app/nota/[tipo]/[id].tsx` e conectar os botões de ação na Tela 3 (`Assistido`, `Incluir na lista`, `Dar nota`, `Desmarcar` com confirmação e clique nas temporadas de séries), gravando em `watch_entries` e `watchlist` com remoção automática de *Quero assistir*.

**Architecture:** Regras puras em `src/dominio/avaliacoes.ts` validam nota inteira `1..10`, comentário `<= 5000` chars, data ISO padrão de hoje e alvo de avaliação (`season_number: null` para filme/série inteira ou `1..N` para temporada). `src/componentes/Estrelas.tsx` renderiza 10 estrelas clicáveis em uma única linha. `src/dados/consultas/avaliacoes.ts` encapsula leituras e mutations no Supabase, invalidando as queries de título, listas e busca.

**Tech Stack:** Supabase Postgres (`watch_entries`, `watchlist`), TanStack Query mutations, Expo Router modal (`presentation: 'modal'`), Jest + RNTL.

**Spec:** [2026-12-16-assiste-ai-mvp-design.md](../specs/2026-12-16-assiste-ai-mvp-design.md)

## Global Constraints

- Nota é inteira de `1` a `10`; o botão *Salvar nota* fica desabilitado até o usuário escolher uma estrela (`N5`).
- *Cancelar* fecha o modal sem alterar nada (`N5`).
- Tocar em *Assistido* na Tela 3 grava imediatamente `score: null` em `watch_entries` (o que aciona o gatilho SQL para remover da `watchlist`) e abre o modal *Dar nota*; se cancelar, o título permanece assistido sem nota.
- *Desmarcar* exige confirmação antes de apagar o registro de `watch_entries`.
- Em séries, a nota da série inteira (`season_number = null`) e de cada temporada (`season_number >= 1`) são registros independentes (`N4`).

## Review Focus

- **Cancelar após tocar em *Assistido*:** o título deve permanecer marcado como assistido (com `score: null`) na Tela 3; cancelar só descarta a edição da nota/comentário não salva. Teste na Task 3 e Task 4.
- **Comentário > 5.000 caracteres ou data futura/inválida (`YYYY-MM-DD`):** validação no domínio impede envio fora do padrão do `CHECK` do Postgres (`char_length(comment) <= 5000`). Teste na Task 1.
- **Seletor de temporada trocado dentro do modal (`N4`):** ao alternar de `Série inteira` para `Temporada 2` (ou abrir via `?temporada=2`), o formulário carrega a nota/comentário/data já existentes daquela temporada (ou limpo se ainda não avaliada). Teste na Task 3.
- **10 estrelas numa linha em tela estreita (360–390 px):** usar layout `flexDirection: 'row'` com `flex: 1` por estrela e altura mínima `48` px, cada botão com `accessibilityLabel="Nota N"`. Teste na Task 2.
- **Remoção automática de *Quero assistir*:** ao marcar *Assistido* ou salvar nota de uma temporada, invalidar `watchlist` e `watch_entries` para refletir o gatilho do banco imediatamente na UI. Teste na Task 3.

---

## File Structure

- Create: `src/dominio/avaliacoes.ts` & `src/dominio/__tests__/avaliacoes.test.ts` — validação de nota `1..10`, comentário, data `YYYY-MM-DD`, alvo série/temporada.
- Create: `src/componentes/Estrelas.tsx` & `src/componentes/__tests__/Estrelas.test.tsx` — 10 estrelas interativas em uma linha.
- Create: `src/dados/consultas/avaliacoes.ts` & `src/dados/consultas/__tests__/avaliacoes.test.tsx` — hooks `useEstadoTitulo`, `useMarcarAssistido`, `useSalvarNota`, `useDesmarcarAssistido`, `useToggleQueroAssistir`.
- Create: `app/nota/[tipo]/[id].tsx` & `app/nota/__tests__/nota.test.tsx` — Tela 5 (*Dar nota*).
- Modify: `app/_layout.tsx` — registrar rota `nota/[tipo]/[id]` com `presentation: 'modal'`.
- Modify: `app/titulo/[tipo]/[id].tsx` — conectar `Assistido`, `Incluir na lista`, `Dar nota`, `Desmarcar` (com confirmação), exibição de `Sua nota` em `FaixaDeNotas` e clique em cada temporada.

---

### Task 1: Regras de domínio de avaliações (`src/dominio/avaliacoes.ts`)

**Files:**
- Create: `src/dominio/avaliacoes.ts`
- Test: `src/dominio/__tests__/avaliacoes.test.ts`

**Interfaces:**
- Produces (`src/dominio/avaliacoes.ts`):
  - `dataHojeIso(): string`
  - `validarEntradaNota(entrada: { nota: number | null; comentario: string; dataIso: string; mediaType: 'movie' | 'tv'; temporada: number | null }): { ok: true } | { ok: false; erro: string }`
  - `formatarDataCurtaPtBr(dataIso: string): string` (ex.: `'16 de dez.'` ou `'hoje'`)

- [ ] **Step 1: Escrever testes cobrindo nota `null`, nota fora de `1..10`, comentário > 5000, temporada em filme rejeitada e formatação de data**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/dominio/__tests__/avaliacoes.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/dominio/avaliacoes.ts`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/dominio/__tests__/avaliacoes.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/avaliacoes.ts src/dominio/__tests__/avaliacoes.test.ts
git commit -m "feat: add rating and watch entry validation domain rules"
```

---

### Task 2: Componente `Estrelas` (10 estrelas em linha única)

**Files:**
- Create: `src/componentes/Estrelas.tsx`
- Test: `src/componentes/__tests__/Estrelas.test.tsx`

**Interfaces:**
- Consumes: `useTema()` (`tema.cor.estrela`).
- Produces (`src/componentes/Estrelas.tsx`): `Estrelas({ valor: number | null; aoSelecionar: (nota: number) => void })`

- [ ] **Step 1: Escrever teste verificando 10 botões acessíveis (`Nota 1`..`Nota 10`) e seleção da estrela 8**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/componentes/__tests__/Estrelas.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/componentes/Estrelas.tsx` usando `Svg`/`Path` (estrela de `prototipo/Telas.dc.html`) e `minHeight: 48`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/componentes/__tests__/Estrelas.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/Estrelas.tsx src/componentes/__tests__/Estrelas.test.tsx
git commit -m "feat: add 10-star single-row Estrelas component"
```

---

### Task 3: Hooks de escrita e leitura em `watch_entries` e `watchlist`

**Files:**
- Create: `src/dados/consultas/avaliacoes.ts`
- Test: `src/dados/consultas/__tests__/avaliacoes.test.tsx`

**Interfaces:**
- Consumes: `supabase`, `useSession`, `validarEntradaNota`.
- Produces (`src/dados/consultas/avaliacoes.ts`):
  - `useEstadoTitulo(mediaType: 'movie' | 'tv', tmdbId: number)` -> `{ registros: WatchEntryRow[]; naLista: boolean; isLoading: boolean }`
  - `useMarcarAssistido()` -> upsert em `watch_entries` (`season_number: null`) garantindo existência do título em `titles` se necessário e invalidando `watchlist`
  - `useSalvarNota()` -> upsert em `watch_entries` com `score`, `comment`, `watched_on`, `season_number`
  - `useDesmarcarAssistido()` -> delete do registro da obra/temporada em `watch_entries`
  - `useToggleQueroAssistir()` -> insert/delete em `watchlist`

- [ ] **Step 1: Escrever testes dos hooks (upsert `watch_entries` invalida `watchlist`, `useSalvarNota` recusa `score === null`)**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/dados/consultas/__tests__/avaliacoes.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/dados/consultas/avaliacoes.ts`**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/dados/consultas/__tests__/avaliacoes.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/dados/consultas/avaliacoes.ts src/dados/consultas/__tests__/avaliacoes.test.tsx
git commit -m "feat: add TanStack Query hooks for watch_entries and watchlist"
```

---

### Task 4: Construir Tela 5 · Dar nota (`app/nota/[tipo]/[id].tsx`) e conectar na Tela 3

**Files:**
- Create: `app/nota/[tipo]/[id].tsx`
- Modify: `app/_layout.tsx`
- Modify: `app/titulo/[tipo]/[id].tsx`
- Test: `app/nota/__tests__/nota.test.tsx`

**Interfaces:**
- Consumes: `Estrelas`, `Botao`, `useEstadoTitulo`, `useSalvarNota`, `useMarcarAssistido`, `useDesmarcarAssistido`, `useToggleQueroAssistir`.
- Produces: modal `/nota/[tipo]/[id]` (com query `?temporada=N`) cobrindo `N1`–`N5` e integração completa de `T3` e `T6` na Tela 3.

- [ ] **Step 1: Escrever testes do modal *Dar nota* (`Salvar nota` desabilitado sem estrela, seletor de temporada em série, troca de data, `Cancelar` não salva)**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest app/nota/__tests__/nota.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `app/nota/[tipo]/[id].tsx`, registrar modal em `app/_layout.tsx` e ligar ações (`Assistido`, `Incluir na lista`, `Dar nota`, `Desmarcar` com `Alert.alert` / confirmação cross-platform, e clique nas temporadas) em `app/titulo/[tipo]/[id].tsx`**

- [ ] **Step 4: Rodar suíte completa, `tsc` e `expo export -p web`**

Run: `npx jest && npx tsc --noEmit && npx expo export -p web`
Expected: PASS; testar no navegador marcar *Oppenheimer* como assistido, salvar nota, e em *Peaky Blinders* avaliar série inteira e Temporada 2 separadamente.

- [ ] **Step 5: Commit**

```bash
git add app/nota/ app/_layout.tsx app/titulo/[tipo]/[id].tsx
git commit -m "feat: implement Dar nota modal and wire Watch/Watchlist actions on Titulo (T3, N1-N5)"
```
