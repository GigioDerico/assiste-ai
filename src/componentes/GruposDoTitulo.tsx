import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAcoesGrupo, useGrupos, type Grupo } from '../dados/consultas/conversa';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Cartao } from './Cartao';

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
      <Text style={[estilos.titulo, texto]}>Sala de chat</Text>
      {salas.map((g) => (
        <View key={g.id} style={estilos.linha}>
          <View style={estilos.dados}>
            <Text style={texto}>{g.nome}</Text>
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
              variante="secundario"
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
  cartao: { gap: 8 },
  titulo: { fontSize: 17 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dados: { flex: 1 },
});
