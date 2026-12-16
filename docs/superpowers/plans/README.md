# Planos de Implementação — Assiste Aí (MVP)

**Spec:** [2026-12-16-assiste-ai-mvp-design.md](../specs/2026-12-16-assiste-ai-mvp-design.md)

Os planos seguem a **Opção A** (Fundação + 1 fatia vertical completa por tela), em ordem sequencial de execução. Cada plano termina com testes passando e entrega verificável sem depender de chaves externas (via `ALLOW_MOCK_FALLBACK=true` nas Edge Functions).

---

## Ordem de Execução

| Ordem | Plano | Entrega Principal | Depende de |
| :---: | --- | --- | --- |
| 00 | [2026-12-16-00-fundacao.md](./2026-12-16-00-fundacao.md) | Projeto Expo, `CLAUDE.md`, Tema Neutro, Logo SVG, Supabase Client, 7 tabelas + RLS + gatilhos, `database.ts` | — |
| 01 | [2026-12-16-01-tela-entrar.md](./2026-12-16-01-tela-entrar.md) | Tela 1 · Entrar (link mágico, `shouldCreateUser: false`, guarda de sessão) | 00 |
| 02 | [2026-12-16-02-tela-busca.md](./2026-12-16-02-tela-busca.md) | Tela 2 · Busca + barra de abas + Edge Function `tmdb` (`search`) + *Vistos por último* | 00, 01 |
| 03 | [2026-12-16-03-tela-titulo.md](./2026-12-16-03-tela-titulo.md) | Tela 3 · Página do título + `tmdb` (`title`) + `ratings` + `translate` + 5 notas + temporadas + resenhas | 00, 02 |
| 04 | [2026-12-16-04-tela-pessoa.md](./2026-12-16-04-tela-pessoa.md) | Tela 4 · Página de ator/atriz + `tmdb` (`person`) + bio traduzível + filmografia | 00, 02, 03 |
| 05 | [2026-12-16-05-tela-dar-nota.md](./2026-12-16-05-tela-dar-nota.md) | Tela 5 · Dar nota (10 estrelas, comentário, data, temporada) + botões *Assistido* / *Incluir na lista* na Tela 3 | 00, 03 |
| 06 | [2026-12-16-06-tela-minhas-listas.md](./2026-12-16-06-tela-minhas-listas.md) | Tela 6 · Minhas listas (*Assistidos* + *Quero assistir*) + badges de estado na Busca (`B3`) e Filmografia | 00, 02, 04, 05 |
| 07 | [2026-12-16-07-tela-ajustes.md](./2026-12-16-07-tela-ajustes.md) | Tela 7 · Ajustes + 3 temas (*Romance*, *Suspense*, *Dica Streaming*) + fontes + teste de contraste + créditos | 00, 01, 03 |

---

## Matriz de Cobertura do PRD

| Requisito | Descrição resumida | Plano |
| --- | --- | --- |
| **E1** | Campo de e-mail e botão *Receber link de acesso*, sem senha | 01 |
| **E2** | Só e-mail permitido entra; outros veem mensagem neutra de envio | 01 |
| **E3** | Sessão salva no aparelho até tocar em *Sair* | 01 |
| **B1** | Campo único, filtros *Tudo, Filmes, Séries, Pessoas*, busca >= 2 letras | 02 |
| **B2** | Resultado com pôster/foto, nome, tipo, ano; pessoa com profissão e 2 títulos | 02 |
| **B3** | Estado do usuário nos resultados (*Assistido · sua nota N* / *Na lista Quero assistir*) | 06 |
| **B4** | Campo vazio mostra *Vistos por último* (até 20, mais recente primeiro) | 02, 03 |
| **B5** | Estados de carregando, nada encontrado e erro de conexão | 02 |
| **T1** | Fundo/pôster, título, ano, duração/temporadas, direção/criação, gêneros | 03 |
| **T2** | Faixa com 5 notas (IMDb + votos, RT, Metacritic, TMDB, Sua nota) com `–` se ausente | 03 |
| **T3** | Botões *Assistido*, *Incluir na lista*, *Dar nota*, data e *Desmarcar* com confirmação | 05 |
| **T4** | Sinopse `pt-BR` com fallback em inglês + botão *Traduzir* | 03 |
| **T5** | Elenco principal com foto, nome, personagem e link para `/pessoa/[id]` | 03, 04 |
| **T6** | Em séries, lista de temporadas com ano, episódios, sua nota e toque para avaliar | 03, 05 |
| **T7** | Até 3 resenhas mais recentes do TMDB com autor, nota e botão *Traduzir* | 03 |
| **P1** | Foto, profissão, nascimento e biografia `pt-BR` com *Traduzir* se em inglês | 04 |
| **P2** | Seção *Conhecido por* com os 3 títulos mais conhecidos | 04 |
| **P3** | Filmografia do mais novo ao mais antigo, ano, personagem e sua nota | 04, 06 |
| **N1** | 10 estrelas numa linha só, nota inteira de 1 a 10 | 05 |
| **N2** | Campo de comentário grande, opcional (<= 5.000 caracteres) | 05 |
| **N3** | Data em que assistiu, hoje por padrão e editável | 05 |
| **N4** | Em séries, seletor *Série inteira* ou *Temporada 1, 2, 3...* | 05 |
| **N5** | *Salvar* desligado até escolher nota; *Cancelar* fecha sem salvar | 05 |
| **L1** | Duas abas: *Assistidos* e *Quero assistir* | 06 |
| **L2** | *Assistidos* ordenado por data desc, resumo (quantidade e média), suporte a `T2 · nota 8` | 06 |
| **L3** | *Quero assistir* ordenado por `added_at` desc, com opção de remover | 06 |
| **L4** | Cada item leva à página do título | 06 |
| **A1** | Troca imediata entre os 4 temas e persistência na conta (`profiles.theme`) | 07 |
| **A2** | Chave para mostrar/esconder botão *Traduzir* nas resenhas (`show_translate`) | 07 |
| **A3** | Seção *Conta* com e-mail e botão *Sair* | 07 |
| **A4** | *Fontes dos dados* com logo TMDB, aviso obrigatório TMDB e crédito OMDb | 07 |
| **A5** | Botão *Importar notas do IMDb (CSV)* oculto no MVP | 07 |

---

## Grafo de Dependências

```text
00-fundacao
 ├── 01-tela-entrar
 │    └── 02-tela-busca
 │         ├── 03-tela-titulo
 │         │    ├── 04-tela-pessoa
 │         │    └── 05-tela-dar-nota
 │         │         └── 06-tela-minhas-listas
 │         └── 07-tela-ajustes (depende também de 01 e 03)
```
