import { normalizarEmail, validarEmail } from './autenticacao';
import { normalizarTelefoneBr } from './convites';

export interface DadosPedidoAcesso {
  nome: string;
  email: string;
  telefone: string | null;
  recado: string | null;
}

type ResultadoPedido =
  { ok: true; dados: DadosPedidoAcesso } | { ok: false; mensagem: string };

/** Confere e normaliza o pedido de quem quer entrar no app sem ter convite. */
export function validarPedidoAcesso(bruto: {
  nome: string;
  email: string;
  telefone: string;
  recado: string;
}): ResultadoPedido {
  const nome = bruto.nome.trim();
  if (!nome) {
    return { ok: false, mensagem: 'Digite seu nome.' };
  }
  const email = normalizarEmail(bruto.email);
  if (!validarEmail(email)) {
    return { ok: false, mensagem: 'Digite um e-mail válido.' };
  }
  const telefone = bruto.telefone.trim() ? normalizarTelefoneBr(bruto.telefone) : null;
  if (bruto.telefone.trim() && !telefone) {
    return { ok: false, mensagem: 'Digite o WhatsApp com DDD ou deixe em branco.' };
  }
  return {
    ok: true,
    dados: { nome, email, telefone, recado: bruto.recado.trim() || null },
  };
}
