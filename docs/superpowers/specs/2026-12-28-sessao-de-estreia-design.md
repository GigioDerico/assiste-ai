# Sessão de estreia (versão enxuta)

Aprovada em 2026-12-28. Parte do LEIAME do protótipo "Sessão de estreia", reduzida às principais funções do app.

## O que entra

- **/estreia, 2 passos:** nome e tema; gêneros favoritos (até 5). Grava a cada Continuar.
- **Apresentação que passa sozinha** na primeira vez na Bilheteria, em 6 partes: busca, botões da capa, ranking, Cineclube, Programação e importar do IMDb. Tem Pausar, Voltar, Avançar e Pular.
- **Bastidores:** seção "Apresentação do app", com Rever a apresentação.
- **Nome em branco** aparece como Cinéfilo, nunca com o começo do e-mail. A lista da Cabine continua mostrando o e-mail, para o Diretor saber quem é quem.

## Regra da guarda, nesta ordem

1. Sem sessão: /entrar. A tela /senha fica livre.
2. Perfil carregando ou com erro: não redireciona.
3. `onboarding_finished_at` vazio: /estreia.
4. `genres_prompted_at` vazio: /generos (só contas antigas que nunca responderam).
5. Resto: abre normal.

Concluir ou pular grava `onboarding_finished_at` e `genres_prompted_at` juntos. Quem fecha no meio volta para /estreia, com o que já salvou.

A apresentação abre com `onboarding_finished_at` preenchido e `app_tour_seen_at` vazio. Terminar ou pular grava `app_tour_seen_at`.

## Banco

Duas colunas em `profiles`, com permissão por coluna. Contas antigas são preenchidas na migração. Rodar a migração antes de publicar o código.

## Fora desta versão

Passos "O que você já viu?" e "IMDb", guia "Como usar", cartão "Continue sua sessão de estreia" e partes da Cabine.

## Abordagens

- LEIAME completo (4 passos, 17 partes, guia): descartado por tamanho.
- Versão enxuta: escolhida.
