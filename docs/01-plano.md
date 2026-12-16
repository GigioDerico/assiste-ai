# Assiste AI: análise e plano para recomeçar

Dec 16, 2026 · @Giorgio Derico

## Resumo

O MVP pessoal cabe em 6 telas mais a entrada: busca, página do título, página de ator ou atriz, dar nota, minhas listas e ajustes. Os dados vêm de graça do TMDB (busca, sinopse, elenco) e da OMDb (nota do IMDb, Rotten Tomatoes e Metacritic), dentro dos limites de uso pessoal. Os 4 temas são conjuntos de valores sobre os mesmos tokens do design system, sem mudar o layout. As resenhas em inglês ganham um botão Traduzir, que custa centavos por mês. Dá para construir em 5 sessões guiadas do Claude Code, cada uma terminando com algo que você testa. A análise da primeira versão fica no fim, como referência.

## Telas do MVP

São telas de uso pessoal, sem nada social, para substituir o IMDb no seu dia a dia.

| Tela | O que tem |
| --- | --- |
| Entrar | Login por link no seu e-mail, só para você. |
| Busca (início) | Um campo só para filmes, séries e pessoas, resultados com pôster ou foto e ano, e os últimos títulos que você avaliou. |
| Página do título | Pôster e fundo, ano, duração ou temporadas, gêneros, sinopse curta, notas (IMDb, Rotten Tomatoes, Metacritic, TMDB e a sua), elenco com fotos, em séries a lista de temporadas com a sua nota em cada uma, e resenhas com o botão Traduzir. Dois botões: Assistido, que já abre Dar nota, e Incluir na lista, que põe o título em Quero assistir. Depois de marcado como assistido, o botão vira Dar nota. |
| Página de ator ou atriz | Foto, biografia curta e a filmografia de filmes e séries, cada título levando à sua página. |
| Dar nota | Painel com as 10 estrelas numa linha só e um campo de texto grande para o comentário, com a data em que assistiu. Em séries, dá para dar nota e comentário à série inteira e a cada temporada. |
| Minhas listas | Duas abas: Assistidos, com tudo que você avaliou, e Quero assistir, a lista que já nasce criada para todo usuário. Ao marcar um título como assistido, ele sai de Quero assistir. |
| Ajustes | Troca de tema (Neutro, Romance, Suspense e terror, Dica Streaming) e os créditos do TMDB, que são obrigatórios. |

Fica fora: amigos, feed, indicações, listas criadas pelo usuário, grupos, IA, planos e admin. Entra só a lista Quero assistir, que já vem pronta para todo mundo.

## De onde vêm os dados

Tudo cabe no gratuito para uso pessoal. O app liga as duas fontes pelo código do IMDb que o TMDB devolve em cada título.

| Dado | Fonte | Custo | Limite |
| --- | --- | --- | --- |
| Busca, sinopse em português, elenco, pôsteres e fotos | TMDB API | Grátis para uso não comercial, com crédito ao TMDB | Folgado para uma pessoa |
| Nota dos usuários do IMDb | OMDb API | Grátis | 1.000 consultas por dia na chave grátis |
| Nota da crítica (Rotten Tomatoes e Metacritic) | OMDb API | Grátis | O mesmo limite acima |
| Nota da comunidade do TMDB e resenhas escritas | TMDB API | Grátis | As resenhas são poucas e quase sempre em inglês |
| Suas notas e o tema escolhido | Supabase, plano grátis | Grátis | Sobra para uso pessoal |

- **Resenhas do IMDb:** os textos que as pessoas escrevem no IMDb não saem por nenhuma API aberta. O app mostra as notas e as poucas resenhas do TMDB.
- **Cache:** as notas da OMDb ficam guardadas no Supabase por 7 dias, então você nunca chega perto das 1.000 consultas.
- **Chaves protegidas:** as chaves do TMDB e da OMDb ficam numa função do Supabase, não dentro do app.
- **Plano B para a nota do IMDb:** o IMDb publica todo dia um arquivo grátis com a nota e os votos de cada título, liberado para uso pessoal.

## Busca como no IMDb

O TMDB cobre a busca e as páginas que você usa no IMDb. A OMDb entra só com os números das notas.

| O que você quer | Dá? | Como |
| --- | --- | --- |
| Buscar filmes, séries e pessoas numa busca só | Sim | Busca múltipla do TMDB, que devolve os três tipos juntos |
| Sinopse em português | Quase sempre | Pedido com idioma pt-BR. Sem tradução cadastrada, o app mostra o texto em inglês com o botão Traduzir |
| Elenco com fotos | Sim | Créditos de cada filme ou série no TMDB |
| Página de ator ou atriz com filmografia | Sim | Dados da pessoa e créditos de filmes e séries juntos, no TMDB |
| Notas do IMDb, Rotten Tomatoes e Metacritic | Sim | OMDb, só os números |
| Texto das críticas de jornal e dos comentários do IMDb | Não | Nenhuma das duas APIs traz esses textos |
| Resenhas escritas | Sim, poucas | Resenhas de usuários do TMDB, quase sempre em inglês |

