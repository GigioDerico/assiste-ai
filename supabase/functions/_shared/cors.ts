/**
 * Erro estruturado lançado por Edge Functions com código e status HTTP.
 */
export class ErroFuncao extends Error {
  readonly status: number;
  readonly code: string;

  constructor(code: string, status = 400, message?: string) {
    super(message ?? code);
    this.name = 'ErroFuncao';
    this.code = code;
    this.status = status;
  }
}

/**
 * Monta os cabeçalhos CORS usando `ALLOWED_ORIGIN` do ambiente ou `*` em dev.
 */
export function obterHeadersCors(): Record<string, string> {
  const origemPermitida = Deno.env.get('ALLOWED_ORIGIN')?.trim() || '*';
  return {
    'Access-Control-Allow-Origin': origemPermitida,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

/**
 * Responde imediatamente requisições preflight `OPTIONS` com status 204.
 */
export function responderCors(req: Request): Response | null {
  if (req.method !== 'OPTIONS') {
    return null;
  }
  return new Response(null, {
    status: 204,
    headers: obterHeadersCors(),
  });
}

/**
 * Serializa uma resposta JSON com os cabeçalhos CORS apropriados.
 */
export function jsonResposta(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...obterHeadersCors(),
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

/**
 * Serializa uma resposta de erro estruturada `{ error: code }` com status HTTP.
 */
export function erroResposta(code: string, status = 400): Response {
  return jsonResposta({ error: code }, status);
}
