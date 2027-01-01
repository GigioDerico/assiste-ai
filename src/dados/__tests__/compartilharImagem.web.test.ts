import {
  baixarArquivoReprise,
  compartilharArquivoReprise,
} from '../compartilharImagem.web';

jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(),
}));

describe('compartilharImagem.web (Reprise)', () => {
  const navOriginal = globalThis.navigator;
  const docOriginal = globalThis.document;
  const urlCreateOriginal = URL.createObjectURL;
  const urlRevokeOriginal = URL.revokeObjectURL;

  const arquivoMock = { name: 'reprise-2026-12.png', type: 'image/png' } as File;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    Object.defineProperty(globalThis, 'navigator', {
      value: navOriginal,
      configurable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: docOriginal,
      configurable: true,
    });
    URL.createObjectURL = urlCreateOriginal;
    URL.revokeObjectURL = urlRevokeOriginal;
  });

  test('usa navigator.share quando o navegador aceita arquivo', async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    const canShare = jest.fn().mockReturnValue(true);
    Object.defineProperty(globalThis, 'navigator', {
      value: { canShare, share },
      configurable: true,
    });

    const resultado = await compartilharArquivoReprise({
      arquivo: arquivoMock,
      nomeArquivo: arquivoMock.name,
      altura: 1920,
    });

    expect(resultado).toBe('enviou');
    expect(canShare).toHaveBeenCalledWith({ files: [arquivoMock] });
    expect(share).toHaveBeenCalledWith({ files: [arquivoMock] });
  });

  test('devolve cancelou quando a pessoa fecha a folha (AbortError)', async () => {
    const abortError = new Error('Cancelado');
    abortError.name = 'AbortError';
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        canShare: jest.fn().mockReturnValue(true),
        share: jest.fn().mockRejectedValue(abortError),
      },
      configurable: true,
    });

    const resultado = await compartilharArquivoReprise({
      arquivo: arquivoMock,
      nomeArquivo: arquivoMock.name,
      altura: 1350,
    });

    expect(resultado).toBe('cancelou');
  });

  test('cai para download quando navigator.share não aceita arquivos e em baixarArquivoReprise', async () => {
    const click = jest.fn();
    const link = { href: '', download: '', click };
    Object.defineProperty(globalThis, 'navigator', {
      value: { canShare: jest.fn().mockReturnValue(false) },
      configurable: true,
    });
    Object.defineProperty(globalThis, 'document', {
      value: { createElement: jest.fn(() => link) },
      configurable: true,
    });
    URL.createObjectURL = jest.fn(() => 'blob:reprise-url');
    URL.revokeObjectURL = jest.fn();

    const resultado = await compartilharArquivoReprise({
      arquivo: arquivoMock,
      nomeArquivo: arquivoMock.name,
      altura: 1920,
    });

    expect(resultado).toBe('baixou');
    expect(link.download).toBe('reprise-2026-12.png');
    expect(click).toHaveBeenCalledTimes(1);

    await baixarArquivoReprise({
      arquivo: arquivoMock,
      nomeArquivo: arquivoMock.name,
      altura: 1350,
    });
    expect(click).toHaveBeenCalledTimes(2);
  });
});