O TMDB aceita perto de 40 pedidos por segundo, muito acima do que uma pessoa usa.

## Tradução das resenhas

A tradução passa pelo OpenRouter, com um modelo barato que você escolhe. Cada resenha em inglês ganha um botão Traduzir. Na primeira vez o app traduz e guarda o resultado no Supabase, e das próximas vezes mostra na hora, sem custo.

A chave do OpenRouter fica na mesma função do Supabase que guarda as outras, fora do app.

O nome do modelo fica numa configuração da função, para você trocar de modelo sem mexer no código.

## Os 4 temas

Os temas mudam cores, fontes e texturas. O layout e os componentes são os mesmos em todos. O quarto tema, Dica Streaming, é uma homenagem ao perfil @dicastreaming, com as cores das histórias dele.

| Tema | Cores | Fontes | Clima |
| --- | --- | --- | --- |
| Neutro | O atual "Sofá de sala": verde‑petróleo, terracota e creme | Bricolage Grotesque e Figtree | Acolhedor, de sala de estar |
| Romance | Rosa antigo e vinho sobre creme rosado | Uma serifa elegante nos títulos, como Playfair Display | Suave, cantos bem arredondados |
| Suspense e terror | Fundo quase preto, vermelho escuro de destaque | Títulos estreitos e altos, como Oswald | Escuro, sombras fortes e granulado leve |

**Dica Streaming:** fundo azul-céu, cartões brancos e destaque em preto, títulos em Montserrat extra negrito e em maiúsculas e textos em Poppins, com botões em pílula.

Como funciona por cima do design system:

1. Os componentes usam só tokens com nome de papel, como cor.fundo, cor.destaque, fonte.titulo e raio.cartao.
2. Cada tema é um arquivo com os valores desses tokens. Trocar de tema é trocar de arquivo.
3. A escolha fica salva no seu perfil e vale no celular e na web.
4. Cada tema passa pela mesma checagem de contraste de texto, para continuar legível.

