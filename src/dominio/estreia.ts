/** O que a guarda precisa saber do perfil para decidir o destino. */
export interface PerfilDaGuarda {
  carregado: boolean;
  isError: boolean;
  onboardingFinishedAt: string | null;
  genresPromptedAt: string | null;
}

export type DestinoGuarda = '/' | '/entrar' | '/estreia' | '/generos';

/** Para onde a guarda manda a pessoa; `null` deixa onde está. A ordem das regras importa. */
export function resolverDestino(
  temSessao: boolean,
  segmento: string | undefined,
  perfil: PerfilDaGuarda,
): DestinoGuarda | null {
  if (segmento === 'senha') {
    return null;
  }
  if (!temSessao) {
    return segmento === 'entrar' ? null : '/entrar';
  }
  if (segmento === 'entrar') {
    return '/';
  }
  // Erro na leitura não conta como "primeiro acesso".
  if (!perfil.carregado || perfil.isError) {
    return null;
  }
  if (perfil.onboardingFinishedAt === null) {
    return segmento === 'estreia' ? null : '/estreia';
  }
  if (perfil.genresPromptedAt === null) {
    return segmento === 'generos' ? null : '/generos';
  }
  return null;
}
