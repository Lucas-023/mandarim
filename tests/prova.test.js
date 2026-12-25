import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { installDom, byButton, byButtonLike } from './helpers/dom-shim.js';
import {
  LER, ESCREVER, RETA_FINAL, estadoVazio, metaNovas, adiantar, fila, proximo, responder, desfazer, resumo,
  calendario, errosDeHoje, escreviveis, corrigirDitado, firme,
} from '../src/core/prova.js';
import { TRACOS } from '../src/core/content/tracos.js';
import { carregar, gravador, CHAVE } from '../src/core/provaDados.js';
import { addDays } from '../src/core/xp.js';

installDom();
const { renderProva, tecla } = await import('../src/ui/prova.js');
const D = '2026-12-25';

function estudarDia(e, hoje, acerta = () => true) {
  for (const modo of ['ler', 'escrever']) {
    for (let i = 0, id; (id = proximo(e, modo, hoje)); i += 1) {
      assert.ok(i < 3000, 'a fila do dia precisa acabar');
      responder(e, id, acerta(), hoje);
    }
  }
}

test('listas: tudo para ler, só as oficiais para escrever, com traços de todas', () => {
  assert.equal(LER.length, 554);
  assert.equal(ESCREVER.length, 287);
  for (const p of ESCREVER) for (const c of p.hanzi) assert.ok(TRACOS[c]?.length, `sem traços: ${c}`);
});

test('as novas acabam até 7 de janeiro, mesmo perdendo dias', () => {
  const e = estadoVazio();
  assert.equal(metaNovas(e, 'ler', D).vagas, 40);
  assert.equal(metaNovas(e, 'escrever', D).vagas, 21);
  for (const d of [D, '2026-12-29', '2027-01-03', '2027-01-07']) estudarDia(e, d);
  assert.equal(resumo(e, 'ler').vistas, 554);
  assert.equal(resumo(e, 'escrever').vistas, 287);
});

test('estudando todo dia, tudo volta entre 8 e 10 de janeiro, sem empilhar num dia', () => {
  let r = 1;
  const acerta = () => { r = (r * 16807) % 2147483647; return r % 100 < 85; };
  const e = estadoVazio();
  for (let d = D; d <= '2027-01-07'; d = addDays(d, 1)) estudarDia(e, d, acerta);
  const por = RETA_FINAL.map((d) => Object.values(e.cartoes).filter((c) => c.vence === d).length);
  assert.equal(por.reduce((a, b) => a + b), 554 + 287);
  assert.ok(Math.max(...por) < 420, por.join('/'));
});

test('quem erra volta no mesmo dia e só fica firme em dias diferentes', () => {
  const e = estadoVazio();
  const id = proximo(e, 'escrever', D);
  responder(e, id, false, D);
  assert.notEqual(proximo(e, 'escrever', D), id);
  assert.deepEqual(fila(e, 'escrever', D).refazer, [id]);
  assert.equal(errosDeHoje(e, D).length, 1);
  responder(e, id, true, D);
  assert.equal(e.cartoes[id].vence, '2026-12-26');
  assert.equal(e.cartoes[id].seguidos, 0);
  responder(e, id, true, '2026-12-26');
  assert.equal(firme(e.cartoes[id]), false);
  responder(e, id, true, '2026-12-28');
  assert.equal(firme(e.cartoes[id]), true);
});

test('desfazer devolve o estado exato', () => {
  const e = estadoVazio();
  adiantar(e, 'ler', D);
  assert.equal(metaNovas(e, 'ler', D).vagas, 50);
  const antes = structuredClone(e);
  const id = proximo(e, 'ler', D);
  desfazer(e, responder(e, id, false, D));
  assert.deepEqual(e, antes);
});

