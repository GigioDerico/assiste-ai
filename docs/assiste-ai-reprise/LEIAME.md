# Assiste Aí: Reprise (a retrospectiva do mês e do ano)

É design e planejamento, para replicar no código. Nada do app nem do banco mudou: nesta pasta há só documentos. Títulos, capas, pessoas e números são inventados. O nome Reprise é uma proposta.

Abra os arquivos de telas/ no navegador; o dc-shim.js precisa ficar ao lado deles.

- **telas/Mobile-Reprise.html:** clicável, numa moldura de celular. Comece por aqui.
- **telas/Web-Reprise.html:** clicável, na tela grande. Estreite a janela para ver no celular.
- **telas/Mapa-Reprise.html:** todas as telas do celular lado a lado, nos 4 temas.
- **telas/Cartoes-Reprise.html:** os cartões para compartilhar, em Story, Feed e prévia de link.
- **telas/Como-Reprise.html:** como compartilhar em cada rede e de onde sai cada número.
- **reprises.sql:** proposta das duas tabelas novas. Fica aqui, fora de supabase/migrations, para não rodar sem revisão.
- **fonte-do-prototipo/:** os originais das telas.

Os botões de Exemplo são do protótipo, não do app.

## Como programar a partir daqui

Este guia basta por si: quem for programar só precisa desta pasta e do código do app. Siga as regras do CLAUDE.md. Faça uma etapa por vez e só passe para a próxima quando a atual estiver pronta.

| Etapa | O que fazer | Onde olhar | Pronta quando |
|---|---|---|---|
| 1. Contas | Criar src/dominio/reprise.ts: filmes, séries, temporadas, tempo, melhor, 5 melhores, mês a mês e gêneros de um período | As contas, neste guia; src/dominio/selos.ts para as datas de São Paulo | Testes cobrem empate do melhor, série marcada inteira, duração que falta, período vazio e virada de ano |
| 2. Banco | Revisar reprises.sql e criar a migração em supabase/migrations | reprises.sql; supabase/testes-banco | Teste de permissões: cada pessoa só lê a própria reprise e não grava |
| 3. Função | Função de borda que busca as temporadas no TMDB, calcula e guarda quando o período já fechou | supabase/functions/tmdb/index.ts; Dois cuidados com as datas | Abrir duas vezes devolve o mesmo resultado, mesmo depois de rever um título |
| 4. Cenas | Rota /reprise/[tipo]/[inicio], com as 6 cenas do mês e as 9 do ano, e a chamada na Bilheteria | telas/Mobile-Reprise.html, telas/Web-Reprise.html e telas/Mapa-Reprise.html; app/(abas)/index.tsx; src/temas/useReduzirMovimento.ts | Passa sozinha, pausa, volta e funciona nos 4 temas e com menos movimento |
| 5. Cartões | 3 cartões em Story e Feed, com as chaves de nome e capa, e a folha do celular com Baixar de reserva | telas/Cartoes-Reprise.html e telas/Como-Reprise.html; src/componentes/CartazCompartilhar.tsx; src/dados/compartilharImagem.web.ts | Testado num Android e num iPhone de verdade |
| 6. Coleção e datas | Suas reprises na Carteirinha e a tela Conferir as datas | telas/Mapa-Reprise.html, linha Onde a reprise aparece; app/(abas)/perfil.tsx | Título tirado da conta continua nas Sessões vistas, com a nota |

**Fica para depois:** a página pública do link, a prévia de 1200 × 630 e o Story direto pelo app nativo.

**Ao publicar:** rodar a migração, publicar a função e só então o app, nessa ordem.

### O que já está decidido e o que não está

- **Pedido pelo dono do app:** mês e ano, número de filmes, número de séries, tempo assistindo, o melhor do período, e compartilhar no Instagram, no Facebook e no X.
- **Proposta, pode mudar:** o nome Reprise, a ordem das cenas, as cenas de mês a mês, gêneros e 5 melhores, a regra de empate, o mínimo de títulos, os dias em que a chamada aparece, a capa ligada no cartão e o limite de 8 títulos num dia.
- Deixe o nome Reprise num lugar só do código, para trocar fácil.

### Texto para colar no Claude Code

