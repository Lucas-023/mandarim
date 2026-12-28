import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, byButton } from './helpers/dom-shim.js';
import { estadoVazio, responder, reservar, reservadas, LER, adiantar } from '../src/core/prova.js';
import { responderFrase } from '../src/core/provaFrases.js';
import { empacotar, ler, receber } from '../src/core/provaLevar.js';

installDom();
const { renderProva } = await import('../src/ui/prova.js');
const { receberArquivo } = await import('../src/ui/provaLevar.js');
const [a, b, c] = LER.map((p) => `ler:${p.hanzi}`);

function doPc() {
  const e = estadoVazio();
  responder(e, a, true, '2026-12-26');
  responder(e, b, false, '2026-12-28');
  responderFrase(e, '你好', true, [], '2026-12-28');
  adiantar(e, 'ler', '2026-12-28');
  reservar(e, '啤酒');
  return e;
}

test('levar: aparelho vazio fica igual ao de origem', () => {
  const pc = doPc();
  const cel = estadoVazio();
  assert.equal(receber(cel, ler(empacotar(pc))).mudou, 2);
  for (const k of ['cartoes', 'dias', 'frases', 'contador', 'reservadas']) assert.deepEqual(cel[k], pc[k], k);
});

test('levar: junta sem perder o mais recente, e receber de novo não muda nada', () => {
  const pc = doPc();
  const cel = estadoVazio();
  responder(cel, a, false, '2026-12-28');
  responder(cel, b, true, '2026-12-27');
  responder(cel, c, true, '2026-12-28');
  const doCel = structuredClone(cel);
  const { antes } = receber(cel, pc);
  assert.deepEqual(antes, doCel);
  assert.deepEqual(cel.cartoes[a], doCel.cartoes[a]);
  assert.deepEqual(cel.cartoes[b], pc.cartoes[b]);
  assert.deepEqual(cel.cartoes[c], doCel.cartoes[c]);
  const uma = structuredClone(cel);
  assert.equal(receber(cel, pc).mudou, 0);
  assert.deepEqual(cel, uma);
  receber(pc, cel);
  assert.deepEqual(pc.cartoes, cel.cartoes);
});

test('levar: arquivo errado não muda nada; cartão estranho é ignorado', () => {
  for (const t of ['', 'oi', '{}', 'null', '{"tipo":"mandarim-progresso","estado":{}}']) assert.throws(() => ler(t), /não é o progresso/);
  const e = estadoVazio();
  receber(e, { ...estadoVazio(), cartoes: { 'ler:龘': { ultimo: '2026-12-28', vence: '2026-12-28' }, [a]: null, x: {} } });
  assert.deepEqual(e.cartoes, {});
});

test('tela: receber mostra o resultado, salva e desfaz', async () => {
  const root = document.createElement('main');
  let salvos = 0;
  const ctx = { estado: estadoVazio(), sessao: null, tracos: {}, hoje: () => '2026-12-28', salvar() { salvos += 1; }, render: () => renderProva(root, ctx) };
  const mesmo = ctx.estado;
  ctx.render();
  assert.match(root.textContent, /Computador ↔ celular/);
  await receberArquivo(ctx, { text: async () => 'foto' });
  assert.match(root.textContent, /não é o progresso/);
  assert.equal(salvos, 0);
  await receberArquivo(ctx, { text: async () => empacotar(doPc()) });
  assert.match(root.textContent, /2 cartões atualizados/);
  assert.equal(ctx.estado, mesmo, 'a gravação usa este mesmo objeto');
  assert.equal(reservadas(ctx.estado).length, 1);
  root.find(byButton('Desfazer')).click();
  assert.deepEqual(ctx.estado, estadoVazio());
  assert.equal(salvos, 2);
});
