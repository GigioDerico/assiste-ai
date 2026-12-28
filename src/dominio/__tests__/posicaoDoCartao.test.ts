import { calcularRolagem, posicionarCartao } from '../posicaoDoCartao';

const celular = { largura: 390, altura: 800 };
const web = { largura: 1280, altura: 800 };

describe('posicionarCartao', () => {
  test('sem destaque, o cartão fica no centro', () => {
    expect(posicionarCartao(web, null, 300)).toEqual({
      destaque: null,
      cartao: { left: 410, top: 250, largura: 460 },
    });
  });

  test('fica embaixo do destaque quando cabe', () => {
    const { destaque, cartao } = posicionarCartao(
      web,
      { x: 300, y: 100, largura: 600, altura: 100 },
      300,
    );
    expect(cartao.top).toBeGreaterThanOrEqual(destaque!.y + destaque!.altura);
    expect(cartao.left).toBe(destaque!.x);
  });

  test('fica em cima quando embaixo não cabe', () => {
    const { destaque, cartao } = posicionarCartao(
      web,
      { x: 300, y: 500, largura: 600, altura: 200 },
      300,
    );
    expect(cartao.top + 300).toBeLessThanOrEqual(destaque!.y);
    expect(cartao.top).toBeGreaterThanOrEqual(0);
  });

  test('no celular usa a largura da tela e não sai dela', () => {
    const { destaque, cartao } = posicionarCartao(
      celular,
      { x: 0, y: 100, largura: 390, altura: 100 },
      300,
    );
    expect(cartao).toMatchObject({ left: 12, largura: 366 });
    expect(destaque!.x).toBeGreaterThanOrEqual(0);
    expect(destaque!.x + destaque!.largura).toBeLessThanOrEqual(390);
  });

  test('perto da borda direita, o cartão volta para dentro da tela', () => {
    const { cartao } = posicionarCartao(
      web,
      { x: 1100, y: 100, largura: 150, altura: 50 },
      300,
    );
    expect(cartao.left + cartao.largura).toBeLessThanOrEqual(1280);
  });

  test('destaque alto demais é cortado para o cartão caber inteiro', () => {
    const { destaque, cartao } = posicionarCartao(
      celular,
      { x: 0, y: 60, largura: 390, altura: 900 },
      300,
    );
    expect(cartao.top + 300).toBeLessThanOrEqual(800);
    expect(destaque!.y + destaque!.altura).toBeLessThanOrEqual(cartao.top);
  });

  test('destaque fora da tela conta como ausente', () => {
    expect(
      posicionarCartao(web, { x: 0, y: 900, largura: 100, altura: 100 }, 300).destaque,
    ).toBeNull();
  });
});

describe('calcularRolagem', () => {
  const lista = { y: 200, deslocamento: 0 };

  test('não rola quando o destaque e o cartão já cabem', () => {
    expect(
      calcularRolagem(celular, { x: 0, y: 220, largura: 390, altura: 100 }, 300, lista),
    ).toBeNull();
  });

  test('leva o destaque ao topo da lista quando não cabem', () => {
    // 1500 na janela, com a lista começando em 200: 1300 de conteúdo acima dele.
    expect(
      calcularRolagem(celular, { x: 0, y: 1500, largura: 390, altura: 300 }, 300, lista),
    ).toBe(1284);
  });

  test('conta o que já foi rolado e volta quando o destaque está acima', () => {
    expect(
      calcularRolagem(celular, { x: 0, y: -400, largura: 390, altura: 100 }, 300, {
        y: 200,
        deslocamento: 1000,
      }),
    ).toBe(384);
  });
});
