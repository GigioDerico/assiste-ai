# Assiste Aí — Design do MVP

**Data:** 16 de dezembro de 2026  
**Autor:** Giorgio Derico  
**Projeto Supabase vinculado:** `assite-ai` (`swqugucafoxarhrmtnpi`, região `sa-east-1`)  
**Fontes de verdade:** [02-PRD.md](../../02-PRD.md), [03-TRD.md](../../03-TRD.md), [Telas.dc.html](../../../prototipo/Telas.dc.html), [Logo.dc.html](../../../prototipo/Logo.dc.html)

---

## 1. Intenção e Porquê

O **Assiste Aí** é um app web pessoal (pronto para virar app iOS/Android sem refazer telas) criado para substituir o uso diário do IMDb por Giorgio Derico: buscar filmes, séries e pessoas, consultar notas externas (IMDb, Rotten Tomatoes, Metacritic e TMDB) e registrar títulos assistidos (incluindo avaliação independente por temporada em séries), a lista fixa *Quero assistir* e os *Vistos por último* (até 20 títulos).

---

## 2. Objetivos, Não-Objetivos e Anti-Objetivos

### Objetivos
- Fluxo completo de uso pessoal em 7 telas (*Entrar*, *Busca*, *Página do título*, *Página de ator ou atriz*, *Dar nota*, *Minhas listas*, *Ajustes*).
- Código único em **Expo + Expo Router (TypeScript estrito)** exportado como site estático (`web.output: "single"`) para Coolify agora, e compilável via EAS para iOS/Android depois.
- Zero chaves de API externas no cliente: TMDB, OMDb e OpenRouter ficam atrás de Edge Functions do Supabase (`tmdb`, `ratings`, `translate`).
- Os 4 temas (*Neutro*, *Romance*, *Suspense e terror*, *Dica Streaming*) aplicados exclusivamente via tokens de design system e `ThemeProvider`, com contraste mínimo de 4,5:1.

### Não-Objetivos (fora do MVP)
- Cadastro aberto, múltiplos usuários, amigos, feed, grupos, indicações ou recomendações por IA.
- Listas customizadas criadas pelo usuário (existe apenas *Quero assistir*).
- Progresso por episódio, planos/pagamentos, painel admin.
- Importação de CSV do IMDb (fica para sessão extra após o MVP).

### Anti-Objetivos (falhas inaceitáveis)
- Chave de TMDB, OMDb ou OpenRouter vazada no bundle web (`dist/`).
- Uso de `div`, `span`, CSS solto, `fetch` direto em telas ou `window`/`localStorage` fora de arquivos `*.web.ts`.
- Quebra de tela quando uma API externa estiver indisponível ou sem nota (ex.: OMDb fora do ar ou sem chave configurada).

---

## 3. Restrições e Decisões de Arquitetura

### Abordagens Consideradas
- **Opção A (Escolhida) — Fundação + 7 Planos Verticais por Tela:**
  - Bloco 0 cria o projeto Expo, `CLAUDE.md`, `ThemeProvider` (tema *Neutro*), logo SVG, cliente Supabase, migrations SQL (7 tabelas, RLS e gatilhos) e tipos gerados.
  - Blocos 1 a 7 constroem uma tela por vez de ponta a ponta (UI + regras puras em `src/dominio` com testes Jest + hooks em `src/dados/consultas` + Edge Functions com testes Deno).
  - *Vantagem:* zero retrabalho entre telas e cada entrega é testável de ponta a ponta.
- **Opção B (Rejeitada) — UI completa mockada antes do backend:**
  - *Desvantagem:* exige reabrir todas as 7 telas em uma segunda passada para conectar Auth, Postgres e Edge Functions.

