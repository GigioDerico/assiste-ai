import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { gravarItem, lerItem } from '../dados/armazenamento';
import { TEMAS } from './indice';
import { temaNeutro } from './neutro';
import type { Tema, TemaId } from './tokens';

const CHAVE_TEMA = 'assisteai.tema';

/** Mapa opcional de temas disponíveis no provedor. */
export type MapaTemas = Partial<Record<TemaId, Tema>>;

const TEMAS_PADRAO: MapaTemas = TEMAS;

/** Valor exposto pelo hook `useTema`. */
export interface ContextoTema {
  tema: Tema;
  temaId: TemaId;
  definirTema: (id: TemaId) => Promise<void>;
}

/** Propriedades aceitas por `ThemeProvider`. */
export interface ThemeProviderProps {
  children: React.ReactNode;
  temas?: MapaTemas;
}

const TemaContexto = createContext<ContextoTema | null>(null);

function resolverTema(temas: MapaTemas, id: TemaId): Tema {
  return temas[id] ?? temas.neutro ?? temaNeutro;
}

/** Provedor de tema com persistência em armazenamento local e fallback seguro para Neutro. */
export function ThemeProvider({ children, temas = TEMAS_PADRAO }: ThemeProviderProps) {
  const [temaId, setTemaId] = useState<TemaId>('neutro');
  const definidoManualmenteRef = useRef(false);

  useEffect(() => {
    let cancelado = false;

    async function carregarTemaSalvo() {
      try {
        const salvo = await lerItem(CHAVE_TEMA);
        if (cancelado || definidoManualmenteRef.current || !salvo) {
          return;
        }
        const candidato = salvo as TemaId;
        if (Object.prototype.hasOwnProperty.call(temas, candidato) && temas[candidato]) {
          setTemaId(candidato);
        }
      } catch {
        // Falha de leitura mantém o tema padrão Neutro.
      }
    }

    void carregarTemaSalvo();

    return () => {
      cancelado = true;
    };
  }, [temas]);

  const definirTema = useCallback(async (id: TemaId) => {
    definidoManualmenteRef.current = true;
    setTemaId(id);
    await gravarItem(CHAVE_TEMA, id);
  }, []);

  const tema = useMemo(() => resolverTema(temas, temaId), [temas, temaId]);

  const valor = useMemo<ContextoTema>(
    () => ({
      tema,
      temaId: tema.id,
      definirTema,
    }),
    [tema, definirTema],
  );

  return <TemaContexto.Provider value={valor}>{children}</TemaContexto.Provider>;
}

/** Hook para ler o tema ativo e alternar o tema persistido. */
export function useTema(): ContextoTema {
  const contexto = useContext(TemaContexto);
  if (!contexto) {
    throw new Error('useTema deve ser utilizado dentro de ThemeProvider');
  }
  return contexto;
}
