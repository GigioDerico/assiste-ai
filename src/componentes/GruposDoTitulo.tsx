import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAcoesGrupo, useGrupos, type Grupo } from '../dados/consultas/conversa';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Cartao } from './Cartao';
import { PessoasConversando } from './PessoasConversando';

/** Salas de chat aprovadas sobre este título; some quando não há nenhuma. */
export function GruposDoTitulo({
  mediaType,
  tmdbId,
}: {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
}) {
  const { tema } = useTema();
  const router = useRouter();
  const { grupos } = useGrupos();
  const { entrar, pedir } = useAcoesGrupo();
  const [falhou, setFalhou] = useState(false);
  const salas = grupos.filter(
    (g) => g.aprovado && g.mediaType === mediaType && g.tmdbId === tmdbId,
  );

  if (salas.length === 0) {
    return null;
  }

  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  async function abrir(g: Grupo) {
    setFalhou(false);
    try {
      if (!g.souMembro) {
        if (g.entrada === 'approval') {
          await pedir(g.id);
          return;
        }
        await entrar(g.id);
      }
      router.push(`/grupo/${g.id}` as never);
    } catch {
      setFalhou(true);
    }
  }

  return (
    <Cartao style={estilos.cartao}>
      <View style={estilos.topo}>
        <PessoasConversando />
        <View style={estilos.apresentacao}>
          <Text
            accessibilityRole="header"
            style={[
              estilos.titulo,
              {
                color: tema.cor.texto,
                fontFamily: tema.fonte.titulo,
                fontWeight: tema.fonte.tituloPeso,
                textTransform: tema.fonte.tituloTransform,
                letterSpacing: tema.fonte.tituloEspacamento,
              },
            ]}
          >
            Sala de chat
          </Text>
          <Text style={[estilos.descricao, suave]}>
            {`Converse com quem também curte ${mediaType === 'tv' ? 'esta série' : 'este filme'}.`}
          </Text>
        </View>
      </View>
      {salas.map((g) => (
        <View
          key={g.id}
          style={[
            estilos.linha,
            { backgroundColor: tema.cor.rebaixada, borderRadius: tema.raio.pequeno },
          ]}
        >
          <View style={estilos.dados}>
            <Text
              style={[
                estilos.nome,
                { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
              ]}
            >
              {g.nome}
            </Text>
            <Text style={suave}>
              {g.membros} {g.membros === 1 ? 'membro' : 'membros'}
            </Text>
          </View>
          {!g.souMembro && g.entrada === 'approval' && g.pedi ? (
            <Text style={suave}>Pedido enviado</Text>
          ) : (
            <Botao
              titulo={
                g.souMembro
                  ? 'Abrir'
                  : g.entrada === 'approval'
                    ? 'Pedir para entrar'
                    : 'Entrar'
              }
              accessibilityLabel={`${g.souMembro ? 'Abrir' : 'Entrar na'} sala ${g.nome}`}
              onPress={() => {
                void abrir(g);
              }}
            />
          )}
        </View>
      ))}
      {falhou ? <Text style={texto}>Não foi possível entrar agora.</Text> : null}
    </Cartao>
  );
}

const estilos = StyleSheet.create({
  cartao: { gap: 12 },
  topo: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 16 },
  apresentacao: { flexGrow: 1, flexShrink: 1, flexBasis: 120, gap: 4 },
  titulo: { fontSize: 20 },
  descricao: { fontSize: 15, lineHeight: 22 },
  linha: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  dados: { flexGrow: 1, flexShrink: 1, flexBasis: 140 },
  nome: { fontSize: 16 },
});