### Estratégia de Fallback sem Chaves Externas
Como `TMDB_READ_TOKEN`, `OMDB_API_KEY` e `OPENROUTER_API_KEY` ainda não foram provisionadas:
1. As Edge Functions `tmdb`, `ratings` e `translate` verificam a presença do respectivo segredo (`Deno.env.get(...)`).
2. Quando o segredo estiver ausente **e** `ALLOW_MOCK_FALLBACK=true` estiver ativo nas Edge Functions, elas respondem no **exato mesmo contrato JSON** usando fixtures baseadas em [Telas.dc.html](../../../prototipo/Telas.dc.html) (*Oppenheimer*, *Peaky Blinders*, *Cillian Murphy*, *Pequenas Coisas Como Estas*, *Ruptura*, *Duna: Parte Dois*, *Extermínio*, *A Origem*, *Batman Begins*, notas externas, resenha de exemplo e tradução `pt-BR`).
3. Quando `ALLOW_MOCK_FALLBACK` for diferente de `true` e o segredo faltar, a função retorna erro estruturado `{ error: "missing_api_key" }` com status `503`.
4. Ao adicionar as chaves via `supabase secrets set`, o app passa a consumir dados reais sem alteração no código das telas.

### Reconciliações entre PRD e Protótipo
1. **Tela 3 — Faixa de notas (`T2`):** O PRD exige 5 notas (IMDb + votos, Rotten Tomatoes, Metacritic, TMDB e Sua nota), enquanto o protótipo mostra 4 cards (sem TMDB). O app implementará os **5 cards** no mesmo grid visual.
2. **Tela 3 e Tela 5 — Séries e Data (`T6`, `N3`, `N4`):** O protótipo ilustra apenas filme (*Oppenheimer*). O app implementará a lista de temporadas na Tela 3 e o seletor *Série inteira* / *Temporada 1..N* + campo de data editável na Tela 5.
3. **Tela 7 — Importar CSV (`A5`):** O protótipo mostra o item *Importar notas do IMDb (CSV)*, mas o PRD determina mantê-lo **escondido** no MVP.

### Variáveis de Ambiente do Cliente
Alinhado ao `.env` existente na raiz:
- `EXPO_PUBLIC_SUPABASE_URL` (equivalente a `SUPABASE_URL`)
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (equivalente a `SUPABASE_PUBLISHABLE_KEY`)

---

## 4. Arquitetura, Banco e Edge Functions

### Stack
- **Frontend:** Expo + Expo Router (TypeScript estrito), `StyleSheet`, `expo-image`, `react-native-svg`, `@expo-google-fonts/*`, TanStack Query, `@supabase/supabase-js`.
- **Testes:** Jest + React Native Testing Library (`src/dominio`, `src/temas`, componentes); Deno test (`supabase/functions`).
- **Backend:** Supabase Postgres (7 tabelas com RLS e 4 gatilhos), Supabase Auth (OTP magic link com `shouldCreateUser: false`), 3 Edge Functions (Deno, `verify_jwt: true`, CORS restrito, timeout de 8s para APIs externas).

### Banco de Dados (7 Tabelas)
1. `profiles` (`id` PK -> `auth.users`, `theme`, `show_translate`, `created_at`) — RLS dono.
2. `titles` (`(media_type, tmdb_id)` PK, `imdb_id`, `title`, `year`, `poster_path`, `tmdb_vote_average`, `season_count`, `details jsonb`, `fetched_at`) — RLS `SELECT` para `authenticated`; escrita apenas service role.
3. `watch_entries` (`id`, `user_id`, `media_type`, `tmdb_id`, `season_number`, `score` 1..10 nullable, `comment` <= 5000, `watched_on`, `created_at`, `updated_at`, `unique nulls not distinct (user_id, media_type, tmdb_id, season_number)`) — RLS dono.
4. `watchlist` (`(user_id, media_type, tmdb_id)` PK, `added_at`) — RLS dono.
5. `recently_viewed` (`(user_id, media_type, tmdb_id)` PK, FK `titles`, `viewed_at`) — RLS dono.
6. `external_ratings` (`imdb_id` PK, `imdb_rating`, `imdb_votes`, `rotten_tomatoes`, `metacritic`, `raw jsonb`, `fetched_at`) — RLS ligado sem políticas públicas (acesso só via service role).
7. `translations` (`source_hash` PK, `source_text`, `translated_text`, `model`, `created_at`) — RLS ligado sem políticas públicas (acesso só via service role).

