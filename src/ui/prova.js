/**
 * A única tela do app até 11/01/2027: ler e escrever o vocabulário do curso.
 * `ctx`: { estado, hoje(), salvar(), render(), tracos, sessao } — `sessao` null é o início.
 */
import { h, clear, card, bar, button, badge } from './dom.js';
import { playAudio, canSpeak } from './audio.js';
import { caixaTracos } from './tracos.js';
import { blocoFrases, renderFrases, teclaFrases } from './provaFrases.js';
import { pecas } from '../core/hanzi.js';
import {
  DIA_FINAL, FIM_NOVAS, diasEntre, metaNovas, adiantar, fila, proximo, responder, desfazer, resumo,
  calendario, maisErradas, errosDeHoje, escreviveis, sortear, corrigirDitado, palavraDe, treinar,
  marcarFacil, contarTreino, faceis, explicar, palavrasCom,
} from '../core/prova.js';

const NOMES = { escrever: 'Escrever', ler: 'Ler', solto: 'Caracteres soltos' };
const INSTRUCAO = {
  escrever: 'Veja o português e o pinyin, escreva no caderno e só então confira.',
  ler: 'Veja o hanzi, diga o som e o significado em voz alta e só então confira.',
  solto: 'As partes das palavras, uma por uma: 代 é "no lugar de", então 代词 é pronome. Começa pelas palavras que você mais erra.',
};
const curta = (dia) => `${dia.slice(8)}/${dia.slice(5, 7)}`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function renderProva(root, ctx) {
  clear(root);
  const s = ctx.sessao;
  if (!s) return inicio(root, ctx);
  if (s.tipo === 'ditado') return ditado(root, ctx);
  if (s.tipo === 'frases' || s.tipo === 'lacuna') return renderFrases(root, ctx);
  return cartao(root, ctx);
}

function ir(ctx, sessao) {
  ctx.sessao = sessao;
  ctx.render();
}

/* ---------- Início ---------- */

function inicio(root, ctx) {
  const { estado } = ctx;
  const hoje = ctx.hoje();
  const faltam = diasEntre(hoje, DIA_FINAL);
  const titulo = faltam > 1 ? `Faltam ${faltam} dias para 11 de janeiro`
    : faltam === 1 ? 'É amanhã: hoje só revisão leve' : faltam === 0 ? 'É hoje. Boa prova!' : 'O dia 11 já passou';
  root.append(h('div', { class: 'stack' },
    h('section', { class: 'prova-topo' },
      h('h1', {}, titulo),
      h('p', { class: 'hint' }, hoje <= FIM_NOVAS
        ? `Palavras novas até ${curta(FIM_NOVAS)}. Depois, só revisão e ditado até 10/01.`
        : 'Reta final: revisão e ditado misturado.')),
    h('div', { class: 'prova-modos' }, blocoModo(ctx, 'escrever', hoje), blocoModo(ctx, 'ler', hoje), blocoModo(ctx, 'solto', hoje)),
    blocoFrases(ctx, hoje),
    blocoDitado(ctx, hoje),
    blocoErradas(estado),
    blocoCalendario(estado, hoje)));
}

function blocoModo(ctx, modo, hoje) {
  const { estado } = ctx;
  const f = fila(estado, modo, hoje);
  const r = resumo(estado, modo);
  const revisar = f.revisoes.length + f.refazer.length;
  const meta = metaNovas(estado, modo, hoje);
  const { fora } = faceis(estado, modo);
  return card(NOMES[modo],
    h('p', { class: 'hint' }, INSTRUCAO[modo]),
    h('div', { class: 'prova-contas' },
      h('span', {}, h('strong', {}, revisar), ' para revisar'),
      h('span', {}, h('strong', {}, f.novas.length), ' novas')),
    f.total
      ? button('Começar', () => ir(ctx, { tipo: 'cartoes', modo, virado: false, praticar: null, voltas: [] }))
      : h('p', { class: 'prova-feito' }, 'Feito por hoje ✓'),
    !f.total && meta.faltam && hoje < DIA_FINAL
      ? button('Adiantar mais 10', () => { adiantar(estado, modo, hoje); ctx.salvar(); ctx.render(); }, { kind: 'secondary' }) : null,
    r.vistas ? button('Treinar de novo', () => ir(ctx, {
      tipo: 'cartoes', modo, virado: false, praticar: null, voltas: [], treino: treinar(estado, modo, hoje),
    }), { kind: 'secondary', title: 'Repete o que você já viu, quantas vezes quiser' }) : null,
    r.vistas && fora ? h('p', { class: 'hint' }, `${plural(fora, 'muito fácil fica', 'muito fáceis ficam')} fora do próximo treino.`) : null,
    bar((r.vistas / r.total) * 100),
    h('p', { class: 'hint', title: 'Firme: acertou de primeira em dois dias diferentes, sem errar no meio' },
      `${r.vistas} de ${r.total} vistas · ${plural(r.firmes, 'firme', 'firmes')}`));
}

