import { useState } from 'react';

import type { FolhaEpisodioProps } from '../../componentes/FolhaEpisodio';
import type { Ponto, TemporadaEpisodios } from '../../dominio/assistindo';
import {
  buscarTemporadas,
  useAssistindoAgora,
  useMarcarAssistindo,
  usePararAssistindo,
} from './assistindo';

interface Alvo {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
}

interface EstadoFolha {
  alvo: Alvo;
  temporadas: TemporadaEpisodios[];
  carregando: boolean;
  somenteErro: boolean;
  erro: string | null;
}

const ERRO_GRAVAR = 'Não foi possível salvar agora.';

/**
 * Ação "Assistindo agora" do card e da página do título: filme alterna com um toque,
 * série passa pela folha de episódio.
 */
export function useAcaoAssistindo() {
  const { itens } = useAssistindoAgora();
  const marcar = useMarcarAssistindo();
  const parar = usePararAssistindo();
  const [estado, setEstado] = useState<EstadoFolha | null>(null);
  const ocupado = Boolean(marcar.isPending || parar.isPending);

  const achar = (mediaType: 'movie' | 'tv', tmdbId: number) =>
    itens.find((i) => i.mediaType === mediaType && i.tmdbId === tmdbId);

  async function gravar(alvo: Alvo, operacao: () => Promise<unknown>) {
    try {
      await operacao();
      setEstado(null);
    } catch {
      setEstado((anterior) => ({
        alvo,
        temporadas: anterior?.temporadas ?? [],
        carregando: false,
        // Sem folha aberta (filme), o aviso aparece sozinho.
        somenteErro: anterior?.somenteErro ?? true,
        erro: ERRO_GRAVAR,
      }));
    }
  }

  const marcarPonto = (alvo: Alvo, ponto: Ponto | null) =>
    gravar(alvo, () =>
      marcar.mutateAsync({ mediaType: alvo.mediaType, tmdbId: alvo.tmdbId, ponto }),
    );

  const pararAlvo = (alvo: Alvo) =>
    gravar(alvo, () =>
      parar.mutateAsync({ mediaType: alvo.mediaType, tmdbId: alvo.tmdbId }),
    );

  async function alternar(alvo: Alvo) {
    if (alvo.mediaType === 'movie') {
      await (achar('movie', alvo.tmdbId) ? pararAlvo(alvo) : marcarPonto(alvo, null));
      return;
    }

    const temporadas = achar('tv', alvo.tmdbId)?.temporadas ?? [];
    setEstado({
      alvo,
      temporadas,
      carregando: temporadas.length === 0,
      somenteErro: false,
      erro: null,
    });
    if (temporadas.length === 0) {
      const buscadas = await buscarTemporadas(alvo.tmdbId);
      // A pessoa pode ter fechado ou aberto outra série enquanto carregava.
      setEstado((anterior) =>
        anterior?.alvo === alvo
          ? { ...anterior, temporadas: buscadas, carregando: false }
          : anterior,
      );
    }
  }

  const folha: FolhaEpisodioProps = {
    visivel: estado !== null,
    titulo: estado?.alvo.title ?? '',
    temporadas: estado?.temporadas ?? [],
    atual: estado ? (achar('tv', estado.alvo.tmdbId)?.ponto ?? null) : null,
    carregando: estado?.carregando ?? false,
    somenteErro: estado?.somenteErro ?? false,
    ocupado,
    erro: estado?.erro ?? null,
    aoConfirmar: (ponto) => {
      if (estado) {
        void marcarPonto(estado.alvo, ponto);
      }
    },
    aoParar: () => {
      if (estado) {
        void pararAlvo(estado.alvo);
      }
    },
    aoFechar: () => setEstado(null),
  };

  return {
    estaAssistindo: (mediaType: 'movie' | 'tv', tmdbId: number) =>
      Boolean(achar(mediaType, tmdbId)),
    alternar,
    folha,
    ocupado,
  };
}
