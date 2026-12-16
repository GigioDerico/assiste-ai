# Assiste Aí: TRD do MVP

O app é um só código Expo em TypeScript, publicado como site estático no seu Coolify, com o Supabase guardando os dados e as chaves das APIs.

## Arquitetura

O app nunca fala direto com TMDB, OMDb ou OpenRouter: tudo passa por Edge Functions do Supabase, que guardam as chaves e o cache.

1. **App Expo** (site no Coolify agora, app nas lojas depois): telas, temas e TanStack Query.
2. **Supabase Auth:** link mágico; o app recebe a sessão e manda o token em cada chamada.
3. **Postgres do Supabase:** o app lê e grava direto as suas notas, a lista e o perfil, protegidos por RLS.
4. **Edge Functions:** `tmdb`, `ratings` e `translate` conferem o token, olham o cache no Postgres e, se preciso, chamam a API de fora.
5. **APIs de fora:** TMDB (dados e imagens), OMDb (notas) e OpenRouter (tradução).

As imagens vêm direto do servidor de imagens do TMDB, sem passar pelas funções, porque não usam chave.

## Stack

A recomendação é Expo com Supabase: um código só para web e celular e nenhum servidor seu para manter.

| Camada | Escolha | Por quê |
| --- | --- | --- |
| App | Expo + Expo Router, TypeScript estrito | As mesmas telas viram site e app; rotas por arquivo |
| Visual | Tokens próprios + provedor de tema, `StyleSheet` do React Native | 4 temas trocando só valores; sem biblioteca de UI pesada |
| Dados no app | TanStack Query + `supabase-js` | Cache, carregamento e erro por tela sem código repetido |
| Imagens e ícones | `expo-image`, `react-native-svg` | Cache de imagem e o logo em vetor |
| Fontes | `expo-font` com os pacotes `@expo-google-fonts` | As 6 famílias dos temas, iguais na web e no celular |
| Backend | Supabase: Postgres, Auth, Edge Functions (Deno) | Login, banco e funções no plano grátis |
| Tradução | OpenRouter, modelo definido numa variável | Trocar de modelo sem mexer no código |
| Web no ar | Coolify, site estático | Já roda no seu VPS |
| Testes | Jest + React Native Testing Library; Deno test nas funções | Regras de nota e de lista testadas sem abrir o app |

A alternativa com Next.js na web e Expo no celular dobra o trabalho de telas e só ganharia em SEO, que não importa num app pessoal.

## Modelo de dados

São 7 tabelas: 4 suas, protegidas por RLS, e 3 de cache, gravadas só pelas funções.

| Tabela | Guarda | Quem lê | Quem grava |
| --- | --- | --- | --- |
| `profiles` | Tema e preferência do Traduzir | O dono | O dono |
| `watch_entries` | Assistido, nota, comentário e data, da obra ou de uma temporada | O dono | O dono |
| `watchlist` | Quero assistir | O dono | O dono |
| `recently_viewed` | Vistos por último, até 20 títulos | O dono | O dono |
| `titles` | Cache dos dados do TMDB usados nas listas | Logado | Funções |
| `external_ratings` | Cache das notas da OMDb, 7 dias | Funções | Funções |
| `translations` | Cache das traduções | Funções | Funções |

