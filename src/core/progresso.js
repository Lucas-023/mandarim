/**
 * Sincronia do progresso entre aparelhos (celular ↔ computador), pelo mesmo repositório
 * PRIVADO da caixa postal. Desligada até o aluno ligar em cada aparelho: aqui vai o estado
 * de estudo inteiro (respostas, cartões, conversas registradas), não só o briefing.
 *
 *   baixa progresso.json ──▶ mescla com o daqui (merge.js) ──▶ guarda ──▶ envia se mudou
 *
 * - Nunca sobrescreve o que não conseguiu ler: arquivo ilegível é erro, não "vazio".
 * - O envio leva o sha lido; se o outro aparelho gravou no meio, relê e mescla de novo.
 * - `state.conta` marca um recomeço pedido nas Configurações. Conta mais nova substitui a
 *   mais velha em vez de mesclar: senão o outro aparelho devolveria tudo o que foi zerado.
 */
import { mergeStates } from './merge.js';
import { migrate, SCHEMA_VERSION } from './storage.js';

export const ARQUIVO = 'progresso.json';
/** O que é deste aparelho (tela em andamento): não viaja e não é trocado pela sincronia. */
const DO_APARELHO = ['activeSession', 'placementInProgress', 'workspace', 'ankiStats'];
const TENTATIVAS = 3;

const bytesParaB64 = (bytes) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const b64ParaBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function passar(bytes, transformador) {
  const fluxo = new Blob([bytes]).stream().pipeThrough(transformador);
  return new Uint8Array(await new Response(fluxo).arrayBuffer());
}

/** O estado sem o que é do aparelho nem o que se reconstrói sozinho (cartões nunca vistos). */
export function enxugar(state) {
  const s = { ...state };
  for (const k of DO_APARELHO) delete s[k];
  const { treino, ...deck } = state.deck || {};
  s.deck = {
    ...deck,
    cartoes: (deck.cartoes || []).filter((c) => c.estado !== 'novo' || c.reps > 0 || c.suspenso || c.alteradoEm),
    registro: (deck.registro || []).map(({ anterior, agendaAnterior, ...r }) => r),
  };
  return s;
}

/** Texto estável: mesma informação em outra ordem dá o mesmo texto. */
function canonico(v) {
  if (Array.isArray(v)) return `[${v.map(canonico).sort().join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).filter((k) => v[k] != null).sort().map((k) => `${k}:${canonico(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? '';
}

export function assinatura(state) {
  const { updatedAt, createdAt, ...resto } = enxugar(state);
  return canonico(resto);
}

export async function empacotar(state) {
  const json = JSON.stringify(enxugar(state));
  if (typeof CompressionStream === 'undefined') return JSON.stringify({ versao: 1, estado: JSON.parse(json) });
  const gz = await passar(new TextEncoder().encode(json), new CompressionStream('gzip'));
  return JSON.stringify({ versao: 1, gzip: bytesParaB64(gz) });
}

/** Lança se o conteúdo não for um estado do app. */
export async function desempacotar(texto) {
  const pacote = JSON.parse(texto);
  let estado = pacote.estado;
  if (pacote.gzip) {
    if (typeof DecompressionStream === 'undefined') throw new Error('este navegador é antigo demais para ler o progresso');
    estado = JSON.parse(new TextDecoder().decode(await passar(b64ParaBytes(pacote.gzip), new DecompressionStream('gzip'))));
  }
  const listas = ['cardDrafts', 'xpEvents', 'skillEvidence', 'packs'];
  if (!estado || estado.schemaVersion !== SCHEMA_VERSION || listas.some((k) => !Array.isArray(estado[k]))
    || !Array.isArray(estado.deck?.cartoes) || !Array.isArray(estado.deck?.registro)) {
    throw new Error('o arquivo de progresso não é deste app');
  }
  return estado;
}

/** O estado deste aparelho depois de conhecer o `remoto`. Não altera nenhum dos dois. */
export function fundir(local, remoto) {
  const contaL = local.conta || '';
  const contaR = remoto.conta || '';
  if (contaL > contaR) return { state: local, substituiu: false };
  const manter = (novo) => {
    for (const k of DO_APARELHO) novo[k] = local[k];
    return novo;
  };
  if (contaR > contaL) return { state: manter(migrate(structuredClone(remoto))), substituiu: true };

  const novo = manter(mergeStates(structuredClone(local), structuredClone(remoto)).state);
  // A mesclagem descarta o treino e o "desfazer"; aqui este aparelho continua em uso.
  if (local.deck?.treino) novo.deck.treino = local.deck.treino;
  const daqui = new Map((local.deck?.registro || []).filter((r) => r.anterior).map((r) => [r.id, r]));
  novo.deck.registro = novo.deck.registro.map((r) => daqui.get(r.id) || r);
  return { state: novo, substituiu: false };
}

/**
 * @param lerEstado  () => estado de agora (pode ter mudado durante a rede)
 * @param aplicar    (novo, {substituiu}) => false para recusar; só é chamada quando há algo novo
 * @returns {Promise<{ok, recebeu, enviou, error?}>}
 */
export async function sincronizarProgresso(cliente, { lerEstado, aplicar }) {
  let recebeu = false;
  for (let i = 0; i < TENTATIVAS; i += 1) {
    const arq = await cliente.ler(ARQUIVO);
    if (!arq.ok) return { ok: false, recebeu, enviou: false, error: arq.error };
    let remoto = null;
    if (arq.existe) {
      try {
        remoto = await desempacotar(arq.texto);
      } catch (err) {
        return { ok: false, recebeu, enviou: false, error: `progresso na nuvem ilegível (${err.message}); nada foi apagado` };
      }
    }
    // Daqui até `aplicar` não há espera: uma resposta dada no meio não se perde.
    const local = lerEstado();
    let atual = local;
    if (remoto) {
      const r = fundir(local, remoto);
      if (r.state !== local && assinatura(r.state) !== assinatura(local)) {
        // Recusado (exercício aberto): parar aqui, senão enviaríamos o estado sem o que veio do outro.
        if (aplicar(r.state, { substituiu: r.substituiu }) === false) return { ok: true, recebeu, enviou: false };
        atual = lerEstado();
        recebeu = true;
      }
      if (assinatura(atual) === assinatura(remoto)) return { ok: true, recebeu, enviou: false };
    }
    const g = await cliente.gravarSe(ARQUIVO, await empacotar(atual), 'progresso', arq.sha);
    if (g.ok) return { ok: true, recebeu, enviou: true };
    if (g.status !== 409 && g.status !== 422) return { ok: false, recebeu, enviou: false, error: g.error };
  }
  return { ok: false, recebeu, enviou: false, error: 'o outro aparelho está gravando agora; tento de novo depois' };
}
