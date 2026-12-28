/**
 * Leitura de frases: ler palavras juntas e achar o caractere certo entre parecidos.
 * Só entra frase cujas palavras ele já viu em Ler. Palavra que travou volta para a fila de Ler.
 */
import { LER, idCartao, responder, sortear } from './prova.js';
import { FRASES_LEITURA } from './content/frasesLeitura.js';
import { FRASES } from './content/frasesCurso.js';
import { parecidos } from './hanzi.js';
import { addDays } from './xp.js';

const POR_HANZI = new Map(LER.map((p) => [p.hanzi, p]));
const MAIOR = Math.max(...LER.map((p) => p.hanzi.length));
const ehHanzi = (c) => /[\u4e00-\u9fff]/.test(c);
/** Juntas dizem outra coisa: ter visto as partes não basta. */
const OPACAS = new Set(['东西', '买东西', '大家', '一下', '一下儿', '有时候']);
/** Trocáveis entre si: sem a tradução na tela, os dois caberiam na lacuna (他们/她们, 几点/九点). */
const TROCAVEIS = [
  '你您我他她它咱', '一二三四五六七八九十两几百千万半每多这那哪', '早晚上下中前后今明昨每', '吃喝', '买卖', '开关', '来去回',
  '有没不还', '看听说读写', '大小老', '男女', '爸妈哥弟姐妹', '东南西北左右前后里外上下旁',
];
const INTERVALOS = [0, 1, 2, 3, 4];

/** Divide pela menor quantidade de sobras e, no empate, de palavras (写|作业, não 写作|业). */
export function dividir(texto, aceita = (t) => POR_HANZI.has(t)) {
  const melhor = Array(texto.length + 1).fill(null);
  melhor[texto.length] = { sobras: 0, n: 0 };
  for (let i = texto.length - 1; i >= 0; i -= 1) {
    for (let t = Math.min(MAIOR, texto.length - i); t >= 1; t -= 1) {
      const parte = texto.slice(i, i + t);
      const palavra = aceita(parte);
      if (!palavra && t > 1) continue;
      const resto = melhor[i + t];
      const c = { sobras: resto.sobras + (!palavra && ehHanzi(parte) ? 1 : 0), n: resto.n + 1, t };
      const m = melhor[i];
      if (!m || c.sobras < m.sobras || (c.sobras === m.sobras && c.n < m.n)) melhor[i] = c;
    }
  }
  const partes = [];
  for (let i = 0; i < texto.length; i += melhor[i].t) {
    const hz = texto.slice(i, i + melhor[i].t);
    partes.push({ hz, palavra: POR_HANZI.get(hz) || null });
  }
  return partes;
}

const montar = (f, inedita) => ({ zh: f.zh, pt: f.pt, inedita, partes: dividir(f.zh) });
const ineditas = FRASES_LEITURA.map((f) => montar(f, true));
const jaNoCartao = [...new Map([...FRASES.values()].map((f) => [f.zh, f])).values()]
  .filter((f) => [...f.zh].filter(ehHanzi).length >= 7).map((f) => montar(f, false));
export const TODAS_FRASES = [...ineditas, ...jaNoCartao]
  .filter((f) => f.partes.every((x) => x.palavra || !ehHanzi(x.hz)));
const POR_ZH = new Map(TODAS_FRASES.map((f) => [f.zh, f]));
export const fraseDe = (zh) => POR_ZH.get(zh);

export function liberadas(estado) {
  const visto = (hz) => Boolean(estado.cartoes[idCartao('ler', hz)]);
  // Frase com palavra reservada espera junto com ela.
  const legivel = (x) => !x.palavra || (!estado.reservadas?.[x.hz] && (visto(x.hz)
    || (!OPACAS.has(x.hz) && dividir(x.hz, visto).every((y) => visto(y.hz)))));
  return TODAS_FRASES.filter((f) => f.partes.every(legivel));
}

