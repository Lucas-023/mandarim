import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, byButton, byButtonLike } from './helpers/dom-shim.js';
import { estadoVazio, responder, ESCREVER, LER, fila } from '../src/core/prova.js';
import { separar, separadas, pronta, filaIntensivo, responderIntensivo, buscar, naoAchadas } from '../src/core/provaIntensivo.js';
import { setSpeechEngine } from '../src/ui/audio.js';

installDom();
const { renderProva, tecla } = await import('../src/ui/prova.js');
const D = '2026-12-28';
const hz = ESCREVER.slice(0, 6).map((p) => p.hanzi);
const tela = (estado) => {
  const root = document.createElement('main');
  const ctx = { estado, sessao: null, tracos: {}, hoje: () => D, salvar() {}, render: () => renderProva(root, ctx) };
  return { root, ctx, k: (key) => tecla(ctx, { key, preventDefault() {} }) };
};

test('intensivo: errada volta 4 depois, sai com 2 acertos seguidos e recomeça no dia seguinte', () => {
  const e = estadoVazio();
  for (const x of hz) separar(e, x);
  let f = filaIntensivo(e, D);
  assert.equal(f.length, 6);
  const primeira = f[0];
  f = responderIntensivo(e, f, false, D).fila;
  assert.equal(f.indexOf(primeira), 4);
  let n = 0;
  while (f.length) { f = responderIntensivo(e, f, true, D).fila; n += 1; }
  assert.equal(n, 12);
  assert.ok(hz.every((x) => pronta(e, x, D)));
  assert.equal(e.cartoes[primeira].erros, 1);
  assert.equal(filaIntensivo(e, '2026-12-29').length, 6);
  assert.equal(filaIntensivo(e, D).length, 6, 'todas prontas: treina a lista de novo');
});

test('intensivo: acertar não adia a revisão; nunca praticada entra na agenda', () => {
  const e = estadoVazio();
  const [a, b] = hz;
  responder(e, `escrever:${a}`, false, D);
  const antes = structuredClone(e.cartoes[`escrever:${a}`]);
  separar(e, a);
  responderIntensivo(e, [`escrever:${a}`], true, D);
  assert.deepEqual(e.cartoes[`escrever:${a}`], antes);
  separar(e, b);
  responderIntensivo(e, [`escrever:${b}`], true, D);
  assert.equal(e.cartoes[`escrever:${b}`].certos, 1);
  assert.ok(!fila(e, 'escrever', D).novas.includes(`escrever:${b}`));
});

test('intensivo: busca por hanzi, pinyin sem tom, português e lista colada', () => {
  const tem = (t, x) => assert.ok(buscar(t).some((p) => p.hanzi === x), `${t} → ${x}`);
  tem('茄', '茄子');
  tem('qiezi', '茄子');
  tem('berinjela', '茄子');
  assert.deepEqual(buscar('茄子、现金\n足球场').map((p) => p.hanzi).sort(), ['现金', '茄子'].sort());
  assert.deepEqual(naoAchadas('茄子、现金\n足球场'), ['足球场']);
  assert.equal(buscar('  ').length, 0);
});

test('tela: separar, treinar só ouvindo sem entregar a palavra, desfazer e ditado', () => {
  const falou = [];
  setSpeechEngine({ speak: (u) => falou.push(u.text), cancel() {}, getVoices: () => [] });
  try {
    const { root, ctx, k } = tela(estadoVazio());
    ctx.render();
    root.find(byButton('Escolher palavras')).click();
    root.find(byButtonLike('Separar o vocabulário da lição')).click();
    const total = separadas(ctx.estado).length;
    assert.equal(total, ESCREVER.filter((p) => p.licao === LER[0].licao).length);
    k('i');
    assert.equal(separadas(ctx.estado).length, total, 'digitar na busca não aciona atalho');
    root.find(byButton('← Pronto')).click();
    root.find(byButton('Treinar só ouvindo')).click();
    const p = LER.find((x) => `escrever:${x.hanzi}` === ctx.sessao.atual);
    assert.deepEqual(falou, [p.hanzi]);
    for (const x of [p.hanzi, p.pinyin, p.pt]) assert.ok(!root.textContent.includes(x), x);
    k('d');
    assert.ok(root.textContent.includes(p.pinyin) && !root.textContent.includes(p.hanzi));
    assert.equal(falou.length, 1, 'ver a dica não toca de novo');
    const antes = structuredClone(ctx.estado);
    const ordem = [...ctx.sessao.treino];
    k(' ');
    k('3');
    assert.equal(ctx.sessao.treino.length, ordem.length, 'sem muito fácil no intensivo');
    k('1');
    assert.match(root.textContent, /Fixar antes de seguir/);
    k('z');
    assert.deepEqual(ctx.estado, antes);
    assert.deepEqual(ctx.sessao.treino, ordem);
    k('i');
    assert.equal(separadas(ctx.estado).length, total - 1);
    assert.notEqual(ctx.sessao.atual, ordem[0]);
    k('z');
    assert.equal(separadas(ctx.estado).length, total);
    for (let i = 0; ctx.sessao.atual; i += 1) { assert.ok(i < 100); k(' '); k('2'); }
    assert.match(root.textContent, /Todas prontas/);
    root.find(byButton('Ditado completo')).click();
    const alvo = ctx.sessao.lista[0];
    assert.ok(!root.textContent.includes(alvo.pinyin));
    root.find(byButton('Terminei, corrigir')).click();
    assert.ok(root.textContent.includes(alvo.pinyin) && root.textContent.includes(alvo.hanzi));
    root.find(byButton('Marcar erro')).click();
    root.find(byButtonLike('Terminar:')).click();
    assert.equal(pronta(ctx.estado, alvo.hanzi, D), false);
    assert.match(root.textContent, new RegExp(`${total - 1} de ${total} prontas hoje`));
    // Fora do intensivo, a tecla I só marca: o cartão continua na tela.
    ctx.sessao = { tipo: 'cartoes', modo: 'ler', virado: false, praticar: null, voltas: [] };
    ctx.render();
    const id = ctx.sessao.atual;
    const n = separadas(ctx.estado).length;
    k('i');
    assert.equal(ctx.sessao.atual, id);
    assert.equal(Math.abs(separadas(ctx.estado).length - n), 1);
  } finally { setSpeechEngine(null); }
});