As 7 telas estão desenhadas no [protótipo do MVP](https://claude.ai/artifact/1724KiEDNJ32nRiK3A1Bpm): o seletor no topo troca o tema de todas ao mesmo tempo, e o mesmo seletor aparece dentro da tela Ajustes. O protótipo usa títulos e pessoas reais (Oppenheimer, Peaky Blinders, Cillian Murphy) com as notas conferidas em 16 de dezembro de 2026. Capas e fotos são espaços onde dá para soltar uma imagem; no app elas vêm do TMDB. No modo de apresentação dá para trocar o tema, marcar Assistido (que abre Dar nota), incluir na lista Quero assistir, dar nota, filtrar a busca e usar o botão Traduzir. A resenha é de exemplo.

O logo é o que você escolheu, redesenhado em vetor: três pessoas no sofá, um balde de pipoca no meio, o botão de play no assento e duas estrelinhas. O nome aparece como ASSISTE AÍ, com o AÍ na cor de destaque. O sofá, as pessoas e o AÍ mudam de cor com o tema, e há uma versão de ícone do app em fundo escuro, em três tamanhos.

## Web primeiro, pronto para virar app

Sugiro Expo com Expo Router, em TypeScript. O mesmo código roda como site agora e vira app de iPhone e Android depois, sem refazer as telas.

- **Telas:** feitas com os componentes do React Native (View, Text, Pressable), que o Expo transforma em HTML na web. Nada de div ou CSS solto nas telas.
- **Temas:** os tokens dos 4 temas num arquivo TypeScript, lidos por um provedor de tema, iguais na web e no celular.
- **Dados:** o cliente do Supabase e as chamadas às funções (TMDB, OMDb e tradução) numa pasta própria, sem nada que dependa do navegador. As chaves ficam nas funções do Supabase, nunca no app.
- **Login:** link mágico por e-mail do Supabase. Na web funciona direto; no app, o link precisa abrir o app, que é um ajuste pequeno depois.
- **Imagens e ícones:** expo-image para capas e fotos, e ícones em SVG. O logo já está em vetor.
- **Quando for virar app:** gerar as versões de iPhone e Android com o EAS do Expo, ajustar o link do login e publicar nas lojas. Telas e lógica ficam como estão.

A outra opção seria um monorepo com Next.js na web e Expo no app, dividindo só a lógica. Dá mais trabalho, porque as telas seriam feitas duas vezes, e a vantagem do Next.js (aparecer no Google) não importa num app pessoal.

## Plano de sessões

Cada passo é uma sessão do Claude Code conduzida por você, sem esteira de agentes. Toda sessão termina com algo que você abre e testa, e com o código enviado ao GitHub.

1. **Antes de começar (você, uns 20 minutos):** pedir a chave do TMDB e a da OMDb, e criar o projeto grátis no Supabase. A conta do Expo só é preciso quando for gerar o app.
2. **Plano:** uma especificação de uma página, o projeto Expo com as pastas de telas, temas e dados, as tabelas (suas notas, a lista Quero assistir e o cache de títulos), os tokens dos temas e o CLAUDE.md com as regras para o código servir à web e ao app. Você aprova antes do código.
3. **Busca e página do título:** filmes, séries e pessoas numa busca só, mais a página de ator ou atriz, com dados do TMDB no tema Neutro, rodando no navegador.
4. **Notas externas:** a função do Supabase busca na OMDb, guarda em cache e a página mostra IMDb, Rotten Tomatoes e Metacritic, ao lado da nota do TMDB. Entram também as resenhas do TMDB com o botão Traduzir.
5. **Sua nota:** login, Assistido e Incluir na lista, dar nota (na série inteira e em cada temporada) e a tela Minhas listas com Quero assistir.
6. **Temas:** Romance, Suspense e terror e Dica Streaming, com a troca em Ajustes.

Depois, se quiser, uma sessão extra para trazer suas notas atuais do IMDb pelo arquivo que o próprio IMDb exporta.

Mais tarde, quando quiser o app: uma sessão para gerar as versões de iPhone e Android com o EAS, testar no seu celular e preparar a publicação nas lojas.

## Anexo: a primeira versão

As seções abaixo descrevem a versão anterior, que tinha feed, grupos e indicações. Ficam só como referência; nada delas entra no MVP.

### O que está bom nos designs

- **Identidade própria:** a direção "Sofá de sala" (verde‑petróleo, terracota no botão Registrar, creme, tipografia Bricolage Grotesque e Figtree) foge do visual Netflix e tem cara brasileira.
- **Design system de verdade:** tokens nomeados, cores por tipo de conteúdo (filme, série, novela, vídeo, canal) e componentes reutilizáveis como SpoilerGuard, AudienceSelector, FeedPost e StateBlock.
- **Estados cobertos:** vazio, carregando, erro e "poucas avaliações" aparecem nas telas principais, o que poupa trabalho na hora de programar.
- **Regras claras:** nota da comunidade separada da sua nota, proteção de spoiler, progresso de série com números e novelas tratadas como conteúdo de primeira classe.
- **Jornadas desenhadas:** entrada, registrar episódio, indicar para um amigo e escolher em grupo estão ligadas no índice.

### Consistência

- Na revisão de outubro apareceram problemas que podem continuar nos arquivos: versões antigas e corrigidas da mesma tela convivendo, nota do autor rotulada como nota da comunidade, especiais contando no progresso, aviso de spoiler inconsistente, upsell em tela de limite, admin dentro do app do usuário e datas em formato técnico.
- Com cerca de 210 quadros fica difícil saber qual versão é a valendo. Antes de programar, vale escolher uma versão por tela e arquivar o resto.

### Por que a primeira tentativa custou tanto

- **Escopo inteiro de uma vez:** os agentes partiram do PRD com 45 telas, em vez de uma fatia pequena.
- **Muito processo antes de produto:** a sessão da fundação (fases A0 a A3) gerou registros, handoffs, 47 perguntas com suposições, triagem de segurança e 301 testes, sem nenhuma tela de usuário pronta.
- **Agentes soltos por horas:** um único subagente da fase A2 rodou cerca de 2 horas, usou perto de 200 mil tokens e terminou sem entregar o relatório.
- **Travou em dependência externa:** o trabalho parou esperando um projeto Supabase de desenvolvimento que não estava configurado, e os 33 commits ficaram só na sua máquina.

### O que não consegui ver

O repositório do Assiste AI não aparece para o app do Claude no GitHub. Ele não está entre os repositórios liberados, e os nomes assiste-ai, assisteai e assiste não foram encontrados. Se quiser que eu olhe o código e a parte social que existe hoje, me diga o nome exato do repositório e libere o acesso em https://claude.ai/connect-github.

## Fontes

- [TMDB: perguntas frequentes da API](https://developer.themoviedb.org/docs/faq) (uso grátis não comercial e crédito obrigatório)
- [OMDb API](https://omdbapi.com) (chaves grátis e licença não comercial)
- [Limite da chave grátis da OMDb](https://jentic.com/apis/omdbapi.com/omdbapi.md) (1.000 consultas por dia)
- [IMDb: arquivos para uso não comercial](https://data.imdb.com/non-commercial-datasets) (nota e votos, atualizados todo dia)

* [TMDB: limite de pedidos](https://developer.themoviedb.org/docs/rate-limiting)
* [TMDB: busca múltipla](https://developer.themoviedb.org/reference/search-multi)
* [TMDB: créditos de uma pessoa](https://developer.themoviedb.org/reference/person-combined-credits)
* [TMDB: resenhas de um filme](https://developer.themoviedb.org/reference/movie-reviews)
* [DeepL API Free](https://support.deepl.com/hc/en-us/articles/360021200939-DeepL-API-Free)
* [Google Cloud Translation: preços](https://cloud.google.com/translation/pricing)
* Modelo e preço da tradução: catálogo do OpenRouter, a conferir quando escolher o modelo
