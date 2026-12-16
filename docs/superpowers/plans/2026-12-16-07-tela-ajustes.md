# Tela 7 · Ajustes e Temas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar os outros 3 temas (*Romance*, *Suspense e terror*, *Dica Streaming*), carregar as 8 famílias `@expo-google-fonts`, validar contraste WCAG >= 4,5:1 em todos os 4 temas por teste automatizado, sincronizar preferências com `profiles` (`theme` e `show_translate`) e construir a Tela 7 (*Ajustes*) com créditos TMDB/OMDb.

**Architecture:** Cada tema vive em seu próprio arquivo tipado (`src/temas/romance.ts`, `suspense.ts`, `dica.ts`) implementando a interface `Tema`. `src/dados/consultas/perfil.ts` lê e grava `profiles` (sincronizando `ThemeProvider` no login e guardando cache local). O toggle `show_translate` controla a exibição padrão do botão *Traduzir* em `BlocoTraduzivel` nas resenhas (`A2`). O botão *Importar notas do IMDb (CSV)* permanece oculto conforme `A5`.

**Tech Stack:** `@expo-google-fonts/*`, `expo-font`, `ThemeProvider`, Supabase Postgres (`profiles`), Jest + RNTL.

**Spec:** [2026-12-16-assiste-ai-mvp-design.md](../specs/2026-12-16-assiste-ai-mvp-design.md)

## Global Constraints

- Todos os 4 temas compartilham exatamente o mesmo layout e a mesma interface `Tema`; trocar de tema não altera estrutura de tela.
- Contraste mínimo `4,5:1` obrigatório para `cor.texto` e `cor.textoSuave` sobre `cor.fundo` e `cor.superficie`, e `cor.sobreDestaque` sobre `cor.destaque`, nos 4 temas.
- Seção *Fontes dos dados* deve incluir o logo oficial do TMDB, o texto literal `"This product uses the TMDB API but is not endorsed or certified by TMDB."` e o crédito `"Notas do IMDb, Rotten Tomatoes e Metacritic pela OMDb API."` (`A4`).
- Item *Importar notas do IMDb (CSV)* do protótipo **não** deve aparecer no MVP (`A5`).

## Review Focus

- **Contraste no tema *Dica Streaming* (`#0B2A3F` sobre `#38B6FF`):** o TRD sinaliza explicitamente conferir a legibilidade do texto secundário sobre `cor.fundo` azul-céu; o teste WCAG (`>= 4,5:1`) deve verificar essa combinação exata e ajustar apenas se necessário antes de liberar. Teste na Task 1.
- **Persistência do tema ao sair e entrar novamente (`A1`):** ao fazer login, o tema salvo em `profiles.theme` deve sobrescrever o padrão e atualizar o armazenamento local para que o próximo boot abra direto no tema certo. Teste na Task 3.
- **Chave `Mostrar botão Traduzir nas resenhas` (`A2`):** quando desligada (`show_translate = false`), `BlocoTraduzivel` em resenhas não exibe o botão *Traduzir*. Teste na Task 3 e Task 4.
- **Sair da conta (`A3`):** tocar em *Sair* encerra a sessão (`useSession().sair()`) e redireciona para `/entrar`. Teste na Task 4.
- **Item CSV escondido (`A5`):** garantir por asserção no teste de tela que `"Importar notas do IMDb"` não é renderizado em Ajustes. Teste na Task 4.

---

## File Structure

