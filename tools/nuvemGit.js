/**
 * Lê e grava um arquivo no repositório privado (o mesmo da caixa postal) por git + SSH, para o servidor local.
 * Usa um clone próprio, sem pasta de trabalho, em data/nuvem.git: não disputa com o timer da caixa em data/caixa.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

function git(args, { entrada = '', env = {} } = {}) {
  return new Promise((ok, falha) => {
    const p = spawn('git', args, {
      env: { ...process.env, LC_ALL: 'C', GIT_TERMINAL_PROMPT: '0', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes -o ConnectTimeout=10', ...env }, timeout: 30000,
    });
    let saida = '';
    let erro = '';
    p.stdout.setEncoding('utf8').on('data', (x) => { saida += x; });
    p.stderr.setEncoding('utf8').on('data', (x) => { erro += x; });
    p.on('error', falha);
    p.on('close', (codigo) => (codigo === 0 ? ok(saida) : falha(new Error(erro.trim().split('\n').at(-1) || 'o git parou'))));
    p.stdin.on('error', () => {});
    p.stdin.end(entrada);
  });
}

/** Repositório público deixaria o estudo visível: o GitHub responde 200 sem login só nesse caso. */
async function recusarPublico(repo) {
  const m = repo.match(/github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/);
  if (!m) return;
  const r = await fetch(`https://api.github.com/repos/${m[1]}`, { signal: AbortSignal.timeout(10000) });
  if (r.ok) throw new Error('o repositório de dados está público; deixe-o privado no GitHub');
}

export function nuvemGit({ dados, repo = null, arquivo }) {
  const dir = path.join(dados, 'nuvem.git');
  const g = (...a) => git(['-C', dir, ...a]);
  let pronto = null;
  let fila = Promise.resolve();
  const emFila = (fn) => { const r = fila.then(fn); fila = r.catch(() => {}); return r; };

  async function preparar() {
    const origem = repo || (await git(['-C', path.join(dados, 'caixa'), 'remote', 'get-url', 'origin']).catch(() => {
      throw new Error('este computador ainda não está ligado ao repositório privado');
    })).trim();
    await recusarPublico(origem);
    try { await fs.access(path.join(dir, 'HEAD')); } catch { await git(['init', '--quiet', '--bare', dir]); }
    return origem;
  }
  async function baixar() {
    pronto ||= preparar().catch((err) => { pronto = null; throw err; });
    const origem = await pronto;
    // Uma conexão só: cada uma custa segundos. Repositório ainda sem commits não tem `main`.
    try { await g('fetch', '--quiet', '--depth', '1', origem, '+refs/heads/main:refs/heads/remoto'); } catch (err) {
      if (/couldn't find remote ref/i.test(err.message)) return { origem, pai: null };
      throw err;
    }
    return { origem, pai: (await g('rev-parse', 'refs/heads/remoto')).trim() };
  }
  const shaDe = async (pai) => (pai ? (await g('ls-tree', pai, '--', arquivo)).split(/\s+/)[2] || null : null);

  return {
    ler: () => emFila(async () => {
      const { pai } = await baixar();
      const sha = await shaDe(pai);
      return sha ? { existe: true, sha, texto: await g('cat-file', 'blob', sha) } : { existe: false };
    }),
    /** `false` se outro aparelho gravou depois do `sha` lido. */
    gravarSe: (texto, mensagem, sha) => emFila(async () => {
      const { origem, pai } = await baixar();
      if ((await shaDe(pai)) !== (sha || null)) return false;
      const indice = { GIT_INDEX_FILE: path.join(dir, 'indice-envio') };
      const comIndice = (args) => git(['-C', dir, ...args], { env: indice });
      const blob = (await git(['-C', dir, 'hash-object', '-w', '--stdin'], { entrada: texto })).trim();
      await comIndice(pai ? ['read-tree', pai] : ['read-tree', '--empty']);
      await comIndice(['update-index', '--add', '--cacheinfo', `100644,${blob},${arquivo}`]);
      const arvore = (await comIndice(['write-tree'])).trim();
      const commit = (await g('-c', 'user.name=Mandarim', '-c', 'user.email=app@localhost', 'commit-tree', arvore, ...(pai ? ['-p', pai] : []), '-m', mensagem)).trim();
      try { await g('push', '--quiet', origem, `${commit}:refs/heads/main`); } catch (err) {
        // Sem --force: se alguém gravou no meio, o GitHub recusa e o app relê e junta.
        if (/reject|failed to push|fetch first|non-fast/i.test(err.message)) return false;
        throw err;
      }
      return true;
    }),
  };
}
