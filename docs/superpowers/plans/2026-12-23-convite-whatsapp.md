# Convite por WhatsApp — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O Diretor manda o link do convite pelo WhatsApp, na criação e na lista de convites pendentes.

**Architecture:** As regras de telefone e de link ficam em `src/dominio/convites.ts`. A função `cabine` guarda o telefone e devolve o link do convite. A tela só monta o link `wa.me` e o abre com `Linking.openURL`.

**Tech Stack:** Expo Router, React Native, expo-linking, TanStack Query, Supabase (Postgres e Edge Function Deno), Jest.

**Spec:** `docs/04-TRD-V2.md`, seção 6.

## Global Constraints

- Regras do `CLAUDE.md`: só componentes do React Native, `StyleSheet` com tokens do tema, sem `window`/`document`, telas sem `fetch`, botões com 44 px no mínimo.
- Nenhuma dependência nova e nenhuma API paga; só `https://wa.me`.
- Telefone guardado: `^[0-9]{10,15}$` ou `null`.
- Mensagem exata: `Oi, {nome}! Você recebeu um convite para o Assiste Aí. Crie sua senha por este link, que vale até {data}: {link}`
- Nada é aplicado no Supabase de produção sem o usuário autorizar (Task 4).
- Nunca commitar `docs/assiste-ai-telas`. Sem push.
- Todo commit termina com `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`.

## Review Focus

1. Número estrangeiro digitado com `+` (ex.: `+1 415 555 2671`) não pode ganhar o `55` (Task 1).
2. Nome com `&`, `#` ou emoji chega inteiro na mensagem (Task 1).
3. Convite sem nome usa a parte do e-mail antes do `@`, como o e-mail já faz (Task 3).
4. Convite que venceu com a tela aberta não mostra o botão (Task 3).
5. No celular, a lista de convites não tem ações hoje; o botão do WhatsApp precisa aparecer lá também (Task 3).

---

### Task 1: Regras de telefone e link

**Files:**
- Create: `src/dominio/convites.ts`
- Test: `src/dominio/__tests__/convites.test.ts`

**Interfaces — Produces:**
- `normalizarTelefoneBr(texto: string): string | null` — tira o que não é dígito e os zeros da frente; 10 ou 11 dígitos ganham `55`, exceto se o texto começa com `+`; fora de 10 a 15 dígitos devolve `null`.
- `montarLinkWhatsApp(p: { telefone: string | null; nome: string; link: string; validoAte: string }): string` — `https://wa.me/<telefone ou vazio>?text=<encodeURIComponent(mensagem)>`; `{data}` é o dia local no formato `30 de dezembro`.

- [ ] **Step 1: Testes que falham**

```ts
expect(normalizarTelefoneBr('(11) 99999-8888')).toBe('5511999998888');
expect(normalizarTelefoneBr('11 3333-4444')).toBe('551133334444');
expect(normalizarTelefoneBr('011 99999-8888')).toBe('5511999998888');
expect(normalizarTelefoneBr('+55 11 99999-8888')).toBe('5511999998888');
expect(normalizarTelefoneBr('+1 415 555 2671')).toBe('14155552671');
expect(normalizarTelefoneBr('99999')).toBeNull();
expect(normalizarTelefoneBr('1'.repeat(16))).toBeNull();
expect(normalizarTelefoneBr('')).toBeNull();

const p = { nome: 'Ana & Bia #1 🎬', link: 'https://assisteai.app/senha?convite=abc', validoAte: new Date(2026, 11, 30, 12).toISOString() };
const com = montarLinkWhatsApp({ ...p, telefone: '5511999998888' });
expect(com.startsWith('https://wa.me/5511999998888?text=')).toBe(true);
expect(decodeURIComponent(com.split('?text=')[1])).toBe(
  'Oi, Ana & Bia #1 🎬! Você recebeu um convite para o Assiste Aí. Crie sua senha por este link, que vale até 30 de dezembro: https://assisteai.app/senha?convite=abc',
);
expect(montarLinkWhatsApp({ ...p, telefone: null }).startsWith('https://wa.me/?text=')).toBe(true);
```

- [ ] **Step 2:** `npx jest src/dominio/__tests__/convites.test.ts` → falha por módulo inexistente.
- [ ] **Step 3:** Implementar. Meses em uma lista fixa em pt-BR (não depender de `toLocaleDateString` no app).
- [ ] **Step 4:** Mesmo comando → passa.
- [ ] **Step 5:** Commit `feat(convites): regras de telefone e link do WhatsApp`.

