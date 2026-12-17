const URL_RETORNO_NATIVO = 'assisteai://entrar';
const URL_SENHA_NATIVO = 'assisteai://senha?modo=nova';

/** Retorna a URL de retorno para magic link nas plataformas nativas. */
export function obterUrlRetornoLogin(): string {
  return URL_RETORNO_NATIVO;
}

/** Retorna a URL de retorno para criação de nova senha nas plataformas nativas. */
export function obterUrlRetornoSenha(): string {
  return URL_SENHA_NATIVO;
}

/** No nativo os callbacks chegam via Linking, portanto não há URL de navegador. */
export function obterUrlAtualCallback(): string | null {
  return null;
}

/** No nativo não há histórico de navegador para limpar após callback de login. */
export function limparParametrosUrlLogin(): void {
  // No-op fora da web.
}
