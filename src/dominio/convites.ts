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

/**
 * Máscara do campo enquanto se digita: `(11)3333-4444` ou `(11)99999-8888`.
 * Número com `+` ou com código do país (mais de 11 dígitos) fica sem máscara.
 */
export function formatarTelefoneBr(texto: string): string {
  if (texto.trim().startsWith('+')) {
    return texto;
  }
  const digitos = texto.replace(/\D/g, '').replace(/^0+/, '');
  if (digitos.length > 11) {
    return digitos;
  }
  if (digitos.length <= 2) {
    return digitos ? `(${digitos}` : '';
  }
  const ddd = digitos.slice(0, 2);
  const numero = digitos.slice(2);
  if (numero.length <= 4) {
    return `(${ddd})${numero}`;
  }
  return `(${ddd})${numero.slice(0, -4)}-${numero.slice(-4)}`;
}

/** Telefone guardado (só dígitos, com país) de volta ao formato do campo. */
export function telefoneParaCampo(telefone: string): string {
  return /^55\d{10,11}$/.test(telefone)
    ? formatarTelefoneBr(telefone.slice(2))
    : `+${telefone}`;
}
