<div align="center">

<img src="public/icone.svg" alt="Logo do Assiste Aí: três pessoas no sofá com pipoca" width="120" />

# Assiste Aí

**O diário de filmes e séries de uma turma de amigos.**
Registre o que assistiu, dê nota por temporada, recomende com o Selo Assiste Aí e descubra onde assistir no Brasil.

![Status](https://img.shields.io/badge/status-V1%20em%20beta%20fechado-1E8A80)
![Expo](https://img.shields.io/badge/Expo-58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%7C%20Auth%20%7C%20Edge%20Functions-3FCF8E?logo=supabase&logoColor=white)
![TanStack Query](https://img.shields.io/badge/TanStack%20Query-5-FF4154?logo=reactquery&logoColor=white)
![Vercel](https://img.shields.io/badge/deploy-Vercel-000000?logo=vercel&logoColor=white)

[O que já tem](#-o-que-já-tem-na-v1) · [Arquitetura](#-arquitetura) · [Stack](#-stack) · [Como rodar](#-como-rodar) · [Roadmap](#-o-que-vem-por-aí) · [Créditos](#-créditos-e-atribuições)

</div>

---

## 🎬 Sobre o projeto

O Assiste Aí nasceu para substituir o uso pessoal do IMDb por algo feito sob medida: um lugar para guardar o que eu e meus amigos assistimos, com nota de verdade para cada temporada de série, comentários, recomendações entre a turma e a informação que mais importa na hora de escolher, que é **onde assistir no Brasil**.

O app é **fechado e só por convite**. Quem administra é o **Diretor**, que convida as pessoas pela Cabine de Projeção. Quem usa o dia a dia é o **Crítico**.

Todo o visual segue a ideia de uma ida ao cinema: os títulos aparecem como **ingressos**, o perfil é uma **carteirinha de sócio**, as listas são a **Programação**, o ranking é o **Em cartaz** e a área de administração é a **Cabine de Projeção**.

É um único código em **Expo + React Native + TypeScript**, publicado hoje como site e preparado para virar app de iPhone e Android.

<!--
## 📸 Telas

Para mostrar os prints, salve as imagens em docs/imagens/ com os nomes abaixo e apague as linhas de comentário desta seção.

<table>
  <tr>
    <td align="center"><img src="docs/imagens/bilheteria.png" alt="Bilheteria" width="260" /><br /><sub>Bilheteria</sub></td>
    <td align="center"><img src="docs/imagens/titulo.png" alt="Página do título" width="260" /><br /><sub>Página do título</sub></td>
    <td align="center"><img src="docs/imagens/dar-nota.png" alt="Dar nota" width="260" /><br /><sub>Dar nota</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/imagens/em-cartaz.png" alt="Em cartaz" width="260" /><br /><sub>Em cartaz</sub></td>
    <td align="center"><img src="docs/imagens/programacao.png" alt="Programação" width="260" /><br /><sub>Programação</sub></td>
    <td align="center"><img src="docs/imagens/temas.png" alt="Os 4 temas" width="260" /><br /><sub>Os 4 temas</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/imagens/desktop.png" alt="Versão desktop com barra lateral" width="820" /></p>
-->

---

## ✨ O que já tem na V1

### 🎟️ Bilheteria (início)
- Busca por nome com resultados de **filmes, séries e pessoas**, mostrando se você já assistiu ou quer assistir cada título.
- **Buscar com filtros:** Tudo, Filmes, Séries ou Pessoas, gêneros (mais de um ao mesmo tempo) e período de lançamento, com datas no padrão brasileiro.
- Carrosséis da semana: **Pessoas em destaque**, **Lançamentos de filmes**, **Lançamentos de séries** e **Mais bem avaliados da semana**.
- Faixa **Em cartaz esta semana** com o top 3 dos títulos mais recomendados pela turma.
- **Vistos por último** (os 20 títulos que você abriu mais recentemente, sem repetir) e **Próximas atrações**.
- Cards com ações rápidas: **Quero assistir**, **Assistido** (com uma janela para dar nota na hora) e **Selo Assiste Aí**.

### 🎞️ Página do título
- Capa em estilo ingresso, sinopse, elenco, detalhes (direção ou criação, duração, gêneros, lançamento) e temporadas.
- **Seis notas lado a lado:** TMDB, IMDb, Rotten Tomatoes, Metacritic, a **média da turma no Assiste Aí** e a **sua nota**.
- **Onde assistir no Brasil:** assinatura, aluguel e compra, com o logo de cada streaming, e o aviso quando o título está nos cinemas.
- **Avaliações e resenhas:** o que a turma escreveu no Assiste Aí e as resenhas do TMDB, com botão **Traduzir** para português.
- Em séries, **cada temporada tem nota própria**.

### ⭐ Dar nota
- Avalie um filme, a série inteira ou uma temporada.
- Nota de **0 a 10**, mais três detalhes opcionais de **1 a 5 estrelas** (Enredo, Atuação, Imagem e som), comentário geral e a data em que assistiu.
- Regras de negócio no domínio e testadas: desmarcar Assistido apaga a nota, rever guarda a última data e marcar como assistido tira o título de Quero assistir.

### 🏆 Selo Assiste Aí e Em cartaz
- Cada pessoa pode dar **um selo de recomendação** por filme ou por temporada, e só depois de marcar como assistido.
- A tela **Em cartaz** mostra o ranking do que a turma mais recomendou, por **Semana, Mês, Ano ou Sempre**, contando no fuso de São Paulo. Cada temporada de série concorre como uma linha própria.

### 👤 Pessoas
- Página de ator, atriz ou equipe com foto, dados, biografia com tradução, **Conhecido por** e **Filmografia** organizada, separando aparições em talk shows e programas de entrevista.

### 📋 Programação, Carteirinha e Bastidores
- **Programação:** suas listas **Próximas atrações** (quero assistir) e **Sessões vistas** (assistidos), em formato de ingresso.
- **Carteirinha:** perfil de sócio com foto (JPG, PNG ou WebP até 2 MB) e nome.
- **Bastidores:** troca de tema na hora, chave para mostrar o botão Traduzir, conta, reportar um problema e as fontes dos dados.

### 🎨 Quatro temas
**Neutro**, **Romance**, **Suspense e terror** e **Dica Streaming**. Cada tema troca cores, fontes e texturas de todas as telas e fica salvo no perfil. O contraste das cores de cada tema é conferido por teste com base na WCAG 2.1.

### 🔐 Acesso só por convite
- Login com **e-mail e senha**, **esqueci a senha** por e-mail e **link mágico** como opção secundária.
- O convite chega por e-mail, vale por 7 dias e leva à tela de criar senha.
- Cadastro público desligado: a conta só é criada com um convite válido, conferido dentro do banco.

### 🎛️ Cabine de Projeção (só Diretor)
- **Pessoas e convites:** convidar, reenviar, cancelar, mudar o tipo de usuário e tirar o acesso.
- **Números do app:** pessoas, notas dadas, títulos com nota, comentários e itens nas listas.
- **APIs este mês** e limpeza do **cache de traduções**.
- **Reportes do beta**, com status Novo, Em análise e Resolvido.

### 📱 Web primeiro, pronto para celular
Barra de abas no celular e no tablet, barra lateral fixa no desktop. As telas usam só componentes do React Native, então o mesmo código vira app nativo.

---

## 🏗️ Arquitetura

O app nunca fala direto com as APIs de fora. Tudo passa por **Edge Functions** do Supabase, que conferem o login, guardam as chaves e mantêm um cache no Postgres. Só as imagens vêm direto do servidor de imagens do TMDB, que não pede chave.

```mermaid
flowchart LR
    subgraph Cliente["App Expo (web hoje, iOS e Android depois)"]
        UI["Telas<br/>Expo Router"] --> Hooks["Hooks<br/>TanStack Query"]
        UI --> Dominio["Regras de negócio<br/>src/dominio"]
    end

    Hooks -->|supabase-js + JWT| Auth["Supabase Auth"]
    Hooks -->|RLS| DB[("Postgres<br/>listas, notas, selos, perfis")]
    Hooks -->|JWT| EF["Edge Functions (Deno)"]

    EF --> TMDB["TMDB<br/>catálogo e onde assistir"]
    EF --> OMDB["OMDb<br/>IMDb, RT, Metacritic"]
    EF --> OR["OpenRouter<br/>tradução"]
    EF --> RS["Resend<br/>e-mail de convite"]
    EF <-->|cache| DB

    UI -.->|imagens| IMG["Imagens do TMDB"]
```

### Edge Functions

| Função | O que faz |
| --- | --- |
| `tmdb` | Busca, descoberta com filtros, página do título, página de pessoa, lançamentos e tendências. Guarda os títulos usados nas listas em cache. |
| `ratings` | Notas de IMDb, Rotten Tomatoes e Metacritic pela OMDb, com cache de 7 dias. |
| `translate` | Tradução para pt-BR via OpenRouter, com cache por texto e limite diário configurável. O modelo fica numa variável, então dá para trocar sem mexer no código. |
| `cabine` | Convites, papéis, números do app e cache, liberada só para o Diretor. |

### Banco de dados

Migrations versionadas em `supabase/migrations`, com **RLS em todas as tabelas**: cada pessoa lê e grava só o que é dela, e as tabelas de cache são gravadas só pelas funções.

| Grupo | Tabelas |
| --- | --- |
| Da pessoa | `profiles`, `watch_entries`, `watchlist`, `recently_viewed`, `selos` |
| Cache | `titles`, `external_ratings`, `translations` |
| Administração | `invites`, `bug_reports` |

Regras que precisam valer para todo mundo ficam no próprio banco, em gatilhos e funções: limite de 20 vistos por último, tirar de Quero assistir ao marcar Assistido, apagar o selo ao desmarcar, ranking de selos por período e avaliações da turma por título.

---

## 🧰 Stack

| Camada | Tecnologia |
| --- | --- |
| App | Expo 58, React Native 0.88, React 19, Expo Router, TypeScript em modo estrito |
| Web | react-native-web, exportado como site estático, instalável como PWA (sem service worker) |
| Dados no app | TanStack Query 5 e supabase-js |
| Visual | Tokens de tema próprios com `StyleSheet`, `expo-image`, `react-native-svg` e Google Fonts via `expo-font` |
| Backend | Supabase: Postgres 17, Auth, Storage (avatares) e Edge Functions em Deno |
| APIs | TMDB, OMDb, OpenRouter e Resend |
| Testes | Jest, jest-expo e React Native Testing Library no app; `Deno.test` nas funções |
| Qualidade | ESLint (eslint-config-expo), Prettier e GitHub Actions |
| Deploy | Vercel (`vercel.json`) |

### Organização do código

```
app/                    Rotas do Expo Router
  (abas)/               Bilheteria, Em cartaz, Programação, Bastidores, Carteirinha
  titulo/[tipo]/[id]    Página do filme ou da série
  pessoa/[id]           Página de ator, atriz ou equipe
  nota/[tipo]/[id]      Dar nota (modal)
  entrar, senha         Login, criar senha e senha nova
  cabine                Cabine de Projeção
  reportar              Reporte de problemas do beta
src/
  componentes/          Ingresso, cards, carrosséis, notas, Onde assistir, logo
  dados/                Cliente Supabase, sessão e armazenamento por plataforma
  dados/consultas/      Hooks do TanStack Query (as telas não chamam fetch)
  dominio/              Regras de negócio puras, com testes
  temas/                Os 4 temas, tokens e checagem de contraste
supabase/
  functions/            Edge Functions tmdb, ratings, translate e cabine
  migrations/           Esquema, RLS, gatilhos e funções
  emails/               HTML dos e-mails de convite, senha nova e link de acesso
docs/                   Plano, PRD, TRD e planos de cada tela
prototipo/              Fonte do protótipo visual
```

### Regras do projeto

Para o mesmo código servir web e app, o projeto segue algumas regras (estão no `CLAUDE.md`):

- Telas só com componentes do React Native, sem `div` nem CSS.
- Estilo só com `StyleSheet` lendo os tokens do tema, sem cor ou fonte escrita direto no componente.
- `window`, `document` e `localStorage` só em arquivos `*.web.ts`.
- Telas não chamam `fetch`; usam os hooks de `src/dados/consultas`.
- Regras de negócio em `src/dominio`, com teste antes de ligar na tela.
- Nenhuma chave de API no app, só a URL e a chave pública do Supabase.
- Botões com no mínimo 44 px de altura e `accessibilityLabel` nos que só têm ícone.

---

## 🚀 Como rodar

### Pré-requisitos
- Node.js LTS e npm
- [Supabase CLI](https://supabase.com/docs/guides/local-development) (e Docker, para o banco local)
- [Deno](https://deno.com/), para testar as Edge Functions
- Chaves das APIs: TMDB (token de leitura), OMDb, OpenRouter e Resend

### App

```bash
git clone https://github.com/GigioDerico/assite-ai.git
cd assite-ai
npm ci
cp .env.example .env   # preencha as duas variáveis abaixo
npm run web
```

| Variável do app | Para quê |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | URL do projeto Supabase |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do Supabase |

### Backend

```bash
supabase start                                              # sobe o Supabase local
supabase db reset                                           # aplica as migrations
supabase functions serve --env-file supabase/functions/.env # roda as funções
```

No projeto hospedado, use sempre `npm run supabase -- <comando>` (`db push`, `secrets set`, `functions deploy`). Ele usa só o token de `.env.supabase`, que fica fora do git, e recusa outro projeto. Não use `supabase login` para este projeto: o login vale para o computador inteiro.

| Variável das funções | Para quê |
| --- | --- |
| `TMDB_READ_TOKEN` | Token de leitura da API do TMDB |
| `OMDB_API_KEY` | Chave da OMDb |
| `OPENROUTER_API_KEY` | Chave do OpenRouter |
| `OPENROUTER_MODEL` | Modelo usado na tradução (opcional) |
| `TRANSLATE_DAILY_LIMIT` | Limite diário de traduções novas (opcional) |
| `RESEND_API_KEY` | Envio do e-mail de convite |
| `EMAIL_FROM` | Remetente do e-mail de convite |
| `APP_URL` | Endereço público do app, usado nos links do convite |
| `ALLOWED_ORIGIN` | Origem liberada no CORS |
| `ALLOW_MOCK_FALLBACK` | `true` para usar dados de exemplo quando faltar chave (só em desenvolvimento) |

As variáveis `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` já vêm do próprio Supabase.

### Primeiro Diretor

Como o cadastro público fica desligado, o primeiro acesso é criado à mão: um administrador do banco insere o primeiro convite com papel `director` na tabela `public.invites` e usa o link `/senha?convite=<token>` para criar a senha. A partir daí, os demais convites saem pela Cabine de Projeção. O passo a passo completo está em `docs/security-audit/implantacao.md`.

Os modelos de e-mail estão em `supabase/emails`, com instruções de onde colar cada um.

### Testes e qualidade

```bash
npm test               # Jest: domínio, hooks, componentes e telas
npm run typecheck      # TypeScript
npm run lint           # ESLint, sem avisos
npm run format:check   # Prettier

npm run test:banco     # Permissões (RLS) e limites num Postgres descartável
cd supabase/functions && deno test --allow-env   # Edge Functions
```

O GitHub Actions roda ESLint e Prettier em todo push e pull request.

### Instalar no celular

O site pode ser instalado como app, sem loja:

- **Android (Chrome):** menu ⋮ → **Instalar app**.
- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.

No iPhone, o app instalado não compartilha o login com o Safari: entre de novo com e-mail e senha dentro dele. O link mágico do e-mail abre no Safari, não no app.

### Deploy

O `vercel.json` já configura o build (`npx expo export -p web`), a pasta `dist`, o redirecionamento das rotas para o app e o cache dos arquivos estáticos.

---

## 🗺️ O que vem por aí

### V2: novidades
- [ ] **Assistindo agora:** uma terceira lista, marcada pelo card. Filme marca direto; série marca temporada e episódio, com botão de +1 episódio.
- [ ] **Na sala agora:** um bloco na Bilheteria com o que a turma está assistindo, mais recente primeiro.
- [ ] **Conversa por filme ou série:** formato ainda em definição, com proteção contra spoiler por episódio.
- [ ] **Gêneros favoritos:** escolhidos no primeiro acesso e na Carteirinha, com recomendações na Bilheteria.
- [ ] **Importar do IMDb:** trazer Assistidos e notas pelo arquivo CSV que o IMDb exporta.
- [ ] **Convite por WhatsApp:** na Cabine, um botão que abre o WhatsApp com a mensagem e o link do convite prontos.

### Mais à frente
- [ ] **Sala de projeção 2D:** os membros como avatares próprios do Assiste Aí, conversando em cenários originais por gênero.
- [ ] **Apps de iPhone e Android:** o código já está pronto para isso; falta gerar e publicar nas lojas.

---

## 🙏 Créditos e atribuições

<a href="https://www.themoviedb.org/"><img src="https://img.shields.io/badge/dados%20de%20filmes%20e%20séries-TMDB-01B4E4" alt="TMDB" /></a>

- **TMDB:** dados de filmes, séries, pessoas e imagens vêm do [The Movie Database (TMDB)](https://www.themoviedb.org/).
  *This product uses the TMDB API but is not endorsed or certified by TMDB.*
- **JustWatch:** os dados de **Onde assistir** vêm da [JustWatch](https://www.justwatch.com/), por meio da API do TMDB.
- **OMDb:** notas do IMDb, Rotten Tomatoes e Metacritic pela [OMDb API](https://www.omdbapi.com/).

O app mostra essas mesmas atribuições na tela Bastidores e no bloco Onde assistir. IMDb, Rotten Tomatoes, Metacritic, TMDB e JustWatch são marcas de seus donos, e o Assiste Aí não tem ligação com nenhum deles.

---

## 👤 Autor

Feito por **Giorgio Derico**, desenvolvedor full stack e gestor de projetos.

[![GitHub](https://img.shields.io/badge/GitHub-GigioDerico-181717?logo=github)](https://github.com/GigioDerico)
