// Confere o site NO AR: (1) a versão publicada é o último commit e
// (2) todo artigo com data até hoje abre. Sai com erro se algo faltar.
// Uso: npm run conferir
import { execSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';

const SITE = 'https://dedetizacaocampograndems.com.br';
const TENTATIVAS = Number(process.env.TENTATIVAS ?? 30);
const INTERVALO_MS = 30_000;

const esperado = execSync('git rev-parse HEAD').toString().trim();
const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Campo_Grande' }).format(new Date());

const pasta = 'src/content/artigos';
const artigos = readdirSync(pasta)
  .filter((arquivo) => arquivo.endsWith('.md'))
  .filter((arquivo) => {
    const texto = readFileSync(`${pasta}/${arquivo}`, 'utf8');
    const data = texto.match(/^pubDate:\s*['"]?(\d{4}-\d{2}-\d{2})/m)?.[1];
    return data && data <= hoje && !/^draft:\s*true/m.test(texto);
  })
  .map((arquivo) => arquivo.replace(/\.md$/, ''));

const abrir = (caminho) =>
  fetch(`${SITE}${caminho}?conferencia=${Date.now()}`, { signal: AbortSignal.timeout(20_000) });

async function conferir() {
  const problemas = [];

  const resposta = await abrir('/versao.txt');
  const noAr = resposta.ok ? (await resposta.text()).trim() : `erro ${resposta.status}`;
  if (noAr !== esperado) {
    problemas.push(`Versão no ar (${noAr.slice(0, 7)}) é diferente do GitHub (${esperado.slice(0, 7)}).`);
  }

  for (const artigo of artigos) {
    const { status } = await abrir(`/conteudo/${artigo}/`);
    if (status !== 200) problemas.push(`Artigo fora do ar (${status}): ${artigo}`);
  }

  return problemas;
}

for (let tentativa = 1; ; tentativa++) {
  const problemas = await conferir().catch((erro) => [`Não consegui abrir o site: ${erro.message}`]);

  if (problemas.length === 0) {
    console.log(`SITE ATUALIZADO: versão ${esperado.slice(0, 7)} no ar, ${artigos.length} artigos abrindo.`);
    break;
  }

  if (tentativa >= TENTATIVAS) {
    console.error(`SITE DESATUALIZADO:\n- ${problemas.join('\n- ')}`);
    process.exitCode = 1;
    break;
  }

  console.log(`Tentativa ${tentativa}/${TENTATIVAS}: ainda não atualizou, aguardando...`);
  await new Promise((resolve) => setTimeout(resolve, INTERVALO_MS));
}