- Create: `src/temas/romance.ts`, `src/temas/suspense.ts`, `src/temas/dica.ts`, `src/temas/indice.ts` — definições completas dos 4 temas.
- Create: `src/temas/__tests__/contraste.test.ts` — cálculo de luminância relativa WCAG 2.1 e asserções `>= 4.5` para os 4 temas.
- Modify: `src/temas/ThemeProvider.tsx` — aceitar `TEMAS` completo (4 temas) e método de sincronização com `profiles.theme`.
- Modify: `app/_layout.tsx` — carregar fontes `@expo-google-fonts` (`BricolageGrotesque`, `Figtree`, `PlayfairDisplay`, `DMSans`, `Oswald`, `Inter`, `Montserrat`, `Poppins`) via `useFonts`.
- Create: `src/dados/consultas/perfil.ts` & `src/dados/consultas/__tests__/perfil.test.tsx` — `usePerfil`, `useAtualizarPerfil`.
- Create: `assets/tmdb-logo.tsx` (ou SVG inline em `src/componentes/LogoTmdb.tsx`) — marca oficial TMDB para créditos (`A4`).
- Modify: `app/titulo/[tipo]/[id].tsx` — passar `show_translate` do perfil para `BlocoTraduzivel` nas resenhas (`A2`).
- Modify: `app/(abas)/ajustes.tsx` & create `app/(abas)/__tests__/ajustes.test.tsx` — Tela 7 (*Ajustes*).

---

### Task 1: Definir temas *Romance*, *Suspense e terror* e *Dica Streaming* + teste de contraste

**Files:**
- Create: `src/temas/romance.ts`, `src/temas/suspense.ts`, `src/temas/dica.ts`, `src/temas/indice.ts`
- Modify: `src/temas/ThemeProvider.tsx`
- Test: `src/temas/__tests__/contraste.test.ts`

**Interfaces:**
- Produces (`src/temas/indice.ts`): `TEMAS: Record<TemaId, Tema>`, `LISTA_TEMAS: Tema[]`

- [ ] **Step 1: Escrever teste de contraste WCAG 2.1 (`razão >= 4.5`) para todos os 4 temas**

```ts
import { LISTA_TEMAS } from '../indice';
import { razaoContraste } from '../contraste';

test.each(LISTA_TEMAS.map((t) => [t.id, t]))('tema %s atende contraste >= 4.5:1', (_id, tema) => {
  expect(razaoContraste(tema.cor.texto, tema.cor.fundo)).toBeGreaterThanOrEqual(4.5);
  expect(razaoContraste(tema.cor.textoSuave, tema.cor.fundo)).toBeGreaterThanOrEqual(4.5);
  expect(razaoContraste(tema.cor.texto, tema.cor.superficie)).toBeGreaterThanOrEqual(4.5);
  expect(razaoContraste(tema.cor.textoSuave, tema.cor.superficie)).toBeGreaterThanOrEqual(4.5);
  expect(razaoContraste(tema.cor.sobreDestaque, tema.cor.destaque)).toBeGreaterThanOrEqual(4.5);
});
```

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/temas/__tests__/contraste.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implementar `romance.ts`, `suspense.ts`, `dica.ts`, `indice.ts`, utilitário `contraste.ts` e atualizar `ThemeProvider.tsx`**

- [ ] **Step 4: Rodar teste de contraste para validar todos os pares nos 4 temas**

Run: `npx jest src/temas/__tests__/contraste.test.ts`
Expected: PASS (`>= 4.5` em todos os 4 temas).

- [ ] **Step 5: Commit**

```bash
git add src/temas/
git commit -m "feat: add Romance, Suspense, and Dica Streaming themes with WCAG contrast tests"
```

---

### Task 2: Carregar as 8 famílias de fontes Google em `app/_layout.tsx`

**Files:**
- Modify: `package.json`, `app/_layout.tsx`

**Interfaces:**
- Produces: carregamento via `expo-font` (`useFonts`) das 8 famílias listadas no protótipo (`Bricolage Grotesque`, `Figtree`, `Playfair Display`, `DM Sans`, `Oswald`, `Inter`, `Montserrat`, `Poppins`).

- [ ] **Step 1: Instalar pacotes `@expo-google-fonts/*` e `expo-font`**

Run: `npx expo install expo-font @expo-google-fonts/bricolage-grotesque @expo-google-fonts/figtree @expo-google-fonts/playfair-display @expo-google-fonts/dm-sans @expo-google-fonts/oswald @expo-google-fonts/inter @expo-google-fonts/montserrat @expo-google-fonts/poppins`

- [ ] **Step 2: Registrar `useFonts(...)` em `app/_layout.tsx` mantendo tela de espera limpa até carregar fontes e sessão**

