const URL_RETORNO_FALLBACK = 'assisteai://entrar';
const URL_SENHA_FALLBACK = 'assisteai://senha?modo=nova';
const REGEX_HASH_AUTENTICACAO =
  /(?:^#|&)(?:access_token|refresh_token|expires_in|token_type|type|error|error_code|error_description)=/;

/** Retorna a URL de retorno na web com base na origem atual (fallback seguro em SSR). */
export function obterUrlRetornoLogin(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return `${window.location.origin}/entrar`;
  }
  return URL_RETORNO_FALLBACK;
}

/** Retorna a URL de criação de nova senha na web (fallback seguro em SSR). */
export function obterUrlRetornoSenha(): string {
  if (
    typeof window !== 'undefined' &&
    window.location?.origin &&
    window.location.origin !== 'null'
  ) {
    return `${window.location.origin}/senha?modo=nova`;
  }
  return URL_SENHA_FALLBACK;
}

/** Retorna a URL atual do navegador para processar callbacks de magic link, ou null em SSR. */
export function obterUrlAtualCallback(): string | null {
  if (typeof window !== 'undefined' && typeof window.location?.href === 'string') {
    return window.location.href;
  }
  return null;
}

/** Remove parâmetros de código, erro e hash de token da URL na web sem recarregar a página. */
export function limparParametrosUrlLogin(): void {
  if (
    typeof window === 'undefined' ||
    !window.location?.href ||
    typeof window.history?.replaceState !== 'function'
  ) {
    return;
  }

  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    url.searchParams.delete('error');
    url.searchParams.delete('error_code');
    url.searchParams.delete('error_description');

    if (REGEX_HASH_AUTENTICACAO.test(url.hash)) {
      url.hash = '';
    }

    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // Ignora URLs inválidas para não interromper o fluxo de login.
  }
}
