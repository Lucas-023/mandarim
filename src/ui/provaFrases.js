/** Telas de frases: ler palavras juntas e achar o caractere certo entre parecidos. */
import { h, card, button, badge } from './dom.js';
import { playAudio, canSpeak } from './audio.js';
import { fraseDe, rodada, responderFrase, questao, resumoFrases } from '../core/provaFrases.js';
import { LER } from '../core/prova.js';

const ouvir = (zh) => playAudio(zh, { rate: 0.8 });

export function abrirFrases(ctx, tipo) {
  const lista = rodada(ctx.estado, ctx.hoje(), 10, Math.random, tipo);
  ctx.sessao = { tipo, lista, total: lista.length, certas: 0, virado: false, travou: new Set(), questao: null, escolha: null, antes: null };
  ctx.render();
}

export function blocoFrases(ctx, hoje) {
  const r = resumoFrases(ctx.estado, hoje);
  return card('Frases',
    h('p', { class: 'hint' }, 'Palavras juntas, sem pinyin, como na prova. Só com palavras que você já viu em Ler.'),
    h('div', { class: 'actions' },
      button('Ler frases (10)', () => abrirFrases(ctx, 'frases'), { disabled: !r.liberadas }),
      button('Qual é o certo? (10)', () => abrirFrases(ctx, 'lacuna'), {
        kind: 'secondary', disabled: !r.liberadas, title: 'Um caractere some da frase e você escolhe entre parecidos' })),
    h('p', { class: 'hint' }, r.liberadas
      ? `${r.lidas} de ${r.liberadas} já praticadas${r.rever ? ` · ${r.rever} para rever hoje` : ''}. Novas palavras em Ler liberam mais (${r.total} no total).`
      : 'Libera depois das primeiras palavras em Ler.'));
}

function guardar(ctx) {
  ctx.sessao.antes = {
    estado: structuredClone(ctx.estado), lista: [...ctx.sessao.lista], certas: ctx.sessao.certas, questao: ctx.sessao.questao,
  };
}

function voltar(ctx) {
  const s = ctx.sessao;
  if (!s.antes) return;
  for (const k of Object.keys(ctx.estado)) delete ctx.estado[k];
  Object.assign(ctx.estado, s.antes.estado);
  Object.assign(s, { lista: s.antes.lista, certas: s.antes.certas, questao: s.antes.questao, virado: false, escolha: null, travou: new Set(), antes: null });
  ctx.salvar();
  ctx.render();
}

function seguir(ctx, certo) {
  const s = ctx.sessao;
  const zh = s.lista.shift();
  if (certo) s.certas += 1;
  // Errada volta ainda nesta rodada, até sair.
  else s.lista.splice(4, 0, zh);
  Object.assign(s, { virado: false, travou: new Set(), questao: null, escolha: null });
  ctx.render();
}

function avaliar(ctx, certo) {
  const s = ctx.sessao;
  guardar(ctx);
  responderFrase(ctx.estado, s.lista[0], certo, s.travou, ctx.hoje());
  ctx.salvar();
  seguir(ctx, certo);
}

function virar(ctx) {
  ctx.sessao.virado = true;
  ctx.render();
  ouvir(ctx.sessao.lista[0]);
}

function escolher(ctx, ch) {
  const s = ctx.sessao;
  if (s.escolha) return;
  guardar(ctx);
  s.escolha = ch;
  const certo = ch === s.questao.ch;
  responderFrase(ctx.estado, s.questao.zh, certo, certo ? [] : [s.questao.hz], ctx.hoje());
  ctx.salvar();
  ctx.render();
  ouvir(s.questao.zh);
}

/** Frase aberta palavra por palavra; com `ctx`, clicar marca a que travou. */
function palavras(f, { travou = new Set(), aoClicar = null } = {}) {
  return h('div', { class: 'frase-partes' }, ...f.partes.map((x) => (x.palavra
    ? h(aoClicar ? 'button' : 'span', {
      class: `frase-palavra${travou.has(x.hz) ? ' travou' : ''}`, title: x.palavra.pt, onClick: aoClicar && (() => aoClicar(x.hz)),
    }, h('span', { class: 'mono-zh' }, x.hz), h('small', {}, x.palavra.pinyin))
    : h('span', { class: 'mono-zh frase-ponto' }, x.hz))));
}

const sair = (ctx) => { ctx.sessao = null; ctx.render(); };

function moldura(root, ctx, ...conteudo) {
  const s = ctx.sessao;
  root.append(h('div', { class: 'stack' },
    h('div', { class: 'row between' }, button('← Sair', () => sair(ctx), { kind: 'ghost' }),
      h('span', { class: 'hint' }, `${s.lista.length} ${s.lista.length === 1 ? 'restante' : 'restantes'}`),
      button('Desfazer', () => voltar(ctx), { kind: 'ghost', disabled: !s.antes, title: 'Tecla Z' })), ...conteudo));
}