const ehUnico = (zh, ch) => zh.split(ch).length === 2;
/** Lacuna só dentro de palavra de 2+ caracteres: é a palavra que decide a resposta, já que a tradução não aparece. */
const lacunas = (f) => f.partes.flatMap((x, i) => (x.palavra && x.hz.length > 1 ? [...x.hz].map((ch, j) => ({ ch, i, j, hz: x.hz })) : []))
  // Caractere que já aparece em outro ponto da frase se entregaria.
  .filter((a) => ehUnico(f.zh, a.ch));
const tambemCabe = (a, c) => POR_HANZI.has(a.hz.slice(0, a.j) + c + a.hz.slice(a.j + 1))
  || TROCAVEIS.some((g) => g.includes(a.ch) && g.includes(c));

/** Uma rodada: as marcadas para hoje, depois as nunca lidas (inéditas antes), depois as mais antigas. */
export function rodada(estado, hoje, n = 10, aleatorio = Math.random, tipo = 'frases') {
  const reg = estado.frases || {};
  const grupo = (f) => {
    const r = reg[f.zh];
    if (r && r.ultimo !== hoje && r.vence <= hoje) return 0;
    if (!r) return f.inedita ? 1 : 2;
    return r.ultimo === hoje ? 4 : 3;
  };
  const lista = sortear(liberadas(estado).filter((f) => tipo !== 'lacuna' || lacunas(f).length), Infinity, aleatorio);
  return lista.sort((a, b) => grupo(a) - grupo(b)
    || String(reg[a.zh]?.ultimo || '').localeCompare(String(reg[b.zh]?.ultimo || ''))).slice(0, n).map((f) => f.zh);
}

/** `travou`: palavras (汉字) que ele não reconheceu; voltam hoje na fila de Ler. */
export function responderFrase(estado, zh, certo, travou, hoje) {
  estado.frases ||= {};
  const r = estado.frases[zh] || { nivel: 0, vezes: 0, erros: 0 };
  const nivel = certo ? Math.min(INTERVALOS.length - 1, r.nivel + 1) : 0;
  estado.frases[zh] = {
    nivel, vezes: r.vezes + 1, erros: r.erros + (certo ? 0 : 1), ultimo: hoje, vence: addDays(hoje, INTERVALOS[nivel] || 1),
  };
  for (const hz of new Set(travou)) if (POR_HANZI.has(hz)) responder(estado, idCartao('ler', hz), false, hoje);
}

/** Questão "qual caractere cabe aqui?": lacuna numa frase liberada, com 4 opções parecidas. */
export function questao(estado, zh, aleatorio = Math.random) {
  const f = fraseDe(zh);
  const conhecidos = new Set(Object.keys(estado.cartoes).filter((id) => id.startsWith('ler:')).flatMap((id) => [...id.slice(4)]));
  const alvos = lacunas(f).map((a) => {
    const pool = [...conhecidos].filter((c) => !zh.includes(c) && !tambemCabe(a, c));
    return { ...a, pool, op: parecidos(a.ch, { pool, aleatorio }) };
  });
  if (!alvos.length) return null;
  const maximo = Math.max(...alvos.map((a) => a.op.length));
  const alvo = sortear(alvos.filter((a) => a.op.length === maximo), 1, aleatorio)[0];
  const outros = sortear(alvo.pool.filter((c) => !alvo.op.includes(c)), 3 - alvo.op.length, aleatorio);
  return { zh, ch: alvo.ch, hz: alvo.hz, i: alvo.i, j: alvo.j, opcoes: sortear([alvo.ch, ...alvo.op, ...outros], 4, aleatorio) };
}

export function resumoFrases(estado, hoje) {
  const l = liberadas(estado);
  const reg = estado.frases || {};
  return {
    liberadas: l.length, total: TODAS_FRASES.length, lidas: l.filter((f) => reg[f.zh]).length,
    rever: l.filter((f) => reg[f.zh] && reg[f.zh].ultimo !== hoje && reg[f.zh].vence <= hoje).length,
  };
}
