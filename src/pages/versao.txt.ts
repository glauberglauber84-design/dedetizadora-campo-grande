import { execSync } from 'node:child_process';

// Gera /versao.txt com o commit que foi publicado. scripts/conferir-site.mjs compara
// com o GitHub para provar que o site no ar é mesmo a última versão.
// Na Cloudflare, WORKERS_CI_COMMIT_SHA pode vir com o nome do branch (build manual),
// então só é aceito se for um código de commit de verdade.
const parece = (valor?: string) => (valor && /^[0-9a-f]{40}$/.test(valor) ? valor : undefined);

function commitAtual() {
  try {
    return parece(process.env.WORKERS_CI_COMMIT_SHA) ?? execSync('git rev-parse HEAD').toString().trim();
  } catch {
    return 'desconhecida';
  }
}

export function GET() {
  return new Response(commitAtual());
}
