# Assiste Aí: TRD da V2

23 de dez. de 2026 · @Giorgio Derico

A V2 tem 9 melhorias: 7 cabem em cerca de 10 sessões de código e 2 ficam para depois. Cada uma segue o padrão que já está no repositório: RLS por dono, leitura dos dados de outras pessoas só por funções SECURITY DEFINER, regras em `src/dominio` com teste antes da tela e telas que só usam os hooks de `src/dados/consultas`.

## Base e convenções

O TRD foi escrito sobre o código da branch principal de 22/12/2026, não só sobre o TRD da V1, porque o banco já cresceu além das 7 tabelas originais.

| Parte | O que já existe e a V2 reaproveita |
| --- | --- |
| Tabelas | `profiles` (tema, nome, avatar, `role`), `titles`, `watch_entries` (nota, 3 detalhes, comentário), `watchlist`, `recently_viewed`, `selos`, `invites`, `bug_reports`, `external_ratings`, `translations` |
| Funções no banco | `is_director()`, `ranking_selos`, `selos_do_titulo`, `avaliacoes_do_titulo`, `cabine_change_role`, `cabine_revoke_user` |
| Gatilhos | Assistido tira da `watchlist`; desmarcar apaga o selo; `recently_viewed` guarda 20; cadastro só com convite válido |
| Edge Functions | `tmdb` (search, title, trending, feed\_page, discover, person), `ratings`, `translate`, `cabine` (convites, papéis, limpar cache) |
| Domínio | `notas`, `listas`, `selos`, `generos` (18 gêneros unificados filme e série), `avaliacoes`, `busca`, `pessoa`, `autenticacao` |
| Componentes | `IngressoTitulo` (estados sem nota e com nota, carimbo ASSISTIDO, canhoto), `CardPoster`, `Picote`, `CarrosselHorizontal`, `FaixaEmCartaz` |

- **Nomes:** tabelas e colunas novas em inglês e snake\_case, como `watch_entries`; funções de consulta em português, como `ranking_selos`. Uma migration por item, com o prefixo de data e hora que o repositório já usa.
- **Tipos:** depois de cada migration, `supabase gen types` atualiza `src/tipos/database.ts`.
- **Leitura de outras pessoas:** nunca abrindo a tabela; sempre por função que devolve só o necessário, com `display_name` e `avatar_url` resolvidos como em `avaliacoes_do_titulo`.
- **Sessão pronta:** testes do domínio e das telas passando, lint e Prettier limpos no CI (`qualidade.yml`), deploy na Vercel conferido.

## 1. Assistindo agora

Uma terceira lista pessoal, com uma linha por título: o filme, ou a série com a temporada e o episódio em que a pessoa parou. Estimativa: **2 sessões**.

### Telas afetadas

- **Card (`CardPoster`):** quarto ícone de ação rápida, “projeção rodando”, ao lado de Quero assistir, Assistido e Selo. Entra em `useAcoesCardTitulo`.
- **Página do título (`IngressoTitulo`):** botão Assistindo agora junto de Assistido e Incluir na lista; quando já está na lista, mostra T2 E5 e o botão +1 episódio.
- **Folha de episódio (componente novo `FolhaEpisodio`):** modal no mesmo estilo de `ModalClassificarRapido`, com seletor de temporada e de episódio.
- **Programação (`app/(abas)/listas.tsx`):** aba nova “Em exibição” entre Próximas atrações e Sessões vistas. `AbaLista` passa a ter `'assistindo'`. Cada linha: pôster, T2 E5 ou Filme, +1 episódio, Parar e a marca “parado há X dias”.

### Regras de negócio

1. Uma linha por pessoa e título. Marcar de novo só atualiza temporada e episódio.
2. **Filme:** um toque marca, sem pergunta.
3. **Série:** abre a folha com o episódio seguinte ao último marcado, ou T1 E1. Temporada 0 (especiais) não entra no seletor.
4. **+1 episódio:** avança um. No último episódio da temporada, oferece Dar nota à temporada e passa para a próxima, episódio 1.
5. Começar a assistir tira o título de Quero assistir.
6. **Fim:** marcar o filme como assistido, ou a última temporada da série, tira de Assistindo agora. Temporadas do meio só avançam.
7. **Parar** tira da lista sem apagar nada de Assistidos e sem nota.
8. Sem mudança por 7 dias, a linha ganha a marca “parado há X dias” e sai do feed (item 2), mas fica na lista da pessoa.

As regras 3, 4 e 8 viram funções puras em `src/dominio/assistindo.ts`, com teste antes da tela: `proximoEpisodio(temporadas, atual)`, `avancarEpisodio(temporadas, atual)` (devolve o novo ponto e se a temporada acabou), `diasParado(updatedAt, agora)` e `rotuloEpisodio(t, e)` (“T2 E5”). O número de episódios por temporada vem de `titles.details`, que a função `tmdb` já guarda com `episode_count`.

### Dados

```sql
create table public.watching_now (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  season_number smallint,
  episode_number smallint,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id),
  foreign key (media_type, tmdb_id) references public.titles (media_type, tmdb_id),
  check ((media_type = 'movie' and season_number is null and episode_number is null)
      or (media_type = 'tv' and season_number >= 1 and episode_number >= 1))
);
create index watching_now_updated_idx on public.watching_now (updated_at desc);
alter table public.watching_now enable row level security;

alter table public.profiles add column show_watching boolean not null default true;
-- profiles só aceita update nas colunas liberadas (migration proteger_papel_profiles):
grant insert (show_watching), update (show_watching) on public.profiles to authenticated;
```

