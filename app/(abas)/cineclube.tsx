import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvatarUsuario } from '../../src/componentes/AvatarUsuario';
import { Botao } from '../../src/componentes/Botao';
import { CriarGrupoDialogo } from '../../src/componentes/CriarGrupoDialogo';
import { NaSalaAgora } from '../../src/componentes/NaSalaAgora';
import { SeloGrupo } from '../../src/componentes/SeloGrupo';
import { useAcoesGrupo, useGrupos, type Grupo } from '../../src/dados/consultas/conversa';
import { useSession } from '../../src/dados/sessao';
import { horaDaLista, separarGrupos } from '../../src/dominio/conversa';
import {
  ParteDaApresentacao,
  RolagemDaApresentacao,
} from '../../src/componentes/ParteDaApresentacao';
import { useTema } from '../../src/temas/ThemeProvider';
import { useResponsivo } from '../../src/temas/useResponsivo';

/** Abaixo disso as duas colunas ficam apertadas. */
const LARGURA_DUAS_COLUNAS = 1100;

export default function CineclubeScreen() {
  const { tema } = useTema();
  const { ehDesktop } = useResponsivo();
  const duasColunas = useWindowDimensions().width >= LARGURA_DUAS_COLUNAS;
  const router = useRouter();
  const { sessao } = useSession();
  const userId = sessao?.user?.id;
  const { grupos, atualizadoEm, isLoading, isError, refetch } = useGrupos();
  const acoes = useAcoesGrupo();
  const [criando, setCriando] = useState(false);
  const [abertaEm] = useState(() => Date.now());
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  const { pendentes, meus, explorar } = separarGrupos(grupos, userId);
  const agora = new Date(atualizadoEm || abertaEm);
  const texto = { color: tema.cor.texto, fontFamily: tema.fonte.texto };
  const forte = { color: tema.cor.texto, fontFamily: tema.fonte.textoSemi };
  const suave = { color: tema.cor.textoSuave, fontFamily: tema.fonte.texto };
  const destaque = { color: tema.cor.destaqueTexto, fontFamily: tema.fonte.textoNegrito };
  const titulo = {
    color: tema.cor.texto,
    fontFamily: tema.fonte.titulo,
    fontWeight: tema.fonte.tituloPeso,
    textTransform: tema.fonte.tituloTransform,
    letterSpacing: tema.fonte.tituloEspacamento,
  };
  const caixa = {
    backgroundColor: tema.cor.cartao,
    borderColor: tema.cor.borda,
    borderRadius: tema.raio.cartao,
  };

  async function tentar(acao: () => Promise<void>) {
    setErro(null);
    setConfirmar(null);
    try {
      await acao();
    } catch {
      setErro('Não foi possível concluir agora.');
    }
  }

  function quandoFoiEnviado(iso: string) {
    const quando = horaDaLista(iso, agora);
    return quando.includes(':') ? `hoje, ${quando}` : quando;
  }

  function linhaMeuGrupo(g: Grupo, indice: number) {
    const autor = g.ultimaAutorId === userId ? 'Você' : g.ultimaAutor;
    return (
      <Pressable
        key={g.id}
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${g.nome}`}
        onPress={() => router.push(`/grupo/${g.id}` as never)}
        style={[
          estilos.linhaGrupo,
          indice > 0 && [estilos.divisoria, { borderColor: tema.cor.borda }],
        ]}
      >
        <SeloGrupo nome={g.nome} titulo={g.titulo} posterPath={g.posterPath} />
        <View style={estilos.dados}>
          <View style={estilos.linha}>
            <Text numberOfLines={1} style={[estilos.nome, forte]}>
              {g.nome}
            </Text>
            {g.titulo ? (
              <Text style={[estilos.etiqueta, suave, { borderColor: tema.cor.borda }]}>
                TÍTULO
              </Text>
            ) : null}
          </View>
          <Text numberOfLines={1} style={[estilos.pequeno, suave]}>
            {g.ultimaTexto ? `${autor}: ${g.ultimaTexto}` : 'Sem mensagens ainda'}
          </Text>
          {g.pedidos > 0 ? (
            <Text style={[estilos.pequeno, destaque]}>
              {g.pedidos === 1
                ? '1 pedido para entrar'
                : `${g.pedidos} pedidos para entrar`}
            </Text>
          ) : null}
        </View>
        <View style={estilos.lado}>
          {g.ultimaEm ? (
            <Text style={[estilos.pequeno, g.naoLidas > 0 ? destaque : suave]}>
              {horaDaLista(g.ultimaEm, agora)}
            </Text>
          ) : null}
          {g.naoLidas > 0 ? (
            <View style={[estilos.contador, { backgroundColor: tema.cor.destaque }]}>
              <Text
                style={[
                  estilos.contadorTexto,
                  { color: tema.cor.sobreDestaque, fontFamily: tema.fonte.textoNegrito },
                ]}
              >
                {g.naoLidas}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    );
  }

  function cartaoExplorar(g: Grupo) {
    const comAprovacao = g.entrada === 'approval';
    const rotulo = !comAprovacao
      ? 'Entrar'
      : g.pedi
        ? 'Pedido enviado'
        : 'Pedir para entrar';
    return (
      <View key={g.id} style={[estilos.cartao, ehDesktop && estilos.cartaoGrade, caixa]}>
        <View style={estilos.cartaoCorpo}>
          <View style={estilos.linha}>
            <SeloGrupo nome={g.nome} titulo={g.titulo} posterPath={g.posterPath} />
            <View style={estilos.dados}>
              <Text style={[estilos.nome, forte]}>{g.nome}</Text>
              <Text style={[estilos.pequeno, suave]}>
                {comAprovacao ? 'Entrada com aprovação' : 'Aberto'}
              </Text>
            </View>
          </View>
          {g.descricao ? <Text style={suave}>{g.descricao}</Text> : null}
          {g.titulo ? <Text style={[estilos.pequeno, texto]}>{g.titulo}</Text> : null}
          <View style={estilos.linha}>
            <View style={estilos.avatares}>
              {g.amostra.map((m, i) => (
                <View key={`${m.nome}-${i}`} style={i > 0 && estilos.avatarSobre}>
                  <AvatarUsuario nome={m.nome} avatarUrl={m.avatarUrl} tamanho={28} />
                </View>
              ))}
            </View>
            <Text style={[estilos.pequeno, suave]}>
              {g.membros} {g.membros === 1 ? 'membro' : 'membros'}
            </Text>
          </View>
        </View>
        <View style={[estilos.picote, { borderColor: tema.cor.borda }]} />
        <View style={estilos.cartaoRodape}>
          <Botao
            titulo={rotulo}
            accessibilityLabel={`${rotulo}: ${g.nome}`}
            variante="secundario"
            onPress={() => {
              void tentar(() =>
                !comAprovacao
                  ? acoes.entrar(g.id)
                  : g.pedi
                    ? acoes.cancelarPedido(g.id)
                    : acoes.pedir(g.id),
              );
            }}
          />
        </View>
      </View>
    );
  }

  function cabecalhoSecao(nome: string, ajuda: string) {
    return (
      <View>
        <Text style={[estilos.subtitulo, titulo]}>{nome}</Text>
        <Text style={[estilos.pequeno, suave]}>{ajuda}</Text>
      </View>
    );
  }

  const meusGrupos = (
    <View style={duasColunas && estilos.colunaMeus}>
      <ParteDaApresentacao parte="grupos">
        <View style={estilos.secao}>
          {cabecalhoSecao(
            'Meus grupos',
            'Última mensagem e a hora, os com novidade primeiro.',
          )}
          {isLoading ? <ActivityIndicator color={tema.cor.destaque} /> : null}
          {isError ? (
            <Botao
              titulo="Tentar novamente"
              variante="secundario"
              onPress={() => {
                void refetch();
              }}
            />
          ) : null}
          {!isLoading && !isError && meus.length === 0 ? (
            <Text style={suave}>Você ainda não está em nenhum grupo.</Text>
          ) : null}
          {meus.length > 0 ? (
            <View style={[estilos.cartao, caixa]}>{meus.map(linhaMeuGrupo)}</View>
          ) : null}
        </View>
      </ParteDaApresentacao>
    </View>
  );

  const salaAgora = (
    <View style={duasColunas && estilos.colunaSala}>
      <NaSalaAgora />
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[estilos.tela, { backgroundColor: tema.cor.fundo }]}
    >
      <RolagemDaApresentacao
        contentContainerStyle={[estilos.conteudo, ehDesktop && estilos.conteudoDesktop]}
      >
        <View style={estilos.cabecalho}>
          <View style={estilos.dados}>
            <Text style={[ehDesktop ? estilos.tituloDesktop : estilos.titulo, titulo]}>
              Cineclube
            </Text>
            {ehDesktop ? (
              <Text style={suave}>
                Seus grupos, quem está assistindo agora e novos grupos para entrar.
              </Text>
            ) : null}
          </View>
          <Botao
            titulo={ehDesktop ? 'Criar grupo' : 'Criar'}
            accessibilityLabel="Criar grupo"
            onPress={() => setCriando(true)}
          />
        </View>
        {erro ? <Text style={texto}>{erro}</Text> : null}

        {duasColunas ? (
          <View style={estilos.colunas}>
            {meusGrupos}
            {salaAgora}
          </View>
        ) : (
          <>
            {ehDesktop ? meusGrupos : salaAgora}
            {ehDesktop ? salaAgora : meusGrupos}
          </>
        )}

        {explorar.length > 0 ? (
          <View style={estilos.secao}>
            {cabecalhoSecao('Explorar grupos', 'Grupos aprovados pelo Diretor.')}
            <View style={ehDesktop ? estilos.grade : estilos.pilha}>
              {explorar.map(cartaoExplorar)}
            </View>
          </View>
        ) : null}

        {pendentes.length > 0 ? (
          <View style={estilos.secao}>
            {cabecalhoSecao(
              'Pendentes de aprovação',
              'Grupos que você criou e esperam o Diretor. Só você vê esta parte.',
            )}
            <View style={[estilos.cartao, caixa]}>
              {pendentes.map((g, indice) => (
                <View
                  key={g.id}
                  style={[
                    estilos.linhaGrupo,
                    indice > 0 && [estilos.divisoria, { borderColor: tema.cor.borda }],
                  ]}
                >
                  <SeloGrupo
                    nome={g.nome}
                    titulo={g.titulo}
                    posterPath={g.posterPath}
                    pendente
                  />
                  <View style={estilos.dados}>
                    <Text style={[estilos.nome, forte]}>{g.nome}</Text>
                    {g.descricao ? (
                      <Text style={[estilos.pequeno, suave]}>{g.descricao}</Text>
                    ) : null}
                    <Text style={[estilos.pequeno, suave]}>
                      {g.criadoEm ? `Enviado ${quandoFoiEnviado(g.criadoEm)} · ` : ''}
                      aguardando o Diretor
                    </Text>
                  </View>
                  <Botao
                    titulo={confirmar === g.id ? 'Confirmar' : 'Cancelar pedido'}
                    accessibilityLabel={
                      confirmar === g.id
                        ? `Confirmar cancelamento de ${g.nome}`
                        : `Cancelar pedido de ${g.nome}`
                    }
                    variante="fantasma"
                    onPress={() => {
                      if (confirmar === g.id) {
                        void tentar(() => acoes.apagar(g.id));
                      } else {
                        setConfirmar(g.id);
                      }
                    }}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}
      </RolagemDaApresentacao>
      {criando ? (
        <CriarGrupoDialogo aoFechar={() => setCriando(false)} aoEnviar={acoes.criar} />
      ) : null}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1 },
  conteudo: { padding: 16, gap: 22 },
  conteudoDesktop: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    paddingHorizontal: 48,
    paddingVertical: 36,
    gap: 36,
  },
  cabecalho: { flexDirection: 'row', alignItems: 'flex-end', gap: 16 },
  titulo: { fontSize: 28 },
  tituloDesktop: { fontSize: 44 },
  colunas: { flexDirection: 'row', alignItems: 'flex-start', gap: 28 },
  colunaMeus: { flex: 1.25 },
  colunaSala: { flex: 1 },
  secao: { gap: 14 },
  subtitulo: { fontSize: 22 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  pilha: { gap: 14 },
  cartao: { borderWidth: 1, overflow: 'hidden' },
  cartaoGrade: { width: 260, flexGrow: 1, maxWidth: 360 },
  cartaoCorpo: { flexGrow: 1, padding: 16, gap: 10 },
  picote: { borderTopWidth: 2, borderStyle: 'dashed' },
  cartaoRodape: { padding: 12, alignItems: 'flex-end' },
  linhaGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  divisoria: { borderTopWidth: 1, borderStyle: 'dashed' },
  dados: { flex: 1, gap: 3 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nome: { flexShrink: 1, fontSize: 16 },
  pequeno: { fontSize: 13 },
  etiqueta: {
    fontSize: 10,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lado: { alignItems: 'flex-end', gap: 6 },
  contador: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contadorTexto: { fontSize: 12 },
  avatares: { flexDirection: 'row' },
  avatarSobre: { marginLeft: -8 },
});
