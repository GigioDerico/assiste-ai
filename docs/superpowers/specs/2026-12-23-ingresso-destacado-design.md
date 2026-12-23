# Ingresso destacado (item 7 do TRD da V2)

Aprovado em 23/12/2026.

## Objetivo
Um título assistido parece um ingresso já usado: canhoto solto e carimbo VISTO. Só visual, sem mudança no banco nem chamadas novas.

Referência visual: protótipo "Prévia V2 ingresso destacado quando já assistido" (arquivo exportado pelo dono do projeto). TRD: `docs/04-TRD-V2.md`, item 7.

## Fora do escopo
Mudar as ações do card, a regra de "assistido" ou a cor do canhoto da página do título.

## Abordagem
O protótipo usa `clip-path`, que não existe no React Native. As bordas rasgadas e o carimbo gasto são desenhados com `react-native-svg`. Alternativa descartada: imagem pronta do carimbo, que não acompanha as cores dos 4 temas.

## Comportamento
- **Card (`CardPoster`):** duas peças separadas, topo e canhoto. Assistido: o picote some, as duas bordas ficam rasgadas (dentes de 7 px), o canhoto desloca 4×8 px, gira 2,5° e ganha borda `cor.destaqueTexto`; o carimbo fica no canto inferior direito do pôster, girado -14°.
- **Página do título (`IngressoTitulo`):** o carimbo de texto ASSISTIDO dá lugar ao carimbo VISTO; o canhoto desloca 16×6 px e gira 4°, com a borda rasgada. Cor como hoje: destaque com nota, superfície sem nota.
- **Busca no celular (linhas horizontais):** só o carimbo pequeno sobre o pôster; o canhoto não se solta.
- **Componente `CarimboVisto`:** SVG com círculo duplo, olho, faixa VISTO e falhas de tinta; tamanhos card e ingresso; cor `destaqueTexto`; `accessibilityLabel` "Visto"; não recebe toque.
- **Quando aparece:** filme com Assistido; série presente em Assistidos (regra de `consolidarAssistidos`).
- **Animação:** só no momento em que a pessoa marca. Carimbo entra de escala 1,8 e -30° em cerca de 350 ms; o canhoto se solta junto. Desmarcar volta sem animação. Falha ao gravar volta ao estado anterior.
- **Reduzir movimento:** sem animação (`AccessibilityInfo.isReduceMotionEnabled`).

## Domínio
`estadoIngresso({ assistido, temNota, acabouDeMarcar })` em `src/dominio/listas.ts` devolve `normal`, `visto` ou `visto_animando`. Teste antes da tela.

## Aceite
- [ ] Card assistido mostra canhoto solto e carimbo nos 4 temas.
- [ ] Marcar anima uma vez; reabrir a tela mostra parado.
- [ ] Com reduzir movimento, não há animação.
- [ ] Teste de contraste do tema passa para o carimbo.
- [ ] Leitor de tela anuncia "Visto".
- [ ] Botões do card continuam acessíveis.
