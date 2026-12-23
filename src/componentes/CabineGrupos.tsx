import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAcoesGrupo, useGrupos, type Grupo } from '../dados/consultas/conversa';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { Cartao } from './Cartao';

/** Cabine: o Diretor aprova, recusa e apaga grupos. */
export function CabineGrupos() {
  const { tema } = useTema();
  const { grupos } = useGrupos();
  const acoes = useAcoesGrupo();
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [falhou, setFalhou] = useState(false);
  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const ordenados = [...grupos].sort((a, b) => Number(a.aprovado) - Number(b.aprovado));

  async function tentar(acao: () => Promise<void>) {
    setFalhou(false);
    setConfirmar(null);
    try {
      await acao();
    } catch {
      setFalhou(true);
    }
  }

  function apagar(g: Grupo) {
    const rotulo = g.aprovado ? 'Apagar' : 'Recusar';
    const confirmando = confirmar === g.id;
    return (
      <Botao
        titulo={confirmando ? 'Confirmar' : rotulo}
        accessibilityLabel={
          confirmando ? `Confirmar ${rotulo} ${g.nome}` : `${rotulo} ${g.nome}`
        }
        variante="fantasma"
        onPress={() => {
          if (confirmando) {
            void tentar(() => acoes.apagar(g.id));
          } else {
            setConfirmar(g.id);
          }
        }}
      />
    );
  }

  return (
    <View style={estilos.bloco}>
      <Text
        style={[estilos.titulo, { color: tema.cor.texto, fontFamily: tema.fonte.titulo }]}
      >
        Grupos
      </Text>
      {ordenados.length === 0 ? <Text style={suave}>Nenhum grupo ainda.</Text> : null}
      {falhou ? <Text style={texto}>Não foi possível concluir agora.</Text> : null}
      {ordenados.map((g) => (
        <Cartao key={g.id} style={estilos.cartao}>
          <View style={estilos.dados}>
            <Text style={texto}>{g.nome}</Text>
            <Text style={suave}>
              {g.aprovado
                ? `${g.membros} ${g.membros === 1 ? 'membro' : 'membros'}`
                : `Aguardando aprovação · criado por ${g.criador}`}
            </Text>
          </View>
          {g.aprovado ? null : (
            <Botao
              titulo="Aprovar"
              accessibilityLabel={`Aprovar ${g.nome}`}
              onPress={() => {
                void tentar(() => acoes.aprovar(g.id));
              }}
            />
          )}
          {apagar(g)}
        </Cartao>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: 10 },
  titulo: { fontSize: 20 },
  cartao: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  dados: { flex: 1, minWidth: 160 },
});
