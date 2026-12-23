import { prepararLink } from '../abrirLink.web';

describe('prepararLink na web', () => {
  const abrirJanela = jest.fn();

  beforeEach(() => {
    abrirJanela.mockReset();
    Object.assign(globalThis, { window: { open: abrirJanela } });
  });

  it('abre a aba no toque e leva ao endereço depois', async () => {
    const janela = {
      closed: false,
      opener: {},
      location: { href: '' },
      close: jest.fn(),
    };
    abrirJanela.mockReturnValue(janela);
    const link = prepararLink();
    expect(abrirJanela).toHaveBeenCalledWith('', '_blank');

    await expect(link.abrir('https://wa.me/1')).resolves.toBe(true);
    expect(janela.location.href).toBe('https://wa.me/1');
    expect(janela.opener).toBeNull();
    link.cancelar();
    expect(janela.close).toHaveBeenCalled();
  });

  it('avisa quando o navegador bloqueia a aba', async () => {
    abrirJanela.mockReturnValue(null);
    await expect(prepararLink().abrir('https://wa.me/1')).resolves.toBe(false);
  });
});