function blocoDitado(ctx, hoje) {
  const erros = errosDeHoje(ctx.estado, hoje);
  const pode = escreviveis(ctx.estado);
  const abrir = (titulo, lista) => ir(ctx, { tipo: 'ditado', titulo, lista, corrigindo: false, erradas: new Set() });
  return card('Ditado no papel',
    h('p', { class: 'hint' }, 'Uma lista inteira de uma vez, como numa prova. Escreva tudo e depois corrija.'),
    h('div', { class: 'actions' },
      button(`Erros de hoje (${erros.length})`, () => abrir('Erros de hoje', sortear(erros, erros.length)), { disabled: !erros.length }),
      button('Misturado (30)', () => abrir('Ditado misturado', sortear(pode, 30)), { kind: 'secondary', disabled: !pode.length })),
    pode.length ? h('p', { class: 'hint' }, `O misturado sorteia entre ${plural(pode.length, 'palavra', 'palavras')} feitas com caracteres que você já praticou.`)
      : h('p', { class: 'hint' }, 'Fica disponível depois das primeiras palavras de Escrever.'));
}

function blocoErradas(estado) {
  const lista = maisErradas(estado);
  if (!lista.length) return null;
  return card('As que mais escapam', h('ul', { class: 'prova-erradas' }, ...lista.map((x) => h('li', {},
    h('span', { class: 'mono-zh' }, x.palavra.hanzi), h('span', { class: 'pinyin' }, x.palavra.pinyin),
    h('span', {}, x.palavra.pt), h('span', { class: 'hint' }, `${NOMES[x.modo].toLowerCase()}: ${x.erros} erros`)))));
}

