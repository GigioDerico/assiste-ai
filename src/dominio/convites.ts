const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/**
 * Telefone no formato que o `wa.me` pede: só dígitos, com o código do país.
 * Número sem `+` com 10 ou 11 dígitos é tratado como brasileiro.
 */
export function normalizarTelefoneBr(texto: string): string | null {
  const internacional = texto.trim().startsWith('+');
  let digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  if (!internacional && (digitos.length === 10 || digitos.length === 11)) {
    digitos = `55${digitos}`;
  }
  return digitos.length >= 10 && digitos.length <= 15 ? digitos : null;
}

/** Link `wa.me` com a mensagem do convite pronta. Sem telefone, o WhatsApp pede o contato. */
export function montarLinkWhatsApp({
  telefone,
  nome,
  link,
  validoAte,
}: {
  telefone: string | null;
  nome: string;
  link: string;
  validoAte: string;
}): string {
  const data = new Date(validoAte);
  const dia = `${data.getDate()} de ${MESES[data.getMonth()]}`;
  const mensagem = `Oi, ${nome}! Você recebeu um convite para o Assiste Aí. Crie sua senha por este link, que vale até ${dia}: ${link}`;
  return `https://wa.me/${telefone ?? ''}?text=${encodeURIComponent(mensagem)}`;
}

/** O link do convite deixa de valer na data de expiração. */
export function conviteVenceu(validoAte: string, agora = Date.now()): boolean {
  return new Date(validoAte).getTime() <= agora;
}
