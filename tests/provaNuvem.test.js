import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { installDom, byButton } from './helpers/dom-shim.js';
import { estadoVazio, responder, desfazer, reservar, devolver, LER } from '../src/core/prova.js';
import { sincronizar, clienteServidor, empacotar } from '../src/core/provaNuvem.js';

installDom();
const { renderProva } = await import('../src/ui/prova.js');
const { criarNuvem } = await import('../src/ui/provaNuvem.js');
const D = '2026-12-28';
const [a, b, c] = LER.map((p) => `ler:${p.hanzi}`);

function nuvemFalsa() {
  const n = { texto: null, v: 0, gravacoes: 0, antesDeGravar: null };
  n.cliente = {
    ler: async () => (n.texto ? { ok: true, existe: true, sha: String(n.v), texto: n.texto } : { ok: true, existe: false }),
    gravarSe: async (_, texto, m, sha) => {
      const f = n.antesDeGravar; n.antesDeGravar = null;
      if (f) await f();
      if ((sha || null) !== (n.texto ? String(n.v) : null)) return { ok: false, status: 409 };
      n.texto = texto; n.v += 1; n.gravacoes += 1;
      return { ok: true };
    },
  };
  return n;
}
function aparelho(n) {
  let base = null;
  const x = { estado: estadoVazio(), livre: true };
  x.sinc = () => sincronizar(n.cliente, { estado: x.estado, podeAplicar: () => x.livre, base: { ler: () => structuredClone(base), gravar: (e) => { base = structuredClone(e); } } });
  return x;
}

test('nuvem: estudo dos dois lados se junta e para de enviar quando está igual', async () => {
  const n = nuvemFalsa();
  const [pc, cel] = [aparelho(n), aparelho(n)];
  responder(pc.estado, a, true, D);
  reservar(pc.estado, '啤酒');
  responder(cel.estado, b, false, D);
  await pc.sinc();
  assert.deepEqual(await cel.sinc(), { ok: true, recebeu: true, enviou: true });
  await pc.sinc();
  for (const x of [pc, cel]) assert.deepEqual(Object.keys(x.estado.cartoes).sort(), [a, b].sort());
  assert.ok(cel.estado.reservadas['啤酒']);
  const antes = n.gravacoes;
  for (const x of [pc, cel, pc, cel]) assert.deepEqual(await x.sinc(), { ok: true, recebeu: false, enviou: false });
  assert.equal(n.gravacoes, antes);
});

test('nuvem: desfazer e tirar a reserva também viajam, em vez de voltar', async () => {
  const n = nuvemFalsa();
  const [pc, cel] = [aparelho(n), aparelho(n)];
  reservar(pc.estado, '啤酒');
  const volta = responder(pc.estado, a, false, D);
  await pc.sinc(); await cel.sinc();
  desfazer(pc.estado, volta);
  devolver(pc.estado, '啤酒');
  responder(cel.estado, c, true, D);
  await cel.sinc(); await pc.sinc(); await cel.sinc();
  for (const x of [pc, cel]) {
    assert.deepEqual(Object.keys(x.estado.cartoes), [c]);
    assert.deepEqual(x.estado.reservadas, {});
  }
});

test('nuvem: mesma palavra nos dois aparelhos fica igual nos dois, e conflito no envio relê', async () => {
  const n = nuvemFalsa();
  const [pc, cel] = [aparelho(n), aparelho(n)];
  await pc.sinc(); await cel.sinc();
  responder(pc.estado, a, true, '2026-12-27');
  responder(cel.estado, a, false, D);
  responder(pc.estado, b, true, D);
  responder(cel.estado, b, false, D);
  n.antesDeGravar = () => cel.sinc();
  assert.equal((await pc.sinc()).ok, true);
  await cel.sinc();
  assert.equal(pc.estado.cartoes[a].erros, 1, 'vale o estudo mais recente');
  assert.deepEqual(pc.estado.cartoes, cel.estado.cartoes);
  assert.equal((await pc.sinc()).enviou, false);
});

