import {
  formatarTelefoneBr,
  montarLinkWhatsApp,
  normalizarTelefoneBr,
  telefoneParaCampo,
} from '../convites';

describe('normalizarTelefoneBr', () => {
  it.each([
    ['(11) 99999-8888', '5511999998888'],
    ['11 3333-4444', '551133334444'],
    ['011 99999-8888', '5511999998888'],
    ['+55 11 99999-8888', '5511999998888'],
    ['+1 415 555 2671', '14155552671'],
  ])('normaliza %s', (entrada, esperado) => {
    expect(normalizarTelefoneBr(entrada)).toBe(esperado);
  });

  it.each(['', '99999', '1'.repeat(16)])('recusa "%s"', (entrada) => {
    expect(normalizarTelefoneBr(entrada)).toBeNull();
  });
});

describe('montarLinkWhatsApp', () => {
  const base = {
    nome: 'Ana & Bia #1 🎬',
    link: 'https://assisteai.app/senha?convite=abc',
    validoAte: new Date(2026, 11, 30, 12).toISOString(),
  };

  it('abre a conversa do número com a mensagem inteira', () => {
    const url = montarLinkWhatsApp({ ...base, telefone: '5511999998888' });
    expect(url.startsWith('https://wa.me/5511999998888?text=')).toBe(true);
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(
      'Oi, Ana & Bia #1 🎬! Você recebeu um convite para o Assiste Aí. Crie sua senha por este link, que vale até 30 de dezembro: https://assisteai.app/senha?convite=abc',
    );
  });

  it('sem número deixa o Diretor escolher o contato', () => {
    const url = montarLinkWhatsApp({ ...base, telefone: null });
    expect(url.startsWith('https://wa.me/?text=')).toBe(true);
  });
});

describe('formatarTelefoneBr', () => {
  it.each([
    ['', ''],
    ['(', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11)9'],
    ['1133334444', '(11)3333-4444'],
    ['11999998888', '(11)99999-8888'],
    ['(11)9999-', '(11)9999'],
    ['011999998888', '(11)99999-8888'],
    ['5511999998888', '5511999998888'],
    ['+1 415 555 2671', '+1 415 555 2671'],
  ])('formata "%s"', (entrada, esperado) => {
    expect(formatarTelefoneBr(entrada)).toBe(esperado);
  });
});

test.each([
  ['5511999998888', '(11)99999-8888'],
  ['551133334444', '(11)3333-4444'],
  ['14155552671', '+14155552671'],
])('telefoneParaCampo(%s) volta igual depois de normalizado', (salvo, campo) => {
  expect(telefoneParaCampo(salvo)).toBe(campo);
  expect(normalizarTelefoneBr(campo)).toBe(salvo);
});
