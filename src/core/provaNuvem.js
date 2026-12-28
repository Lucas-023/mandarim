/**
 * Mesmo progresso de ler e escrever em todos os aparelhos, por um arquivo no repositório PRIVADO do GitHub.
 * Mesclagem de três vias: `base` é o que os dois lados tinham em comum na última vez. Só um lado mudou, vale ele
 * (inclusive apagar ou desfazer); os dois mudaram, vale o estudo mais recente.
 */
import { palavraDe } from './prova.js';
import { valido } from './provaDados.js';
import { compactar, descompactar, podeCompactar } from './compactar.js';
import { maisRecente, maior } from './provaLevar.js';

export const ARQUIVO = 'ler-escrever.json';
const TIPO = 'ler-escrever';
const TENTATIVAS = 3;
const MAPAS = ['cartoes', 'frases', 'dias', 'reservadas', 'intensivo'];
const CONTADORES = ['contador', 'treinos', 'treinosEscrever'];

/** Mesmo conteúdo em outra ordem dá o mesmo texto. */
function texto(v) {
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] != null).sort().map((k) => `${k}:${texto(v[k])}`).join(',')}}`;
  return JSON.stringify(v) ?? '';
}
const igual = (a, b) => texto(a) === texto(b);
/** Empate decidido igual nos dois aparelhos: senão cada um enviaria o seu para sempre. */
const desempatar = (a, b) => (texto(a) >= texto(b) ? a : b);
const recente = (vezes) => (a, b) => (a.ultimo === b.ultimo && vezes(a) === vezes(b) ? desempatar(a, b) : maisRecente(a, b, vezes));
const OS_DOIS = {
  cartoes: recente((c) => c.certos + c.erros),
  frases: recente((f) => f.vezes),
  dias: maior,
  reservadas: desempatar,
  intensivo: (a, b) => (String(a.dia) !== String(b.dia) ? (String(a.dia || '') > String(b.dia || '') ? a : b)
    : a.seguidos !== b.seguidos ? (a.seguidos > b.seguidos ? a : b) : desempatar(a, b)),
};

function tres(base = {}, aqui = {}, la = {}, osDois) {
  const novo = {};
  for (const k of new Set([...Object.keys(aqui), ...Object.keys(la)])) {
    const [b, a, l] = [base[k], aqui[k], la[k]];
    const v = igual(a, l) || igual(l, b) ? a : igual(a, b) ? l : a == null || l == null ? a ?? l : osDois(a, l);
    if (v != null) novo[k] = v;
  }
  return novo;
}

const soEstudo = (e) => Object.fromEntries([...MAPAS.map((k) => [k, e[k] || {}]), ...CONTADORES.map((k) => [k, e[k] || 0])]);
export function fundir(base, aqui, la) {
  const novo = {};
  for (const k of MAPAS) novo[k] = tres(base?.[k], aqui[k], la[k], OS_DOIS[k]);
  for (const k of CONTADORES) novo[k] = Math.max(aqui[k] || 0, la[k] || 0);
  return structuredClone(novo);
}

export async function empacotar(estado) {
  const json = JSON.stringify(soEstudo(estado));
  return JSON.stringify(podeCompactar() ? { tipo: TIPO, gzip: await compactar(json) } : { tipo: TIPO, estado: JSON.parse(json) });
}
export async function desempacotar(conteudo) {
  const p = JSON.parse(conteudo);
  const e = p.gzip ? JSON.parse(await descompactar(p.gzip)) : p.estado;
  if (p.tipo !== TIPO || !valido(e)) throw new Error('o arquivo não é o progresso deste app');
  // Descartar o desconhecido faria o outro aparelho entender que foi apagado.
  if (Object.keys(e.cartoes).some((id) => !palavraDe(id))) throw new Error('o outro aparelho usa uma versão mais nova; feche e abra o app');
  return e;
}

/**
 * @param cliente     { ler(arquivo), gravarSe(arquivo, texto, mensagem, sha) }
 * @param estado      o objeto vivo; só muda se `podeAplicar()` no momento em que a rede responde
 * @param base        { ler(), gravar(estado) }
 * @returns {Promise<{ok, recebeu, enviou, error?}>}
 */
export async function sincronizar(cliente, { estado, base, podeAplicar = () => true }) {
  let recebeu = false;
  for (let i = 0; i < TENTATIVAS; i += 1) {
    const arq = await cliente.ler(ARQUIVO);
    if (!arq.ok) return { ok: false, recebeu, enviou: false, error: arq.error };
    let la = null;
    if (arq.existe) {
      try { la = await desempacotar(arq.texto); } catch (err) {
        return { ok: false, recebeu, enviou: false, error: `não li o progresso da internet: ${err.message}` };
      }
    }
    // Daqui até o envio não há espera: uma resposta dada no meio não se perde.
    const comum = base.ler();
    const novo = la ? fundir(comum, estado, la) : structuredClone(soEstudo(estado));
    const daqui = structuredClone(soEstudo(estado));
    if (la && podeAplicar()) {
      if (!igual(novo, daqui)) { Object.assign(estado, structuredClone(novo)); recebeu = true; }
      base.gravar(soEstudo(la));
    }
    if (la && igual(novo, soEstudo(la))) return { ok: true, recebeu, enviou: false };
    const aplicado = igual(novo, soEstudo(estado));
    const g = await cliente.gravarSe(ARQUIVO, await empacotar(novo), 'progresso de ler e escrever', arq.sha);
    if (g.ok) {
      if (aplicado) base.gravar(novo);
      // No meio de um exercício, o que veio de lá ainda não entrou aqui: em comum, só o que saiu daqui.
      else base.gravar({ ...soEstudo(comum || {}), ...Object.fromEntries(MAPAS.map((k) => [k, soIguais(comum?.[k], daqui[k], novo[k])])) });
      return { ok: true, recebeu, enviou: true };
    }
    if (g.status !== 409 && g.status !== 422) return { ok: false, recebeu, enviou: false, error: g.error };
  }
  return { ok: false, recebeu, enviou: false, error: 'o outro aparelho está enviando agora; tento de novo depois' };
}
function soIguais(comum = {}, daqui, novo) {
  const r = { ...comum };
  for (const k of new Set([...Object.keys(comum), ...Object.keys(novo), ...Object.keys(daqui)])) {
    if (!igual(daqui[k], novo[k])) continue;
    if (novo[k] == null) delete r[k]; else r[k] = novo[k];
  }
  return r;
}

/** No computador, o servidor local fala com o repositório pela chave SSH que já existe: nada para configurar. */
export function clienteServidor({ buscar = fetch } = {}) {
  const chamar = async (opcoes) => {
    try {
      const r = await buscar('/api/nuvem', { cache: 'no-store', ...opcoes });
      if (r.status === 404) return { ok: false, status: 404, error: 'o servidor do computador é de antes desta novidade: feche-o e abra de novo' };
      const corpo = await r.json().catch(() => ({}));
      return r.ok ? { ok: true, ...corpo } : { ok: false, status: r.status, error: corpo.error || `HTTP ${r.status}` };
    } catch { return { ok: false, status: 0, error: 'o servidor do computador não respondeu' }; }
  };
  return {
    ler: () => chamar({}),
    gravarSe: (_, conteudo, mensagem, sha) => chamar({
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto: conteudo, sha }),
    }),
  };
}
