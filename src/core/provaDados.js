/**
 * Onde o progresso mora: data/prova.json pelo servidor local, e sempre uma cópia no
 * navegador. É separado de data/state.json (o app completo), que esta versão não toca.
 */
import { estadoVazio } from './prova.js';

export const CHAVE = 'mandarim-prova-v1';
export const valido = (e) => Boolean(e && typeof e === 'object' && e.cartoes && e.dias);

export async function carregar({ buscar = fetch, local = localStorage } = {}) {
  let guardado = null;
  try { guardado = JSON.parse(local.getItem(CHAVE)); } catch { /* sem cópia legível */ }
  if (!valido(guardado)) guardado = null;
  let servidor = false;
  let aviso = null;
  let doArquivo = null;
  try {
    const r = await buscar('/api/prova', { cache: 'no-store' });
    if (r.ok) {
      doArquivo = await r.json();
      if (doArquivo !== null && !valido(doArquivo)) throw new Error('arquivo ilegível');
      servidor = true;
    } else if (r.status !== 404) throw new Error(`HTTP ${r.status}`);
  } catch (err) {
    doArquivo = null;
    aviso = `Não li o arquivo de progresso (${err.message}). Usando a cópia deste navegador.`;
  }
  const maisNovo = [guardado, doArquivo].filter(Boolean).sort((a, b) => String(b.salvoEm).localeCompare(String(a.salvoEm)))[0];
  // O navegador pode ter estudo que o arquivo não recebeu (servidor parado, chave faltando).
  const enviar = servidor && Boolean(guardado) && maisNovo === guardado && guardado.salvoEm !== doArquivo?.salvoEm;
  return { estado: maisNovo || estadoVazio(), servidor, aviso, enviar };
}

/** Grava na hora no navegador e enfileira no arquivo; só o estado mais recente importa. */
export function gravador({ servidor, avisar = () => {}, buscar = fetch, local = localStorage }) {
  let pendente = null;
  let enviando = null;
  const enviar = async () => {
    while (pendente) {
      const corpo = pendente;
      pendente = null;
      try {
        const r = await buscar('/api/prova', { method: 'PUT', body: corpo, headers: { 'Content-Type': 'application/json' } });
        if (r.status === 401) throw new Error('falta a chave: abra o endereço completo do terminal, com ?key=');
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        avisar(null);
      } catch (err) {
        avisar(`O arquivo não foi gravado (${err.message}). O progresso está só neste navegador; confira se o servidor está ligado.`);
      }
    }
    enviando = null;
  };
  return (estado) => {
    estado.salvoEm = new Date().toISOString();
    const corpo = JSON.stringify(estado);
    let noNavegador = true;
    try { local.setItem(CHAVE, corpo); } catch { noNavegador = false; }
    if (!servidor) {
      avisar(noNavegador ? null : 'Este navegador não deixou salvar: o progresso se perde ao fechar.');
      return null;
    }
    pendente = corpo;
    enviando ||= enviar();
    return enviando;
  };
}
