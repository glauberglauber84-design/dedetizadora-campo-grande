import { execSync } from 'node:child_process';

// Gera /versao.txt com o commit que foi publicado. scripts/conferir-site.mjs compara
// com o GitHub para provar que o site no ar é mesmo a última versão.
export function GET() {
  const commit =
    process.env.WORKERS_CI_COMMIT_SHA ?? execSync('git rev-parse HEAD').toString().trim();
  return new Response(commit);
}
