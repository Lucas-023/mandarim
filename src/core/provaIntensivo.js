/**
 * Intensivo: palavras que ele separa para um ditado próximo, treinadas escrevendo até sair.
 * `estado.intensivo[汉字] = { seguidos, dia }`. Pronta = 2 acertos seguidos hoje; no dia seguinte recomeça.
 */
import { LER, idCartao, responder, sortear } from './prova.js';

const POR_HANZI = new Map(LER.map((p) => [p.hanzi, p]));
export const ACERTOS = 2;
/** Errada volta depois de tantas outras: perto o bastante para fixar, longe o bastante para não ser cópia. */
const VOLTA_APOS = 4;

export const noIntensivo = (estado, hz) => Boolean(estado.intensivo?.[hz]);
export function separar(estado, hz, sim = true) {
  estado.intensivo ||= {};
  if (!sim) delete estado.intensivo[hz];
  else estado.intensivo[hz] ||= { seguidos: 0, dia: null };
}
export const separadas = (estado) => Object.keys(estado.intensivo || {}).map((hz) => POR_HANZI.get(hz)).filter(Boolean);

export function pronta(estado, hz, hoje) {
  const r = estado.intensivo?.[hz];
  return Boolean(r) && r.dia === hoje && r.seguidos >= ACERTOS;
}

export function anotar(estado, hz, certo, hoje) {
  const r = estado.intensivo?.[hz];
  if (!r) return;
  estado.intensivo[hz] = { seguidos: certo ? (r.dia === hoje ? r.seguidos : 0) + 1 : 0, dia: hoje };
}

/** As que faltam hoje; se todas já saíram, a lista inteira de novo. */
export function filaIntensivo(estado, hoje, aleatorio = Math.random) {
  const todas = separadas(estado);
  const faltam = todas.filter((p) => !pronta(estado, p.hanzi, hoje));
  if (!faltam.length) for (const p of todas) estado.intensivo[p.hanzi] = { seguidos: 0, dia: hoje };
  return sortear(faltam.length ? faltam : todas, Infinity, aleatorio).map((p) => idCartao('escrever', p.hanzi));
}

/**
 * Devolve a nova fila e o que `desfazerIntensivo` precisa. Acertar não adia a revisão marcada;
 * errar conta como erro, e palavra nunca praticada entra na agenda de Escrever.
 */
export function responderIntensivo(estado, fila, certo, hoje) {
  const [id, ...resto] = fila;
  const hz = id.slice(id.indexOf(':') + 1);
  const volta = { id, fila, antes: estado.intensivo[hz], agenda: null };
  anotar(estado, hz, certo, hoje);
  if (!certo || !estado.cartoes[id]) volta.agenda = responder(estado, id, certo, hoje);
  if (!certo) resto.splice(VOLTA_APOS, 0, id);
  else if (!pronta(estado, hz, hoje)) resto.push(id);
  return { fila: resto, volta };
}

const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LINHAS = LER.map((p) => [p, semAcento(p.pinyin).replace(/[\s']/g, ''), semAcento(p.pt)]);
/** Busca por hanzi, pinyin sem tom ou português. Com hanzi, aceita uma lista colada. */
export function buscar(texto) {
  const t = semAcento(texto.trim());
  if (!t) return [];
  const hanzis = texto.match(/[\u4e00-\u9fff]+/g);
  if (hanzis?.length > 1) {
    const s = new Set(hanzis);
    return LER.filter((p) => s.has(p.hanzi));
  }
  if (hanzis) return LER.filter((p) => p.hanzi.includes(hanzis[0]));
  const junto = t.replace(/[\s']/g, '');
  return LINHAS.filter(([, py, pt]) => py.startsWith(junto) || pt.includes(t)).map(([p]) => p);
}
/** Da lista colada, o que não existe no curso. */
export function naoAchadas(texto) {
  const hanzis = texto.match(/[\u4e00-\u9fff]+/g) || [];
  return hanzis.length > 1 ? [...new Set(hanzis)].filter((x) => !POR_HANZI.has(x)) : [];
}
