/** Intensivo: bloco do início e a tela de escolher as palavras. O treino usa o cartão de Escrever (prova.js). */
import { h, clear, card, bar, button, badge } from './dom.js';
import { canSpeak, temVozChinesa } from './audio.js';
import { LER, sortear } from '../core/prova.js';
import { ACERTOS, noIntensivo, separar, separadas, pronta, filaIntensivo, buscar, naoAchadas } from '../core/provaIntensivo.js';

export const podeOuvir = () => canSpeak() && temVozChinesa();
const LICOES = [...new Set(LER.map((p) => p.licao))];

function ir(ctx, sessao) {
  ctx.sessao = sessao;
  ctx.render();
}

export function treinarIntensivo(ctx, ouvir) {
  ir(ctx, {
    tipo: 'cartoes', modo: 'escrever', intensivo: true, ouvir, virado: false, praticar: null, voltas: [],
    treino: filaIntensivo(ctx.estado, ctx.hoje()),
  });
}

export function ditadoIntensivo(ctx) {
  ir(ctx, {
    tipo: 'ditado', titulo: 'Ditado do intensivo', lista: sortear(separadas(ctx.estado), Infinity),
    corrigindo: false, erradas: new Set(), ouvir: podeOuvir(), intensivo: true,
  });
}

/** Começa na lição mais adiantada que ele já pratica em Escrever. */
export function escolher(ctx) {
  const licao = Math.max(LICOES[0], ...LER.filter((p) => ctx.estado.cartoes[`escrever:${p.hanzi}`]).map((p) => p.licao));
  ir(ctx, { tipo: 'escolher', licao, texto: '' });
}

export function blocoIntensivo(ctx, hoje) {
  const lista = separadas(ctx.estado);
  const feitas = lista.filter((p) => pronta(ctx.estado, p.hanzi, hoje)).length;
  if (!lista.length) {
    return card('Intensivo para o ditado',
      h('p', { class: 'hint' }, `Separe as palavras que vão cair e escreva cada uma até acertar ${ACERTOS} vezes seguidas.`),
      button('Escolher palavras', () => escolher(ctx), { kind: 'secondary' }));
  }
  const ouvir = podeOuvir();
  return card('Intensivo para o ditado',
    h('p', {}, h('strong', {}, `${feitas} de ${lista.length}`), ' prontas hoje'),
    bar((feitas / lista.length) * 100),
    h('div', { class: 'actions' },
      ouvir ? button('Treinar só ouvindo', () => treinarIntensivo(ctx, true)) : null,
      button('Treinar pelo português', () => treinarIntensivo(ctx, false), { kind: ouvir ? 'secondary' : 'primary' }),
      button('Ditado completo', () => ditadoIntensivo(ctx), { kind: 'secondary' }),
      button('Escolher palavras', () => escolher(ctx), { kind: 'ghost' })),
    h('p', { class: 'hint' }, feitas === lista.length ? 'Todas prontas por hoje ✓ Faça o ditado completo para confirmar.'
      : `Pronta: ${ACERTOS} acertos seguidos hoje. As prontas saem do treino até amanhã.`));
}

export function renderEscolher(root, ctx) {
  const s = ctx.sessao;
  const { estado } = ctx;
  const area = h('div', { class: 'stack' });
  const mudar = (ps, sim) => {
    for (const p of ps) separar(estado, p.hanzi, sim);
    ctx.salvar();
    desenhar();
  };
  const linha = (p) => {
    const sim = noIntensivo(estado, p.hanzi);
    return h('li', {}, h('button', {
      class: `intensivo-item${sim ? ' sim' : ''}`, type: 'button', 'aria-pressed': String(sim), onClick: () => mudar([p], !sim),
    }, h('span', { class: 'intensivo-marca' }, sim ? '✓' : '+'), h('span', { class: 'mono-zh' }, p.hanzi),
    h('span', { class: 'pinyin' }, p.pinyin), h('span', {}, p.pt), p.oficial ? null : badge('extra')));
  };
  function desenhar() {
    clear(area);
    const buscando = s.texto.trim();
    const todas = separadas(estado);
    const ps = buscando ? buscar(s.texto) : s.licao === 'separadas' ? todas : LER.filter((p) => p.licao === s.licao);
    const alvo = buscando ? ps : ps.filter((p) => p.oficial);
    const faltam = alvo.filter((p) => !noIntensivo(estado, p.hanzi));
    const marcadas = ps.filter((p) => noIntensivo(estado, p.hanzi));
    const fora = naoAchadas(s.texto);
    const aba = (valor, texto) => button(texto, () => { s.licao = valor; s.texto = ''; campo.value = ''; desenhar(); },
      { kind: !buscando && s.licao === valor ? 'primary' : 'ghost' });
    area.append(
      h('div', { class: 'intensivo-licoes' }, ...LICOES.map((n) => aba(n, `Lição ${n}`)), aba('separadas', `Separadas (${todas.length})`)),
      h('div', { class: 'actions' },
        s.licao !== 'separadas' || buscando ? button(buscando ? `Separar todas (${faltam.length})` : `Separar o vocabulário da lição (${faltam.length})`,
          () => mudar(faltam, true), { kind: 'secondary', disabled: !faltam.length }) : null,
        button(`Tirar estas (${marcadas.length})`, () => mudar(marcadas, false), { kind: 'ghost', disabled: !marcadas.length })),
      fora.length ? h('p', { class: 'hint' }, `Não estão no vocabulário do curso: ${fora.join('、')}`) : h('span'),
      ps.length ? h('ul', { class: 'intensivo-lista' }, ...ps.map(linha))
        : h('p', { class: 'hint' }, buscando ? 'Nenhuma palavra encontrada.' : 'Nenhuma palavra separada ainda.'),
    );
  }
  const campo = h('input', {
    type: 'text', class: 'input', placeholder: 'Buscar, ou colar a lista em hanzi', 'aria-label': 'Buscar palavras', value: s.texto,
    onInput: (ev) => { s.texto = ev.target.value; desenhar(); },
  });
  desenhar();
  root.append(h('div', { class: 'stack' },
    h('div', { class: 'row between' }, button('← Pronto', () => ir(ctx, null), { kind: 'ghost' })),
    card('Palavras do intensivo', h('p', { class: 'hint' }, 'Toque para separar ou tirar. Salva na hora.'), campo, area)));
}
