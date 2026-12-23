import { razaoContraste } from '../contraste';
import { LISTA_TEMAS } from '../indice';

describe('WCAG 2.1 - Contraste dos 4 temas', () => {
  test('inclui exatamente os 4 temas esperados', () => {
    expect(LISTA_TEMAS.map((t) => t.id)).toEqual([
      'neutro',
      'romance',
      'suspense',
      'dica_streaming',
    ]);
  });

  test.each(LISTA_TEMAS.map((t) => [t.id, t]))(
    'tema %s atende razão de contraste >= 4.5:1 nos pares principais',
    (_id, tema) => {
      expect(razaoContraste(tema.cor.texto, tema.cor.fundo)).toBeGreaterThanOrEqual(4.5);
      expect(razaoContraste(tema.cor.textoSuave, tema.cor.fundo)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(razaoContraste(tema.cor.texto, tema.cor.cartao)).toBeGreaterThanOrEqual(4.5);
      expect(razaoContraste(tema.cor.textoSuave, tema.cor.cartao)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(razaoContraste(tema.cor.texto, tema.cor.superficie)).toBeGreaterThanOrEqual(
        4.5,
      );
      expect(
        razaoContraste(tema.cor.textoSuave, tema.cor.superficie),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        razaoContraste(tema.cor.sobreDestaque, tema.cor.destaque),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        razaoContraste(tema.cor.sobreDestaqueSuave, tema.cor.destaqueSuave),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        razaoContraste(tema.cor.destaqueTexto, tema.cor.cartao),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        razaoContraste(tema.cor.destaqueTexto, tema.cor.superficie),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});
