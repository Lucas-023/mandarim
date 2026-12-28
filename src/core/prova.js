/**
 * Ler e escrever o vocabulário do curso até 11/01/2027. Lógica pura, sem DOM.
 *
 * Dois tipos de cartão: `ler:汉字` (vê o hanzi, diz som e sentido) e `escrever:汉字`
 * (vê português e pinyin, escreve no papel). O agendamento é próprio, não o FSRS do
 * Baralho: aqui existe data final, e tudo precisa reaparecer entre 8 e 10 de janeiro.
 */
import { LICOES } from './content/vocabLicoes.js';
import { FRASES } from './content/frasesCurso.js';
import { PECAS, SENTIDOS, LOGICA } from './content/pecasPalavras.js';
import { addDays } from './xp.js';

export const DIA_FINAL = '2027-01-11';
export const FIM_NOVAS = '2027-01-04';
export const RETA_FINAL = ['2027-01-08', '2027-01-09', '2027-01-10'];
/** Dias até a próxima revisão, pelo nível depois de acertar. */
const INTERVALOS = [0, 1, 2, 3, 4];
/** Quem errou volta depois de tantas respostas. */
const VOLTA_APOS = 8;

const todas = LICOES.flatMap((l) => {
  const ps = l.palavras.filter((p) => !p.pronuncia).map((p) => ({
    hanzi: p.hanzi, pinyin: p.pinyin, pt: p.pt, nota: p.nota || '', licao: l.numero, oficial: !p.extra,
    frase: FRASES.get(p.hanzi) || null,
  }));
  return [...ps.filter((p) => p.oficial), ...ps.filter((p) => !p.oficial)];
});
export const LER = todas;
export const ESCREVER = todas.filter((p) => p.oficial);
/** Caracteres soltos: os que o curso só mostra dentro de palavras e que têm sentido próprio. */
export const SOLTOS = PECAS.filter((p) => p.cartao);
export const LISTAS = { ler: LER, escrever: ESCREVER, solto: SOLTOS };
const POR_HANZI = new Map(todas.map((p) => [p.hanzi, p]));
const SOLTO_POR_HANZI = new Map(SOLTOS.map((p) => [p.hanzi, p]));
const COM_CARACTERE = new Map(SOLTOS.map((s) => [s.hanzi, todas.filter((p) => p.hanzi.includes(s.hanzi))]));
/** Soltos novos por dia. É apoio: não tem prazo nem precisa cobrir todos. */
const SOLTOS_POR_DIA = 10;

export const idCartao = (modo, hanzi) => `${modo}:${hanzi}`;
export const palavraDe = (id) => (id.startsWith('solto:') ? SOLTO_POR_HANZI : POR_HANZI).get(id.slice(id.indexOf(':') + 1));

/**
 * Reservadas: palavras que ele deixou para depois das importantes (`estado.reservadas[汉字]`). Somem de todas as filas,
 * em Ler e em Escrever, sem perder o progresso. Um caractere solto sai junto quando todas as palavras dele saíram.
 */
export function reservada(estado, id) {
  const r = estado.reservadas;
  if (!r) return false;
  const hz = id.slice(id.indexOf(':') + 1);
  return id.startsWith('solto:') ? COM_CARACTERE.get(hz).every((p) => r[p.hanzi]) : Boolean(r[hz]);
}
export function reservar(estado, hanzi) {
  estado.reservadas = { ...estado.reservadas, [hanzi]: true };
}
export function devolver(estado, hanzi) {
  delete estado.reservadas?.[hanzi];
}
/** Na ordem em que foram reservadas. */
export const reservadas = (estado) => Object.keys(estado.reservadas || {}).map((hz) => POR_HANZI.get(hz)).filter(Boolean);

/** Traz as `n` primeiras e abre vaga hoje para as que ainda não foram vistas. */
export function devolverLote(estado, hoje, n = 10) {
  const lote = reservadas(estado).slice(0, n);
  for (const p of lote) devolver(estado, p.hanzi);
  for (const [modo, lista] of [['ler', LER], ['escrever', ESCREVER]]) {
    const novas = lote.filter((p) => lista.includes(p) && !estado.cartoes[idCartao(modo, p.hanzi)]).length;
    const falta = novas - metaNovas(estado, modo, hoje).vagas;
    if (falta > 0) adiantar(estado, modo, hoje, falta);
  }
  return lote;
}

