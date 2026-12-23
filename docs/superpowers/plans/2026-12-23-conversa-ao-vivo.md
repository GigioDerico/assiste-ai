# Conversa ao vivo em grupos (item 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Membros criam grupos, o Diretor aprova, e quem entra conversa ao vivo. Nada de mensagem fica guardado.

**Architecture:** O banco guarda só grupos e membros. Mensagens e "quem está na sala" passam por um canal privado do Supabase Realtime (`grupo:{id}`, Broadcast e Presence), liberado por política em `realtime.messages` para membros de grupo aprovado.

**Tech Stack:** Expo Router, Supabase (Postgres, Realtime Authorization), TanStack Query, Jest.

**Spec:** `docs/04-TRD-V2.md`, seção 3, com as decisões de 23/12/2026: opção A (só ao vivo), grupos, aprovação do Diretor só na criação, entrada livre.

## Global Constraints

- Regras do `CLAUDE.md`. A tela não fala com o Realtime direto: usa `src/dados/consultas/conversa.ts`.
- Saem do TRD: tabela de mensagens, histórico, editar, apagar, reportar, contador de novas, spoiler por episódio.
- Nome do grupo: 3 a 60 caracteres. Mensagem: 1 a 1.000.
- No máximo 10 mensagens por minuto, limitado no app (sem banco não há como impor no servidor).

## Decisões além do TRD

- Entrada: linha "Grupos" em Bastidores abre `/grupos`.
- Quem criou já entra como membro. Grupo pendente só aparece para quem criou e para o Diretor.
- Diretor aprova ou recusa em `/grupos`; recusar apaga o grupo. O Diretor também apaga grupo aprovado; quem criou apaga o próprio.
- Sair do grupo apaga só a associação.

## Review Focus

1. Quem não é membro, ou grupo pendente: o canal recusa.
2. Membro não consegue aprovar o próprio grupo por `update` direto.
3. Sair da tela encerra o canal; voltar não duplica mensagens.
4. Conexão caída: mostra "Reconectando"; o que passou nesse intervalo se perde.
5. Nome e foto da mensagem vêm do próprio remetente: um membro pode falsificá-los por fora do app. Aceito em app fechado por convite.

### Task 1: Regras

**Files:** `src/dominio/conversa.ts` e teste.

**Interfaces:** `validarNomeGrupo(nome): string | null` (motivo do erro); `podeEnviar(enviosMs: number[], agoraMs: number): boolean`; `lerMensagem(payload: unknown): MensagemSala | null` com `{ id, userId, nome, avatarUrl, texto, enviadaEm }`.

- [ ] Testes: nome curto/longo/só espaços; 11ª em 60 s recusada, liberada depois; payload sem campos ou texto longo → `null`. FAIL, implementar, PASS, commit.

### Task 2: Banco

**Files:** `supabase/migrations/20261223240000_grupos_conversa.sql`, `src/tipos/database.ts`.

- Tabelas `chat_groups(id, name, created_by, approved_at, approved_by, created_at)` e `chat_group_members(group_id, user_id, joined_at)`, `on delete cascade`.
- RLS: ler grupo aprovado, próprio ou sendo Diretor; criar só com `approved_at` nulo; sem `update` para o app; apagar o dono ou o Diretor. Membros: entrar e sair só por si, e só em grupo aprovado.
- Função `aprovar_grupo(p_id)` (SECURITY DEFINER, `is_director()`); gatilho que inclui o criador como membro; `grupos_visiveis()` com contagem de membros e nome do criador.
- Políticas `select` e `insert` em `realtime.messages` para `extension in ('broadcast','presence')` quando o tópico é `grupo:{id}` de grupo aprovado do qual a pessoa é membro. Sem `alter table` nessa tabela.

- [ ] Testes de RLS no banco local (itens 1 e 2 do Review Focus). Commit. Publicar (dry run antes).

### Task 3: Telas

**Files:** `src/dados/consultas/conversa.ts`, `app/grupos.tsx`, `app/grupo/[id].tsx`, `app/_layout.tsx`, `app/(abas)/ajustes.tsx` e testes.

- `useGrupos()`, `useAcoesGrupo()` (criar, entrar, sair, aprovar, apagar), `useSalaGrupo(id)` → `{ mensagens, presentes, conectado, enviar(texto) }`, canal com `private: true`, `broadcast: { self: true }` e `realtime.setAuth()`.
- `/grupos`: criar, lista (Entrar/Abrir), pendentes com Aprovar e Recusar para o Diretor.
- `/grupo/[id]`: `FlatList` invertida, campo, "N na sala agora", aviso "As mensagens não ficam guardadas".

- [ ] Testes: criar mostra "Aguardando aprovação"; só o Diretor vê Aprovar; receber broadcast lista a mensagem; envio além do limite mostra "Espere um pouco para mandar outra"; desmontar remove o canal. Todas as verificações. Commit.

## Depois

No painel do Supabase, em Realtime Settings, desligar "Allow public access" (ação sua).
