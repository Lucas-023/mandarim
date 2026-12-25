import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installDom, byButton, byButtonLike } from './helpers/dom-shim.js';
import { LER, estadoVazio, responder } from '../src/core/prova.js';
import { FRASES_LEITURA } from '../src/core/content/frasesLeitura.js';
import { TODAS_FRASES, dividir, liberadas, rodada, responderFrase, questao, resumoFrases } from '../src/core/provaFrases.js';

installDom();
const { renderProva, tecla } = await import('../src/ui/prova.js');
const D = '2026-12-25';
const ate = (licao) => {
  const e = estadoVazio();
  for (const p of LER) if (p.licao <= licao) responder(e, `ler:${p.hanzi}`, true, D);
  return e;
};

test('toda frase nova é única e só usa palavras do curso', () => {
  assert.equal(new Set(FRASES_LEITURA.map((f) => f.zh)).size, FRASES_LEITURA.length);
  for (const f of FRASES_LEITURA) {
    assert.ok(f.pt, f.zh);
    for (const x of dividir(f.zh)) assert.ok(x.palavra || !/[\u4e00-\u9fff]/.test(x.hz), `${x.hz} em ${f.zh}`);
  }
});

test('divide 写|作业, e não 写作|业', () => {
  assert.deepEqual(dividir('我在写作业').map((x) => x.hz), ['我', '在', '写', '作业']);
});

test('frase só libera quando as palavras já foram vistas', () => {
  assert.equal(liberadas(estadoVazio()).length, 0);
  const n = [3, 5, 7, 9, 11].map((l) => liberadas(ate(l)).length);
  for (let i = 1; i < n.length; i += 1) assert.ok(n[i] > n[i - 1], n.join(' '));
  assert.equal(n.at(-1), TODAS_FRASES.length);
  assert.ok(liberadas(ate(7)).every((f) => !f.zh.includes('东西')));
});

test('rodada: inéditas primeiro; a que travou volta no dia seguinte e devolve a palavra para Ler', () => {
  const e = ate(5);
  const r = rodada(e, D);
  assert.equal(r.length, 10);
  assert.ok(r.every((zh) => FRASES_LEITURA.some((f) => f.zh === zh)));
  const f = TODAS_FRASES.find((x) => x.zh === r[0]);
  const hz = f.partes.find((x) => x.palavra).hz;
  responderFrase(e, r[0], false, [hz], D);
  assert.equal(e.cartoes[`ler:${hz}`].vence, D);
  assert.equal(resumoFrases(e, '2026-12-26').rever, 1);
  assert.equal(rodada(e, '2026-12-26')[0], r[0]);
});

test('questão: 4 opções diferentes, uma certa, e nenhuma outra já está na frase', () => {
  const e = ate(11);
  for (const f of TODAS_FRASES) {
    const q = questao(e, f.zh);
    if (!q) continue;
    assert.equal(new Set(q.opcoes).size, 4, f.zh);
    assert.deepEqual(q.opcoes.filter((c) => f.zh.includes(c)), [q.ch], f.zh);
    assert.ok(q.hz.length > 1, f.zh);
    for (const c of q.opcoes) {
      if (c !== q.ch) assert.ok(!LER.some((p) => p.hanzi === q.hz.slice(0, q.j) + c + q.hz.slice(q.j + 1)), `${c} também cabe em ${q.hz}`);
    }
    if ('他她你您我'.includes(q.ch)) assert.equal(q.opcoes.filter((c) => '他她你您我'.includes(c)).length, 1, f.zh);
  }
});

test('tela: marcar a que travou, desfazer, e escolher o caractere', () => {
  const root = document.createElement('main');
  const ctx = { estado: ate(5), sessao: null, tracos: {}, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  delete ctx.estado.frases;
  const antes = structuredClone(ctx.estado);
  const k = (key) => tecla(ctx, { key, preventDefault() {} });
  ctx.render();
  root.find(byButtonLike('Ler frases')).click();
  const zh = ctx.sessao.lista[0];
  assert.ok(!root.textContent.includes(TODAS_FRASES.find((f) => f.zh === zh).pt), 'não entrega a tradução');
  k(' ');
  root.find((el) => el.tagName === 'BUTTON' && el.classList.contains('frase-palavra')).click();
  k('2');
  assert.equal(ctx.sessao.lista[0], zh, 'com palavra marcada não vale "Li tudo"');
  k('1');
  assert.equal(ctx.estado.frases[zh].erros, 1);
  assert.equal(ctx.sessao.lista[4], zh);
  k('z');
  assert.deepEqual(ctx.estado, antes);
  k('Escape');
  root.find(byButtonLike('Qual é o certo?')).click();
  for (let i = 0; i < 10; i += 1) {
    const q = ctx.sessao.questao;
    assert.match(root.textContent, /＿/);
    const { pt } = TODAS_FRASES.find((f) => f.zh === q.zh);
    assert.ok(!root.textContent.includes(pt), 'tradução só depois da resposta');
    k(String(q.opcoes.indexOf(q.ch) + 1));
    assert.match(root.textContent, /Certo ✓/);
    assert.ok(root.textContent.includes(pt));
    k(' ');
  }
  assert.ok(root.find(byButton('Mais 10')));
});
