# Ingresso destacado Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar título assistido como ingresso usado: canhoto solto e carimbo VISTO.

**Architecture:** Três peças visuais novas (`CarimboVisto`, `BordaRasgada`, hook `useReduzirMovimento`) usadas por `CardPoster`, `IngressoTitulo` e a linha de busca do celular. O estado sai de uma função pura; o sinal "acabou de marcar" vem de quem executa a ação, nunca da mudança do dado carregado.

**Tech Stack:** Expo, React Native, `react-native-svg`, `Animated`, Jest com Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-23-ingresso-destacado-design.md` (desenho do carimbo em `docs/superpowers/specs/assets/carimbo-visto.svg`)

## Global Constraints

- Telas só com componentes do React Native; sem `div`, `span`, CSS, `window` ou `document`.
- Estilo só com `StyleSheet` e tokens do tema; nenhuma cor ou fonte escrita no componente.
- Sem dependência nova e sem mudança no banco.
- Botões com no mínimo 44 px de área de toque; o carimbo não recebe toque.
- Valores: dentes de 7 px; card desloca 4×8 px e gira 2,5°; ingresso desloca 16×6 px e gira 4°; carimbo a -14°, entrando de escala 1,8 e -30° em 350 ms.
- Comandos: `npx jest <arquivo>`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check`.

## Review Focus

1. Abrir a Bilheteria com os dados ainda carregando: título já assistido aparece parado, sem animar (Task 4).
2. Card sai da tela e volta (rolagem, troca de aba) depois de marcado: não anima de novo (Task 4).
3. Falha ao gravar Assistido: nada anima e o card fica como antes (Task 4).
4. Card dentro de carrossel: canhoto deslocado não fica cortado nem cobre o vizinho (Task 3, conferência visual na Task 6).
5. Série com só uma temporada assistida: aparece como visto (Task 1).

---

### Task 1: Regra de estado e contraste

**Files:**
- Modify: `src/dominio/listas.ts`
- Test: `src/dominio/__tests__/listas.test.ts`, `src/temas/__tests__/contraste.test.ts`

**Interfaces:**
- Produces: `type EstadoIngresso = 'normal' | 'visto' | 'visto_animando'`; `estadoIngresso(p: { assistido: boolean; temNota: boolean; acabouDeMarcar: boolean }): EstadoIngresso`

- [ ] **Step 1: Testes**

```ts
test('estadoIngresso', () => {
  expect(estadoIngresso({ assistido: false, temNota: false, acabouDeMarcar: true })).toBe('normal');
  expect(estadoIngresso({ assistido: true, temNota: false, acabouDeMarcar: false })).toBe('visto');
  expect(estadoIngresso({ assistido: true, temNota: true, acabouDeMarcar: true })).toBe('visto_animando');
});
```

No mesmo arquivo, um teste que passa um registro só da temporada 2 de uma série por `consolidarAssistidos` e `criarMapaEstadosUsuario` e espera `assistido: true`.

Em `contraste.test.ts`, dentro do `test.each`: `razaoContraste(tema.cor.destaqueTexto, tema.cor.cartao)` e `(… , tema.cor.superficie)` `>= 4.5`.

- [ ] **Step 2:** `npx jest src/dominio/__tests__/listas.test.ts src/temas` falha em `estadoIngresso`. Se o contraste falhar em algum tema, parar e avisar: mudar cor de tema é decisão do dono.
- [ ] **Step 3:** Implementar `estadoIngresso`.
- [ ] **Step 4:** Mesmo comando passa.
- [ ] **Step 5:** `git commit -m "feat(dominio): adiciona estado do ingresso assistido"`

### Task 2: Carimbo, borda rasgada e reduzir movimento

**Files:**
- Create: `src/componentes/CarimboVisto.tsx`, `src/componentes/BordaRasgada.tsx`, `src/temas/useReduzirMovimento.ts`
- Test: `src/componentes/__tests__/CarimboVisto.test.tsx`

**Interfaces:**
- Produces:
  - `CarimboVisto(p: { tamanho: number; animar?: boolean; onFimAnimacao?: () => void })`; `testID="carimbo-visto"`
  - `BordaRasgada(p: { lado: 'topo' | 'base' | 'esquerda' | 'direita'; corFundo?: string })`: faixa de 7 px com dentes triangulares, pintada com `corFundo ?? tema.cor.fundo` e traço `tema.cor.borda`, posicionada sobre o lado indicado da peça pai
  - `useReduzirMovimento(): boolean`

- [ ] **Step 1: Testes** (mesmo cabeçalho de mocks de `CardPoster.test.tsx`)
  - `anuncia Visto`: `screen.getByLabelText('Visto')` existe.
  - `sem animar chama onFimAnimacao nunca`: render com `animar={false}`; `onFim` não chamado.
  - `com reduzir movimento encerra na hora`: `jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)`, `animar`; `await waitFor(() => expect(onFim).toHaveBeenCalledTimes(1))` e `Animated.timing` não chamado.
- [ ] **Step 2:** `npx jest src/componentes/__tests__/CarimboVisto.test.tsx` falha por módulo ausente.
- [ ] **Step 3:** Implementar. O carimbo reproduz o SVG de referência (círculos, olho, faixa VISTO, traço e a máscara de falhas), com `tema.cor.destaqueTexto` no traço, `tema.cor.cartao` no fundo (opacidade 0,6) e no texto, fonte `tema.fonte.titulo`; container com `accessible`, `accessibilityLabel="Visto"` e `pointerEvents="none"`; rotação final -14°. `useReduzirMovimento` lê `AccessibilityInfo.isReduceMotionEnabled` e ouve `reduceMotionChanged`. O carimbo só decide animar depois de saber a preferência.
- [ ] **Step 4:** Testes passam.
- [ ] **Step 5:** `git commit -m "feat(ui): adiciona carimbo VISTO e borda rasgada"`