- **RLS:** 4 políticas de dono (`user_id = (select auth.uid())`), iguais às de `watchlist`.
- **Gatilho `watching_now_set_updated_at`:** before update, grava `updated_at = now()`.
- **Gatilho `watching_now_remove_from_watchlist`:** after insert, apaga a linha da `watchlist` do mesmo título.
- **Gatilho `watch_entries_end_watching`:** after insert em `watch_entries`, apaga de `watching_now` quando é filme, ou quando `season_number` é igual a `titles.season_count`. Com `season_count` vazio, não apaga.
- **Título em cache:** a chave estrangeira exige o título em `titles`. Antes do upsert, o hook chama a ação `title` da função `tmdb` quando ele ainda não está lá, como `listas.ts` já faz com os ausentes.
- **Hooks novos em `src/dados/consultas/assistindo.ts`:** `useAssistindoAgora()`, `useMarcarAssistindo()`, `useAvancarEpisodio()`, `usePararAssistindo()`. Todos invalidam a chave do feed (item 2) e de `useEstadoTitulosUsuario`.

### Integrações externas

Nenhuma chamada nova. Temporadas e episódios já vêm do TMDB pela função `tmdb`.

### Casos de erro

- **Série sem temporadas no TMDB:** a folha aceita digitar temporada e episódio, sem limite superior.
- **Episódio além do total** (TMDB desatualizado): +1 aceita e mostra o número, sem travar.
- **Falha ao gravar:** o ícone volta ao estado anterior e aparece o aviso de erro padrão de `EstadosTela`.
- **Duas abas ao mesmo tempo:** o upsert pela chave primária deixa valer a última gravação.

### Critérios de aceite

- [ ] Filme marcado pelo card aparece em Em exibição e sai de Próximas atrações.
- [ ] Série abre a folha já no episódio seguinte ao último marcado.
- [ ] +1 no último episódio da temporada oferece a nota e passa para a próxima.
- [ ] Marcar a última temporada como assistida tira a série de Em exibição.
- [ ] Parar não apaga notas nem Assistidos.
- [ ] Outra pessoa não lê nem muda a lista de ninguém (teste de RLS).
- [ ] Testes de `src/dominio/assistindo.ts` passam antes de a tela usar as funções.

## 2. Assistindo agora no feed

Um bloco “Na sala agora” na Bilheteria com o que todos os membros estão assistindo, mais recente primeiro, lido por uma função e nunca pela tabela dos outros. Estimativa: **1 sessão**, depois do item 1.

### Telas afetadas

- **Bilheteria (`app/(abas)/index.tsx`):** bloco novo logo depois da busca. A ordem fica: busca, Na sala agora, Em cartaz esta semana, Vistos por último, Próximas atrações.
- **Ver todos (rota nova `app/assistindo.tsx`):** a lista completa, até 100 itens.
- **Bastidores (`app/(abas)/ajustes.tsx`):** chave “Mostrar o que estou assistindo”, ligada por padrão, gravando `profiles.show_watching`.

### Regras de negócio

- Cada item: foto e nome da pessoa, pôster, T2 E5 ou Filme, e há quanto tempo marcou.
- Até 20 itens no bloco, de todos os membros, ordenados por `updated_at`.
- Entra só quem tem `show_watching` ligado e mexeu na linha nos últimos 7 dias.
- Mostra só o número do episódio, nunca o nome, porque nome de episódio pode ser spoiler.
- Tocar no pôster abre o título; tocar na foto abre a sala do título (item 3). Sem o item 3, a foto também abre o título.
- Bloco vazio some, como os outros blocos vazios da Bilheteria.

### Dados

```sql
create or replace function public.assistindo_agora_feed(limite int default 20)
returns table (
  user_id uuid, display_name text, avatar_url text,
  media_type public.media_type, tmdb_id int,
  season_number smallint, episode_number smallint,
  updated_at timestamptz, title text, poster_path text
)
language sql stable security definer set search_path = public
as $$
  select w.user_id,
         coalesce(nullif(btrim(p.display_name), ''), 'Cinéfilo'),
         p.avatar_url, w.media_type, w.tmdb_id,
         w.season_number, w.episode_number, w.updated_at,
         t.title, t.poster_path
  from public.watching_now w
  join public.profiles p on p.id = w.user_id and p.show_watching
  join public.titles t on t.media_type = w.media_type and t.tmdb_id = w.tmdb_id
  where (select auth.uid()) is not null
    and w.updated_at >= now() - interval '7 days'
  order by w.updated_at desc
  limit greatest(1, least(coalesce(limite, 20), 100));
$$;
revoke all on function public.assistindo_agora_feed(int) from public;
grant execute on function public.assistindo_agora_feed(int) to authenticated;
```

- **Hook:** `useAssistindoAgoraFeed(limite)` em `src/dados/consultas/assistindo.ts`, com `staleTime` de 60 segundos e nova busca ao voltar para a aba.
- **Sem tempo real aqui:** o feed muda poucas vezes por dia; a atualização ao voltar para a tela basta.
- **Domínio:** `tempoRelativo(updatedAt, agora)` (“há 2 h”, “ontem”) em `src/dominio/assistindo.ts`, com teste.