test('nuvem: no meio do exercício envia sem mexer na tela; o do outro entra depois', async () => {
  const n = nuvemFalsa();
  const [pc, cel] = [aparelho(n), aparelho(n)];
  await pc.sinc(); await cel.sinc();
  responder(pc.estado, a, true, D);
  await pc.sinc();
  cel.livre = false;
  const volta = responder(cel.estado, b, true, D);
  assert.deepEqual(await cel.sinc(), { ok: true, recebeu: false, enviou: true });
  assert.deepEqual(Object.keys(cel.estado.cartoes), [b]);
  await pc.sinc();
  assert.equal(Object.keys(pc.estado.cartoes).length, 2);
  desfazer(cel.estado, volta);
  cel.livre = true;
  await cel.sinc(); await pc.sinc();
  for (const x of [pc, cel]) assert.deepEqual(Object.keys(x.estado.cartoes), [a]);
});

test('nuvem: arquivo ilegível ou de versão mais nova não apaga nada nem é sobrescrito', async () => {
  const n = nuvemFalsa();
  const cel = aparelho(n);
  responder(cel.estado, a, true, D);
  const antes = structuredClone(cel.estado);
  const nova = estadoVazio();
  nova.cartoes['ler:龘'] = { ultimo: D, vence: D };
  for (const t of ['xx', '{}', await empacotar(nova)]) {
    n.texto = t;
    const r = await cel.sinc();
    assert.equal(r.ok, false);
    assert.equal(n.texto, t);
    assert.deepEqual(cel.estado, antes);
  }
});

test('nuvem: pelo servidor e git de verdade, ligar na tela, com outro arquivo do repositório intacto', async () => {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mq-nuvem-'));
  const repo = path.join(dir, 'remoto.git');
  const git = (...x) => execFileSync('git', x, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '--bare', '-b', 'main', repo);
  const w = path.join(dir, 'w');
  git('clone', '-q', repo, w);
  await fs.writeFile(path.join(w, 'README.md'), 'oi');
  git('-C', w, 'add', '.');
  git('-C', w, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'x');
  git('-C', w, 'push', '-q', 'origin', 'HEAD:main');
  const proc = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { env: { ...process.env, PORT: '8949', HOST: '127.0.0.1', DATA_DIR: path.join(dir, 'data'), NUVEM_REPO: repo }, stdio: 'ignore' });
  const buscarReal = globalThis.fetch;
  try {
    const buscar = (u, o) => buscarReal(`http://127.0.0.1:8949${u}`, o);
    for (let i = 0; i < 60; i += 1) { try { await buscar('/api/prova'); break; } catch { await new Promise((ok) => { setTimeout(ok, 100); }); } }
    globalThis.fetch = buscar;
    const mapa = new Map();
    const root = document.createElement('main');
    const ctx = { estado: estadoVazio(), sessao: null, tracos: {}, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
    let gravou = 0;
    ctx.nuvem = criarNuvem({ ctx, gravar: () => { gravou += 1; }, servidor: true, espera: () => 0, local: { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) } });
    responder(ctx.estado, a, true, D);
    ctx.render();
    assert.ok(root.find(byButton('Ligar pela internet')));
    assert.equal(await ctx.nuvem.agora(), null, 'desligada não envia nada');
    await ctx.nuvem.ligar();
    assert.match(root.textContent, /☁ Sincronizado/);
    assert.deepEqual(git('-C', repo, 'ls-tree', '--name-only', 'main').trim().split('\n'), ['README.md', 'ler-escrever.json']);
    // Outro aparelho, pela mesma ponte.
    let base = null;
    const outro = estadoVazio();
    responder(outro, b, true, D);
    const r = await sincronizar(clienteServidor(), { estado: outro, base: { ler: () => base, gravar: (e) => { base = e; } } });
    assert.deepEqual(r, { ok: true, recebeu: true, enviou: true });
    await ctx.nuvem.agora();
    assert.equal(gravou, 1);
    assert.equal(Object.keys(ctx.estado.cartoes).length, 2);
    const velho = await buscar('/api/nuvem', { method: 'PUT', body: JSON.stringify({ texto: 'x', sha: 'antigo' }) });
    assert.equal(velho.status, 409);
    assert.equal((await buscar('/api/nuvem', { method: 'PUT', body: '{}' })).status, 400);
  } finally {
    globalThis.fetch = buscarReal;
    proc.kill('SIGKILL');
    await fs.rm(dir, { recursive: true, force: true });
  }
});