```
Leia docs/assiste-ai-reprise/LEIAME.md e o CLAUDE.md. Vamos programar a retrospectiva seguindo a seção "Como programar a partir daqui". Comece só pela etapa 1. Antes de escrever código, me mostre o plano da etapa e as dúvidas. Não aplique nada no Supabase nem faça merge sem eu pedir. Ao terminar, rode os testes, o typecheck e o lint, me mostre o resultado e espere eu aprovar antes da etapa 2.
```

## As cenas

| | Mês | Ano |
|---|---|---|
| Abertura | 1 | 1 |
| Filmes | 2 | 2 |
| Séries | 3 | 3 |
| Tempo de tela | 4 | 4 |
| Mês a mês | | 5 |
| Gêneros | | 6 |
| Os 5 melhores | | 7 |
| O melhor | 5 | 8 |
| Resumo | 6 | 9 |

- Cada cena fica 7 segundos e passa sozinha. Tocar na direita avança, na esquerda volta. Há Pausar e Fechar, e as setas do teclado e Esc funcionam na web. A última não passa.
- Com menos movimento ligado no aparelho, começa pausada e sem animação.
- O leitor de tela ouve "Cena 2 de 6" e o texto da cena.
- Cena sem dado some. Por exemplo, sem séries no mês, a cena de séries não aparece.
- Tempo de tela: no mês, cada quadro da película é 1 hora. No ano, 1 dia.

## Onde entra no app

- Rota nova **/reprise/[tipo]/[inicio]**, fora das abas, em tela cheia (exemplo: /reprise/mes/2026-12).
- **Bilheteria:** chamada no topo nos primeiros 7 dias do mês. A do ano fica o mês de janeiro inteiro.
- **Carteirinha:** seção Suas reprises, com um ingresso por mês e o do ano. Combina com a Ficha técnica: ela mostra os números de agora, a Reprise mostra um período que já fechou.
- **Quando abre:** o mês, no dia 1º do mês seguinte. O ano, em 1º de janeiro. Data de São Paulo, como já faz src/dominio/selos.ts.
- **Mínimo:** 3 títulos no mês e 10 no ano. Abaixo disso o ingresso aparece apagado. Letterboxd e BingeBase também pedem 10 no ano.

## As contas

Fonte: watch_entries com watched_on dentro do período, mais titles.details.

- **Filmes:** linhas media_type = movie.
- **Séries:** tmdb_id diferentes com media_type = tv. **Temporadas:** linhas com season_number.
- **Série marcada inteira (season_number vazio):** conta 1 série. O tempo só entra quando a série tem uma temporada, porque não dá para saber se as outras foram vistas naquele mês.
- **Tempo de filme:** details.runtimeMinutes.
- **Tempo de série:** soma dos minutos dos episódios da temporada. Hoje o app guarda só runtimeMinutes da série, que vem do primeiro valor de episode_run_time e fica null quando o TMDB não informa. Por isso a proposta busca a temporada no TMDB, soma a duração de cada episódio e guarda em season_runtimes.
- **Quando faltar duração:** mostrar "pelo menos 48h" em vez de um número errado.
- **O melhor:** maior score. No empate: tem selo, depois a soma dos 3 detalhes, depois watched_on mais recente. Sem nota nenhuma no período, a cena some.
- **Gêneros:** details.genres. Um título pode contar em mais de um.
- Regras em src/dominio/reprise.ts, com teste antes de ligar na tela, como pede o CLAUDE.md.

## Dois cuidados com as datas

1. **Rever muda o passado.** watch_entries tem uma linha por título e rever troca watched_on. Sem guardar a reprise, um filme revisto em janeiro sumiria de dezembro. Por isso a tabela reprises guarda o resultado quando o período fecha, na primeira vez que a pessoa abre.
2. **Datas em lote.** Marcar Já assisti grava a data de hoje, e a importação do IMDb usa a data da nota (ou hoje, quando falta). Quem cadastrou filmes antigos em dezembro teria um dezembro inflado. A tela Conferir as datas aparece uma vez, antes da primeira cena, quando um único dia tem mais de 8 títulos. A escolha fica em reprises.fora e reprises.datas_conferidas_em.

## Compartilhar

O app já tem a base: src/componentes/CartazCompartilhar.tsx monta o cartaz 9:16 em unidades de 360 de largura, e src/dados/compartilharImagem gera o PNG de 1080 × 1920. Os cartões da Reprise usam a mesma unidade.