### Task 3: Canhoto solto no `CardPoster`

**Files:**
- Modify: `src/componentes/CardPoster.tsx`
- Test: `src/componentes/__tests__/CardPoster.test.tsx`

**Interfaces:**
- Consumes: Task 1 e 2.
- Produces: em `AcoesCardPoster`, `acabouDeMarcar?: boolean` e `onFimAnimacao?: () => void`. Visto = `acoesCard?.assistido || statusAssistido`.

- [ ] **Step 1: Testes**
  - assistido: `getByTestId('carimbo-visto')`, `queryByTestId('picote-card')` nulo, `getByTestId('canhoto-card')` com `transform` contendo `{ rotate: '2.5deg' }`.
  - não assistido: sem carimbo, com `picote-card`, canhoto sem rotação.
  - `statusAssistido` sem `acoesCard` também mostra o carimbo.
- [ ] **Step 2:** `npx jest src/componentes/__tests__/CardPoster.test.tsx` falha.
- [ ] **Step 3:** O `View` externo fica sem fundo, borda ou `overflow: hidden`. Topo (pôster) e canhoto (textos) passam a ter cada um fundo, borda e raio. Entre eles, `PicoteHorizontal` envolto em `View testID="picote-card"` quando `normal`; quando visto, `BordaRasgada` na base do topo e no topo do canhoto. Canhoto visto: `translateX 4`, `translateY 8`, `rotate 2.5deg`, borda `destaqueTexto`. Carimbo (`tamanho={76}`) no canto inferior direito do pôster. Em `visto_animando`, o canhoto se desloca junto com o carimbo via `Animated`, respeitando `useReduzirMovimento`.
- [ ] **Step 4:** Testes do arquivo e `npx jest app` passam.
- [ ] **Step 5:** `git commit -m "feat(card): solta o canhoto do título assistido"`

### Task 4: Animar só quando a pessoa marca

**Files:**
- Modify: `src/dados/consultas/acoesCard.ts`
- Test: `src/dados/consultas/__tests__/acoesCard.test.tsx` (criar)

**Interfaces:**
- Consumes: campos novos de `AcoesCardPoster`.
- Produces: `construirAcoesCard` preenche `acabouDeMarcar` e `onFimAnimacao`.

A marca é guardada em estado (`chaveTitulo`) e ligada em `fecharClassificar()`, não no toque: o popup de nota abre ao marcar e esconderia a animação. `onFimAnimacao` apaga a marca.

- [ ] **Step 1: Testes** (mocks de `avaliacoes`, `listas`, `selos` e `expo-router`)
  - estado já assistido na primeira carga: `acabouDeMarcar` falso.
  - marcar e depois `fecharClassificar()`: verdadeiro; após `onFimAnimacao()`: falso.
  - `marcarAssistido.mutateAsync` rejeita: segue falso.
- [ ] **Step 2:** `npx jest src/dados/consultas/__tests__/acoesCard.test.tsx` falha.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Passa.
- [ ] **Step 5:** `git commit -m "feat(card): anima o carimbo só ao marcar assistido"`

### Task 5: Página do título e busca no celular

**Files:**
- Modify: `src/componentes/IngressoTitulo.tsx`, `app/(abas)/index.tsx` (linha de resultado, `ingressoPosterMobile`)
- Test: `src/componentes/__tests__/IngressoTitulo.test.tsx`, `app/(abas)/__tests__/busca.test.tsx`

**Interfaces:**
- Consumes: Tasks 1 e 2.

- [ ] **Step 1: Testes**
  - ingresso assistido, com e sem nota: `getByLabelText('Visto')`, `queryByText('ASSISTIDO')` nulo, `canhoto-ingresso` rotacionado `4deg`; a data continua visível.
  - não assistido: sem carimbo e sem rotação.
  - busca no celular (`ehDesktop: false`): resultado assistido tem `getByLabelText('Visto')`; "Em Próximas atrações" não tem.
  - ajustar asserções antigas que procuram o texto `ASSISTIDO`.
- [ ] **Step 2:** Rodar os dois arquivos: falham.
- [ ] **Step 3:** No `IngressoTitulo`, trocar os dois blocos de carimbo de texto por `CarimboVisto tamanho={76}`. Canhoto visto: `testID="canhoto-ingresso"`, `translateX 16`, `translateY 6`, `rotate 4deg`, `BordaRasgada` nas duas faces da divisão (no layout empilhado do celular, `translateX 4`, `translateY 8`, `rotate 2.5deg`). Cor do canhoto sem mudança. `acabouDeMarcar` é estado interno, ligado no botão "Já assisti" e desligado em `onFimAnimacao` e ao desmarcar. Na busca, `CarimboVisto tamanho={36}` sobre o pôster quando `statusAssistido`.
- [ ] **Step 4:** Testes passam.
- [ ] **Step 5:** `git commit -m "feat(titulo): troca o carimbo de texto pelo carimbo VISTO"`

### Task 6: Verificação final

- [ ] **Step 1:** `npx jest`, `npx tsc --noEmit`, `npm run lint`, `npm run format:check`: tudo passa.
- [ ] **Step 2:** `npm run web` e conferir nos 4 temas, em largura de celular e de desktop: card em carrossel e em grade, página do título com e sem nota, busca, animação ao marcar e sem animação ao recarregar. Comparar com o protótipo. Registrar o que não pôde ser conferido.
