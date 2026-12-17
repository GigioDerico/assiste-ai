import { useQuery } from '@tanstack/react-query';

import type { DetalhesPessoa } from '../../dominio/pessoa';
import { chamarFuncao } from '../funcoes';

const STALE_TIME_PESSOA_MS = 1000 * 60 * 30;

interface RequisicaoPessoaTmdb {
  action: 'person';
  personId: number;
}

/**
 * Busca dados biográficos e créditos combinados de uma pessoa via Edge Function `tmdb`.
 * Nunca grava em `recently_viewed`, preservando a regra do PRD para páginas de pessoa.
 */
export function usePessoa(personId: number | null) {
  const idValido =
    typeof personId === 'number' && Number.isSafeInteger(personId) && personId > 0
      ? personId
      : null;

  return useQuery<DetalhesPessoa>({
    queryKey: ['tmdb', 'person', idValido],
    queryFn: () => {
      if (!idValido) {
        throw new Error('Identificador de pessoa inválido.');
      }
      return chamarFuncao<RequisicaoPessoaTmdb, DetalhesPessoa>('tmdb', {
        action: 'person',
        personId: idValido,
      });
    },
    enabled: idValido !== null,
    staleTime: STALE_TIME_PESSOA_MS,
  });
}
