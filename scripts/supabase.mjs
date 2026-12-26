// Supabase CLI preso a este projeto: usa só o token de `.env.supabase` e nunca
// o login global do computador. Uso: npm run supabase -- <comando>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

export const REF = 'swqugucafoxarhrmtnpi';
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ARQUIVO = path.join(RAIZ, '.env.supabase');
const PROIBIDOS = ['login', 'logout', 'link', 'unlink'];

/** Confere os argumentos e devolve o ambiente do CLI; lança erro se algo for de fora. */
export function preparar(args, conteudoArquivo, ambiente) {
  const proibido = args.find((a) => PROIBIDOS.includes(a));
  if (proibido) {
    throw new Error(`"${proibido}" não é permitido aqui: mudaria a conta ou o vínculo.`);
  }
  for (const arg of args) {
    const valor = arg.replace(/^--[^=]+=/, '');
    if (/^postgres(ql)?:/.test(valor) || (/^[a-z]{20}$/.test(valor) && valor !== REF)) {
      throw new Error(`O comando aponta para outro projeto. Aqui só vale ${REF}.`);
    }
  }
  const token = parseEnv(conteudoArquivo).SUPABASE_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new Error('Falta SUPABASE_ACCESS_TOKEN no arquivo .env.supabase.');
  }
  const { SUPABASE_DB_PASSWORD: _senhaDeFora, ...resto } = ambiente;
  return { ...resto, SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_ID: REF };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const conteudo = fs.existsSync(ARQUIVO) ? fs.readFileSync(ARQUIVO, 'utf8') : '';
    const env = preparar(args, conteudo, process.env);
    const r = spawnSync('supabase', args, { cwd: RAIZ, env, stdio: 'inherit' });
    if (r.error) throw r.error;
    process.exitCode = r.status ?? 1;
  } catch (erro) {
    console.error(erro.message);
    process.exitCode = 1;
  }
}