### Casos de erro

- **Falha da função:** o bloco mostra o estado de erro com Tentar novamente, como Vistos por último, e o resto da Bilheteria continua.
- **Pessoa sem nome:** aparece “Cinéfilo”, como em `avaliacoes_do_titulo`.
- **Chave desligada no meio do dia:** a pessoa some do feed na próxima leitura.

### Critérios de aceite

- [ ] Marcar um título faz ele aparecer no topo do bloco para outro membro ao abrir a Bilheteria.
- [ ] Desligar a chave tira a pessoa do feed e mantém a lista dela.
- [ ] Linha sem mudança há mais de 7 dias não aparece.
- [ ] Nenhum nome de episódio aparece no feed.
- [ ] Um Crítico não consegue ler `watching_now` de outra pessoa direto pela API.

## 3. Conversa por filme ou série

O formato ainda é decisão sua. Este item descreve a opção recomendada no Plano da V2, a C: uma sala fixa por título, em que cada mensagem leva o episódio de quem escreveu e o que está à frente fica escondido. Estimativa: **2 a 3 sessões**, depois do item 1.

| Opção | O que muda neste TRD | Sessões |
| --- | --- | --- |
| A. Chat só ao vivo | Sem tabela de mensagens: só Broadcast e Presence; nada fica guardado | 1 |
| B. Grupos criados pelo usuário | Tabelas de grupo, membros e convites, mais tela de grupos; mensagens por grupo | 3 |
| C. Sala por título com episódio (recomendada) | O que está descrito abaixo | 2 a 3 |

### Telas afetadas

- **Sala (rota nova `app/sala/[tipo]/[id].tsx`):** lista de mensagens (`FlatList` invertida), campo de texto, linha de filtros por episódio no topo e “3 na sala agora”.
- **Página do título:** botão Sala no ingresso, com o número de mensagens novas.
- **Bilheteria:** a foto no bloco Na sala agora abre a sala (item 2).
- **Programação:** bolinha nos títulos de Em exibição com mensagem nova.
- **Cabine de Projeção:** mensagens reportadas aparecem junto dos reportes do beta.

### Regras de negócio

1. Uma sala por título; todo membro logado entra, porque o app já é fechado por convite.
2. **Mensagem:** texto de 1 a 1.000 caracteres. Em série, o episódio vem do Assistindo agora de quem escreve; dá para trocar para “Geral, sem spoiler”. Em filme, quem já marcou o filme como assistido escreve “com spoiler” por padrão.
3. **Spoiler em série:** quem está em T2 E3 vê a mensagem de T2 E5 como “Spoiler de T2 E5, toque para ver”. Quem assistiu a última temporada vê tudo.
4. **Spoiler em filme:** quem não marcou o filme como assistido vê mensagem “com spoiler” escondida até tocar.
5. **Filtro:** Geral, T1, T2 E1, T2 E2... mostra só a conversa daquele ponto.
6. **Editar:** o autor edita a própria mensagem até 15 minutos depois de enviar; aparece “editada”.
7. **Apagar:** o autor apaga a própria; o Diretor apaga qualquer uma. A mensagem vira “Mensagem apagada”.
8. **Limite:** 10 mensagens por minuto por pessoa.
9. **Avisos:** sem notificação no celular na V2; só a bolinha e o contador de novas.

As regras 3, 4 e 5 ficam em `src/dominio/conversa.ts`: `progressoNaSerie(assistindo, temporadasVistas, totalTemporadas)`, `ehSpoiler(mensagem, progresso)` e `filtrarPorEpisodio(mensagens, filtro)`, com teste.

### Dados

```sql
create table public.title_messages (
  id bigint generated always as identity primary key,
  media_type public.media_type not null,
  tmdb_id int not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  season_number smallint,
  episode_number smallint,
  has_spoiler boolean not null default false,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid references auth.users (id) on delete set null,
  check (episode_number is null or (media_type = 'tv' and season_number >= 1))
);
create index title_messages_sala_idx
  on public.title_messages (media_type, tmdb_id, created_at desc);
alter table public.title_messages enable row level security;

create table public.title_room_reads (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  media_type public.media_type not null,
  tmdb_id int not null,
  last_read_at timestamptz not null default now(),
  primary key (user_id, media_type, tmdb_id)
);
alter table public.title_room_reads enable row level security;

alter table public.bug_reports
  add column message_id bigint references public.title_messages (id) on delete set null;
```

- **RLS de `title_messages`:** `select` para `authenticated` com `using (true)`; `insert` com `user_id = (select auth.uid())`, `edited_at`, `deleted_at` e `deleted_by` vazios. Sem política de `update` nem `delete` para o app.
- **Funções `editar_mensagem(p_id, p_body)` e `apagar_mensagem(p_id)`:** SECURITY DEFINER. A primeira confere autor e janela de 15 minutos; a segunda aceita o autor ou `is_director()` e grava `deleted_at`, `deleted_by` e texto vazio. Função em vez de política de update, para o Diretor apagar sem poder reescrever a mensagem de outra pessoa.
- **Leitura para a tela:** função `mensagens_da_sala(p_media_type, p_tmdb_id, antes_de, limite)` devolve as mensagens com `display_name` e `avatar_url`, 50 por página, do mesmo jeito que `avaliacoes_do_titulo`.
- **Gatilho `title_messages_limite`:** before insert, recusa com `rate_limited` se a pessoa tem 10 mensagens no último minuto.
- **RLS de `title_room_reads`:** 4 políticas de dono. A sala grava `last_read_at` ao abrir; a função `salas_com_novas()` devolve, para os títulos de Em exibição da pessoa, quantas mensagens chegaram depois disso.
- **Reportar mensagem:** grava em `bug_reports` com `screen = 'sala'` e `message_id`, sem tabela nova, e cai na lista de reportes que a Cabine já mostra.

