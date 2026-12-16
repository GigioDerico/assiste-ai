import {
  MENSAGEM_LINK_ENVIADO_NEUTRA,
  interpretarResultadoOtp,
  normalizarEmail,
  validarEmail,
} from '../autenticacao';

describe('normalizarEmail', () => {
  test('remove espaços nas pontas e converte para minúsculas', () => {
    expect(normalizarEmail('  User@Email.COM ')).toBe('user@email.com');
    expect(normalizarEmail('\tMaria.Silva@Empresa.COM.BR\n')).toBe(
      'maria.silva@empresa.com.br',
    );
  });

  test('retorna string vazia quando recebe apenas espaços', () => {
    expect(normalizarEmail('   ')).toBe('');
    expect(normalizarEmail('')).toBe('');
  });
});

describe('validarEmail', () => {
  test('aceita e-mails válidos já normalizados', () => {
    expect(validarEmail(normalizarEmail('  User@Email.COM '))).toBe(true);
    expect(validarEmail('ana.costa+teste@sub.dominio.com.br')).toBe(true);
    expect(validarEmail('contato@assiste.ai')).toBe(true);
  });

  test('rejeita e-mails inválidos ou não normalizados com espaços', () => {
    expect(validarEmail('')).toBe(false);
    expect(validarEmail('   ')).toBe(false);
    expect(validarEmail('  user@email.com ')).toBe(false);
    expect(validarEmail('sem-arroba.com')).toBe(false);
    expect(validarEmail('@dominio.com')).toBe(false);
    expect(validarEmail('user@')).toBe(false);
    expect(validarEmail('user@dominio')).toBe(false);
    expect(validarEmail('user@.com')).toBe(false);
    expect(validarEmail('user@dominio.')).toBe(false);
    expect(validarEmail('user@dom..com')).toBe(false);
    expect(validarEmail('user..name@dominio.com')).toBe(false);
    expect(validarEmail('user name@dominio.com')).toBe(false);
    expect(validarEmail('a@b@c.com')).toBe(false);
  });
});

describe('interpretarResultadoOtp', () => {
  test('expõe mensagem neutra esperada', () => {
    expect(MENSAGEM_LINK_ENVIADO_NEUTRA).toContain(
      'Se este e-mail tiver acesso',
    );
  });

  test('retorna sucesso neutro quando erro é null', () => {
    expect(interpretarResultadoOtp(null)).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });
  });

  test('oculta erro de cadastro proibido / conta inexistente com mensagem neutra (E2)', () => {
    expect(
      interpretarResultadoOtp({
        message: 'Signups not allowed for otp',
        status: 422,
        code: 'signup_disabled',
      }),
    ).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });

    expect(
      interpretarResultadoOtp({
        message: 'OTP disabled',
        status: 400,
        code: 'otp_disabled',
      }),
    ).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });

    expect(
      interpretarResultadoOtp({
        message: 'User not found',
        status: 400,
        code: 'user_not_found',
      }),
    ).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });

    expect(
      interpretarResultadoOtp({
        message: 'Signups not allowed for this instance',
        status: 403,
      }),
    ).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });

    expect(
      interpretarResultadoOtp({
        message: 'Email address not allowed',
        status: 422,
      }),
    ).toEqual({
      ok: true,
      mensagem: MENSAGEM_LINK_ENVIADO_NEUTRA,
    });
  });

  test('retorna erro amigável quando há rate limit', () => {
    expect(
      interpretarResultadoOtp({
        message: 'Email rate limit exceeded',
        status: 429,
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.',
    });

    expect(
      interpretarResultadoOtp({
        message: 'Too many requests',
        status: 400,
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Muitas tentativas seguidas. Aguarde um minuto e tente novamente.',
    });
  });

  test('retorna erro de conexão/servidor para falhas reais sem mascarar como sucesso', () => {
    expect(
      interpretarResultadoOtp({
        message: 'Failed to fetch',
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.',
    });

    expect(
      interpretarResultadoOtp({
        message: 'Internal server error',
        status: 500,
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.',
    });

    expect(
      interpretarResultadoOtp({
        message: 'Network request failed',
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.',
    });

    expect(
      interpretarResultadoOtp({
        message: 'Request timeout',
      }),
    ).toEqual({
      ok: false,
      mensagem:
        'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.',
    });

    expect(interpretarResultadoOtp({})).toEqual({
      ok: false,
      mensagem:
        'Não foi possível enviar o link agora. Verifique sua conexão e tente novamente.',
    });
  });
});