**O que mudar na web.** Hoje compartilharImagem.web.ts só baixa o arquivo. O navegador consegue mandar a imagem para a folha do celular com navigator.share, que é o caminho para Instagram, Facebook e X. Esboço, não testado num aparelho:

```ts
/** Chame ao abrir a tela, não no toque: se a imagem demorar, o navegador recusa o compartilhamento. */
export async function prepararImagem(alvo: RefObject<View | null>, altura: 1920 | 1350) {
  const uri = await captureRef(alvo, { format: 'png', width: 1080, height: altura, result: 'data-uri' });
  const blob = await (await fetch(uri)).blob();
  return new File([blob], 'reprise-assiste-ai.png', { type: 'image/png' });
}

export async function compartilharArquivo(arquivo: File): Promise<'enviou' | 'cancelou' | 'baixou'> {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
      return 'enviou';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelou';
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = arquivo.name;
  link.click();
  return 'baixou';
}
```

- **Navegadores:** Chrome, Edge e Safari aceitam arquivo. O Samsung Internet tem a função, falta conferir se aceita arquivo. O Firefox no computador não tem; cai em Baixar.
- **Instagram Story direto:** só no app nativo, com App ID da Meta. Da web, a pessoa escolhe Instagram na folha e depois Story. Testar num Android e num iPhone antes de prometer isso em texto.
- **X:** o botão de post aceita text, url, hashtags e via. Não aceita imagem.
- **Facebook:** o Share Dialog pede app_id e compartilha um link (href). Não documenta envio de arquivo.
- **Tamanhos:** Story 1080 × 1920, Feed 1080 × 1350, prévia de link 1200 × 630. Deixe livres o topo e a base do Story, como a Meta pede.

**O que aparece para os outros:** só o que está no cartão. Nome e capa têm chave para tirar. Comentários nunca entram, nem a nota do IMDb ou do OMDb.

**Quem vê o cartão:** o endereço assisteai.io leva à tela de entrada, que já tem Pedir acesso. Na segunda etapa, o link da reprise abre uma página pública com o cartão e o mesmo botão. Essa página precisa ser montada no servidor (função na Vercel), porque Facebook e X leem a prévia sem rodar o app. O link só existe se a pessoa criar, e ela pode apagar.

## Direitos

- **TMDB:** uso gratuito é para fim não comercial, com o logo e o aviso em Bastidores, que o app já tem. O TMDB diz que não é dono das imagens. Conferir o uso da capa no cartão antes de o app passar a cobrar.
- **OMDb:** conteúdo em CC BY-NC 4.0, não comercial. Por isso nenhuma nota dele entra no cartão.

## O que foi testado

- Fluxo das telas clicáveis: 139 checagens automáticas (avançar, voltar, pausar, mês, ano, cartões, temas, menos movimento), todas certas.
- Telas vistas em imagem aproximada, não num navegador nem num celular de verdade.
- reprises.sql rodou num Postgres local com tabelas mínimas: chave, período inválido, RLS e exclusão da conta. Não rodou no Supabase.

## Fontes lidas em 01/01/2027

- Spotify, Wrapped 2026: https://newsroom.spotify.com/2026-12-02/wrapped-explained-listening-receipts/
- Letterboxd, 2026 Year in Review: https://letterboxd.com/journal/2026-year-in-review-faq/
- BingeBase, Bingeback: https://bingebase.com/bingeback
- Meta, Story do Instagram: https://developers.facebook.com/documentation/instagram-platform/sharing-to-stories
- Meta, Feed do Instagram: https://developers.facebook.com/documentation/instagram-platform/sharing-to-feed
- Meta, Story do Facebook: https://developers.facebook.com/documentation/sharing/sharing-to-stories
- Meta, Share Dialog: https://developers.facebook.com/documentation/sharing/reference/share-dialog
- X, Web Intent: https://docs.x.com/x-for-websites/post-button/guides/web-intent
- MDN, navigator.share: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
- web.dev, compartilhar arquivos: https://web.dev/articles/files/share-files
- TMDB, FAQ: https://developer.themoviedb.org/docs/faq
- OMDb: https://omdbapi.com

Trakt: a página do pacote de retrospectiva não abriu; o que se sabe veio de um blog de terceiro e do código público deles. Serializd: nenhuma fonte encontrada.
