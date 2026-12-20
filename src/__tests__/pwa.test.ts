/// <reference types="node" />
import fs from 'fs';
import path from 'path';

const raiz = path.resolve(__dirname, '../..');

interface IconeManifest {
  src: string;
  sizes: string;
  type: string;
  purpose?: string;
}

const manifest = JSON.parse(
  fs.readFileSync(path.join(raiz, 'public/manifest.json'), 'utf8'),
) as Record<string, unknown> & { icons: IconeManifest[] };

function caminhoPublico(src: string): string {
  return path.join(raiz, 'public', src);
}

function lerDimensoesPng(caminho: string): { largura: number; altura: number } {
  const bytes = fs.readFileSync(caminho);
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!bytes.subarray(0, 8).equals(assinatura)) {
    throw new Error(`Não é um PNG válido: ${caminho}`);
  }
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

describe('PWA: manifest', () => {
  test('tem os campos de instalação', () => {
    expect(manifest).toMatchObject({
      name: 'Assiste Aí',
      short_name: 'Assiste Aí',
      lang: 'pt-BR',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      background_color: '#FBF8F4',
      theme_color: '#0F6B63',
    });
  });

  test('cada ícone existe em public/ e tem o tamanho declarado', () => {
    for (const icone of manifest.icons) {
      const [largura, altura] = icone.sizes.split('x').map(Number);
      expect(lerDimensoesPng(caminhoPublico(icone.src))).toEqual({ largura, altura });
      expect(icone.type).toBe('image/png');
    }
  });

  test('tem 192 e 512 "any" e um 512 "maskable"', () => {
    const chaves = manifest.icons.map((i) => `${i.sizes}:${i.purpose ?? 'any'}`);
    expect(chaves).toEqual(
      expect.arrayContaining(['192x192:any', '512x512:any', '512x512:maskable']),
    );
  });

  test('apple-touch-icon é 180x180 e favicon é 48x48', () => {
    expect(lerDimensoesPng(caminhoPublico('/icones/apple-touch-icon.png'))).toEqual({
      largura: 180,
      altura: 180,
    });
    expect(lerDimensoesPng(caminhoPublico('/icones/favicon-48.png'))).toEqual({
      largura: 48,
      altura: 48,
    });
  });
});

describe('PWA: index.html', () => {
  const lerHtml = (): string =>
    fs.readFileSync(path.join(raiz, 'public/index.html'), 'utf8');

  test('mantém o que o Expo precisa para montar o app', () => {
    const html = lerHtml();
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('id="expo-reset"');
  });

  test('está em português', () => {
    expect(lerHtml()).toMatch(/<html lang="pt-BR">/);
  });

  test('aponta para o manifest e usa a mesma theme-color', () => {
    const html = lerHtml();
    expect(html).toContain('<link rel="manifest" href="/manifest.json" />');
    expect(html).toContain(
      `<meta name="theme-color" content="${manifest.theme_color}" />`,
    );
  });

  test('tem as tags do iPhone e o favicon, e os arquivos existem', () => {
    const html = lerHtml();
    expect(html).toContain(
      '<link rel="apple-touch-icon" href="/icones/apple-touch-icon.png" />',
    );
    expect(html).toContain('<meta name="apple-mobile-web-app-capable" content="yes" />');
    expect(html).toContain('<meta name="mobile-web-app-capable" content="yes" />');
    expect(html).toContain(
      '<meta name="apple-mobile-web-app-title" content="Assiste Aí" />',
    );
    expect(html).toContain(
      '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
    );
    expect(html).toContain(
      '<link rel="icon" type="image/png" href="/icones/favicon-48.png" />',
    );
  });

  test('não usa viewport-fit=cover nem registra service worker', () => {
    const html = lerHtml();
    expect(html).not.toContain('viewport-fit=cover');
    expect(html).not.toContain('serviceWorker');
  });
});
