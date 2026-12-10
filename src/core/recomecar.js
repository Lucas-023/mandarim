/**
 * Recomeço da conta (pedido do aluno em 2026-12-10): zera perfil, nivelamento, XP,
 * histórico e agendamento, e deixa no Baralho TODAS as palavras do curso, como
 * cartões novos. Ele disse que não sabe o que domina de nenhuma lição, então nada
 * entra como "já sabido".
 *
 * Nunca roda sozinho: a tela de início oferece, e o estado anterior fica guardado
 * neste aparelho (guardarCopia) até o próximo recomeço.
 */
import { emptyState } from './storage.js';
import { incorporarCurso } from './curso.js';
import { dayKey } from './xp.js';

export const CHAVE_COPIA = 'mandarin-quest:antes-do-recomeco';
/** São 484 palavras: 15 por dia (o padrão) levaria dois meses. */
const NOVOS_POR_DIA = 20;

/**
 * @param contaNova recomeço pedido nas Configurações: com a sincronia ligada, zera também
 *   os outros aparelhos (progresso.js). O da tela de entrada não: lá pode ser só um
 *   navegador antigo, que apagaria o progresso do celular.
 */
export function recomecar(antigo, { nome, agora = new Date(), contaNova = false } = {}) {
  const novo = emptyState(agora.toISOString());
  novo.profile.name = (nome ?? antigo?.profile?.name ?? '').trim();
  novo.profile.onboardingDone = true;
  // Integrações (Anki, geração) continuam; metas e regras de XP voltam ao padrão.
  novo.settings = { ...novo.settings, ...(antigo?.settings || {}), dailyGoalXp: novo.settings.dailyGoalXp, xpRules: null };
  novo.deck.config = { novosPorDia: NOVOS_POR_DIA };
  // Sem isto, a caixa postal (ou o servidor) devolveria os pacotes antigos ao baralho zerado.
  if (antigo?.packs?.length) novo.recomecadoEm = dayKey(agora);
  if (contaNova) novo.conta = agora.toISOString();
  else if (antigo?.conta) novo.conta = antigo.conta;
  incorporarCurso(novo, { agora, tudoNovo: true });
  return novo;
}

const armazem = () => { try { return globalThis.localStorage || null; } catch { return null; } };

/** @returns {boolean} se a cópia foi mesmo gravada */
export function guardarCopia(state, storage = armazem()) {
  try {
    storage.setItem(CHAVE_COPIA, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function lerCopia(storage = armazem()) {
  try {
    return JSON.parse(storage.getItem(CHAVE_COPIA)) || null;
  } catch {
    return null;
  }
}
