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

## Ordem sugerida

1. src/dominio/reprise.ts com testes, e reprises.sql revisado e copiado para supabase/migrations.
2. Função de borda que calcula, busca as temporadas e guarda.
3. Tela das cenas e chamada na Bilheteria.
4. Cartões e compartilhar com a folha do celular.
5. Suas reprises na Carteirinha e Conferir as datas.
6. Depois: página pública do link. No app nativo: Story direto.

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
