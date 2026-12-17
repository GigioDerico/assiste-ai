import {
  FunctionsFetchError,
  FunctionsHttpError,
  FunctionsRelayError,
} from '@supabase/supabase-js';

import { supabase } from './supabase';

/**
 * Erro tipado retornado ao invocar uma Supabase Edge Function, preservando
 * o código de erro estruturado e o status HTTP quando disponíveis.
 */
export class ErroFuncaoCliente extends Error {
  readonly codigo: string;
  readonly status?: number;

  constructor(codigo: string, status?: number, mensagem?: string) {
    super(mensagem ?? codigo);
    this.name = 'ErroFuncaoCliente';
    this.codigo = codigo;
    this.status = status;
  }
}

interface ContextoRespostaLike {
  status?: unknown;
  error?: unknown;
  json?: () => Promise<unknown>;
  clone?: () => ContextoRespostaLike;
}

async function extrairCodigoDoContexto(
  contexto: ContextoRespostaLike,
): Promise<{ codigo?: string; mensagem?: string }> {
  if (typeof contexto.json === 'function') {
    try {
      const alvo = typeof contexto.clone === 'function' ? contexto.clone() : contexto;
      if (typeof alvo.json !== 'function') {
        return {};
      }
      const payload = await alvo.json();
      if (payload && typeof payload === 'object') {
        const registro = payload as Record<string, unknown>;
        const codigo =
          typeof registro.error === 'string' && registro.error.trim().length > 0
            ? registro.error.trim()
            : undefined;
        const mensagem =
          typeof registro.message === 'string' && registro.message.trim().length > 0
            ? registro.message.trim()
            : undefined;
        return { codigo, mensagem };
      }
    } catch {
      // Corpo não é JSON válido; cai no código padrão conforme o tipo do erro.
    }
  }

  if (typeof contexto.error === 'string' && contexto.error.trim().length > 0) {
    return { codigo: contexto.error.trim() };
  }

  return {};
}

async function mapearErroFuncao(erro: unknown): Promise<ErroFuncaoCliente> {
  if (erro instanceof ErroFuncaoCliente) {
    return erro;
  }

  const objeto =
    erro && typeof erro === 'object' ? (erro as Record<string, unknown>) : null;
  const contexto =
    objeto?.context && typeof objeto.context === 'object'
      ? (objeto.context as ContextoRespostaLike)
      : null;
  const status = typeof contexto?.status === 'number' ? contexto.status : undefined;

  if (contexto) {
    const { codigo, mensagem } = await extrairCodigoDoContexto(contexto);
    if (codigo) {
      return new ErroFuncaoCliente(codigo, status, mensagem ?? codigo);
    }
  }

  const nome = typeof objeto?.name === 'string' ? objeto.name : '';
  const mensagemErro =
    erro instanceof Error
      ? erro.message
      : typeof objeto?.message === 'string'
        ? objeto.message
        : undefined;

  if (erro instanceof FunctionsFetchError || nome === 'FunctionsFetchError') {
    return new ErroFuncaoCliente('network_error', status, mensagemErro);
  }

  if (erro instanceof FunctionsRelayError || nome === 'FunctionsRelayError') {
    return new ErroFuncaoCliente('relay_error', status, mensagemErro);
  }

  if (erro instanceof FunctionsHttpError || nome === 'FunctionsHttpError') {
    return new ErroFuncaoCliente('http_error', status, mensagemErro);
  }

  return new ErroFuncaoCliente('unknown_error', status, mensagemErro);
}

/**
 * Invoca uma Supabase Edge Function pelo nome e converte falhas HTTP, de relay
 * ou de rede em `ErroFuncaoCliente` com código estruturado.
 */
export async function chamarFuncao<TReq extends object, TRes>(
  nome: string,
  corpo: TReq,
): Promise<TRes> {
  let resposta;
  try {
    resposta = await supabase.functions.invoke<TRes>(nome, {
      body: corpo as Record<string, unknown>,
    });
  } catch (erro) {
    throw await mapearErroFuncao(erro);
  }

  if (resposta.error) {
    throw await mapearErroFuncao(resposta.error);
  }

  if (resposta.data === null || resposta.data === undefined) {
    throw new ErroFuncaoCliente('empty_response');
  }

  return resposta.data;
}