### Tempo real

Supabase Realtime, um canal privado por título, chamado `sala:movie:603` ou `sala:tv:1399` ([Autorização](https://supabase.com/docs/guides/realtime/authorization), [Broadcast](https://supabase.com/docs/guides/realtime/broadcast)).

- **Mensagens novas:** um gatilho after insert or update em `title_messages` chama `realtime.broadcast_changes` com o tópico da sala. A tela junta o que chega com a página já carregada.
- **Quem está na sala:** Presence no mesmo canal, com `user_id`, nome e foto.
- **Políticas em `realtime.messages`:** `select` e `insert` para `authenticated` quando `realtime.topic()` começa com `sala:` e `extension in ('broadcast', 'presence')`. A documentação avisa para não rodar `enable row level security` nessa tabela na migration, porque ela já vem ligada e o comando aborta a transação.
- **Configuração:** desligar “Allow public access” em Realtime Settings; o app entra com `config: { private: true }` e chama `supabase.realtime.setAuth()`.
- **Hooks em `src/dados/consultas/conversa.ts`:** `useMensagensSala`, `useEnviarMensagem`, `useEditarMensagem`, `useApagarMensagem`, `usePresencaSala`, `useSalasComNovas`. A tela não fala com o Realtime direto.

### Custo

Cabe no plano grátis com folga. O Free aceita 200 conexões ao mesmo tempo, 100 mensagens por segundo, 100 canais por conexão e 20 mensagens de Presence por segundo ([limites](https://supabase.com/docs/guides/realtime/limits), lidos em 23/12/2026). O gasto real vem das mensagens guardadas no banco.

### Casos de erro

- **Conexão do Realtime cai:** a tela mostra “Reconectando” e busca de novo a última página quando volta; nada se perde, porque a mensagem está no banco.
- **Mais de 10 por minuto:** o campo mostra “Espere um pouco para mandar outra”.
- **Editar depois de 15 minutos:** o botão some; se a função recusar, a tela avisa e mantém o texto antigo.
- **Pessoa sem Assistindo agora numa série:** a mensagem vai como Geral, e a tela sugere marcar o episódio.
- **Acesso tirado pela Cabine:** a conta é apagada e as mensagens vão junto (`on delete cascade`).

### Critérios de aceite

- [ ] Duas pessoas na mesma sala veem a mensagem uma da outra sem recarregar.
- [ ] Quem está em T2 E3 vê a mensagem de T2 E5 escondida e consegue abrir com um toque.
- [ ] Quem terminou a série vê tudo aberto.
- [ ] O autor edita até 15 minutos e não depois; o Diretor apaga a de qualquer um, mas não edita.
- [ ] A 11ª mensagem no mesmo minuto é recusada.
- [ ] Mensagem reportada aparece na Cabine de Projeção.
- [ ] Um usuário deslogado não entra no canal da sala.

## 4. Gêneros favoritos

A pessoa escolhe de 1 a 5 gêneros no primeiro acesso ou na Carteirinha, e a Bilheteria ganha a faixa “Para você” com títulos desses gêneros. Quase tudo já existe: a lista `GENEROS_UNIFICADOS` com 18 gêneros, `obterIdsTmdbPorGeneros` e a ação `discover` da função `tmdb`. Estimativa: **1 sessão**.

### Telas afetadas

- **Primeiro acesso (rota nova `app/generos.tsx`):** depois de Criar senha, uma tela com os 18 gêneros em chips, botão Salvar e Pular. Aparece uma vez só.
- **Carteirinha (`app/(abas)/perfil.tsx`):** linha “Gêneros favoritos” com os chips escolhidos e Editar, que abre a mesma tela.
- **Bilheteria:** faixa “Para você” depois de Vistos por último e antes de Próximas atrações, com até 20 títulos.

### Regras de negócio

- De 1 a 5 gêneros, na ordem em que foram escolhidos.
- A tela de primeiro acesso aparece quando `genres_prompted_at` está vazio; Salvar e Pular gravam a data, e ela não volta mais.
- A faixa mistura filmes e séries, por popularidade, e tira o que a pessoa já assistiu ou já tem em Quero assistir.
- Sem gênero escolhido, a faixa não aparece.
- Animação só entra quando a pessoa escolhe Animação, regra que `obterIdsTmdbPorGeneros` já aplica.
- Função nova em `src/dominio/generos.ts`: `montarFaixaParaVoce(resultados, estadosUsuario, limite)`, que tira repetidos e já vistos e intercala filme e série, com teste.

### Dados

```sql
alter table public.profiles
  add column favorite_genres text[] not null default '{}'
    check (cardinality(favorite_genres) <= 5
      and favorite_genres <@ array['acao','aventura','animacao','comedia','crime',
        'documentario','drama','familia','fantasia','ficcao-cientifica','guerra',
        'historia','misterio','musica','romance','suspense','terror','faroeste']),
  add column genres_prompted_at timestamptz;

grant insert (favorite_genres, genres_prompted_at),
      update (favorite_genres, genres_prompted_at)
  on public.profiles to authenticated;
```

- **RLS:** a de `profiles` já cobre (só o dono lê e grava).
- **Hooks:** `usePerfil` e `useAtualizarPerfil` passam a ler e gravar as duas colunas; hook novo `useParaVoce()` em `src/dados/consultas/busca.ts` chama `discover` com os ids de `obterIdsTmdbPorGeneros`, com `staleTime` de 1 hora.
- **Lista no banco e no app:** o `check` repete os ids de `GENEROS_UNIFICADOS`. Um teste compara as duas listas para não saírem do passo.

### Integrações externas

TMDB `discover` por gênero, pela ação que a função `tmdb` já tem. Nenhuma chave nova.

### Casos de erro

- **Discover falha:** a faixa some sem aviso, porque é sugestão, e o resto da Bilheteria segue.
- **Todos os resultados já vistos:** a hook pede a página 2 uma vez; se continuar vazia, a faixa some.
- **Gênero tirado da lista no futuro:** o `check` impede gravar; uma migration limpa os ids antigos antes de mudar o `check`.

### Critérios de aceite

- [ ] Pessoa nova vê a tela de gêneros uma vez depois de criar a senha.
- [ ] Pular não mostra a tela de novo.
- [ ] Editar na Carteirinha muda a faixa Para você na próxima visita à Bilheteria.
- [ ] A faixa não mostra título já assistido nem em Quero assistir.
- [ ] Gravar 6 gêneros ou um id inventado é recusado pelo banco.

## 5. Importar do IMDb

A pessoa exporta do site do IMDb os arquivos CSV de notas, Watchlist e listas, e o app traz cada linha para Assistidos ou Quero assistir, sem sobrescrever o que já existe. O IMDb tem botão Export nas listas e na Watchlist, que baixa um `.csv` ([IMDb: listas](https://help.imdb.com/article/imdb/track-movies-tv/lists-faq/GNQMN47VZSE7KW38), [guia do Simkl](https://docs.simkl.org/how-to-use-simkl/advanced-usage/import-export-data/importing-to-simkl/faq-troubleshooting/how-to-export-imdb-watchlists-ratings-and-customs-lists)). Estimativa: **2 sessões**.

### Telas afetadas

- **Bastidores:** linha “Importar do IMDb”, que abre a rota nova `app/importar.tsx`.
- **Importar (3 passos):** escolher o arquivo e o tipo (Notas, Watchlist ou Lista); prévia com os números (filmes, séries, episódios ignorados, já no app); Importar com barra de progresso e resumo no fim.
- **Histórico:** abaixo do botão, as últimas importações com data, tipo e números.

### Regras de negócio

1. **Notas:** cada linha vira um Assistido com a mesma nota de 1 a 10 (a escala do app é a mesma) e a data da nota do IMDb em `watched_on`.
2. **Watchlist:** cada linha vai para Quero assistir, menos o que já está em Assistidos.
3. **Lista:** o app não tem listas próprias, então a pessoa escolhe o destino: Quero assistir ou Assistidos sem nota.
4. **Série:** a nota vai para a série inteira (`season_number` vazio). O IMDb não separa temporada.
5. **Episódio:** ignorado e contado na prévia como “episódios ignorados”.
6. **Conflito:** título que já tem nota no app fica como está. Uma opção “Trocar pelas notas do IMDb”, desligada por padrão, sobrescreve.
7. Selos e comentários não são criados pela importação.
8. Importar o mesmo arquivo de novo não duplica nada, porque `watch_entries` e `watchlist` já têm chave única por título.

A leitura do CSV fica em `src/dominio/importacaoImdb.ts`, com teste: `lerCsvImdb(texto)` acha as colunas pelo nome do cabeçalho, aceita aspas e vírgulas dentro de campos, valida o id no formato `tt` seguido de números e devolve linhas válidas e erros por linha; `resumirPrevia(linhas, estadosUsuario)` monta os números do passo 2.

### Dados

```sql
create table public.imdb_map (
  imdb_id text primary key check (imdb_id ~ '^tt[0-9]+$'),
  media_type public.media_type,
  tmdb_id int,
  kind text not null check (kind in ('movie', 'tv', 'episode', 'not_found')),
  fetched_at timestamptz not null default now()
);
alter table public.imdb_map enable row level security;
-- sem políticas: só a função importar_imdb (chave de serviço) lê e grava

create table public.imdb_imports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('ratings', 'watchlist', 'list')),
  destination text not null check (destination in ('watched', 'watchlist')),
  file_name text check (char_length(file_name) <= 200),
  total int not null default 0,
  imported int not null default 0,
  skipped int not null default 0,
  failed jsonb not null default '[]'::jsonb,
  status text not null default 'running' check (status in ('running', 'done', 'error')),
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.imdb_imports enable row level security;
```

- **RLS de `imdb_imports`:** a pessoa lê e cria só as próprias; só a função atualiza os números.
- **Edge Function nova `importar_imdb`:** recebe `import_id` e até 50 linhas por chamada (`imdb_id`, nota, data). Para cada id, olha `imdb_map`; se não achar, chama o TMDB e guarda a resposta. Grava `titles` com a chave de serviço e grava `watch_entries` ou `watchlist` com o token da pessoa, para a RLS continuar valendo. Atualiza os números em `imdb_imports`.
- **Gatilhos que já existem ajudam:** inserir em `watch_entries` já tira da `watchlist`.
- **Escolher o arquivo:** na web, campo de arquivo num `*.web.ts`; no app, `expo-document-picker`, dependência nova. O arquivo é lido no aparelho e não sobe para o Storage.
- **Hooks em `src/dados/consultas/importacao.ts`:** `useImportarImdb()` manda os lotes um por vez e atualiza a barra; `useHistoricoImportacoes()`.

### Integrações externas

- **TMDB Find:** `GET https://api.themoviedb.org/3/find/{external_id}` com `external_source=imdb_id`, que procura filmes, séries, episódios e pessoas numa chamada só ([referência](https://developer.themoviedb.org/reference/find-by-id)). A página não mostra o exemplo de resposta; os nomes dos campos se confirmam com uma chamada real na sessão.
- **Ritmo:** até 5 chamadas ao TMDB ao mesmo tempo dentro da função, bem abaixo do limite de cerca de 40 por segundo do TMDB já anotado no TRD da V1.
- **Formato do CSV:** as fontes abertas confirmam o arquivo e o id do IMDb, mas não listam os nomes exatos das colunas. O nome das colunas de nota, data e tipo do título se confirma com um arquivo seu exportado, antes de escrever o teste.

### Casos de erro

- **Arquivo que não é do IMDb:** a prévia diz “Não achei a coluna de id do IMDb neste arquivo” e não deixa importar.
- **Linha com id inválido ou nota fora de 1 a 10:** pulada e listada no resumo.
- **Id sem resultado no TMDB:** guardado como `not_found` em `imdb_map` e listado no resumo com o nome que veio no CSV.
- **App fechado no meio:** o que já foi gravado fica; importar de novo continua de onde parou, porque as linhas repetidas são puladas.
- **TMDB fora do ar ou lento:** o lote falha, a barra para e aparece Tentar de novo a partir daquele lote.

### Critérios de aceite

- [ ] O seu arquivo de notas exportado do IMDb entra com o mesmo total de filmes e séries que o IMDb mostra, menos os episódios.
- [ ] Nota já dada no app não muda sem a opção de trocar ligada.
- [ ] Importar o mesmo arquivo duas vezes não cria nada novo.
- [ ] A Watchlist importada aparece em Próximas atrações, sem o que já foi assistido.
- [ ] O resumo lista cada linha pulada com o motivo.

## 6. Convite por WhatsApp

Na Cabine de Projeção, ao lado do e-mail, um botão “Enviar pelo WhatsApp” abre o WhatsApp com a mensagem e o link do convite já escritos. Usa o link gratuito `wa.me`, sem API paga e sem servidor novo. Estimativa: **meia sessão**.

### Telas afetadas

- **Cabine de Projeção (`app/cabine.tsx`):** no formulário de convite, campo opcional “WhatsApp”. Depois de criar, ao lado do link do convite, o botão Enviar pelo WhatsApp.
- **Convites pendentes:** o mesmo botão em cada convite, para mandar de novo.

### Regras de negócio

- **Com número:** `https://wa.me/5511999998888?text=...`, que abre a conversa com a pessoa.
- **Sem número:** `https://wa.me/?text=...`, que abre o WhatsApp para o Diretor escolher o contato.
- **Número:** só dígitos, em formato internacional, sem zeros, parênteses nem traços, como o WhatsApp pede. Um número brasileiro com 10 ou 11 dígitos ganha o 55 na frente.
- **Mensagem padrão:** “Oi, {nome}! Você recebeu um convite para o Assiste Aí. Crie sua senha por este link, que vale até {data}: {link}”. Texto codificado para URL.
- **Convite renovado:** o botão usa sempre o link novo devolvido por `resend_invite`.
- **Convite vencido ou cancelado:** sem botão.
- O convite continua preso ao e-mail: o link só cria a conta com o e-mail convidado, regra que `handle_new_user` já aplica.

As regras ficam em `src/dominio/convites.ts`, com teste: `normalizarTelefoneBr(texto)` e `montarLinkWhatsApp({ telefone, nome, link, validoAte })`.

### Dados

```sql
alter table public.invites
  add column phone text check (phone is null or phone ~ '^[0-9]{10,15}$'),
  add column whatsapp_shared_at timestamptz;
```

- **RLS:** a de `invites` já cobre, só o Diretor lê e grava.
- **Função `cabine`:** `create_invite` passa a aceitar `phone`; `overview` devolve `phone`, `token` e o link montado; ação nova `mark_whatsapp_shared` grava `whatsapp_shared_at` quando o Diretor toca no botão.
- **Abrir o link:** `Linking.openURL` do `expo-linking`, que o projeto já usa e funciona na web e no app.

### Integrações externas

Click to chat do WhatsApp: `https://wa.me/<número>` com número completo em formato internacional, ou `https://wa.me/?text=<texto codificado>` só com a mensagem ([WhatsApp: como usar o click to chat](https://whatsapp.com/faq/en/general/26000030)). Não tem custo nem chave.

### Casos de erro

- **WhatsApp não instalado no celular:** o `wa.me` abre a página do WhatsApp no navegador, que leva ao WhatsApp Web ou à loja.
- **Número inválido:** o campo mostra o erro antes de criar o convite; o convite pode ser criado sem número.
- **Número sem WhatsApp:** o WhatsApp avisa; o Diretor ainda tem o e-mail e o botão sem número.
- **Link vazado:** quem tiver o link consegue criar a conta só com o e-mail convidado, dentro dos 7 dias, uma vez. É o mesmo risco do e-mail de hoje.

### Critérios de aceite

- [ ] Com número, o botão abre a conversa com a pessoa e a mensagem pronta.
- [ ] Sem número, abre a lista de contatos com a mensagem pronta.
- [ ] O link da mensagem abre a tela Criar senha do convite certo.
- [ ] Convite vencido ou cancelado não mostra o botão.
- [ ] Um Crítico não vê o campo nem o botão.

## 7. Ingresso destacado

Título assistido aparece como ingresso já usado: canhoto solto do corpo e o carimbo A, redondo e compacto, com o olho no centro e a faixa VISTO, escolhido por você em 22/12 na aba [Prévia V2 do protótipo](https://claude.ai/artifact/1724KiEDNJ32nRiK3A1Bpm#page-v2). Só visual: nenhuma tabela muda. Estimativa: **1 sessão**.

### Telas afetadas

- **Card (`CardPoster`):** com o título assistido, o canhoto abaixo do `PicoteHorizontal` se desloca alguns pixels e gira levemente, e o carimbo fica sobre o canto do pôster. Vale em todos os carrosséis, na busca e em Programação.
- **Página do título (`IngressoTitulo`):** o carimbo de texto ASSISTIDO dos estados com e sem nota vira o carimbo A; o canhoto com a nota ganha o mesmo deslocamento.
- **Componente novo `CarimboVisto`:** desenhado com `react-native-svg` (círculo duplo, olho, faixa VISTO), em dois tamanhos: card e ingresso.

### Regras de negócio

- **Quando aparece:** filme com Assistido; série quando aparece em Assistidos, com a mesma regra de `consolidarAssistidos` (série inteira ou alguma temporada).
- **Animação ao marcar Assistido:** o carimbo entra maior e girado e assenta em cerca de 350 ms; o canhoto se solta junto. Só no momento em que a pessoa marca, não ao abrir a tela.
- **Desmarcar:** carimbo e canhoto voltam ao lugar sem animação.
- **Menos movimento:** com “reduzir movimento” ligado no aparelho (`AccessibilityInfo.isReduceMotionEnabled`), o carimbo aparece sem animação.
- **Cores:** do tema (`cor.destaqueTexto` no carimbo, `cor.superficie` no canhoto), nos 4 temas, sem cor escrita no componente.
- **Acessibilidade:** o carimbo tem `accessibilityLabel` “Visto” e não recebe toque; os botões do card continuam com 44 px.
- Função pura `estadoIngresso({ assistido, temNota, acabouDeMarcar })` em `src/dominio/listas.ts`, que devolve `normal`, `visto` ou `visto_animando`, com teste.

### Dados e integrações

Nenhuma mudança no banco e nenhuma chamada nova. O estado vem de `useEstadoTitulosUsuario` e de `useEstadoTitulo`, que já existem. A animação usa `Animated` do React Native, sem dependência nova.

### Casos de erro

- **Falha ao gravar Assistido:** a animação volta e o card fica como antes, junto com o aviso de erro que já existe.
- **Muitos cards na tela:** o carimbo é SVG estático; só o card marcado agora anima, então a lista não fica lenta.

### Critérios de aceite

- [ ] Card de título assistido mostra canhoto solto e carimbo A nos 4 temas.
- [ ] Marcar Assistido anima o carimbo uma vez; abrir a tela de novo mostra o carimbo parado.
- [ ] Com reduzir movimento ligado, não há animação.
- [ ] O teste de contraste do tema passa para o carimbo sobre o pôster e sobre a superfície.
- [ ] Leitor de tela anuncia “Visto” no card.

## 8. Joguinho 2D (mais à frente)

Os membros viram avatares do próprio Assiste Aí numa Sala de projeção 2D, com os balões da conversa do item 3 sobre a cabeça. Personagens e cenários de filmes e séries ficam fora, por direito autoral. Estimativa: **4 a 6 sessões**, mais o tempo da arte; só depois do item 3 estar em uso.

- **Telas:** rota nova `app/sala-2d/[tipo]/[id].tsx` e um editor de avatar na Carteirinha. Primeiro passo: um cenário só, a sala com fileiras de cadeiras no estilo da logo.
- **Regras:** cada pessoa tem um avatar (cabelo, roupa, acessório); anda, senta e reage com emoji; os balões são as mensagens da sala, com a mesma regra de spoiler.
- **Dados:** coluna `profiles.avatar_2d jsonb` com as peças escolhidas, liberada no `grant` de colunas. Posição e movimento não vão para o banco.
- **Tempo real:** o mesmo canal `sala:<tipo>:<id>` do item 3, com Presence para quem está dentro e Broadcast para as posições, até 10 por segundo por pessoa, dentro dos 100 por segundo do plano grátis.
- **Tecnologia:** um motor 2D para web, como Phaser ou PixiJS, numa tela própria. No app de celular entraria por WebView, então começa só na web.
- **O que pesa:** a arte dos avatares e do cenário, e haver gente ao mesmo tempo. Vale medir antes quantos usam a sala do item 3 juntos.
- **Aceite do primeiro passo:** duas pessoas entram na sala 2D, se veem sentadas e trocam mensagens que aparecem nos balões e na sala de texto.

## 9. App de iPhone e Android (mais à frente)

O código já segue as regras do `CLAUDE.md` para servir web e app; falta configurar o build nativo e publicar nas lojas com o EAS. Estimativa: **2 sessões**, mais a espera de análise das lojas.

- **O que falta no `app.json`:** `ios.bundleIdentifier`, `android.package`, ícone e tela de abertura nativos (os ícones de hoje são só do PWA) e o `eas.json` com perfis de teste e produção. O esquema `assisteai` já está configurado.
- **Login:** cadastrar `assisteai://` nas Redirect URLs do Supabase, para o link mágico e o “esqueci a senha” voltarem para o app, como o TRD da V1 já previa.
- **O que muda por plataforma:** escolher arquivo da importação (`expo-document-picker`), foto do avatar (`expo-image-picker`, já instalado) e o joguinho 2D, que no app só entra por WebView.
- **Avisos no celular:** a V2 não tem; se entrarem depois, para mensagens novas da sala, pedem `expo-notifications` e uma função que mande o aviso.
- **Lojas:** conta de desenvolvedor da Apple e do Google em seu nome ou da Arte & Inovação; os valores e o limite grátis do EAS ficam a conferir quando o item começar. App fechado por convite pede uma conta de teste para o revisor da Apple.
- **Aceite:** o app instalado pelo TestFlight e por um teste interno do Google entra com e-mail e senha, abre o link mágico e mostra as mesmas listas da web.

## Ordem sugerida e estimativa

Os 7 itens novos somam de 9,5 a 10,5 sessões. A ordem começa pelo que é rápido e independente e deixa a Conversa por último, porque ela depende do Assistindo agora e do formato que você escolher.

| Ordem | Item | Sessões | Depende de | Migration |
| --- | --- | --- | --- | --- |
| 1 | 7. Ingresso destacado | 1 | Nada | Nenhuma |
| 2 | 6. Convite por WhatsApp | 0,5 | Nada | `invites_whatsapp` |
| 3 | 4. Gêneros favoritos | 1 | Nada | `profiles_favorite_genres` |
| 4 | 1. Assistindo agora | 2 | Nada | `watching_now` |
| 5 | 2. Assistindo agora no feed | 1 | Item 1 | `assistindo_agora_feed` |
| 6 | 5. Importar do IMDb | 2 | Nada; um arquivo seu exportado | `imdb_import` |
| 7 | 3. Conversa (opção C) | 2 a 3 | Item 1 e a sua escolha de formato | `title_messages` |
| Depois | 8. Joguinho 2D | 4 a 6 | Item 3 em uso | `profiles_avatar_2d` |
| Depois | 9. App iPhone e Android | 2 | Contas das lojas | Nenhuma |

Cada sessão começa com o Claude Code lendo este TRD, o PRD da V1 e o `CLAUDE.md`, escreve o teste do domínio antes da tela e termina com o CI verde e o deploy conferido.

### Em aberto

- Formato da Conversa: A, B ou C.
- Nomes das colunas do CSV do IMDb, a confirmar com um arquivo seu.
- Destino padrão das listas importadas do IMDb: Quero assistir ou Assistidos sem nota.

## Fontes

Páginas abertas em 23/12/2026.

- [Supabase Realtime: autorização](https://supabase.com/docs/guides/realtime/authorization)
- [Supabase Realtime: Broadcast](https://supabase.com/docs/guides/realtime/broadcast)
- [Supabase Realtime: limites](https://supabase.com/docs/guides/realtime/limits)
- [Supabase Realtime: preços](https://supabase.com/docs/guides/realtime/pricing) (lida no Plano da V2, 20/12/2026)
- [TMDB: Find by ID](https://developer.themoviedb.org/reference/find-by-id)
- [IMDb: perguntas sobre listas](https://help.imdb.com/article/imdb/track-movies-tv/lists-faq/GNQMN47VZSE7KW38)
- [Simkl: como exportar Watchlist, notas e listas do IMDb](https://docs.simkl.org/how-to-use-simkl/advanced-usage/import-export-data/importing-to-simkl/faq-troubleshooting/how-to-export-imdb-watchlists-ratings-and-customs-lists)
- [WhatsApp: como usar o click to chat](https://whatsapp.com/faq/en/general/26000030)
- [Plano da V2](https://claude.ai/artifact/6h2eWcsXSww8L6syUtwQyF), [PRD e TRD da V1](https://claude.ai/artifact/JbqAUzdivPMcFkUoK8BZKb), [protótipo](https://claude.ai/artifact/1724KiEDNJ32nRiK3A1Bpm) e o repositório GigioDerico/assite-ai (migrations, `src/dominio`, `src/dados/consultas` e Edge Functions)
