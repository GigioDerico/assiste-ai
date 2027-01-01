import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAcaoAssistindo } from '../dados/consultas/acaoAssistindo';
import {
  useAssistindoAgora,
  useMarcarAssistindo,
  usePararAssistindo,
  type ItemAssistindo,
} from '../dados/consultas/assistindo';
import {
  avancarEpisodio,
  diasParado,
  estaNoUltimoEpisodio,
  rotuloEpisodio,
} from '../dominio/assistindo';
import { useTema } from '../temas/ThemeProvider';
import { Botao } from './Botao';
import { CartazCompartilhar } from './CartazCompartilhar';
import { IconeProjecao } from './Icones';
import { FolhaEpisodio } from './FolhaEpisodio';

/** Ponto em que a pessoa parou, com "+1 episódio" e "Parar". */
export function ControlesAssistindo({ item }: { item: ItemAssistindo }) {
  const { tema } = useTema();
  const router = useRouter();
  const marcar = useMarcarAssistindo();
  const parar = usePararAssistindo();
  const [temporadaConcluida, setTemporadaConcluida] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [compartilhando, setCompartilhando] = useState(false);
  const [agora] = useState(() => new Date());

  const ocupado = marcar.isPending || parar.isPending;
  const dias = diasParado(item.updatedAt, agora);
  const noLimite = item.ponto ? estaNoUltimoEpisodio(item.temporadas, item.ponto) : false;
  const temporadaParaNota =
    temporadaConcluida ?? (noLimite && item.ponto ? item.ponto.temporada : null);
  const alvo = { mediaType: item.mediaType, tmdbId: item.tmdbId };

  async function gravar(operacao: () => Promise<unknown>) {
    setErro(null);
    try {
      await operacao();
      return true;
    } catch {
      setErro('Não foi possível salvar agora.');
      return false;
    }
  }

  async function avancar() {
    if (!item.ponto) {
      return;
    }
    const {
      ponto,
      temporadaAcabou,
      noLimite: atingiuLimite,
    } = avancarEpisodio(item.temporadas, item.ponto);
    const concluida = item.ponto.temporada;
    if (atingiuLimite) {
      setTemporadaConcluida(concluida);
      return;
    }
    const gravou = await gravar(() => marcar.mutateAsync({ ...alvo, ponto }));
    if (gravou) {
      setTemporadaConcluida(temporadaAcabou ? concluida : null);
    }
  }

  const textoSuave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };

  return (
    <View style={estilos.bloco}>
      <Text
        style={[
          estilos.ponto,
          { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi },
        ]}
      >
        {item.ponto ? rotuloEpisodio(item.ponto.temporada, item.ponto.episodio) : 'Filme'}
      </Text>
      {noLimite ? <Text style={textoSuave}>Último episódio da série</Text> : null}
      {dias !== null ? <Text style={textoSuave}>{`parado há ${dias} dias`}</Text> : null}

      <View style={estilos.botoes}>
        {item.ponto ? (
          <Botao
            titulo="+1 episódio"
            desabilitado={ocupado || noLimite}
            onPress={() => {
              void avancar();
            }}
          />
        ) : null}
        <Botao
          titulo="Parar"
          variante="secundario"
          desabilitado={ocupado}
          onPress={() => {
            void gravar(() => parar.mutateAsync(alvo));
          }}
        />
        <Botao
          titulo="Compartilhar"
          variante="fantasma"
          onPress={() => setCompartilhando(true)}
        />
      </View>
      {compartilhando ? (
        <CartazCompartilhar
          titulo={item.title}
          posterPath={item.posterPath}
          ponto={item.ponto}
          aoFechar={() => setCompartilhando(false)}
        />
      ) : null}

      {temporadaParaNota !== null ? (
        <Botao
          titulo={`Dar nota à temporada ${temporadaParaNota}`}
          variante="fantasma"
          onPress={() =>
            router.push(`/nota/serie/${item.tmdbId}?temporada=${temporadaParaNota}`)
          }
        />
      ) : null}

      {erro ? (
        <Text
          accessibilityRole="alert"
          style={{ color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoSemi }}
        >
          {erro}
        </Text>
      ) : null}
    </View>
  );
}

/** Bloco "Assistindo agora" da página do título. */
export function AssistindoNoTitulo(alvo: {
  mediaType: 'movie' | 'tv';
  tmdbId: number;
  title: string;
}) {
  const { tema } = useTema();
  const { itens } = useAssistindoAgora();
  const acao = useAcaoAssistindo();
  const item = itens.find(
    (i) => i.mediaType === alvo.mediaType && i.tmdbId === alvo.tmdbId,
  );

  return (
    <View style={estilos.bloco}>
      {item ? (
        <>
          <ControlesAssistindo item={item} />
          {alvo.mediaType === 'tv' ? (
            <Botao
              titulo="Alterar episódio"
              variante="fantasma"
              onPress={() => {
                void acao.alternar(alvo);
              }}
            />
          ) : null}
        </>
      ) : (
        <Botao
          titulo="Assistindo agora"
          variante="secundario"
          icone={<IconeProjecao cor={tema.cor.destaqueTexto} tamanho={18} />}
          onPress={() => {
            void acao.alternar(alvo);
          }}
        />
      )}
      <FolhaEpisodio {...acao.folha} />
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: 6 },
  ponto: { fontSize: 16 },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