const sentidoDe = (c) => SENTIDOS.get(c) || POR_HANZI.get(c)?.pt.split(/[;(]/)[0].trim();
/** 代词 → [代 "substituir", 词 "palavra"] e a ligação entre eles. `null` se não há o que dividir. */
export function explicar(hanzi) {
  const cs = [...new Set(hanzi)];
  if (cs.length < 2) return null;
  return { partes: cs.map((c) => ({ hanzi: c, pt: sentidoDe(c) })), logica: LOGICA[hanzi] || '' };
}

/** Palavras do curso com este caractere, as já vistas em Ler primeiro. */
export function palavrasCom(estado, c) {
  const vista = (p) => (estado.cartoes[idCartao('ler', p.hanzi)] ? 0 : 1);
  return [...COM_CARACTERE.get(c)].sort((a, b) => vista(a) - vista(b));
}

/** Ele citou estes pelo nome (代词, 动词, 副词, 量词): vêm antes de todos. */
const PEDIDOS = '代动副量';

/** Depois dos pedidos, os soltos das palavras que ele mais erra em Ler, depois os que servem a mais palavras. */
function soltosPorUtilidade(estado) {
  const peso = new Map(SOLTOS.map((s) => {
    const ps = COM_CARACTERE.get(s.hanzi);
    const erros = ps.reduce((n, p) => n + (estado.reservadas?.[p.hanzi] ? 0 : estado.cartoes[idCartao('ler', p.hanzi)]?.erros || 0), 0);
    return [s, (PEDIDOS.includes(s.hanzi) ? 1000 : 0) + 3 * erros + ps.length];
  }));
  return [...SOLTOS].sort((a, b) => peso.get(b) - peso.get(a));
}

export function estadoVazio() {
  return { versao: 1, salvoEm: null, contador: 0, cartoes: {}, dias: {} };
}

function hash(texto) {
  let n = 2166136261;
  for (const c of texto) n = Math.imul(n ^ c.codePointAt(0), 16777619);
  return n >>> 0;
}

export function diasEntre(a, b) {
  const utc = (s) => Date.UTC(...s.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0)));
  return Math.round((utc(b) - utc(a)) / 86400000);
}

export function diaDe(estado, hoje) {
  return estado.dias[hoje] || { ler: 0, escrever: 0, erros: 0, extra: {} };
}

const doModo = (estado, modo) => Object.entries(estado.cartoes)
  .filter(([id]) => id.startsWith(`${modo}:`) && !reservada(estado, id));
/** A lista do modo, sem as reservadas. */
const ativas = (estado, modo) => LISTAS[modo].filter((p) => !reservada(estado, idCartao(modo, p.hanzi)));

/** Quantas palavras novas cabem hoje: o que falta, dividido pelos dias que restam. */
export function metaNovas(estado, modo, hoje) {
  const cartaoDe = (p) => estado.cartoes[idCartao(modo, p.hanzi)];
  const feitas = LISTAS[modo].filter((p) => cartaoDe(p)?.visto === hoje).length;
  const faltam = ativas(estado, modo).filter((p) => !cartaoDe(p)).length;
  const fim = hoje <= FIM_NOVAS ? FIM_NOVAS : RETA_FINAL.at(-1);
  const dias = diasEntre(hoje, fim) + 1;
  const base = modo === 'solto' ? (hoje <= FIM_NOVAS ? SOLTOS_POR_DIA : 0) : dias > 0 ? Math.ceil((faltam + feitas) / dias) : 0;
  const vagas = Math.min(faltam, Math.max(0, base + (diaDe(estado, hoje).extra?.[modo] || 0) - feitas));
  return { porDia: base, feitas, faltam, vagas };
}

/** Pede mais novas hoje, a partir do que já foi feito. */
export function adiantar(estado, modo, hoje, n = 10) {
  const dia = structuredClone(diaDe(estado, hoje));
  dia.extra = { ...dia.extra, [modo]: (dia.extra?.[modo] || 0) + n };
  estado.dias[hoje] = dia;
}

