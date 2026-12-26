import { validarPedidoAcesso } from '../pedidosAcesso';

const PEDIDO = { nome: ' Ana ', email: ' Ana@Email.com ', telefone: '', recado: '' };

describe('validarPedidoAcesso', () => {
  test('normaliza os dados e deixa de fora o que é opcional e veio vazio', () => {
    expect(validarPedidoAcesso(PEDIDO)).toEqual({
      ok: true,
      dados: { nome: 'Ana', email: 'ana@email.com', telefone: null, recado: null },
    });
  });

  test('aceita telefone com DDD e recado', () => {
    expect(
      validarPedidoAcesso({ ...PEDIDO, telefone: '(11)99999-8888', recado: ' oi ' }),
    ).toMatchObject({ dados: { telefone: '5511999998888', recado: 'oi' } });
  });

  test.each([
    [{ nome: '  ' }, 'Digite seu nome.'],
    [{ email: 'ana' }, 'Digite um e-mail válido.'],
    [{ telefone: '123' }, 'Digite o WhatsApp com DDD ou deixe em branco.'],
  ])('recusa %o', (troca, mensagem) => {
    expect(validarPedidoAcesso({ ...PEDIDO, ...troca })).toEqual({ ok: false, mensagem });
  });
});
