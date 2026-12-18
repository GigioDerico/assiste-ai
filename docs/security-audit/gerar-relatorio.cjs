// Node.js + PDFKit. Instale pdfkit em um prefixo isolado e aponte NODE_PATH
// para o node_modules desse prefixo. Execute node gerar-relatorio.cjs.
const PDF = require('pdfkit');
const fs = require('node:fs');
const path = require('node:path');
const base = 'supabase/migrations/20261216211658_mvp_schema.sql';
const roles = 'supabase/migrations/20261217140000_roles_and_invites.sql';
const reports = 'supabase/migrations/20261217170000_avaliacoes_comunidade_e_bug_reports.sql';
const cab = 'supabase/functions/cabine/index.ts';
const categories = ['Isolamento', 'Permissões', 'IDOR', 'Chaves', 'Inputs / URLs'];
const colors = { crítica:'#B91C1C', alta:'#EA580C', média:'#D97706', baixa:'#2563EB', informativa:'#596778' };
// Cada registro tem categoria principal única para evitar dupla contagem.
const findings = [
 ['alta',1,'Exigir convite e posse do e-mail no cadastro','supabase/config.jsonc:206, 256, 261; '+roles+':99–120','"enable_signup": true  /  "enable_confirmations": false','A interface promete acesso por convite (app/entrar.tsx:343). Na configuração versionada, Auth aceita cadastro por e-mail. O gatilho aceita quem não tem convite e associa convites pendentes apenas pelo endereço.','Entrada no beta e apropriação de identidade convidada, inclusive de diretor. Sem diretor prévio, o gatilho promove o novo cadastro. Depende da configuração aplicada.','Desabilitar cadastro público, provisionar o primeiro diretor por canal administrativo e consumir convites somente após validar o token.','Cadastro público sem convite é recusado pelo Auth.','Conhecer o endereço não permite consumir convite nem receber o papel; convite válido continua funcionando.'],
 ['média',0,'Evitar enumeração pública de contas e convites',cab+':168, 181–198, 442–444','hasAccount,  /  hasPendingInvite,','A consulta pública por endereço usa o cliente administrativo e distingue contas cadastradas de convites vigentes. A busca de contas cobre a primeira página de até mil usuários.','Terceiros podem identificar participação no beta antes de comprovar posse do endereço.','Responder uniformemente e resolver elegibilidade internamente ao enviar o e-mail.','Respostas públicas para conta, convite e endereço desconhecido são indistinguíveis.','Um destinatário elegível continua recebendo o link.'],
 ['média',2,'Encerrar leitura privada ao invalidar convite',cab+':216–237, 251–259, 446–448','email: row?.email ?? null,  /  note: row.note,','Quem conserva um token antigo continua recebendo dados do convite aceito, cancelado ou expirado. A resposta marca o token como inválido e ainda inclui dados pessoais.','Exposição posterior de endereço, nome, papel e recado a portadores antigos do link.','Responder com um resultado mínimo uniforme antes de consultar remetente ou serializar o convite inválido.','Token inválido, usado, cancelado ou vencido não retorna metadados pessoais.','Convite vigente continua exibindo os campos pretendidos.'],
 ['média',4,'Fixar a origem do link enviado por e-mail',cab+':83, 135–140, 509–518, 556–565','montarLinkConvite(body.originUrl, inserido.token)','Um diretor pode escolher qualquer origem HTTP(S) para o botão oficial. O escape do atributo preserva o host escolhido. O envio de e-mail exige Resend configurado.','O destinatário pode entregar o token e a senha que pretende criar a um site de terceiros. É desvio de destino; execução de script não foi demonstrada.','Construir o link a partir de origem HTTPS confiável definida no servidor.','Origem arbitrária no corpo não muda o host do link criado ou reenviado.','Inicialização ou envio rejeita APP_URL inválida.'],
 ['baixa',1,'Reservar o estado inicial de reportes ao servidor',reports+':63–67, 78–82, 91–97','with check (user_id = (select auth.uid()));','O INSERT verifica o dono e aceita os estados da enumeração, inclusive resolvido. A mudança de estado pela interface administrativa aparece em app/cabine.tsx:1007–1022. Requer INSERT nas colunas de triagem.','O autor pode fazer o próprio reporte nascer resolvido e fora da fila de novos.','Permitir ao autor apenas status novo e resolved_at nulo na criação.','Criação como resolvido ou com data de resolução é recusada.','Diretor consegue triar um reporte existente.'],
 ['baixa',2,'Comparar literalmente o e-mail do convite',cab+':21, 184–190, 485–489',".ilike('email', email)",'A validação de endereço admite caracteres de padrão do ILIKE. O filtro pode selecionar outro endereço na consulta pública ou cancelar mais de um convite durante a criação por um diretor.','Falsos positivos de elegibilidade e cancelamento de convites de terceiros com endereços semelhantes.','Armazenar o endereço normalizado e comparar por igualdade nos dois fluxos.','Endereços distintos contendo sublinhado são tratados literalmente.','Criar um convite só substitui convites anteriores do mesmo endereço.'],
 ['baixa',1,'Preservar o último diretor sob concorrência',cab+':595–610',".neq('id', userId);  /  .update({ role: novoPapel })",'A contagem de outros diretores e a alteração são operações independentes. Com dois diretores, rebaixamentos simultâneos podem passar pela mesma verificação.','A comunidade pode ficar sem administração. O bootstrap pode promover um cadastro posterior.','Serializar mudanças de papel e remoções em transação com bloqueio comum.','Duas alterações concorrentes preservam pelo menos um diretor.','A proteção também vale para exclusão concorrente de diretores.']
];
const doc = new PDF({size:'A4',margin:55,autoFirstPage:false,info:{Title:'Relatório de Auditoria de Segurança — Assiste Aí'}});
doc.pipe(fs.createWriteStream(path.join(__dirname,'relatorio-auditoria-seguranca.pdf')));
const ink='#172E3B', muted='#49616D', green='#059669';
let pageNo=0;
function page(title) {
 doc.addPage(); pageNo++;
 doc.fillColor(muted).font('Helvetica').fontSize(9).text('ASSISTE AÍ   /   RELATÓRIO DE AUDITORIA DE SEGURANÇA',55,33);
 doc.page.margins.bottom=0; doc.text('17 DEZ 2026     /     '+pageNo,55,796,{width:485,align:'right',lineBreak:false}); doc.page.margins.bottom=55;
 doc.fillColor(ink).font('Helvetica-Bold').fontSize(23).text(title,55,78,{width:480});
 doc.moveDown(.65);
}
function para(s,size=11,color=ink) {doc.font('Helvetica').fontSize(size).fillColor(color).text(s,{width:480,lineGap:3});doc.moveDown(.65);}
function section(s) {doc.font('Helvetica-Bold').fontSize(14).fillColor(green).text(s);doc.moveDown(.4);}
page('Relatório de Auditoria de Segurança — Assiste Aí');
section('17 de dezembro de 2026   /   revisão b08db84');
para('Escopo • Aplicativo Expo Router em TypeScript, React Native para mobile e web, quatro Edge Functions Deno, oito migrações PostgreSQL, Supabase Auth, Storage, templates e configurações versionadas. O acesso aos dados usa o query builder de supabase-js e RPCs SQL. vercel.json:4–11 configura exportação web, roteamento SPA e cache de assets estáticos. O repositório não contém Dockerfile, Compose, workflow de CI, chart Helm ou Terraform versionado.');
section('Como as cinco categorias foram avaliadas');
para('1. Isolamento por dono via auth.uid(), políticas RLS e prefixos de Storage. Catálogo e avaliações comunitárias têm leitura compartilhada intencional.\n2. Gates de diretor comparados com a origem do papel, a função Cabine e as permissões de escrita SQL.\n3. Inspeção das ações dos quatro handlers, da autorização por token de convite e das operações por ID expostas por PostgREST.\n4. Busca estática por formatos de segredo, atribuições literais e defaults no código, histórico local e exportação Expo web.\n5. Busca de sinks DOM, execução dinâmica, URLs e interpolação nas mensagens de e-mail.');
para('Auditoria estática. Os privilégios efetivos das tabelas, recursos publicados e opções do Auth na instância hospedada dependem do deploy. A exportação web foi produzida com o ambiente local. Protótipos não versionados e dependências de terceiros ficam fora da revisão de código.');
page('Resumo executivo');
para('A PR #1 corrigiu a autopromoção pelo perfil no código. Dos oito achados da revisão fbefd84, sete seguem abertos. A prioridade passa a ser fechar o cadastro público e vincular a concessão de acesso à posse do convite.');
const counts = Object.keys(colors).map(k=>findings.filter(f=>f[0]===k).length);
let angle=-90;
counts.forEach((n,i)=>{if(!n)return; const end=angle+360*n/findings.length;doc.arc(152,304,72,angle*Math.PI/180,end*Math.PI/180).lineTo(152,304).closePath().fill(Object.values(colors)[i]);angle=end;});
doc.circle(152,304,45).fill('white');doc.font('Helvetica-Bold').fontSize(28).fillColor(ink).text(String(findings.length),112,290,{width:80,align:'center'});
Object.keys(colors).forEach((k,i)=>{doc.circle(277,254+i*24,5).fill(colors[k]);doc.font('Helvetica').fontSize(12).fillColor(ink).text(k+'    '+counts[i],293,248+i*24);});
doc.text('Achados por categoria principal',55,418);categories.forEach((c,i)=>{let n=findings.filter(f=>f[1]===i).length;let y=468+i*40;doc.text(c,55,y);doc.rect(180,y,270,14).fill('#E9EFF1');if(n)doc.rect(180,y,n*58,14).fill('#28627A');doc.fillColor(ink).text(String(n),467,y);});
page('Pontos fortes e cobertura');
section('Autorização e objetos por handler');
para('cabine/index.ts • 442–455: check_invite_email, get_invite e accept_invite têm acesso público no handler. Aceitar exige token, estado e validade (271–291). As sete ações overview, create_invite, resend_invite, cancel_invite, change_role, revoke_user e clear_translations_cache passam por exigirDiretor (457–646). A revogação bloqueia o próprio ID (624–626). O botão de alterar o próprio papel fica oculto (app/cabine.tsx:475), mas o servidor permite auto-rebaixamento se houver outro diretor.');
para('tmdb/index.ts • 1888–1954: search, title, trending, feed_page, discover e person exigem usuário. IDs referem-se a catálogo compartilhado. A agregação de notas lê tipo, título e nota (1073–1076). ratings/index.ts:401–416 autentica a consulta por IMDb ID; translate/index.ts:344–359 autentica o texto e 279–288 deriva a chave de cache do conteúdo.');
para('app/cabine.tsx:59,66,164; app/(abas)/perfil.tsx:213; app/(abas)/ajustes.tsx:213,472; src/componentes/ShellWeb.tsx:331. Os gates usam ehDiretor do perfil (consultas/perfil.ts:105). O servidor verifica a identidade com auth.getUser() em _shared/auth.ts:44 e consulta o papel pelo ID verificado em cabine/index.ts:147–155. A migração 20261217180000_proteger_papel_profiles.sql:10–16 revoga INSERT e UPDATE de tabela e concede escrita somente nas colunas editáveis, excluindo role. A aplicação dessa migração no banco hospedado não foi confirmada.');
section('RLS e Storage');
para('Migração mvp_schema:78–84,113–188 limita entradas, listas e histórico ao dono em SELECT, INSERT, UPDATE e DELETE. titles é catálogo compartilhado (191 em diante). roles_and_invites:61–84 exige diretor nos quatro verbos. profile_identity_and_avatar:28–56 confere pasta nas escritas. avaliacoes_comunidade_e_bug_reports:78–97,114–133 distingue autor e diretor nos reportes e anexos.');
para('selos_and_ranking:32–54 verifica dono e avaliação ao criar e dono ao excluir. ranking_selos e selos_do_titulo exigem sessão (146,183,189–193). avaliacoes_do_titulo filtra título e conteúdo comunitário e restringe execução (41–52).');
page('Credenciais e renderização');
section('Chaves expostas • zero confirmadas');
para('Histórico local completo em profundidade, com 62 commits na varredura original e inspeção do delta da PR #1. Busca nas diferenças por formatos de JWT, chaves privadas, GitHub, AWS, Supabase secret, OpenAI, Resend e defaults de shell. A busca por atribuições literais retornou arquivos de testes. Exemplos de fixtures em translate/index.test.ts:24 e ratings/index.test.ts:45.');
para('Exportação de produção Expo para web, 18 arquivos JavaScript examinados. Encontrado prefixo de chave publicável; nenhum formato de credencial privada pesquisado encontrado. .env.example:1–2 contém nomes públicos vazios. _shared/auth.ts:57–59 exige chave administrativa ao construir o cliente. cabine/index.ts:99–104 desabilita o envio sem chave Resend. O fallback é um remetente.');
para('A análise por padrões não autentica credenciais, não alcança referências Git indisponíveis e não certifica ausência de segredos opacos. Bundle mobile e configuração hospedada não foram inspecionados.');
section('XSS e destinos de links');
para('A aplicação não apresentou sink HTML dinâmico de primeira parte na busca por innerHTML, dangerouslySetInnerHTML, eval e new Function. O manifesto não declara sanitizador de HTML ou renderizador Markdown. cabine/index.ts:40–46,58–66 escapa caracteres de texto e atributo, inclusive o recado. Os templates de acesso e recuperação usam ConfirmationURL na linha 15.');
para('OndeAssistir.tsx:276 abre dados.link. tmdb/index.ts:828 recebe o destino do provedor de catálogo. Não foi identificado caminho de gravação desse campo por um usuário comum. No convite há controle comprovado da origem pelo chamador administrativo, registrado como validação de URL.');
section('Prioridades');
para('P1 • Fechar cadastro público e exigir convite válido antes de disponibilizar a instância.\nP2 • Reduzir dados das consultas públicas, invalidar a leitura de convites antigos e fixar o domínio oficial.\nP3 • Restringir a triagem inicial, corrigir a comparação de endereço e tornar atômica a proteção do último diretor.');
for(let i=0;i<findings.length;i+=3){
 page('Achados detalhados');
 const cols=[55,131,327];
 ['Severidade','Arquivo e linhas','Descrição'].forEach((v,j)=>doc.fillColor(ink).font('Helvetica-Bold').fontSize(11).text(v,cols[j],133,{width:[70,188,209][j]}));
 let y=163;
 for(const [sev,cat,title,ref,snip,why] of findings.slice(i,i+3)){
 doc.roundedRect(55,y,62,19,5).fill(colors[sev]);doc.fillColor('white').fontSize(10).font('Helvetica-Bold').text(sev.toUpperCase(),56,y+4,{width:60,align:'center'});
 doc.font('Helvetica').fillColor(muted).fontSize(9).text(categories[cat],55,y+25,{width:70});
 doc.text(ref.replaceAll('/','/\u200b').replaceAll('_','_\u200b').replaceAll('\u200b',''),131,y,{width:184,lineGap:3});
 doc.fillColor(ink).font('Helvetica-Bold').fontSize(11).text(title,327,y,{width:210});
 doc.moveDown(.35);doc.font('Helvetica').fontSize(10).text(why,{width:210,lineGap:2});
 doc.moveDown(.35);doc.fillColor(muted).fontSize(9).text(snip,{width:210});
 y=Math.max(y+100,doc.y)+14;doc.moveTo(55,y).lineTo(539,y).strokeColor('#DAE4E7').stroke();y+=14;
 }
}
findings.forEach(([sev,,title,ref,snip,why,impact,fix,test1,test2],i)=>{
 page('ISSUES PARA O GITHUB');
 para('--- ISSUE '+(i+1)+' ---',10,muted);
 para('# [Segurança] '+title,16);para('Labels sugeridas: security, '+sev);
 para('## Descrição\n'+why);para('## Evidência\n'+ref+'\n```\n'+snip+'\n```',10);
 para('## Impacto\n'+impact);para('## Sugestão de correção\n'+fix);
 para('## Critérios de aceite\n- [ ] '+test1+'\n- [ ] '+test2);
 para('--- FIM ISSUE '+(i+1)+' ---',10,muted);
});
doc.end();
