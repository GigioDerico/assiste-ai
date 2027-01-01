import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  proximoEpisodio,
  type Ponto,
  type TemporadaEpisodios,
} from '../dominio/assistindo';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';

export interface FolhaEpisodioProps {
  visivel: boolean;
  titulo: string;
  /** Vazio deixa digitar sem limite. */
  temporadas: TemporadaEpisodios[];
  /** Ponto já salvo; `null` quando a série não está em exibição. */
  atual: Ponto | null;
  carregando?: boolean;
  /** Só o aviso, sem seletores (falha ao marcar um filme). */
  somenteErro?: boolean;
  /** Gravando: trava Salvar e Parar. */
  ocupado?: boolean;
  erro?: string | null;
  aoConfirmar: (ponto: Ponto) => void;
  aoParar: () => void;
  aoFechar: () => void;
}

/** Modal para dizer em que temporada e episódio a pessoa parou. */
export function FolhaEpisodio(props: FolhaEpisodioProps) {
  const { tema } = useTema();

  if (!props.visivel) {
    return null;
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.aoFechar}>
      <View style={estilos.overlay}>
        <View
          style={[
            estilos.cartao,
            {
              backgroundColor: tema.cor.cartao,
              borderColor: tema.cor.borda,
              borderRadius: tema.raio.cartao,
            },
          ]}
        >
          <Text
            style={[
              estilos.titulo,
              { color: tema.cor.texto, fontFamily: tema.fonte.titulo },
            ]}
          >
            {props.titulo}
          </Text>

          {props.carregando ? (
            <ActivityIndicator color={tema.cor.destaque} />
          ) : props.somenteErro ? null : (
            <Seletores {...props} />
          )}

          {props.erro ? (
            <Text
              accessibilityRole="alert"
              style={{
                color: tema.cor.destaqueTexto,
                fontFamily: tema.fonte.textoSemi,
              }}
            >
              {props.erro}
            </Text>
          ) : null}

          <Botao titulo="Fechar" variante="fantasma" onPress={props.aoFechar} />
        </View>
      </View>
    </Modal>
  );
}

/** Montado só com as temporadas prontas, para o valor inicial nascer certo. */
function Seletores({
  temporadas,
  atual,
  ocupado,
  aoConfirmar,
  aoParar,
}: FolhaEpisodioProps) {
  const [inicial] = useState(() => proximoEpisodio(temporadas, atual));
  const [temporada, setTemporada] = useState(String(inicial.temporada));
  const [episodio, setEpisodio] = useState(String(inicial.episodio));

  const numeroTemporada = Number(temporada);
  const numeroEpisodio = Number(episodio);
  const totalTemporadas = temporadas.length
    ? Math.max(...temporadas.map((t) => t.seasonNumber))
    : null;
  const totalEpisodios =
    temporadas.find((t) => t.seasonNumber === numeroTemporada)?.episodeCount || null;
  const valido =
    numeroTemporada >= 1 &&
    numeroEpisodio >= 1 &&
    (totalTemporadas === null || numeroTemporada <= totalTemporadas) &&
    (totalEpisodios === null || numeroEpisodio <= totalEpisodios);

  return (
    <View style={estilos.corpo}>
      <Campo
        rotulo="Temporada"
        valor={temporada}
        maximo={totalTemporadas}
        aoMudar={(v) => {
          setTemporada(v);
          setEpisodio('1');
        }}
      />
      <Campo
        rotulo="Episódio"
        valor={episodio}
        maximo={totalEpisodios}
        aoMudar={setEpisodio}
      />
      <Botao
        titulo="Salvar"
        desabilitado={!valido || ocupado}
        onPress={() =>
          aoConfirmar({ temporada: numeroTemporada, episodio: numeroEpisodio })
        }
      />
      {atual ? (
        <Botao
          titulo="Parar"
          variante="secundario"
          desabilitado={ocupado}
          onPress={aoParar}
        />
      ) : null}
    </View>
  );
}

function Campo({
  rotulo,
  valor,
  maximo,
  aoMudar,
}: {
  rotulo: string;
  valor: string;
  maximo: number | null;
  aoMudar: (valor: string) => void;
}) {
  const { tema } = useTema();
  const numero = Number(valor);

  function passo(delta: number, sinal: string, nome: string, desabilitado: boolean) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${nome} ${rotulo}`}
        accessibilityState={{ disabled: desabilitado }}
        disabled={desabilitado}
        onPress={() => aoMudar(String(numero + delta))}
        style={[
          estilos.passo,
          { borderColor: tema.cor.borda, opacity: desabilitado ? 0.4 : 1 },
        ]}
      >
        <Text style={[estilos.sinal, { color: tema.cor.texto }]}>{sinal}</Text>
      </Pressable>
    );
  }

  return (
    <View style={estilos.linha}>
      <Text
        style={[
          estilos.rotulo,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
        ]}
      >
        {rotulo}
      </Text>
      {passo(-1, '−', 'Diminuir', numero <= 1)}
      <TextInput
        accessibilityLabel={rotulo}
        value={valor}
        onChangeText={(texto) => aoMudar(texto.replace(/\D/g, '').slice(0, 4))}
        keyboardType="number-pad"
        style={[
          estilos.entrada,
          {
            color: tema.cor.texto,
            borderColor: tema.cor.borda,
            borderRadius: tema.raio.pequeno,
            fontFamily: tema.fonte.texto,
          },
        ]}
      />
      {passo(1, '+', 'Aumentar', maximo !== null && numero >= maximo)}
    </View>
  );
}

const estilos = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  cartao: { width: '100%', maxWidth: 360, borderWidth: 1, padding: 20, gap: 16 },
  titulo: { fontSize: 20 },
  corpo: { gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rotulo: { flex: 1, fontSize: 15 },
  passo: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sinal: { fontSize: 22 },
  entrada: { width: 64, height: 44, borderWidth: 1, textAlign: 'center', fontSize: 16 },
});
