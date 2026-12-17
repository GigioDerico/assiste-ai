import { temaDicaStreaming } from './dica';
import { temaNeutro } from './neutro';
import { temaRomance } from './romance';
import { temaSuspense } from './suspense';
import type { Tema, TemaId } from './tokens';

/** Mapa completo dos 4 temas visuais do Assiste Aí. */
export const TEMAS: Record<TemaId, Tema> = {
  neutro: temaNeutro,
  romance: temaRomance,
  suspense: temaSuspense,
  dica_streaming: temaDicaStreaming,
};

/** Lista ordenada de temas exibida na tela Ajustes e na barra lateral. */
export const LISTA_TEMAS: ReadonlyArray<Tema> = [
  temaNeutro,
  temaRomance,
  temaSuspense,
  temaDicaStreaming,
];
