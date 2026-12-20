import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import type { AcoesCardPoster } from '../../componentes/CardPoster';
import { chaveTitulo } from '../../dominio/listas';
import { supabase } from '../supabase';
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

  const [itemClassificar, setItemClassificar] = useState<ItemAcaoCard | null>(null);

  const ocupado =
    marcarAssistido.isPending ||
    desmarcarAssistido.isPending ||
    toggleQueroAssistir.isPending ||
    toggleSelo.isPending;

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
    setItemClassificar(item);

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
    const estado = estadoTitulos.mapaEstados.get(
      chaveTitulo(item.mediaType, item.tmdbId),
    );
    const assistido = Boolean(estado?.assistido);
    const naLista = !assistido && Boolean(estado?.naLista);
    const seloDado = meusSelos.temSelo(item.mediaType, item.tmdbId);

    return {
      mediaType: item.mediaType,
      naLista,
      assistido,
      seloDado,
      ocupado,
      onAlternarQueroAssistir: () => alternarQueroAssistir(item),
      onAlternarAssistido: () => alternarAssistido(item),
      onAlternarSelo: () => alternarSelo(item),
    };
  }

  function fecharClassificar() {
    setItemClassificar(null);
  }

  return {
    estadoTitulos,
    meusSelos,
    itemClassificar,
    fecharClassificar,
    construirAcoesCard,
  };
}