**Gatilhos (4):**
1. `auth.users` `AFTER INSERT` -> cria linha em `profiles`.
2. `watch_entries` `AFTER INSERT` -> remove `(user_id, media_type, tmdb_id)` de `watchlist`.
3. `watch_entries` `BEFORE UPDATE` -> atualiza `updated_at = now()`.
4. `recently_viewed` `AFTER INSERT OR UPDATE` -> mantém apenas os 20 registros mais recentes por `user_id`.

### Edge Functions (3)
- `tmdb`: ações `search` (`query`, `filter`, `page`), `title` (`media_type`, `tmdb_id`, cache 24h em `titles`), `person` (`person_id`).
- `ratings`: recebe `imdb_id`, consulta OMDb, converte `"N/A"` em `null`, cache 7 dias (1 dia quando não encontrado) em `external_ratings`.
- `translate`: recebe `text` (<= 5.000 chars), calcula SHA-256 de `${text}::pt-BR`, verifica `translations`, aplica limite diário `TRANSLATE_DAILY_LIMIT` (429 se excedido), chama OpenRouter e salva permanentemente.

---

## 5. Tokens dos 4 Temas (valores do protótipo)

| Token | Neutro | Romance | Suspense e terror | Dica Streaming |
| --- | --- | --- | --- | --- |
| `cor.fundo` | `#FBF8F4` | `#FBF1F1` | `#0E0D0D` | `#38B6FF` |
| `cor.superficie` | `#FFFFFF` | `#FFFFFF` | `#1A1717` | `#FFFFFF` |
| `cor.rebaixada` | `#F3EEE7` | `#F6E4E6` | `#241F1F` | `#D6EEFC` |
| `cor.texto` | `#1F1B16` | `#2A1418` | `#EDE6E3` | `#0A0A0A` |
| `cor.textoSuave` | `#5B534A` | `#6B4A50` | `#A99E99` | `#0B2A3F` |
| `cor.borda` | `#E4DDD3` | `#EBD3D7` | `#332B2A` | `#9FD6F7` |
| `cor.destaque` | `#0F6B63` | `#8C2F45` | `#B3201F` | `#0A0A0A` |
| `cor.destaqueTexto` | `#0F6B63` | `#8C2F45` | `#E5534B` | `#0A0A0A` |
| `cor.sobreDestaque` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |
| `cor.destaqueSuave` | `#D6EFEA` | `#F6DCE2` | `#3A1413` | `#FFFFFF` |
| `cor.sobreDestaqueSuave` | `#08463F` | `#6E1F33` | `#F4B4AF` | `#0A0A0A` |
| `cor.estrela` | `#E0A100` | `#C0506A` | `#E5534B` | `#0A0A0A` |
| `fonte.titulo` | Bricolage Grotesque 700 | Playfair Display 700 | Oswald 600 (uppercase) | Montserrat 800 (uppercase) |
| `fonte.texto` | Figtree | DM Sans | Inter | Poppins |
| `raio.cartao` / `raio.pequeno` / `raio.botao` | `16` / `12` / `999` | `24` / `18` / `999` | `6` / `4` / `6` | `20` / `12` / `999` |

*(Os tokens extras da logo — `sofa`, `sofaBrilho`, `traco`, `brilho`, `listra`, `pipoca`, `textoAi` — e `granulado` / `sombra` ficam no campo `extras` de cada objeto de tema.)*

---

## 6. O que Fica a Cargo da Implementação (nos Planos)
- Detalhamento exato de assinaturas TypeScript, contratos JSON entre Edge Functions e hooks, testes unitários de domínio/contraste/Deno e passos TDD tela a tela nos 8 planos em `docs/superpowers/plans/`.
