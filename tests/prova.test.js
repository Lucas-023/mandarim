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
  calendario, ajustarAgenda, treinar, errosDeHoje, escreviveis, corrigirDitado, firme,
  marcarFacil, contarTreino, faceis, SOLTOS, explicar, palavrasCom, palavraDe,
  reservar, devolver, devolverLote, reservadas, maisErradas,
} from '../src/core/prova.js';
import { PECAS, LOGICA } from '../src/core/content/pecasPalavras.js';
import { TRACOS } from '../src/core/content/tracos.js';
import { liberadas } from '../src/core/provaFrases.js';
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

test('as novas acabam até 4 de janeiro, mesmo perdendo dias', () => {
  const e = estadoVazio();
  assert.equal(metaNovas(e, 'ler', D).vagas, 51);
  assert.equal(metaNovas(e, 'escrever', D).vagas, 27);
  for (const d of [D, '2026-12-29', '2027-01-02', '2027-01-04']) estudarDia(e, d);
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

test('toda palavra é cobrada em pelo menos 3 dias diferentes antes do dia 11', () => {
  let r = 7;
  const acerta = () => { r = (r * 16807) % 2147483647; return r % 100 < 85; };
  const e = estadoVazio();
  const dias = new Map();
  for (let d = D; d <= '2027-01-10'; d = addDays(d, 1)) {
    estudarDia(e, d, acerta);
    for (const [id, c] of Object.entries(e.cartoes)) if (c.ultimo === d) dias.set(id, (dias.get(id) || 0) + 1);
  }
  assert.ok(Math.min(...dias.values()) >= 3, `mínimo ${Math.min(...dias.values())}`);
});

test('agenda antiga é adiantada e o treino repete o que já foi visto', () => {
  const e = estadoVazio();
  const [a, b] = LER.map((p) => `ler:${p.hanzi}`);
  responder(e, a, true, D);
  Object.assign(e.cartoes[a], { nivel: 3, vence: '2026-12-29' });
  assert.equal(ajustarAgenda(e), true);
  assert.equal(e.cartoes[a].vence, '2026-12-28');
  assert.equal(ajustarAgenda(e), false);
  responder(e, b, false, '2026-12-26');
  assert.deepEqual(treinar(e, 'ler', '2026-12-26'), [b, a]);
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
  assert.equal(metaNovas(e, 'ler', D).vagas, 61);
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

test('calendário começa hoje e termina em 4 de janeiro', () => {
  const c = calendario(estadoVazio(), D);
  assert.equal(c[0].ler.ate, D);
  assert.equal(c.at(-1).ler.ate, '2027-01-04');
  assert.equal(c.at(-1).escrever.ate, '2027-01-04');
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
  // Treino livre: acertar não mexe na agenda; errar mexe, e desfazer volta.
  responder(ctx.estado, `escrever:${p.hanzi}`, true, D);
  tecla(ctx, { key: 'Escape', preventDefault() {} });
  root.find(byButton('Treinar de novo')).click();
  const antes = structuredClone(ctx.estado);
  tecla(ctx, { key: ' ', preventDefault() {} });
  tecla(ctx, { key: '2', preventDefault() {} });
  assert.deepEqual(ctx.estado, antes);
  assert.match(root.textContent, /passou por todas/);
  tecla(ctx, { key: 'z', preventDefault() {} });
  tecla(ctx, { key: ' ', preventDefault() {} });
  tecla(ctx, { key: '1', preventDefault() {} });
  assert.equal(ctx.estado.cartoes[`escrever:${p.hanzi}`].nivel, 0);
  tecla(ctx, { key: 'z', preventDefault() {} });
  assert.deepEqual(ctx.estado, antes);
  assert.deepEqual(ctx.sessao.treino, [`escrever:${p.hanzi}`]);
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
  assert.deepEqual([r.estado.contador, r.servidor, r.enviar], [9, true, true]);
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

test('muito fácil: fica fora de 3 a 5 treinos, sem mudar a revisão marcada; errar tira a marca', () => {
  const e = estadoVazio();
  const ids = LER.slice(0, 40).map((p) => `ler:${p.hanzi}`);
  for (const id of ids) responder(e, id, true, D);
  const vence = e.cartoes[ids[0]].vence;
  contarTreino(e);
  for (const id of ids) marcarFacil(e, id);
  assert.equal(e.cartoes[ids[0]].vence, vence);
  assert.deepEqual(faceis(e, 'ler'), { marcadas: 40, fora: 40 });
  const fora = new Map(ids.map((id) => [id, 0]));
  for (let i = 0; i < 6; i += 1) {
    const lista = treinar(e, 'ler', D);
    for (const id of ids) if (!lista.includes(id)) fora.set(id, fora.get(id) + 1);
    contarTreino(e);
  }
  assert.deepEqual([...new Set(fora.values())].sort(), [3, 4, 5]);
  marcarFacil(e, ids[0]);
  responder(e, ids[0], false, D);
  assert.ok(treinar(e, 'ler', D).includes(ids[0]));
});

test('tela: muito fácil no treino pula sem virar, desfaz, e some do treino seguinte', () => {
  const root = document.createElement('main');
  const ctx = { estado: estadoVazio(), sessao: null, tracos: {}, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  const k = (key) => tecla(ctx, { key, preventDefault() {} });
  const [a, b] = LER.map((p) => `ler:${p.hanzi}`);
  responder(ctx.estado, a, true, D);
  responder(ctx.estado, b, true, D);
  const antes = structuredClone(ctx.estado.cartoes);
  ctx.render();
  const abrir = () => root.find(byButton('Treinar de novo')).click();
  abrir();
  const id = ctx.sessao.atual;
  k('3');
  assert.ok(ctx.estado.cartoes[id].facil);
  assert.equal(ctx.estado.cartoes[id].vence, antes[id].vence);
  k('z');
  assert.deepEqual(ctx.estado.cartoes, antes);
  assert.equal(ctx.sessao.atual, id);
  k(' ');
  root.find(byButtonLike('Muito fácil')).click();
  k('Escape');
  assert.match(root.textContent, /1 muito fácil fica fora do próximo treino/);
  abrir();
  assert.deepEqual(ctx.sessao.treino, [a, b].filter((x) => x !== id));
  k('Escape');
  // Na revisão do dia ele só aparece depois de conferir.
  ctx.sessao = { tipo: 'cartoes', modo: 'ler', virado: false, praticar: null, voltas: [] };
  ctx.render();
  const nova = ctx.sessao.atual;
  k('3');
  assert.equal(ctx.estado.cartoes[nova], undefined);
  k(' ');
  k('3');
  assert.ok(ctx.estado.cartoes[nova].facil && ctx.estado.cartoes[nova].certos === 1);
});

test('partes das palavras: todo caractere preso tem sentido e o pinyin bate com as palavras', () => {
  const soltosNoCurso = new Set(LER.map((p) => p.hanzi));
  const porHanzi = new Map(PECAS.map((p) => [p.hanzi, p]));
  assert.equal(porHanzi.size, PECAS.length, 'caractere repetido');
  const limpo = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
  for (const p of LER) {
    for (const x of explicar(p.hanzi)?.partes || []) assert.ok(x.pt, `sem sentido: ${x.hanzi} em ${p.hanzi}`);
    for (const c of p.hanzi) {
      if (!/[\u4e00-\u9fff]/.test(c) || soltosNoCurso.has(c)) continue;
      assert.ok(porHanzi.has(c), `falta ${c} de ${p.hanzi}`);
      if (c !== '儿') assert.ok(porHanzi.get(c).pinyin.split(' / ').some((s) => limpo(p.pinyin).includes(limpo(s))), `${c} em ${p.hanzi}`);
    }
  }
  for (const hz of Object.keys(LOGICA)) assert.ok(soltosNoCurso.has(hz), hz);
  assert.deepEqual(explicar('代词').partes, [{ hanzi: '代', pt: 'substituir; no lugar de' }, { hanzi: '词', pt: 'palavra' }]);
  assert.equal(explicar('我'), null);
});

test('soltos: 10 por dia, começando pelos das palavras mais erradas, sem mexer em Ler', () => {
  const e = estadoVazio();
  for (let i = 0; i < 5; i += 1) responder(e, 'ler:代词', false, D);
  const ler = structuredClone(e.cartoes['ler:代词']);
  const f = fila(e, 'solto', D);
  assert.equal(f.novas.length, 10);
  assert.equal(f.novas[0], 'solto:代');
  assert.equal(palavraDe('solto:代').pinyin, 'dài');
  assert.equal(palavrasCom(e, '代')[0].hanzi, '代词');
  responder(e, 'solto:代', true, D);
  assert.equal(e.dias[D].solto, 1);
  assert.equal(fila(e, 'solto', D).novas.length, 9);
  assert.deepEqual(e.cartoes['ler:代词'], ler);
  assert.equal(fila(e, 'solto', '2027-01-06').novas.length, 0);
  assert.ok(SOLTOS.every((s) => palavrasCom(e, s.hanzi).length));
});

test('tela: dica mostra as partes sem a resposta; verso explica; solto mostra as palavras', () => {
  const root = document.createElement('main');
  const e = estadoVazio();
  const ctx = { estado: e, sessao: null, tracos: {}, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  const k = (key) => tecla(ctx, { key, preventDefault() {} });
  const abrir = (modo, id) => {
    responder(e, id, true, D);
    ctx.sessao = { tipo: 'cartoes', modo, virado: false, praticar: null, voltas: [], treino: [id] };
    ctx.render();
  };
  abrir('ler', 'ler:代词');
  assert.doesNotMatch(root.textContent, /substituir/);
  k('d');
  assert.match(root.textContent, /substituir/);
  assert.doesNotMatch(root.textContent, /pronome|fica no lugar de outra/);
  k(' ');
  assert.match(root.textContent, /pronome/);
  assert.match(root.textContent, /fica no lugar de outra/);
  abrir('solto', 'solto:代');
  assert.doesNotMatch(root.textContent, /代词|substituir/);
  k('3');
  assert.equal(ctx.sessao.treino.length, 1, 'soltos não têm muito fácil');
  k(' ');
  assert.match(root.textContent, /代词/);
  k('2');
  assert.match(root.textContent, /passou por todas/);
});

test('reservadas: somem de todas as filas, as importantes adiantam, e voltam com o progresso', () => {
  const e = estadoVazio();
  for (const p of LER) responder(e, `ler:${p.hanzi}`, true, D);
  for (let i = 0; i < 3; i += 1) responder(e, 'ler:啤酒', false, D);
  const cartao = structuredClone(e.cartoes['ler:啤酒']);
  const frases = liberadas(e).length;
  assert.equal(maisErradas(e)[0].palavra.hanzi, '啤酒');
  reservar(e, '啤酒');
  assert.ok(!fila(e, 'ler', D).refazer.includes('ler:啤酒'));
  assert.ok(!treinar(e, 'ler', D).includes('ler:啤酒'));
  assert.equal(maisErradas(e).length, 0);
  reservar(e, '现金');
  assert.ok(liberadas(e).length < frases);
  assert.ok(liberadas(e).every((f) => f.partes.every((x) => x.hz !== '现金')));
  devolver(e, '现金');
  assert.equal(resumo(e, 'ler').total, 553);
  devolver(e, '啤酒');
  assert.deepEqual(e.cartoes['ler:啤酒'], cartao);
  assert.equal(liberadas(e).length, frases);

  const n = estadoVazio();
  const primeiras = LER.slice(0, 100).map((p) => p.hanzi);
  for (const hz of primeiras) reservar(n, hz);
  assert.equal(fila(n, 'ler', D).novas[0], `ler:${LER[100].hanzi}`);
  assert.ok(metaNovas(n, 'ler', D).porDia < 51);
  estudarDia(n, '2027-01-04');
  assert.equal(metaNovas(n, 'ler', '2027-01-04').faltam, 0);
  assert.equal(devolverLote(n, '2027-01-05').length, 10);
  assert.equal(reservadas(n).length, 90);
  assert.deepEqual(fila(n, 'ler', '2027-01-05').novas, primeiras.slice(0, 10).map((hz) => `ler:${hz}`));
});

test('reservadas: o caractere solto só sai quando todas as palavras dele saíram', () => {
  const e = estadoVazio();
  const s = SOLTOS.find((x) => palavrasCom(e, x.hanzi).length === 2);
  const [a, b] = palavrasCom(e, s.hanzi);
  reservar(e, a.hanzi);
  assert.equal(resumo(e, 'solto').total >= SOLTOS.length - 1, true);
  responder(e, `solto:${s.hanzi}`, false, D);
  assert.equal(fila(e, 'solto', D).refazer.length, 1);
  reservar(e, b.hanzi);
  assert.equal(fila(e, 'solto', D).refazer.length, 0);
});

test('tela: reservar com R na fila, no treino e em Fixar; desfazer e trazer de volta', () => {
  const root = document.createElement('main');
  const e = estadoVazio();
  const ctx = { estado: e, sessao: null, tracos: TRACOS, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  const k = (key) => tecla(ctx, { key, preventDefault() {} });
  const abrir = (modo, treino) => {
    ctx.sessao = { tipo: 'cartoes', modo, virado: false, praticar: null, voltas: [], ...(treino ? { treino } : {}) };
    ctx.render();
  };
  abrir('ler');
  const id = ctx.sessao.atual;
  k('r');
  assert.notEqual(ctx.sessao.atual, id);
  assert.match(root.textContent, /ficou reservada/);
  assert.deepEqual(e.cartoes, {});
  k('z');
  assert.equal(ctx.sessao.atual, id);
  assert.equal(reservadas(e).length, 0);

  const ids = ESCREVER.slice(0, 3).map((p) => `escrever:${p.hanzi}`);
  for (const x of ids) responder(e, x, true, D);
  abrir('escrever', [...ids]);
  k(' ');
  k('1');
  assert.match(root.textContent, /Fixar antes de seguir/);
  const depoisDoErro = [...ctx.sessao.treino];
  root.find(byButton('Reservar para depois')).click();
  assert.deepEqual(ctx.sessao.treino, ids.slice(1));
  k('z');
  assert.deepEqual(ctx.sessao.treino, depoisDoErro);
  k('z');
  assert.deepEqual(ctx.sessao.treino, ids);
  k('r');
  k('Escape');
  assert.match(root.textContent, /Reservadas para depois \(1\)/);
  root.find(byButton('Ver lista')).click();
  root.find(byButton('Trazer de volta')).click();
  assert.doesNotMatch(root.textContent, /Reservadas para depois/);
  abrir('solto');
  k('r');
  assert.equal(reservadas(e).length, 0);
});

test('tela: muito fácil também em Escrever, sem mexer na contagem de Ler', () => {
  const root = document.createElement('main');
  const e = estadoVazio();
  const ctx = { estado: e, sessao: null, tracos: TRACOS, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  const k = (key) => tecla(ctx, { key, preventDefault() {} });
  const p = ESCREVER[0].hanzi;
  const outro = ESCREVER[1].hanzi;
  for (const id of [`ler:${p}`, `escrever:${p}`, `escrever:${outro}`]) responder(e, id, true, D);
  marcarFacil(e, `ler:${p}`);
  const vence = e.cartoes[`escrever:${p}`].vence;
  const treino = (lista) => {
    ctx.sessao = { tipo: 'cartoes', modo: 'escrever', virado: false, praticar: null, voltas: [], treino: lista };
    ctx.render();
  };
  treino([`escrever:${p}`]);
  k('3');
  assert.ok(e.cartoes[`escrever:${p}`].facil);
  assert.equal(e.cartoes[`escrever:${p}`].vence, vence);
  let fora = 0;
  while (!treinar(e, 'escrever', D).includes(`escrever:${p}`)) {
    fora += 1;
    assert.ok(fora <= 5);
    treino([`escrever:${outro}`]);
    k(' ');
    k('2');
  }
  assert.ok(fora >= 3);
  assert.deepEqual(faceis(e, 'ler'), { marcadas: 1, fora: 1 });
  // Na fila do dia: só depois de conferir, e conta como acerto.
  ctx.sessao = { tipo: 'cartoes', modo: 'escrever', virado: false, praticar: null, voltas: [] };
  ctx.render();
  const nova = ctx.sessao.atual;
  k('3');
  assert.equal(e.cartoes[nova], undefined);
  k(' ');
  root.find(byButtonLike('Muito fácil')).click();
  assert.ok(e.cartoes[nova].facil && e.cartoes[nova].certos === 1);
});
