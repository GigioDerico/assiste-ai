import React, { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { solicitarAcesso } from '../dados/consultas/cabine';
import { formatarTelefoneBr } from '../dominio/convites';
import { validarPedidoAcesso } from '../dominio/pedidosAcesso';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';

function Campo({ rotulo, style, ...props }: TextInputProps & { rotulo: string }) {
  const { tema } = useTema();
  const [focado, setFocado] = useState(false);
  const semOutlineWeb =
    Platform.OS === 'web'
      ? ({ outlineWidth: 0, outlineStyle: 'none' } as unknown as TextStyle)
      : undefined;

  return (
    <View style={estilos.grupo}>
      <Text
        style={[
          estilos.rotulo,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
        ]}
      >
        {rotulo}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={rotulo}
        placeholderTextColor={tema.cor.textoSuave}
        onFocus={() => setFocado(true)}
        onBlur={() => setFocado(false)}
        style={[
          estilos.input,
          semOutlineWeb,
          {
            borderRadius: tema.raio.pequeno,
            borderColor: focado ? tema.cor.destaque : tema.cor.textoSuave,
            borderWidth: focado ? 2 : 1,
            backgroundColor: tema.cor.superficie,
            color: tema.cor.texto,
            fontFamily: tema.fonte.texto,
          },
          style,
        ]}
      />
    </View>
  );
}

/** Formulário de quem não tem convite e quer pedir acesso ao Diretor. */
export function PedirAcesso({
  emailInicial,
  aoVoltar,
}: {
  emailInicial: string;
  aoVoltar: () => void;
}) {
  const { tema } = useTema();
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState(emailInicial);
  const [telefone, setTelefone] = useState('');
  const [recado, setRecado] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const estiloDescricao = [
    estilos.descricao,
    { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto },
  ];

  async function enviar() {
    if (enviando) return;
    const pedido = validarPedidoAcesso({ nome, email, telefone, recado });
    if (!pedido.ok) {
      setErro(pedido.mensagem);
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      await solicitarAcesso(pedido.dados);
      setEnviado(true);
    } catch {
      setErro('Não foi possível enviar o pedido agora. Tente de novo mais tarde.');
    } finally {
      setEnviando(false);
    }
  }

  if (enviado) {
    return (
      <>
        <Text accessibilityLiveRegion="polite" style={estiloDescricao}>
          Pedido enviado. Se for aprovado, você recebe o convite para criar sua senha.
        </Text>
        <Botao titulo="Voltar para entrar" variante="secundario" onPress={aoVoltar} />
      </>
    );
  }

  return (
    <>
      <Text style={estiloDescricao}>
        Conte quem você é. Se o pedido for aprovado, você recebe um convite.
      </Text>
      <Campo
        rotulo="Nome"
        value={nome}
        onChangeText={setNome}
        maxLength={80}
        autoComplete="name"
        editable={!enviando}
      />
      <Campo
        rotulo="E-mail"
        value={email}
        onChangeText={setEmail}
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        editable={!enviando}
      />
      <Campo
        rotulo="WhatsApp (opcional)"
        value={telefone}
        onChangeText={(texto) => setTelefone(formatarTelefoneBr(texto))}
        placeholder="(11)99999-8888"
        keyboardType="phone-pad"
        autoComplete="tel"
        editable={!enviando}
      />
      <Campo
        rotulo="Recado (opcional)"
        value={recado}
        onChangeText={setRecado}
        maxLength={500}
        multiline
        editable={!enviando}
        style={estilos.recado}
      />
      {erro ? (
        <Text
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={[
            estilos.erro,
            { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi },
          ]}
        >
          {erro}
        </Text>
      ) : null}
      <Botao
        titulo="Enviar pedido"
        carregando={enviando}
        onPress={() => {
          void enviar();
        }}
      />
      <Botao
        titulo="Voltar para e-mail e senha"
        variante="fantasma"
        desabilitado={enviando}
        onPress={aoVoltar}
      />
    </>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: 6 },
  rotulo: { fontSize: 15, fontWeight: '600' },
  input: { minHeight: 52, paddingHorizontal: 16, fontSize: 16 },
  recado: { minHeight: 88, paddingVertical: 14, textAlignVertical: 'top' },
  descricao: { fontSize: 15, lineHeight: 22 },
  erro: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
});
