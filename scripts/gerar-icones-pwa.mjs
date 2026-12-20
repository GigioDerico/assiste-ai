import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const publico = join(raiz, 'public');
const saida = join(publico, 'icones');

const saidas = [
  { arquivo: 'icone-192.png', fonte: 'icone.svg', largura: 192 },
  { arquivo: 'icone-512.png', fonte: 'icone.svg', largura: 512 },
  { arquivo: 'favicon-48.png', fonte: 'icone.svg', largura: 48 },
  { arquivo: 'icone-maskable-512.png', fonte: 'icone-maskable.svg', largura: 512 },
  { arquivo: 'apple-touch-icon.png', fonte: 'icone-maskable.svg', largura: 180 },
];

mkdirSync(saida, { recursive: true });

for (const { arquivo, fonte, largura } of saidas) {
  const svg = readFileSync(join(publico, fonte), 'utf8');
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: largura } })
    .render()
    .asPng();
  writeFileSync(join(saida, arquivo), png);
  console.log(`public/icones/${arquivo} (${largura}px)`);
}