export function fila(estado, modo, hoje) {
  const revisoes = [];
  const refazer = [];
  for (const [id, c] of doModo(estado, modo)) {
    if (c.vence > hoje) continue;
    if (c.volta != null && c.ultimo === hoje) refazer.push(id);
    else revisoes.push(id);
  }
  // Embaralhada por dia: na ordem da lição, uma palavra entregaria a seguinte.
  revisoes.sort((a, b) => hash(hoje + a) - hash(hoje + b));
  refazer.sort((a, b) => estado.cartoes[a].volta - estado.cartoes[b].volta);
  const novas = (modo === 'solto' ? soltosPorUtilidade(estado) : LISTAS[modo])
    .filter((p) => !estado.cartoes[idCartao(modo, p.hanzi)] && !reservada(estado, idCartao(modo, p.hanzi)))
    .slice(0, metaNovas(estado, modo, hoje).vagas).map((p) => idCartao(modo, p.hanzi));
  return { revisoes, refazer, novas, total: revisoes.length + refazer.length + novas.length };
}

export function proximo(estado, modo, hoje) {
  const { revisoes, refazer, novas } = fila(estado, modo, hoje);
  if (refazer.length && estado.cartoes[refazer[0]].volta <= estado.contador) return refazer[0];
  return revisoes[0] ?? novas[0] ?? refazer[0] ?? null;
}

function vencimento(id, nivel, hoje) {
  const d = addDays(hoje, INTERVALOS[nivel]);
  // O que passaria da data volta na reta final, espalhado para não cair tudo no dia 10.
  if (hoje < RETA_FINAL[0] && d > RETA_FINAL.at(-1)) return RETA_FINAL[hash(id) % RETA_FINAL.length];
  return d;
}

/** Registra a resposta e devolve o necessário para `desfazer`. */
export function responder(estado, id, certo, hoje) {
  const antes = estado.cartoes[id];
  const modo = id.slice(0, id.indexOf(':'));
  const volta = { id, cartao: antes ? { ...antes } : null, contador: estado.contador, hoje, dia: estado.dias[hoje] ? structuredClone(estado.dias[hoje]) : null };
  const c = antes ? { ...antes } : { nivel: 0, visto: hoje, seguidos: 0, certos: 0, erros: 0 };
  const primeiraDoDia = c.ultimo !== hoje;
  estado.contador += 1;
  if (certo) {
    // Acertar de primeira uma palavra nova é sinal de que já era conhecida.
    c.nivel = Math.min(INTERVALOS.length - 1, antes ? c.nivel + 1 : 2);
    c.certos += 1;
    if (primeiraDoDia) c.seguidos += 1;
    c.volta = null;
    c.vence = vencimento(id, c.nivel, hoje);
  } else {
    c.nivel = 0;
    delete c.facil;
    c.erros += 1;
    c.seguidos = 0;
    c.erradoEm = hoje;
    c.volta = estado.contador + VOLTA_APOS;
    c.vence = hoje;
  }
  c.ultimo = hoje;
  estado.cartoes[id] = c;
  const dia = structuredClone(diaDe(estado, hoje));
  dia[modo] = (dia[modo] || 0) + 1;
  if (!certo) dia.erros += 1;
  estado.dias[hoje] = dia;
  return volta;
}

export function desfazer(estado, volta) {
  if (volta.cartao) estado.cartoes[volta.id] = volta.cartao;
  else delete estado.cartoes[volta.id];
  if (volta.dia) estado.dias[volta.hoje] = volta.dia;
  else delete estado.dias[volta.hoje];
  estado.contador = volta.contador;
}

/** Traz para mais perto o que foi marcado quando os intervalos eram maiores. Devolve se mudou algo. */
export function ajustarAgenda(estado) {
  let mudou = false;
  for (const [id, c] of Object.entries(estado.cartoes)) {
    const d = vencimento(id, c.nivel, c.ultimo);
    if (d < c.vence) { c.vence = d; mudou = true; }
  }
  return mudou;
}

/**
 * "Muito fácil": fica fora dos próximos 3 a 5 treinos (varia por palavra, para não voltarem todas juntas).
 * Só vale para o treino livre; a revisão marcada não muda. Errar tira a marca.
 */
export function marcarFacil(estado, id) {
  const feitos = treinosDe(estado, id.slice(0, id.indexOf(':')));
  estado.cartoes[id] = { ...estado.cartoes[id], facil: feitos + 4 + (hash(id) % 3) };
}

