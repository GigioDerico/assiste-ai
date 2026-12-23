import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import type { LinhaImdb, TipoImportacao } from '../../dominio/importacaoImdb';
import { useSession } from '../sessao';
import { supabase } from '../supabase';

const TAMANHO_LOTE = 50;
const TITULOS_SIMULTANEOS = 5;

export interface FalhaImportacao {
  imdbId?: string;
  titulo: string;
  motivo: string;
}

export interface ResumoImportacao {
  importados: number;
  pulados: number;
  episodios: number;
  falhas: FalhaImportacao[];
}

export interface PedidoImportacao {
  linhas: LinhaImdb[];
  tipo: TipoImportacao;
  destino: 'watched' | 'watchlist';
  nomeArquivo: string;
  substituir: boolean;
}

interface RespostaLote {
  importados: { mediaType: 'movie' | 'tv'; tmdbId: number }[];
  pulados: number;
  falhas: FalhaImportacao[];
}

interface Andamento {
  importId: string;
  substituir: boolean;
  linhas: LinhaImdb[];
  feitos: number;
  resumo: ResumoImportacao;
}

/** A ação `title` grava o título no cache do app. Falha aqui não desfaz nada. */
async function buscarTitulos(titulos: RespostaLote['importados']) {
  for (let i = 0; i < titulos.length; i += TITULOS_SIMULTANEOS) {
    await Promise.allSettled(
      titulos.slice(i, i + TITULOS_SIMULTANEOS).map(({ mediaType, tmdbId }) =>
        supabase.functions.invoke('tmdb', {
          body: { action: 'title', mediaType, tmdbId },
        }),
      ),
    );
  }
}

export function useImportarImdb() {
  const queryClient = useQueryClient();
  const andamento = useRef<Andamento | null>(null);
  const ocupado = useRef(false);
  const [progresso, setProgresso] = useState<{ feitos: number; total: number } | null>(
    null,
  );
  const [resumo, setResumo] = useState<ResumoImportacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [importando, setImportando] = useState(false);
  const [podeRetomar, setPodeRetomar] = useState(false);

  async function rodar(preparar: () => Promise<Andamento | null>) {
    if (ocupado.current) {
      return;
    }
    ocupado.current = true;
    setImportando(true);
    setErro(null);
    try {
      const a = await preparar();
      if (!a) {
        return;
      }
      const total = a.linhas.length;
      setProgresso({ feitos: a.feitos, total });

      while (a.feitos < total) {
        const lote = a.linhas.slice(a.feitos, a.feitos + TAMANHO_LOTE);
        const { data, error } = await supabase.functions.invoke<RespostaLote>(
          'importar_imdb',
          {
            body: {
              importId: a.importId,
              substituir: a.substituir,
              ultimo: a.feitos + lote.length >= total,
              linhas: lote.map(({ imdbId, titulo, nota, data: dia }) => ({
                imdbId,
                titulo,
                nota,
                data: dia,
              })),
            },
          },
        );
        if (error || !data) {
          throw error ?? new Error('sem resposta');
        }
        await buscarTitulos(data.importados);
        a.feitos += lote.length;
        a.resumo = {
          ...a.resumo,
          importados: a.resumo.importados + data.importados.length,
          pulados: a.resumo.pulados + data.pulados,
          falhas: [...a.resumo.falhas, ...data.falhas],
        };
        setProgresso({ feitos: a.feitos, total });
      }

      setResumo(a.resumo);
    } catch {
      setPodeRetomar(andamento.current !== null);
      setErro('A importação parou. O que já entrou foi mantido.');
    } finally {
      // Mesmo parada no meio, o que entrou precisa aparecer.
      await queryClient.invalidateQueries();
      ocupado.current = false;
      setImportando(false);
    }
  }

  function importar(pedido: PedidoImportacao, errosLeitura: FalhaImportacao[] = []) {
    andamento.current = null;
    setPodeRetomar(false);
    setResumo(null);
    setProgresso(null);
    return rodar(async () => {
      const { data, error } = await supabase
        .from('imdb_imports')
        .insert({
          kind: pedido.tipo,
          destination: pedido.destino,
          file_name: pedido.nomeArquivo.slice(0, 200),
          total: pedido.linhas.length,
        })
        .select('id')
        .single();
      if (error || !data) {
        throw error ?? new Error('sem registro');
      }
      const linhas = pedido.linhas.filter((l) => !l.episodio);
      andamento.current = {
        importId: data.id,
        substituir: pedido.substituir,
        linhas,
        feitos: 0,
        resumo: {
          importados: 0,
          pulados: 0,
          episodios: pedido.linhas.length - linhas.length,
          falhas: errosLeitura,
        },
      };
      return andamento.current;
    });
  }

  return {
    importar,
    /** Sem andamento (falhou antes de criar o registro) não há o que retomar. */
    tentarDeNovo: () => rodar(async () => andamento.current),
    podeRetomar,
    progresso,
    resumo,
    erro,
    importando,
  };
}

export function useHistoricoImportacoes() {
  const { sessao } = useSession();
  const userId = sessao?.user?.id ?? null;

  return useQuery({
    queryKey: ['historico-importacoes', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('imdb_imports')
        .select('id, kind, total, imported, skipped, status, created_at')
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) {
        throw error;
      }
      return data ?? [];
    },
  });
}
