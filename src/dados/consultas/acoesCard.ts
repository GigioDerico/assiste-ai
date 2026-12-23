import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import type { AcoesCardPoster } from '../../componentes/CardPoster';
import { chaveTitulo } from '../../dominio/listas';
import { supabase } from '../supabase';
import { useAcaoAssistindo } from './acaoAssistindo';
import {
  useDesmarcarAssistido,
  useMarcarAssistido,
  useToggleQueroAssistir,
} from './avaliacoes';
import { useEstadoTitulosUsuario } from './listas';
import { useMeusSelos, useToggleSelo } from './selos';

/** Metadados mínimos de um filme ou série para executar ações rápidas no card e abrir a classificação. */
export interface ItemAcaoCard {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
  year: number | null;
  posterPath: string | null;
}

/** Prazo para um card consumir a marca de recém-marcado. */
const VALIDADE_MARCA_MS = 1000;

/** Aquece o cache em `public.titles` em segundo plano ao salvar direto de um card da Bilheteria/Pessoa. */
async function aquecerCacheTitulo(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
): Promise<boolean> {
  try {
    const { error } = await supabase.functions.invoke('tmdb', {
      body: { action: 'title', mediaType, tmdbId },
    });
    return !error;
  } catch {
    // Falha silenciosa: não bloqueia o usuário se a edge function estiver indisponível.
    return false;
  }
}

/**
 * Orquestra os 3 ícones de ação rápida nos cards de filmes e séries
 * (Quero assistir, Assistido + popup de classificar, e Selo Assiste Aí).
 */
export function useAcoesCardTitulo() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const estadoTitulos = useEstadoTitulosUsuario();
  const meusSelos = useMeusSelos();
  const marcarAssistido = useMarcarAssistido();
  const desmarcarAssistido = useDesmarcarAssistido();
  const toggleQueroAssistir = useToggleQueroAssistir();
  const toggleSelo = useToggleSelo();
  const acaoAssistindo = useAcaoAssistindo();

  // Popup e marca no mesmo estado: fechar de novo (ex.: salvar após voltar) não reanima.
  const [{ itemClassificar, recemMarcado }, setMarcacao] = useState<{
    itemClassificar: ItemAcaoCard | null;
    /** `chaveTitulo` de quem ainda vai animar o carimbo. */
    recemMarcado: string | null;
  }>({ itemClassificar: null, recemMarcado: null });

  // Sem card montado para animar, a marca não pode sobrar e carimbar mais tarde.
  useEffect(() => {
    if (recemMarcado === null) {
      return undefined;
    }
    const prazo = setTimeout(() => {
      setMarcacao((atual) =>
        atual.recemMarcado === recemMarcado ? { ...atual, recemMarcado: null } : atual,
      );
    }, VALIDADE_MARCA_MS);
    return () => clearTimeout(prazo);
  }, [recemMarcado]);

  const ocupado =
    marcarAssistido.isPending ||
    desmarcarAssistido.isPending ||
    toggleQueroAssistir.isPending ||
    toggleSelo.isPending ||
    acaoAssistindo.ocupado;

  async function alternarQueroAssistir(item: ItemAcaoCard) {
    const estado = estadoTitulos.mapaEstados.get(
      chaveTitulo(item.mediaType, item.tmdbId),
    );
    const assistido = Boolean(estado?.assistido);
    if (assistido) {
      return;
    }

    const naListaAtual = Boolean(estado?.naLista);
    let promessaCache: Promise<boolean> | null = null;
    if (!naListaAtual) {
      promessaCache = aquecerCacheTitulo(item.mediaType, item.tmdbId);
    }

    await toggleQueroAssistir.mutateAsync({
      mediaType: item.mediaType,
      tmdbId: item.tmdbId,
      naListaAtual,
    });

    if (promessaCache) {
      const aqueceu = await promessaCache;
      if (aqueceu) {
        await queryClient.invalidateQueries({ queryKey: ['watchlist'] });
      }
    }
  }

  async function alternarAssistido(item: ItemAcaoCard) {
    const estado = estadoTitulos.mapaEstados.get(
      chaveTitulo(item.mediaType, item.tmdbId),
    );
    const assistido = Boolean(estado?.assistido);
    // Uma marca que sobrou não pode animar atrás do popup da próxima marcação.
    setMarcacao((atual) => ({ ...atual, recemMarcado: null }));

    if (assistido) {
      await desmarcarAssistido.mutateAsync({
        mediaType: item.mediaType,
        tmdbId: item.tmdbId,
        seasonNumber: null,
        todasTemporadas: item.mediaType === 'tv',
      });
      return;
    }

    const promessaCache = aquecerCacheTitulo(item.mediaType, item.tmdbId);
    await marcarAssistido.mutateAsync({
      mediaType: item.mediaType,
      tmdbId: item.tmdbId,
    });
    setMarcacao((atual) => ({ ...atual, itemClassificar: item }));

    const aqueceu = await promessaCache;
    if (aqueceu) {
      await queryClient.invalidateQueries({ queryKey: ['watch_entries'] });
    }
  }

  async function alternarSelo(item: ItemAcaoCard) {
    if (item.mediaType === 'tv') {
      router.push(`/titulo/serie/${item.tmdbId}`);
      return;
    }

    const estado = estadoTitulos.mapaEstados.get(
      chaveTitulo(item.mediaType, item.tmdbId),
    );
    if (!estado?.assistido) {
      return;
    }

    const seloAtual = meusSelos.temSelo(item.mediaType, item.tmdbId);
    await toggleSelo.mutateAsync({
      tipo: 'filme',
      tmdbId: item.tmdbId,
      temporada: null,
      seloAtual,
    });
  }

  function construirAcoesCard(item: ItemAcaoCard): AcoesCardPoster {
    const chave = chaveTitulo(item.mediaType, item.tmdbId);
    const estado = estadoTitulos.mapaEstados.get(chave);
    const assistido = Boolean(estado?.assistido);
    const naLista = !assistido && Boolean(estado?.naLista);
    const seloDado = meusSelos.temSelo(item.mediaType, item.tmdbId);

    return {
      mediaType: item.mediaType,
      naLista,
      assistido,
      seloDado,
      ocupado,
      acabouDeMarcar: recemMarcado === chave,
      onFimAnimacao: () =>
        setMarcacao((atual) =>
          atual.recemMarcado === chave ? { ...atual, recemMarcado: null } : atual,
        ),
      onAlternarQueroAssistir: () => alternarQueroAssistir(item),
      onAlternarAssistido: () => alternarAssistido(item),
      onAlternarSelo: () => alternarSelo(item),
      assistindo: acaoAssistindo.estaAssistindo(item.mediaType, item.tmdbId),
      onAlternarAssistindo: () => acaoAssistindo.alternar(item),
    };
  }

  // A animação só liga aqui: no toque, o popup de nota a esconderia.
  function fecharClassificar() {
    setMarcacao((atual) => {
      const item = atual.itemClassificar;
      return item
        ? {
            itemClassificar: null,
            recemMarcado: chaveTitulo(item.mediaType, item.tmdbId),
          }
        : atual;
    });
  }

  return {
    estadoTitulos,
    meusSelos,
    itemClassificar,
    fecharClassificar,
    construirAcoesCard,
    folhaEpisodio: acaoAssistindo.folha,
  };
}
