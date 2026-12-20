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