function blocoCalendario(estado, hoje) {
  const celula = (x) => h('td', {}, `${x.vistas}/${x.total}`,
    x.vistas === x.total ? ' ✓' : x.ate ? h('span', { class: 'hint' }, ` até ${curta(x.ate)}`) : null);
  return card('Calendário',
    h('table', { class: 'prova-tabela' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Lição'), h('th', {}, 'Escrever'), h('th', {}, 'Ler'))),
      h('tbody', {}, ...calendario(estado, hoje).map((l) => h('tr', {}, h('td', {}, l.licao), celula(l.escrever), celula(l.ler))))),
    h('p', { class: 'hint' }, 'Se você perder um dia, as datas e a quantidade diária se ajustam sozinhas.'));
}

/* ---------- Cartões ---------- */

const falar = (p) => playAudio(p.hanzi, { rate: 0.85 });

function avaliar(ctx, id, certo, facil = false) {
  const s = ctx.sessao;
  if (s.treino) {
    if (!s.contado && s.modo === 'ler') contarTreino(ctx.estado);
    s.contado = true;
    s.treino.shift();
  }
  // No treino livre, acertar não adia a revisão marcada; errar conta como erro.
  if (s.treino && certo) {
    s.voltas.push({ id, soTreino: true, cartao: { ...ctx.estado.cartoes[id] } });
    // "Acertei" numa marcada: não era tão fácil assim, volta a todos os treinos.
    delete ctx.estado.cartoes[id].facil;
  } else s.voltas.push(responder(ctx.estado, id, certo, ctx.hoje()));
  if (facil) marcarFacil(ctx.estado, id);
  if (s.treino && !certo) s.treino.splice(8, 0, id);
  s.virado = false;
  s.dica = false;
  // Escrita errada: copiar e cobrir na hora, antes de seguir.
  s.praticar = !certo && s.modo === 'escrever' ? id : null;
  ctx.salvar();
  ctx.render();
}

function voltarUma(ctx) {
  const s = ctx.sessao;
  const v = s?.voltas?.pop();
  if (!v) return;
  if (v.soTreino) ctx.estado.cartoes[v.id] = v.cartao;
  else desfazer(ctx.estado, v);
  if (s.treino) {
    if (!v.soTreino) s.treino.splice(s.treino.indexOf(v.id), 1);
    s.treino.unshift(v.id);
  }
  s.praticar = null;
  s.virado = false;
  s.dica = false;
  ctx.salvar();
  ctx.render();
}

function virar(ctx, id) {
  ctx.sessao.virado = true;
  ctx.render();
  falar(palavraDe(id));
}

function desenhos(ctx, p, animar = false) {
  return h('div', { class: 'prova-tracos' }, ...[...p.hanzi].map((ch) => {
    const ps = pecas(ch);
    return h('div', {}, caixaTracos(ch, ctx.tracos?.[ch], { animar }),
      ps.length >= 2 ? h('div', { class: 'hint mono-zh' }, ps.join(' + ')) : null);
  }));
}

/** As partes da palavra com o sentido de cada uma; `logica` liga as partes ao todo (entregaria a resposta na dica). */
function pecasDaPalavra(p, logica = true) {
  const e = explicar(p.hanzi);
  if (!e) return null;
  return h('div', { class: 'prova-pecas' },
    h('ul', {}, ...e.partes.map((x) => h('li', {}, h('span', { class: 'mono-zh' }, x.hanzi), h('small', {}, x.pt)))),
    logica && e.logica ? h('p', { class: 'hint' }, e.logica) : null);
}

const versoSolto = (ctx, p) => {
  const ps = palavrasCom(ctx.estado, p.hanzi);
  return [h('div', { class: 'prova-pinyin' }, p.pinyin), h('div', { class: 'prova-pt' }, p.pt),
    h('ul', { class: 'prova-onde' }, ...ps.slice(0, 5).map((x) => h('li', {},
      h('span', { class: 'mono-zh' }, x.hanzi), h('span', { class: 'pinyin' }, x.pinyin), h('span', {}, x.pt)))),
    ps.length > 5 ? h('p', { class: 'hint' }, `e mais ${ps.length - 5} no curso`) : null];
};

const detalhes = (p) => [
  pecasDaPalavra(p),
  p.nota ? h('p', { class: 'hint' }, p.nota) : null,
  p.frase ? h('div', { class: 'prova-frase' }, h('div', { class: 'mono-zh' }, p.frase.zh), h('div', { class: 'hint' }, p.frase.pt)) : null,
];

function topo(ctx, texto) {
  const s = ctx.sessao;
  return h('div', { class: 'row between' }, button('← Sair', () => ir(ctx, null), { kind: 'ghost' }),
    h('span', { class: 'hint' }, texto),
    button('Desfazer', () => voltarUma(ctx), { kind: 'ghost', disabled: !s.voltas?.length, title: 'Tecla Z' }));
}

/** No treino de leitura, a que ele sabe com certeza sai sem nem conferir. */
const podePular = (s) => Boolean(s.treino) && s.modo === 'ler' && !s.virado;

const podeDica = (s, p) => s.modo === 'ler' && !s.virado && !s.dica && Boolean(explicar(p.hanzi));
function darDica(ctx) {
  ctx.sessao.dica = true;
  ctx.render();
}

function cartao(root, ctx) {
  const s = ctx.sessao;
  const hoje = ctx.hoje();
  if (s.praticar) return praticar(root, ctx, palavraDe(s.praticar));
  const id = s.treino ? s.treino[0] : proximo(ctx.estado, s.modo, hoje);
  if (!id) {
    s.atual = null;
    root.append(h('div', { class: 'stack' }, topo(ctx, NOMES[s.modo]), card(s.treino ? 'Você passou por todas ✓' : `${NOMES[s.modo]}: feito por hoje ✓`,
      h('p', {}, s.modo === 'escrever' ? 'Se sobrar tempo à noite, faça o ditado dos erros de hoje.' : 'As que você errou já voltaram e saíram certas.'),
      button('Voltar ao início', () => ir(ctx, null)))));
    return;
  }
  s.atual = id;
  const p = palavraDe(id);
  const nova = !ctx.estado.cartoes[id];
  const escrita = s.modo === 'escrever';
  const solto = s.modo === 'solto';
  const restam = s.treino ? s.treino.length : fila(ctx.estado, s.modo, hoje).total;
  const frente = escrita
    ? [h('div', { class: 'prova-pt' }, p.pt), h('div', { class: 'prova-pinyin' }, p.pinyin),
      h('div', { class: 'hint' }, plural([...p.hanzi].length, 'caractere', 'caracteres'))]
    : [h('div', { class: 'prova-hanzi mono-zh' }, p.hanzi), s.dica && !s.virado ? pecasDaPalavra(p, false) : null];
  const verso = escrita
    ? [desenhos(ctx, p), h('p', { class: 'hint' }, 'Clique num caractere para ver a ordem dos traços.'), ...detalhes(p)]
    : solto ? versoSolto(ctx, p)
      : [h('div', { class: 'prova-pinyin' }, p.pinyin), h('div', { class: 'prova-pt' }, p.pt), ...detalhes(p)];
  root.append(h('div', { class: 'stack' },
    topo(ctx, `${s.treino ? 'Treino livre' : NOMES[s.modo]} · ${plural(restam, 'restante', 'restantes')}`),
    h('section', { class: 'card prova-cartao' },
      h('div', { class: 'row between' }, badge(solto ? 'caractere solto' : `Lição ${p.licao}`), nova ? badge('nova', 'warn') : null,
        s.treino && ctx.estado.cartoes[id].facil != null ? badge('muito fácil') : null),
      h('div', { class: 'prova-frente' }, ...frente),
      s.virado ? h('div', { class: 'prova-verso' }, ...verso) : null,
      canSpeak() && (escrita || s.virado) ? button('🔊 Ouvir', () => falar(p), { kind: 'ghost', title: 'Tecla A' }) : null,
      s.virado
        ? h('div', { class: `prova-notas${s.modo === 'ler' ? ' tres' : ''}` },
          h('button', { class: 'btn prova-errei', onClick: () => avaliar(ctx, id, false) }, 'Errei', h('small', {}, 'tecla 1')),
          h('button', { class: 'btn prova-acertei', onClick: () => avaliar(ctx, id, true) }, 'Acertei', h('small', {}, 'tecla 2')),
          s.modo !== 'ler' ? null : h('button', { class: 'btn prova-facil', title: 'Aparece só de vez em quando no Treinar de novo', onClick: () => avaliar(ctx, id, true, true) },
            'Muito fácil', h('small', {}, 'tecla 3')))
        : button(escrita ? 'Já escrevi, conferir' : 'Já falei, conferir', () => virar(ctx, id), { title: 'Espaço' }),
      podeDica(s, p) ? button('Dica: ver as partes', () => darDica(ctx), { kind: 'ghost', title: 'Tecla D' }) : null,
      podePular(s) ? button('Muito fácil, pular', () => avaliar(ctx, id, true, true), { kind: 'secondary', title: 'Tecla 3' }) : null),
    h('p', { class: 'hint' }, escrita
      ? 'Só vale "Acertei" se saiu completo e sem espiar. Não sabe? Tente uns 10 segundos e confira.'
      : solto ? 'Só vale "Acertei" se você lembrou o som e a ideia. Não precisa ser a tradução exata.'
        : s.dica ? 'Tente adivinhar pelas partes. Usou a dica? Marque "Errei": ela volta daqui a pouco, para você tentar sem.'
          : 'Só vale "Acertei" se o som, com o tom, e o significado estavam certos.')));
}

function praticar(root, ctx, p) {
  root.append(h('div', { class: 'stack' }, topo(ctx, 'Fixar antes de seguir'),
    h('section', { class: 'card prova-cartao' },
      h('div', { class: 'prova-frente' }, h('div', { class: 'prova-pt' }, p.pt), h('div', { class: 'prova-pinyin' }, p.pinyin)),
      desenhos(ctx, p, true),
      pecasDaPalavra(p),
      h('ol', { class: 'tight' }, h('li', {}, 'Repare nas peças de cada caractere.'), h('li', {}, 'Copie 2 ou 3 vezes, na ordem dos traços.'),
        h('li', {}, 'Cubra a tela e escreva sem olhar.')),
      button('Consegui sem olhar, seguir', () => { ctx.sessao.praticar = null; ctx.render(); }, { title: 'Espaço' })),
    h('p', { class: 'hint' }, 'Ela volta daqui a pouco para você tentar de novo.')));
}

/* ---------- Ditado ---------- */

function ditado(root, ctx) {
  const s = ctx.sessao;
  const linha = (p) => {
    const errada = s.erradas.has(p);
    return h('li', { class: errada ? 'errada' : '' },
      h('div', {}, h('div', {}, p.pt), h('div', { class: 'pinyin' }, p.pinyin)),
      s.corrigindo ? h('span', { class: 'mono-zh prova-resposta' }, p.hanzi) : null,
      s.corrigindo ? button(errada ? 'Errei ✗' : 'Marcar erro', () => {
        if (errada) s.erradas.delete(p); else s.erradas.add(p);
        ctx.render();
      }, { kind: errada ? 'danger' : 'ghost' }) : null);
  };
  root.append(h('div', { class: 'stack' },
    h('div', { class: 'row between' }, button('← Sair', () => ir(ctx, null), { kind: 'ghost' }),
      h('span', { class: 'hint' }, plural(s.lista.length, 'palavra', 'palavras'))),
    card(s.titulo,
      h('p', { class: 'hint' }, s.corrigindo ? 'Compare com o caderno e marque só as que errou.' : 'Escreva todas no caderno, na ordem, antes de corrigir.'),
      h('ol', { class: 'prova-ditado' }, ...s.lista.map(linha)),
      s.corrigindo
        ? button(`Terminar: ${s.lista.length - s.erradas.size} de ${s.lista.length} certas`, () => {
          corrigirDitado(ctx.estado, [...s.erradas], ctx.hoje());
          ctx.salvar();
          ir(ctx, null);
        })
        : button('Terminei, corrigir', () => { s.corrigindo = true; ctx.render(); }))));
}

/* ---------- Teclado ---------- */

export function tecla(ctx, ev) {
  const s = ctx.sessao;
  if (!s || s.tipo === 'ditado' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const k = ev.key.toLowerCase();
  if (s.tipo !== 'cartoes') {
    if (['escape', 'z', ' ', 'enter', 'a', '1', '2', '3', '4'].includes(k)) { ev.preventDefault(); teclaFrases(ctx, k); }
    return;
  }
  const usar = (fn) => { ev.preventDefault(); fn(); };
  if (k === 'escape') return usar(() => ir(ctx, null));
  if (k === 'z') return usar(() => voltarUma(ctx));
  const id = s.praticar || s.atual;
  if (!id) return;
  if (k === ' ' || k === 'enter') {
    if (s.praticar) return usar(() => { s.praticar = null; ctx.render(); });
    if (!s.virado) return usar(() => virar(ctx, id));
    return ev.preventDefault();
  }
  if (k === 'a' && (s.modo === 'escrever' || s.virado)) return usar(() => falar(palavraDe(id)));
  if (k === 'd' && podeDica(s, palavraDe(id))) return usar(() => darDica(ctx));
  if (k === '3' && s.modo === 'ler' && (s.virado || podePular(s))) return usar(() => avaliar(ctx, id, true, true));
  if (s.virado && (k === '1' || k === '2')) return usar(() => avaliar(ctx, id, k === '2'));
}