function fim(root, ctx) {
  moldura(root, ctx, card('Rodada feita ✓',
    h('p', {}, 'As palavras que travaram voltaram para a fila de Ler de hoje.'),
    h('div', { class: 'actions' }, button('Mais 10', () => abrirFrases(ctx, ctx.sessao.tipo)),
      button('Voltar ao início', () => sair(ctx), { kind: 'secondary' }))));
}

export function renderFrases(root, ctx) {
  const s = ctx.sessao;
  if (!s.lista.length) return fim(root, ctx);
  return s.tipo === 'lacuna' ? lacuna(root, ctx) : leitura(root, ctx);
}

function leitura(root, ctx) {
  const s = ctx.sessao;
  const f = fraseDe(s.lista[0]);
  const marcar = (hz) => { if (!s.travou.delete(hz)) s.travou.add(hz); ctx.render(); };
  moldura(root, ctx, h('section', { class: 'card prova-cartao' },
    f.inedita ? h('div', {}, badge('frase inédita')) : null,
    h('div', { class: 'prova-frente' }, h('div', { class: 'frase-zh mono-zh' }, f.zh)),
    s.virado ? h('div', { class: 'prova-verso' }, h('div', { class: 'frase-pt' }, f.pt), palavras(f, { travou: s.travou, aoClicar: marcar }),
      h('p', { class: 'hint' }, 'Clique nas palavras que você não reconheceu ou confundiu: elas voltam em Ler.')) : null,
    s.virado && canSpeak() ? button('🔊 Ouvir', () => ouvir(f.zh), { kind: 'ghost', title: 'Tecla A' }) : null,
    s.virado
      ? h('div', { class: 'prova-notas' },
        h('button', { class: 'btn prova-errei', onClick: () => avaliar(ctx, false) }, 'Travei', h('small', {}, 'tecla 1')),
        h('button', { class: 'btn prova-acertei', disabled: s.travou.size > 0, onClick: () => avaliar(ctx, true) }, 'Li tudo', h('small', {}, 'tecla 2')))
      : button('Já li e traduzi, conferir', () => virar(ctx), { title: 'Espaço' })),
  h('p', { class: 'hint' }, 'Leia em voz alta e diga o sentido antes de conferir.'));
}

function lacuna(root, ctx) {
  const s = ctx.sessao;
  if (!s.questao) s.questao = questao(ctx.estado, s.lista[0]);
  const q = s.questao;
  if (!q) { s.lista.shift(); return renderFrases(root, ctx); }
  const f = fraseDe(q.zh);
  const certo = s.escolha === q.ch;
  const comLacuna = f.partes.map((x, i) => (i === q.i ? x.hz.slice(0, q.j) + '＿' + x.hz.slice(q.j + 1) : x.hz)).join('');
  const nota = (ch) => {
    const p = LER.find((x) => x.hanzi === ch) || LER.find((x) => x.hanzi.includes(ch));
    return h('li', {}, h('span', { class: 'mono-zh frase-nota' }, ch), ` ${p.hanzi === ch ? '' : `em ${p.hanzi}: `}${p.pinyin}, ${p.pt}`);
  };
  moldura(root, ctx, h('section', { class: 'card prova-cartao' },
    h('div', { class: 'prova-frente' }, h('div', { class: 'frase-zh mono-zh' }, s.escolha ? f.zh : comLacuna)),
    h('div', { class: 'hanzi-opcoes' }, ...q.opcoes.map((ch, i) => h('button', {
      class: `option hanzi-opcao mono-zh${s.escolha && ch === q.ch ? ' hanzi-certo' : ''}${s.escolha === ch && !certo ? ' hanzi-errado' : ''}`,
      disabled: Boolean(s.escolha), onClick: () => escolher(ctx, ch),
    }, h('span', { class: 'option-key' }, i + 1), ch))),
    s.escolha ? h('div', { class: 'prova-verso' }, h('strong', {}, certo ? 'Certo ✓' : `Era ${q.ch}, não ${s.escolha}. Compare os dois:`),
      certo ? null : h('ul', { class: 'frase-comparar' }, nota(q.ch), nota(s.escolha)), h('div', { class: 'frase-pt' }, f.pt), palavras(f)) : null,
    s.escolha ? button('Seguir', () => seguir(ctx, certo), { title: 'Espaço' }) : null));
}

export function teclaFrases(ctx, k) {
  const s = ctx.sessao;
  if (k === 'escape') return sair(ctx);
  if (k === 'z') return voltar(ctx);
  if (!s.lista.length) return null;
  const espaco = k === ' ' || k === 'enter';
  if (s.tipo === 'lacuna') {
    if (s.escolha) return espaco ? seguir(ctx, s.escolha === s.questao.ch) : k === 'a' ? ouvir(s.lista[0]) : null;
    const ch = s.questao?.opcoes[Number(k) - 1];
    return ch ? escolher(ctx, ch) : null;
  }
  if (!s.virado) return espaco ? virar(ctx) : null;
  if (k === 'a') return ouvir(s.lista[0]);
  if (k === '1') return avaliar(ctx, false);
  if (k === '2' && !s.travou.size) return avaliar(ctx, true);
  return null;
}