- [ ] **Step 3: Verificar tipos e build web**

Run: `npx tsc --noEmit && npx expo export -p web`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json app/_layout.tsx
git commit -m "feat: load all 4 theme Google Font families in root layout"
```

---

### Task 3: Hook `usePerfil` e sincronização com `profiles` (`A1`, `A2`)

**Files:**
- Create: `src/dados/consultas/perfil.ts`
- Test: `src/dados/consultas/__tests__/perfil.test.tsx`
- Modify: `app/titulo/[tipo]/[id].tsx`

**Interfaces:**
- Consumes: `supabase`, `useSession`, `useTema()`.
- Produces (`src/dados/consultas/perfil.ts`): `usePerfil()`, `useAtualizarPerfil()` (atualiza `theme` e `show_translate` em `profiles` e sincroniza `ThemeProvider`).

- [ ] **Step 1: Escrever teste para `usePerfil` / `useAtualizarPerfil` (sincroniza tema e `show_translate`)**

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest src/dados/consultas/__tests__/perfil.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/dados/consultas/perfil.ts` e conectar `show_translate` em `app/titulo/[tipo]/[id].tsx` (`BlocoTraduzivel` nas resenhas)**

- [ ] **Step 4: Rodar teste para confirmar que passa**

Run: `npx jest src/dados/consultas/__tests__/perfil.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/dados/consultas/perfil.ts src/dados/consultas/__tests__/perfil.test.tsx app/titulo/[tipo]/[id].tsx
git commit -m "feat: sync user theme and show_translate preference with Supabase profiles"
```

---

### Task 4: Construir Tela 7 · Ajustes e créditos TMDB/OMDb (`app/(abas)/ajustes.tsx`)

**Files:**
- Create: `src/componentes/LogoTmdb.tsx`
- Modify: `app/(abas)/ajustes.tsx`
- Test: `app/(abas)/__tests__/ajustes.test.tsx`

**Interfaces:**
- Consumes: `useTema()`, `useSession()`, `usePerfil()`, `useAtualizarPerfil()`, `LISTA_TEMAS`, `LogoTmdb`.
- Produces: rota `/ajustes` cobrindo `A1`–`A5` conforme `prototipo/Telas.dc.html` (Seção 7 · Ajustes).

- [ ] **Step 1: Escrever testes da Tela 7 (troca entre 4 temas com marcação "Em uso", switch Traduzir, e-mail + Sair, aviso literal TMDB + OMDb, e ausência do botão CSV)**

```tsx
import { render, fireEvent, screen } from '@testing-library/react-native';
import AjustesScreen from '../ajustes';

test('exibe os 4 temas, créditos TMDB/OMDb, Conta e oculta importação CSV (A1-A5)', () => {
  render(<AjustesScreen />);
  expect(screen.getByText('Neutro')).toBeTruthy();
  expect(screen.getByText('Romance')).toBeTruthy();
  expect(screen.getByText('Suspense e terror')).toBeTruthy();
  expect(screen.getByText('Dica Streaming')).toBeTruthy();
  expect(screen.getByText('This product uses the TMDB API but is not endorsed or certified by TMDB.')).toBeTruthy();
  expect(screen.queryByText(/Importar notas do IMDb/i)).toBeNull();
});
```

- [ ] **Step 2: Rodar teste para confirmar falha**

Run: `npx jest app/(abas)/__tests__/ajustes.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implementar `src/componentes/LogoTmdb.tsx` e `app/(abas)/ajustes.tsx`**

- [ ] **Step 4: Rodar suíte completa, `tsc` e `expo export -p web`**

Run: `npx jest && npx tsc --noEmit && npx expo export -p web`
Expected: PASS; testar no navegador trocar os 4 temas em Ajustes, sair e entrar novamente conferindo persistência do tema e ausência de chaves privadas em `dist/`.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/LogoTmdb.tsx app/(abas)/ajustes.tsx app/(abas)/__tests__/ajustes.test.tsx
git commit -m "feat: implement Ajustes screen with 4 themes, TMDB/OMDb credits, and logout (A1-A5)"
```
