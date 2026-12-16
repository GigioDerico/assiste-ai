# Assiste Aí: PRD do MVP

Dec 16, 2026 · @Giorgio Derico

O MVP é um app web pessoal que substitui o seu uso do IMDb: buscar filmes, séries e pessoas, ver as notas de fora e registrar o que você assistiu e o que quer assistir. A parte técnica está na aba TRD.

## Objetivo e usuário

O objetivo é você abrir o Assiste Aí, e não o IMDb, sempre que for procurar um título ou registrar o que assistiu.

- **Usuário:** só você. Uso pessoal e não comercial, o que mantém o TMDB e a OMDb no plano grátis.
- **Onde:** no navegador primeiro, no celular e no computador. O mesmo código vira app de iPhone e Android depois.
- **Idioma:** português do Brasil em tudo, com o inglês só onde a fonte não tem tradução.

## Escopo

O MVP tem 7 telas e nada social.

| Entra no MVP | Fica fora |
| --- | --- |
| Login por link no e-mail, só para o seu e-mail | Cadastro aberto, outros usuários |
| Busca única de filmes, séries e pessoas | Amigos, feed, indicações, grupos |
| Página do título com notas do IMDb, Rotten Tomatoes, Metacritic, TMDB e a sua | Listas criadas pelo usuário |
| Página de ator ou atriz com filmografia | Recomendações por IA |
| Assistido, Dar nota e comentário, com nota por temporada em séries | Progresso por episódio |
| Lista Quero assistir, criada para todo usuário | Planos, pagamentos e admin |
| Lista Vistos por último, com até 20 títulos | Histórico completo de navegação |
| Resenhas do TMDB com botão Traduzir | Textos de resenha do IMDb e críticas de jornal (nenhuma API traz) |
| 4 temas: Neutro, Romance, Suspense e terror, Dica Streaming | Importar notas do IMDb (sessão extra depois) |
| Créditos do TMDB e da OMDb em Ajustes | App nas lojas (sessão extra depois) |

## Telas e requisitos