```sql
create type media_type as enum ('movie', 'tv');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  theme text not null default 'neutro'
    check (theme in ('neutro', 'romance', 'suspense', 'dica_streaming')),
  show_translate boolean not null default true,
  created_at timestamptz not null default now()
);

create table titles (
  media_type media_type not null,
  tmdb_id int not null,
  imdb_id text,
  title text not null,
  year smallint,
  poster_path text,
  tmdb_vote_average numeric(3,1),
  season_count smallint,          -- só séries
  details jsonb not null,         -- resposta pt-BR do TMDB usada na página
  fetched_at timestamptz not null default now(),
  primary key (media_type, tmdb_id)
);

create table watch_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_type media_type not null,
  tmdb_id int not null,
  season_number smallint,         -- null = filme ou série inteira
  score smallint check (score between 1 and 10),  -- null = assistido sem nota
  comment text check (char_length(comment) <= 5000),
  watched_on date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (user_id, media_type, tmdb_id, season_number),
  check (season_number is null or media_type = 'tv')
);

create table watchlist (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_type media_type not null,
  tmdb_id int not null,
  added_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);

create table external_ratings (
  imdb_id text primary key,
  imdb_rating numeric(3,1),
  imdb_votes int,
  rotten_tomatoes smallint,       -- porcentagem
  metacritic smallint,            -- 0 a 100
  raw jsonb not null,
  fetched_at timestamptz not null default now()
);

create table translations (
  source_hash text primary key,   -- sha256 do texto original + 'pt-BR'
  source_text text not null,
  translated_text text not null,
  model text not null,
  created_at timestamptz not null default now()
);
```

```sql
create table recently_viewed (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  media_type media_type not null,
  tmdb_id int not null,
  viewed_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id),
  foreign key (media_type, tmdb_id) references titles on delete cascade
);

-- o app grava ao abrir a página do título (depois que a função tmdb já salvou em titles):
-- upsert em (user_id, media_type, tmdb_id) com viewed_at = now()

create function trim_recently_viewed() returns trigger
language plpgsql set search_path = public as $$
begin
  delete from recently_viewed
  where user_id = new.user_id
    and (media_type, tmdb_id) not in (
      select media_type, tmdb_id from recently_viewed
      where user_id = new.user_id
      order by viewed_at desc
      limit 20
    );
  return null;
end $$;

create trigger recently_viewed_trim
after insert or update on recently_viewed
for each row execute function trim_recently_viewed();
```

**RLS e gatilhos:**

- Todas as tabelas com RLS ligado. Em `profiles`, `watch_entries` e `watchlist`, uma política por operação com `user_id = auth.uid()` (em `profiles`, `id = auth.uid()`).
- `titles` tem só política de leitura para `authenticated`; `external_ratings` e `translations` não têm política nenhuma e só a chave de serviço das funções mexe nelas.
- Gatilho em `auth.users`: cria a linha de `profiles` no primeiro login.
- Gatilho em `watch_entries` (insert): apaga da `watchlist` o mesmo título do mesmo usuário.
- Gatilho em `watch_entries` (update): atualiza `updated_at`.
- `recently_viewed` tem as mesmas políticas do dono que `watchlist`, e um gatilho (insert ou update) apaga as linhas do mesmo usuário além das 20 mais recentes. O limite fica só nesse gatilho.
- Os tipos TypeScript saem do banco com `supabase gen types`, nunca escritos à mão.

## Edge Functions e cache

São 3 funções, todas exigindo login (o padrão `verify_jwt` do Supabase), com CORS liberado só para o domínio do site e limite de 8 segundos por chamada de fora.

| Função | Recebe | Faz | Cache |
| --- | --- | --- | --- |
| `tmdb` | `search` (texto, filtro, página), `title` (tipo, id), `person` (id) | Busca múltipla, detalhes com `append_to_response=credits,external_ids,reviews,translations` e pessoa com `combined_credits`, sempre em `pt-BR` | `titles` por 24 horas; busca sem cache |
| `ratings` | `imdb_id` | Chama a OMDb por `i=`, troca “N/A” por vazio e separa IMDb, votos, Rotten Tomatoes e Metacritic | `external_ratings` por 7 dias; título sem resultado fica 1 dia |
| `translate` | texto (até 5.000 caracteres) | Calcula o hash, procura em `translations` e, se não achar, chama o OpenRouter e grava | Para sempre |