/** Ler e Escrever contam separado: treinar um não traz de volta as fáceis do outro. */
const campoTreinos = (modo) => (modo === 'escrever' ? 'treinosEscrever' : 'treinos');
const treinosDe = (estado, modo) => estado[campoTreinos(modo)] || 0;

/** Chamado na primeira resposta de cada treino: abrir e sair não conta. Sem nenhuma marcada, não há o que contar. */
export function contarTreino(estado, modo = 'ler') {
  if (faceis(estado, modo).marcadas) estado[campoTreinos(modo)] = treinosDe(estado, modo) + 1;
}

/** Quantas estão marcadas e quantas ficam fora do próximo treino. */
export function faceis(estado, modo) {
  const marcadas = doModo(estado, modo).filter(([, c]) => c.facil != null);
  return { marcadas: marcadas.length, fora: marcadas.filter(([, c]) => foraDoTreino(estado, modo, c)).length };
}
const foraDoTreino = (estado, modo, c) => c.facil != null && c.facil > treinosDe(estado, modo) + 1;

/** Treino livre: o que já foi visto, menos as muito fáceis em descanso; as de hoje e as mais fracas primeiro. */
export function treinar(estado, modo, hoje) {
  const peso = (c) => (c.visto === hoje || c.erradoEm === hoje ? 0 : 1 + c.seguidos);
  return sortear(doModo(estado, modo).filter(([, c]) => !foraDoTreino(estado, modo, c)), Infinity).sort((a, b) => peso(a[1]) - peso(b[1])).map(([id]) => id);
}

/** Firme = acertou de primeira em dois dias diferentes, sem errar no meio. */
export const firme = (c) => Boolean(c) && c.seguidos >= 2;

export function resumo(estado, modo) {
  const cs = ativas(estado, modo).map((p) => estado.cartoes[idCartao(modo, p.hanzi)]);
  return { total: cs.length, vistas: cs.filter(Boolean).length, firmes: cs.filter(firme).length };
}

/** Por lição: quanto já foi visto e em que dia as novas acabam, no ritmo atual. */
export function calendario(estado, hoje) {
  const calc = (modo) => {
    const { porDia, feitas } = metaNovas(estado, modo, hoje);
    let pos = feitas;
    return new Map(LICOES.map((l) => {
      const ps = ativas(estado, modo).filter((p) => p.licao === l.numero);
      const vistas = ps.filter((p) => estado.cartoes[idCartao(modo, p.hanzi)]).length;
      pos += ps.length - vistas;
      const ate = vistas === ps.length || !porDia ? null : addDays(hoje, Math.floor((pos - 1) / porDia));
      return [l.numero, { total: ps.length, vistas, ate }];
    }));
  };
  const ler = calc('ler');
  const escrever = calc('escrever');
  return LICOES.map((l) => ({ licao: l.numero, ler: ler.get(l.numero), escrever: escrever.get(l.numero) }));
}

export function maisErradas(estado, n = 12) {
  return Object.entries(estado.cartoes).filter(([id, c]) => c.erros >= 2 && !firme(c) && !reservada(estado, id))
    .sort((a, b) => b[1].erros - a[1].erros).slice(0, n)
    .map(([id, c]) => ({ id, modo: id.slice(0, id.indexOf(':')), palavra: palavraDe(id), erros: c.erros }));
}

export const errosDeHoje = (estado, hoje) =>
  doModo(estado, 'escrever').filter(([, c]) => c.erradoEm === hoje).map(([id]) => palavraDe(id));

/** O que ele já pode escrever: as praticadas, mais os extras feitos só com esses caracteres. */
export function escreviveis(estado) {
  const vistas = doModo(estado, 'escrever').map(([id]) => palavraDe(id));
  const chars = new Set(vistas.flatMap((p) => [...p.hanzi]));
  return ativas(estado, 'ler').filter((p) => estado.cartoes[idCartao('escrever', p.hanzi)] || [...p.hanzi].every((c) => chars.has(c)));
}

export function sortear(lista, n, aleatorio = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/** Ditado corrigido: só o erro muda a agenda. Extra errado entra na lista de escrita. */
export function corrigirDitado(estado, erradas, hoje) {
  for (const p of erradas) responder(estado, idCartao('escrever', p.hanzi), false, hoje);
}