As telas seguem o [protótipo do MVP](https://claude.ai/artifact/1724KiEDNJ32nRiK3A1Bpm). Uma barra embaixo leva a Buscar, Minhas listas e Ajustes. Cada requisito tem um código para as sessões do Claude Code citarem.

### 1. Entrar

- **E1:** campo de e-mail e botão Receber link de acesso. Sem senha.
- **E2:** só o seu e-mail entra. Outro e-mail vê a mesma mensagem de link enviado, sem dizer se a conta existe.
- **E3:** a sessão fica salva no aparelho até você tocar em Sair.

### 2. Busca (início)

- **B1:** um campo só, com filtros Tudo, Filmes, Séries e Pessoas. A busca começa a partir de 2 letras.
- **B2:** cada resultado mostra pôster ou foto, nome, tipo e ano. Pessoas mostram a profissão e 2 títulos conhecidos.
- **B3:** títulos que você já marcou mostram o seu estado: Assistido com a sua nota, ou Na lista Quero assistir.
- **B4:** com o campo vazio, a tela mostra Vistos por último: os títulos cuja página você abriu, do mais recente ao mais antigo, até 20.
- **B5:** estados de carregando, nada encontrado e erro de conexão.

### 3. Página do título

- **T1:** fundo e pôster, nome, ano, duração (filme) ou anos e número de temporadas (série), direção ou criação, e gêneros.
- **T2:** faixa de notas: IMDb com número de votos, Rotten Tomatoes, Metacritic, TMDB e a sua. Nota que a fonte não tem aparece como um traço.
- **T3:** botões Assistido e Incluir na lista. Assistido abre Dar nota. Depois de marcado, o botão vira Dar nota e aparece a data com a opção Desmarcar.
- **T4:** sinopse em português. Sem tradução no TMDB, mostra o inglês com o botão Traduzir.
- **T5:** elenco principal com foto, nome e personagem, levando à página da pessoa.
- **T6:** em séries, a lista de temporadas com ano, número de episódios e a sua nota em cada uma. Tocar numa temporada abre Dar nota daquela temporada.
- **T7:** resenhas do TMDB, as 3 mais recentes, com autor, nota do autor e o botão Traduzir.

### 4. Página de ator ou atriz

- **P1:** foto, profissão, data e lugar de nascimento e biografia em português, com Traduzir quando só houver inglês.
- **P2:** Conhecido por, com os 3 títulos mais conhecidos.
- **P3:** filmografia de filmes e séries do mais novo ao mais antigo, com ano, personagem e a sua nota quando houver.

### 5. Dar nota

- **N1:** painel com 10 estrelas numa linha só, nota inteira de 1 a 10.
- **N2:** campo de texto grande para o comentário, opcional.
- **N3:** data em que assistiu, hoje por padrão e editável.
- **N4:** em séries, um seletor no topo: Série inteira ou Temporada 1, 2, 3...
- **N5:** Salvar fica desligado até haver uma nota. Cancelar fecha sem salvar nada.

### 6. Minhas listas

- **L1:** duas abas: Assistidos e Quero assistir.
- **L2:** Assistidos mostra tudo que tem nota ou foi marcado, da data mais recente para a mais antiga, com um resumo no topo (quantidade e média das suas notas).
- **L3:** Quero assistir mostra os títulos na ordem em que entraram, do mais novo ao mais antigo, com a opção de tirar da lista.
- **L4:** cada item leva à página do título.

### 7. Ajustes

- **A1:** troca de tema entre os 4, valendo na hora e guardada na sua conta.
- **A2:** chave para mostrar ou esconder o botão Traduzir nas resenhas.
- **A3:** Conta com o seu e-mail e o botão Sair.
- **A4:** Fontes dos dados com o logo do TMDB, o aviso obrigatório dele e o crédito da OMDb.
- **A5:** o botão Importar notas do IMDb do protótipo fica escondido até a sessão extra.

## Regras

### Assistido e Dar nota

- Tocar em Assistido marca o título na hora e abre Dar nota. Se você cancelar, o título fica assistido sem nota.
- Um título tem um registro só: a última nota, o comentário e a data. Rever um filme atualiza esse registro.
- Desmarcar pede confirmação e apaga o registro, com nota e comentário.

### Quero assistir

- A lista já existe para todo usuário e não pode ser apagada nem renomeada.
- Incluir na lista é um toque e não abre nada. Tocar de novo tira da lista.
- Ao marcar um título como assistido, ou dar nota a qualquer temporada dele, o título sai de Quero assistir.

### Vistos por último

- Abrir a página de um filme ou série guarda o título no topo de Vistos por último. Páginas de pessoas não entram.
- Cada título aparece uma vez só; abrir de novo só leva ele para o topo.
- A lista guarda no máximo 20 títulos. Quando entra o 21º, o mais antigo sai.
- A lista é só sua e não muda nada em Assistidos nem em Quero assistir.

### Notas em séries

- A série inteira e cada temporada têm nota, comentário e data próprios e independentes.
- Uma série entra em Assistidos com a nota da série inteira ou, sem ela, com uma nota de temporada, mostrada como “T2 · nota 8”.
- A nota da série inteira não é a média das temporadas; quem decide é você.

### Tradução

- O botão Traduzir aparece em resenhas, sinopses e biografias que só existem em inglês.
- A primeira vez que um texto é traduzido, o resultado fica guardado. Da segunda vez em diante aparece na hora e sem custo.
- O texto traduzido traz a marca “Traduzido automaticamente” e um botão Ver original.
- Se a tradução falhar, o texto original fica na tela com uma mensagem curta, sem perder nada.

### Notas de fora

- As notas do IMDb, Rotten Tomatoes e Metacritic são guardadas por 7 dias. A do TMDB vem com os dados do título.
- Se a OMDb não responder, a página abre do mesmo jeito, com traços no lugar das notas.

## Critérios de aceite

O MVP está pronto quando cada item abaixo passa no navegador do celular e do computador.

- [ ] Só o seu e-mail recebe link e entra; a sessão continua depois de fechar a aba.
- [ ] Buscar “oppenheimer” traz o filme, e “cillian” traz a pessoa, em menos de 2 segundos.
- [ ] A página de Oppenheimer mostra as 5 notas; a de um título sem nota na OMDb abre com traços.
- [ ] Abrir o mesmo título duas vezes na semana gera uma consulta só à OMDb.
- [ ] Assistido abre Dar nota; a nota salva aparece na página, na busca e em Assistidos.
- [ ] Em Peaky Blinders dá para dar nota à série inteira e à temporada 2, e as duas aparecem separadas.
- [ ] Marcar um título da lista Quero assistir como assistido tira ele da lista.
- [ ] Traduzir uma resenha mostra o texto em português; traduzir de novo aparece na hora, sem nova chamada ao modelo.
- [ ] Os 4 temas mudam cores e fontes em todas as telas, e o tema escolhido volta depois de sair e entrar.
- [ ] Ajustes mostra o logo e o aviso do TMDB e o crédito da OMDb.
- [ ] Nenhuma chave de API aparece no código publicado no site.
- [ ] Abrir 21 títulos diferentes deixa 20 em Vistos por último, o mais recente primeiro; abrir um deles de novo leva ele ao topo sem repetir.

## Métricas

Por ser um app pessoal, as métricas são poucas e lidas no próprio Supabase.

- **Uso real:** 30 dias seguidos sem abrir o IMDb para buscar ou dar nota.
- **Registro:** pelo menos 20 títulos avaliados no primeiro mês.
- **Velocidade:** página do título em até 2 segundos na primeira visita e em até 1 segundo com o cache.
- **Custo:** consultas à OMDb bem abaixo de 1.000 por dia e gasto com tradução dentro do teto que você definir.

## Perguntas em aberto

- Qual o teto de gasto mensal com tradução?
