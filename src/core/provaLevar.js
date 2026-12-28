/**
 * Levar o progresso de um aparelho para outro por arquivo. Junta, não substitui: em cada palavra vale o estudo
 * mais recente. Reservadas e intensivo são escolhas, não estudo: valem as de quem enviou.
 */
import { palavraDe } from './prova.js';
import { valido } from './provaDados.js';

const TIPO = 'mandarim-progresso';
const objeto = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const dia = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);

export const empacotar = (estado) => JSON.stringify({ tipo: TIPO, estado });

export function ler(texto) {
  let x = null;
  try { x = JSON.parse(texto); } catch { /* cai no erro abaixo */ }
  if (x?.tipo !== TIPO || !valido(x.estado)) throw new Error('Este arquivo não é o progresso do app. Escolha o arquivo "mandarim-progresso".');
  return x.estado;
}

/** O registro estudado por último; no mesmo dia, o que tem mais respostas. */
export function maisRecente(a, b, vezes) {
  if (!a || !b) return a || b;
  if (a.ultimo !== b.ultimo) return a.ultimo > b.ultimo ? a : b;
  return vezes(b) > vezes(a) ? b : a;
}
const juntar = (a = {}, b = {}, escolher) => Object.fromEntries(
  [...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, escolher(a[k], b[k])]));
export const maior = (a, b) => (objeto(a) || objeto(b) ? juntar(a, b, maior) : Math.max(a || 0, b || 0));

/** Muda `aqui` no lugar. Devolve quantas palavras vieram ou foram atualizadas, e o estado anterior para desfazer. */
export function receber(aqui, recebido) {
  const antes = structuredClone(aqui);
  const vem = structuredClone(recebido);
  // Versão diferente do app pode trazer palavra que este não conhece.
  const cartoes = Object.fromEntries(Object.entries(vem.cartoes)
    .filter(([id, c]) => /^(ler|escrever|solto):/.test(id) && palavraDe(id) && objeto(c) && dia(c.ultimo) && dia(c.vence)));
  const frases = Object.fromEntries(Object.entries(vem.frases || {}).filter(([, f]) => objeto(f) && dia(f.ultimo) && dia(f.vence)));
  aqui.cartoes = juntar(aqui.cartoes, cartoes, (a, b) => maisRecente(a, b, (c) => c.certos + c.erros));
  aqui.frases = juntar(aqui.frases, frases, (a, b) => maisRecente(a, b, (f) => f.vezes));
  // O maior dos dois, não a soma: receber o mesmo arquivo duas vezes não pode mudar nada.
  aqui.dias = juntar(aqui.dias, vem.dias, maior);
  for (const k of ['contador', 'treinos', 'treinosEscrever']) if (aqui[k] || vem[k]) aqui[k] = Math.max(aqui[k] || 0, vem[k] || 0);
  for (const k of ['reservadas', 'intensivo']) aqui[k] = objeto(vem[k]) ? vem[k] : {};
  const mudou = Object.keys(aqui.cartoes).filter((id) => JSON.stringify(aqui.cartoes[id]) !== JSON.stringify(antes.cartoes[id])).length;
  return { mudou, antes };
}