test('ditado: extra errado entra na escrita sem inflar o total', () => {
  const e = estadoVazio();
  assert.equal(escreviveis(e).length, 0);
  for (const p of ESCREVER) responder(e, `escrever:${p.hanzi}`, true, D);
  const pode = escreviveis(e);
  assert.equal(pode.length, 384);
  corrigirDitado(e, [pode.find((p) => !p.oficial)], D);
  assert.equal(fila(e, 'escrever', D).refazer.length, 1);
  assert.equal(resumo(e, 'escrever').total, 287);
});

test('calendário começa hoje e termina em 7 de janeiro', () => {
  const c = calendario(estadoVazio(), D);
  assert.equal(c[0].ler.ate, D);
  assert.equal(c.at(-1).ler.ate, '2027-01-07');
  assert.equal(c.at(-1).escrever.ate, '2027-01-07');
});

test('tela: escrever sem ver a resposta, errar, praticar, desfazer', () => {
  const root = document.createElement('main');
  const ctx = { estado: estadoVazio(), sessao: null, tracos: TRACOS, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  ctx.render();
  assert.match(root.textContent, /Faltam 17 dias/);
  root.find(byButton('Começar')).click();
  const p = ESCREVER[0];
  assert.match(root.textContent, new RegExp(p.pinyin));
  assert.ok(!root.textContent.includes(p.hanzi), 'a frente não pode entregar o hanzi');
  root.find(byButtonLike('Já escrevi')).click();
  tecla(ctx, { key: '1', preventDefault() {} });
  assert.match(root.textContent, /Fixar antes de seguir/);
  tecla(ctx, { key: 'z', preventDefault() {} });
  assert.deepEqual(ctx.estado.cartoes, {});
  tecla(ctx, { key: 'Escape', preventDefault() {} });
  assert.match(root.textContent, /Ditado no papel/);
});

test('dados: vale a cópia mais nova; arquivo ilegível não é sobrescrito', async () => {
  const mapa = new Map();
  const local = { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) };
  mapa.set(CHAVE, JSON.stringify({ ...estadoVazio(), salvoEm: '2026-12-26', contador: 9 }));
  const resposta = (json, ok = true, status = 200) => async () => ({ ok, status, json });
  const velho = { ...estadoVazio(), salvoEm: '2026-12-25' };
  let r = await carregar({ local, buscar: resposta(async () => velho) });
  assert.deepEqual([r.estado.contador, r.servidor], [9, true]);
  r = await carregar({ local, buscar: resposta(async () => { throw new Error('x'); }) });
  assert.equal(r.servidor, false);
  assert.ok(r.aviso);
  r = await carregar({ local, buscar: resposta(null, false, 404) });
  assert.deepEqual([r.servidor, r.aviso], [false, null]);
  const avisos = [];
  await gravador({ servidor: true, local, avisar: (a) => avisos.push(a), buscar: resposta(null, false, 500) })(estadoVazio());
  assert.match(avisos.at(-1), /não foi gravado/);
});

test('servidor grava prova.json sem criar nem mexer em state.json', async () => {
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mq-prova-'));
  const proc = spawn(process.execPath, [path.join(ROOT, 'server.mjs')], { env: { ...process.env, PORT: '8947', HOST: '127.0.0.1', DATA_DIR: dir }, stdio: 'ignore' });
  try {
    const url = 'http://127.0.0.1:8947/api/prova';
    for (let i = 0; i < 60; i += 1) {
      try { await fetch(url); break; } catch { await new Promise((ok) => { setTimeout(ok, 100); }); }
    }
    assert.equal(await (await fetch(url)).json(), null);
    assert.equal((await fetch(url, { method: 'PUT', body: '{}' })).status, 400);
    const e = estadoVazio();
    for (let i = 0; i < 2; i += 1) assert.equal((await fetch(url, { method: 'PUT', body: JSON.stringify(e) })).status, 200);
    assert.deepEqual(await (await fetch(url)).json(), e);
    await assert.rejects(fs.access(path.join(dir, 'state.json')));
  } finally {
    proc.kill('SIGKILL');
    await fs.rm(dir, { recursive: true, force: true });
  }
});
