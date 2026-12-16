export const MENSAGEM_LINK_ENVIADO_NEUTRA =
  'Se este e-mail tiver acesso, você receberá o link de entrada em instantes.';

const MENSAGEM_RATE_LIMIT =
  'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.';

const MENSAGEM_ERRO_CONEXAO =
  'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.';

const REGEX_EMAIL =
  /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

const CODIGOS_CONTA_OCULTOS = new Set([
  'signup_disabled',
  'otp_disabled',
  'user_not_found',
]);

const CODIGOS_RATE_LIMIT = new Set([
  'over_email_send_rate_limit',
  'over_request_rate_limit',
]);

const REGEX_ERRO_CONTA_OCULTA =
  /signups not allowed|user not found|signup.*disabled|email.*not.*allowed/i;

const REGEX_RATE_LIMIT = /rate limit|too many requests/i;

export interface ErroOtp {
  message?: string;
  status?: number;
  code?: string;
}

export interface ResultadoOtp {
  ok: boolean;
  mensagem: string;
}

/** Normaliza um endereço de e-mail removendo espaços nas extremidades e convertendo para minúsculas. */
export function normalizarEmail(bruto: string): string {
  return bruto.trim().toLowerCase();
}

/** Valida o formato de um endereço de e-mail já normalizado. */
export function validarEmail(email: string): boolean {
  if (!email) {
    return false;
  }

  return REGEX_EMAIL.test(email);
}

/** Interpreta o retorno do OTP sem expor se o e-mail possui cadastro (E2). */
export function interpretarResultadoOtp(erro: ErroOtp | null): ResultadoOtp {
  if (erro === null) {
    return {
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    };
  }

  const codigo = erro.code?.toLowerCase() ?? '';
  const mensagem = erro.message ?? '';

  // Mascarar erros de conta inexistente/cadastro bloqueado para não vazar quais e-mails têm acesso.
  if (CODIGOS_CONTA_OCULTOS.has(codigo) || REGEX_ERRO_CONTA_OCULTA.test(mensagem)) {
    return {
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    };
  }

  if (
    erro.status === 429 ||
    CODIGOS_RATE_LIMIT.has(codigo) ||
    REGEX_RATE_LIMIT.test(mensagem)
  ) {
    return {
      ok: false,
      mensagem: MENSAGEM_RATE_LIMIT,
    };
  }

  return {
    ok: false,
    mensagem: MENSAGEM_ERRO_CONEXAO,
  };
}