### Task 2: Banco e função `cabine`

**Files:**
- Create: `supabase/migrations/20261223120000_convite_whatsapp.sql` (SQL da seção 6 do TRD)
- Modify: `supabase/functions/cabine/index.ts`
- Test: `supabase/functions/cabine/index.test.ts` (seguir o jeito de `supabase/functions/tmdb/index.test.ts`)

**Interfaces — Produces:**
- `create_invite` aceita `phone?: string`; valor que não bate `^[0-9]{10,15}$` → `ErroFuncao('invalid_phone', 400)`; ausente ou vazio → `null`.
- `create_invite` devolve também `phone`.
- Cada item de `overview.convites` ganha `phone: string | null` e `inviteUrl: string` (via `montarLinkConvite`).
- Ação `mark_whatsapp_shared { inviteId }` → grava `whatsapp_shared_at` só em convite `pending`; devolve `{ ok: true }`; `inviteId` inválido → `invalid_invite_id`, 400. Só Diretor.

- [ ] **Step 1:** Testes: `create_invite` grava `phone`; telefone inválido dá 400 sem inserir nem cancelar o convite anterior; `overview` devolve `phone` e `inviteUrl`; `mark_whatsapp_shared` por Crítico dá 403, por Diretor grava.
- [ ] **Step 2:** `deno test --allow-env --allow-net supabase/functions/cabine` → falha.
- [ ] **Step 3:** Implementar. Validar o telefone antes do `update` que cancela o convite pendente.
- [ ] **Step 4:** Testes passam.
- [ ] **Step 5:** Validar a migration no Supabase local: `supabase start` e `supabase db reset`, depois `supabase stop`. Esperado: todas as migrations aplicam sem erro. Nunca usar `--linked`.
- [ ] **Step 6:** Commit `feat(cabine): guarda o telefone do convite e marca o envio por WhatsApp`.

### Task 3: Tela da Cabine

**Files:**
- Modify: `src/dados/consultas/cabine.ts`, `app/cabine.tsx`
- Test: `app/__tests__/cabine.test.tsx`

**Interfaces:**
- Consumes: Task 1 e Task 2.
- Produces: `ConviteCabine` ganha `phone: string | null` e `inviteUrl: string`; `useCriarConvite` aceita `phone?: string`; `useMarcarWhatsApp()` chama `mark_whatsapp_shared`.

Comportamento:
- Campo opcional com `accessibilityLabel="WhatsApp"` e `keyboardType="phone-pad"`. Preenchido e inválido: mostra `Digite um número de WhatsApp com DDD.` e não cria o convite.
- Botão `Enviar pelo WhatsApp` na tela "Convite enviado" e em cada convite pendente, no desktop e no celular. Sem botão se `expiresAt` já passou.
- Ao tocar: `Linking.openURL(montarLinkWhatsApp(...))` primeiro, na mesma chamada do toque (o navegador bloqueia pop-up depois de `await`); depois `useMarcarWhatsApp`. Falha ao marcar não mostra erro.
- O aviso de "Convite enviado" não afirma que mandou e-mail quando `emailSent` é `false`: usar `Convite criado para {email}. O e-mail não saiu: envie o link pelo WhatsApp.`

- [ ] **Step 1:** Testes: número `(11) 99999-8888` chega a `mutateAsync` como `5511999998888`; número `123` mostra o erro e não cria; botão abre URL começando em `https://wa.me/5511999998888?text=` (mock de `Linking.openURL`); sem número abre `https://wa.me/?text=`; botão aparece com `ehDesktop: false`; convite vencido sem botão; convite sem nome usa o começo do e-mail; um Crítico não vê o campo nem o botão.
- [ ] **Step 2:** `npx jest app/__tests__/cabine.test.tsx` → falha.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npx jest`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check` → tudo passa.
- [ ] **Step 5:** Commit `feat(cabine): envia o convite pelo WhatsApp`.

### Task 4: Publicação (precisa de autorização do usuário)

Ordem obrigatória: a função nova lê colunas que só existem depois da migration.

- [ ] **Step 1:** Perguntar ao usuário. Sem um "sim" para esta etapa, parar aqui.
- [ ] **Step 2:** `supabase db push --dry-run` → lista só `20261223120000_convite_whatsapp.sql`. Se listar outra, parar.
- [ ] **Step 3:** `supabase db push`
- [ ] **Step 4:** `supabase functions deploy cabine`
- [ ] **Step 5:** O usuário testa: criar convite com número, abrir o WhatsApp, abrir o link e chegar em Criar senha.