- **Fallback de idioma:** sinopse ou biografia vazia em `pt-BR` usa o inglês que vem em `translations` do próprio TMDB, marcado para o botão Traduzir.
- **Prompt da tradução:** traduzir para português do Brasil, manter nomes de títulos, pessoas e personagens, devolver só o texto. Temperatura baixa.
- **Freio de custo:** `translate` recusa com 429 depois de `TRANSLATE_DAILY_LIMIT` traduções novas no dia (sugestão: 100).
- **Segredos** (`supabase secrets set`): `TMDB_READ_TOKEN`, `OMDB_API_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `TRANSLATE_DAILY_LIMIT`.
- **Erros:** resposta `{ error: "<codigo>" }` com status HTTP certo; o app mostra a tela de erro da seção e o resto da página continua.

## Integrações e limites

Tudo cabe no grátis para uma pessoa; o único custo variável é a tradução.

| Serviço | Uso | Limite ou regra (conferido em 16 de dez. de 2026) |
| --- | --- | --- |
| [TMDB](https://developer.themoviedb.org/docs/faq) | Busca, detalhes, elenco, pessoas, resenhas, imagens | Grátis para uso não comercial, com o logo aprovado e o aviso “This product uses the TMDB API but is not endorsed or certified by TMDB.” numa seção de créditos. [Limite](https://developer.themoviedb.org/docs/rate-limiting) perto de 40 pedidos por segundo, que pode mudar |
| [OMDb](https://www.omdbapi.com/apikey.aspx) | Notas do IMDb, Rotten Tomatoes e Metacritic | Chave grátis com 1.000 consultas por dia; conteúdo sob licença CC BY-NC 4.0 ([site](https://omdbapi.com)) |
| [OpenRouter](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion) | Tradução | `POST https://openrouter.ai/api/v1/chat/completions` com `Authorization: Bearer`. Preço depende do modelo: a conferir no catálogo quando você escolher |
| [Supabase grátis](https://supabase.com/pricing) | Banco, login, funções | 500 MB de banco, 500 mil chamadas de função por mês, 2 projetos ativos. [Pausa o projeto](https://supabase.com/docs/guides/platform/free-project-pausing) com pouca atividade em 7 dias, com aviso por e-mail antes; dá para reativar no painel |

A página de termos do TMDB não pôde ser aberta daqui, então o tempo de cache de 24 horas fica a conferir nela antes da sessão 2. O formato exato do campo de notas da OMDb também se confirma com uma chamada real na sessão 3.

## Temas e tokens

Os componentes usam só nomes de papel; cada tema é um objeto com os mesmos nomes. Os valores abaixo são os do protótipo.

| Token | Neutro | Romance | Suspense e terror | Dica Streaming |
| --- | --- | --- | --- | --- |
| `cor.fundo` | #FBF8F4 | #FBF1F1 | #0E0D0D | #38B6FF |
| `cor.superficie` | #FFFFFF | #FFFFFF | #1A1717 | #FFFFFF |
| `cor.rebaixada` | #F3EEE7 | #F6E4E6 | #241F1F | #D6EEFC |
| `cor.texto` | #1F1B16 | #2A1418 | #EDE6E3 | #0A0A0A |
| `cor.textoSuave` | #5B534A | #6B4A50 | #A99E99 | #0B2A3F |
| `cor.borda` | #E4DDD3 | #EBD3D7 | #332B2A | #9FD6F7 |
| `cor.destaque` | #0F6B63 | #8C2F45 | #B3201F | #0A0A0A |
| `cor.destaqueTexto` | #0F6B63 | #8C2F45 | #E5534B | #0A0A0A |
| `cor.sobreDestaque` | #FFFFFF | #FFFFFF | #FFFFFF | #FFFFFF |
| `cor.estrela` | #E0A100 | #C0506A | #E5534B | #0A0A0A |
| `fonte.titulo` | Bricolage Grotesque 700 | Playfair Display 700 | Oswald 600, maiúsculas | Montserrat 800, maiúsculas |
| `fonte.texto` | Figtree | DM Sans | Inter | Poppins |
| `raio.cartao` / `raio.botao` | 16 / pílula | 24 / pílula | 6 / 6 | 20 / pílula |

- **Provedor de tema:** um `ThemeProvider` com contexto entrega `theme` e `setTheme`; a escolha vai para `profiles.theme` e para o armazenamento local, para a primeira tela já abrir no tema certo.
- **Extras por tema:** sombra, granulado leve só no Suspense e terror e as cores do logo ficam num campo `extras` do mesmo objeto.
- **Contraste:** um teste confere 4,5:1 entre `cor.texto` e `cor.textoSuave` sobre `cor.fundo` e `cor.superficie`, e entre `cor.sobreDestaque` e `cor.destaque`, nos 4 temas. A nota pequena sobre `cor.fundo` no Dica Streaming é a primeira a conferir.

## Estrutura de pastas

As rotas ficam em `app/` e todo o resto fica fora delas, para as telas não conhecerem Supabase nem APIs.

```
assiste-ai/
  app/                      rotas do Expo Router
    _layout.tsx             provedores: tema, sessão, TanStack Query
    entrar.tsx
    (abas)/_layout.tsx      barra Buscar, Minhas listas, Ajustes
    (abas)/index.tsx        Busca
    (abas)/listas.tsx
    (abas)/ajustes.tsx
    titulo/[tipo]/[id].tsx  tipo = filme | serie
    pessoa/[id].tsx
    nota/[tipo]/[id].tsx    modal; ?temporada=2
  src/
    componentes/            Botao, Cartao, Estrelas, FaixaDeNotas, Poster...
    temas/                  tokens.ts, neutro.ts, romance.ts, suspense.ts, dica.ts, ThemeProvider.tsx
    dados/                  supabase.ts, funcoes.ts, consultas/ (hooks do TanStack Query)
    dominio/                regras puras: notas, listas, temporadas (com testes)
    tipos/                  database.ts gerado pelo Supabase
  supabase/
    migrations/             SQL das tabelas, RLS e gatilhos
    functions/tmdb/  functions/ratings/  functions/translate/  functions/_shared/
  assets/                   logo em SVG, ícone
  CLAUDE.md
```

## Regras para o código servir web e app

Estas regras vão para o `CLAUDE.md` na sessão 1.

- Telas só com componentes do React Native (`View`, `Text`, `Pressable`, `ScrollView`, `FlatList`), sem `div`, `span` nem arquivos CSS.
- Estilo só com `StyleSheet` lendo tokens do tema; nenhuma cor ou fonte escrita direto num componente.
- Nada de `window`, `document` ou `localStorage` fora de arquivos `*.web.ts`; armazenamento atrás de uma função própria que usa o armazenamento certo em cada plataforma.
- Links internos com `Link` e `router` do Expo Router; o link mágico volta pela rota `entrar` na web e pelo esquema `assisteai://` no app.
- Imagens com `expo-image`; ícones e logo com `react-native-svg`.
- Telas não chamam `fetch`: usam os hooks de `src/dados/consultas`.
- Nenhuma chave de API no app; só a URL e a chave pública (anon) do Supabase em variáveis `EXPO_PUBLIC_`.
- Regras de negócio em `src/dominio`, com teste antes de ligar na tela.
- Botões com no mínimo 44 px de altura e `accessibilityLabel` nos que só têm ícone.

## Deploy

O site vai para o Coolify como arquivos estáticos de uma página só; banco e funções vão pela CLI do Supabase.

- **Modo de saída:** `web.output: "single"` no `app.json`. O modo `static` gera um HTML por rota e pediria a lista de todos os ids do TMDB; o `single` gera um `index.html` só ([Expo](https://docs.expo.dev/guides/publishing-websites/)).
- **Build:** `npx expo export -p web`, que gera a pasta `dist`. `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` entram na hora do build.
- **Coolify:** site estático servindo `dist`, com toda rota desconhecida caindo no `index.html`, para `/titulo/filme/872585` abrir direto.
- **Supabase:** `supabase db push` para as migrations, `supabase functions deploy` para as funções e `supabase secrets set` para as chaves.
- **Login:** em Auth, Site URL e Redirect URLs com o domínio do site e `http://localhost:8081` para testes; cadastro de novos usuários desligado; seu usuário criado por convite no painel; o app chama `signInWithOtp` com `shouldCreateUser: false`.
- **App depois:** EAS Build com o esquema `assisteai://` cadastrado nas Redirect URLs.

## Sessões de construção

São 5 sessões guiadas por você; a única mudança no plano é trazer o login para a sessão 1, para as funções já nascerem fechadas e as chaves nunca ficarem expostas.

Toda sessão começa com o Claude Code lendo o PRD, esta aba e o `CLAUDE.md`, e termina com testes passando, commit no GitHub e o site atualizado no Coolify.

0. **Antes (você):** token de leitura do TMDB, chave da OMDb, chave do OpenRouter com limite de crédito, projeto no Supabase, repositório novo no GitHub e o domínio no Coolify.
1. **Fundação:** projeto Expo, pastas, `CLAUDE.md`, tema Neutro, migrations com RLS e gatilhos, tela Entrar e deploy no Coolify. Pronto quando você entra pelo site publicado e outro e-mail não entra.
2. **Busca, título e pessoa:** função `tmdb` com cache e as telas Busca, Título (sem notas de fora) e Pessoa. Abrir um título grava em Vistos por último, que aparece na Busca com o campo vazio. Requisitos B1, B2, B4, B5, T1, T4 a T6 e P1 a P3.
3. **Notas de fora, resenhas e tradução:** funções `ratings` e `translate`, faixa de notas e resenhas com Traduzir. Requisitos T2 e T7 e as regras de tradução.
4. **Sua nota e listas:** Assistido, Dar nota na obra e por temporada, Quero assistir, Minhas listas e o seu estado na busca. Requisitos T3, N1 a N5, L1 a L4 e B3.
5. **Temas e Ajustes:** Romance, Suspense e terror e Dica Streaming, fontes, teste de contraste e a tela Ajustes com os créditos. Requisitos A1 a A5.

Depois, se quiser: importar suas notas do IMDb pelo arquivo CSV que ele exporta, e gerar o app de iPhone e Android com o EAS.

## Perguntas em aberto

- Qual domínio o site vai usar no Coolify?
- Qual modelo do OpenRouter e qual limite de crédito na chave?
- O tempo de cache de 24 horas para dados do TMDB está dentro dos termos de uso dele? Conferir antes da sessão 2.
- O TMDB devolve nota por temporada? Se sim, a lista de temporadas pode mostrar a nota do TMDB ao lado da sua.
- Nome do repositório novo, e se o Claude vai ter acesso a ele no GitHub.

## Fontes

- [TMDB: perguntas frequentes da API](https://developer.themoviedb.org/docs/faq)
- [TMDB: limite de pedidos](https://developer.themoviedb.org/docs/rate-limiting)
- [OMDb: tipos de chave](https://www.omdbapi.com/apikey.aspx)
- [OMDb API](https://omdbapi.com)
- [OpenRouter: chat completions](https://openrouter.ai/docs/api/api-reference/chat/create-a-chat-completion)
- [Supabase: preços e plano grátis](https://supabase.com/pricing)
- [Supabase: pausa de projetos grátis](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Expo: publicar sites](https://docs.expo.dev/guides/publishing-websites/)
- [Plano do Assiste Aí](https://claude.ai/artifact/NV7ZVDkRBDXDtcdpH31Tvc) e [protótipo do MVP](https://claude.ai/artifact/1724KiEDNJ32nRiK3A1Bpm)
