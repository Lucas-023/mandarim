/** Bloco do início: salvar o progresso num arquivo e receber o de outro aparelho. */
import { h, card, button, downloadText } from './dom.js';
import { empacotar, ler, receber } from '../core/provaLevar.js';
import { partesNuvem } from './provaNuvem.js';

async function enviar(ctx) {
  // .txt: abre em qualquer aplicativo de mensagem e o celular deixa compartilhar.
  const arquivo = new File([empacotar(ctx.estado)], `mandarim-progresso-${ctx.hoje()}.txt`, { type: 'text/plain' });
  const celular = globalThis.matchMedia?.('(pointer: coarse)').matches;
  if (celular && navigator.canShare?.({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  downloadText(arquivo.name, empacotar(ctx.estado));
}

export async function receberArquivo(ctx, arquivo) {
  ctx.escolhendoArquivo = 0;
  if (!arquivo) return;
  try {
    const { mudou, antes } = receber(ctx.estado, ler(await arquivo.text()));
    ctx.levar = { antes, texto: mudou ? `Recebido ✓ ${mudou} ${mudou === 1 ? 'cartão atualizado' : 'cartões atualizados'}.` : 'Recebido ✓ O estudo daqui já estava em dia.' };
    ctx.salvar();
  } catch (err) {
    ctx.levar = { texto: err.message, erro: true };
  }
  ctx.render();
}

function desfazer(ctx) {
  for (const k of Object.keys(ctx.estado)) delete ctx.estado[k];
  Object.assign(ctx.estado, ctx.levar.antes);
  ctx.levar = { texto: 'Desfeito: voltou ao que era antes de receber.' };
  ctx.salvar();
  ctx.render();
}

/** O resultado aparece no topo: a tela volta para lá depois de receber. */
export function avisoLevar(ctx) {
  const r = ctx.levar;
  if (!r) return null;
  return h('div', { class: `banner ${r.erro ? 'banner-error' : 'banner-info'}`, role: 'status' }, h('span', {}, r.texto, ' '),
    r.antes ? button('Desfazer', () => desfazer(ctx), { kind: 'ghost' }) : null,
    button('Fechar', () => { ctx.levar = null; ctx.render(); }, { kind: 'ghost' }));
}

export function blocoLevar(ctx) {
  const campo = h('input', { type: 'file', class: 'levar-campo', 'aria-label': 'Arquivo de progresso', onChange: (ev) => receberArquivo(ctx, ev.target.files?.[0]) });
  return card('Computador ↔ celular', ...partesNuvem(ctx), h('details', { class: 'levar-arquivo' }, h('summary', {}, 'Sem internet: levar por arquivo'),
    h('p', { class: 'hint' }, 'Salve o arquivo num aparelho, mande para você mesmo e receba no outro. Os dois estudos são juntados: em cada palavra vale o mais recente.'),
    h('div', { class: 'actions' },
      button('Enviar meu progresso', () => enviar(ctx), { kind: 'secondary' }),
      button('Receber progresso', () => { ctx.escolhendoArquivo = Date.now(); campo.click(); }, { kind: 'secondary' })),
    campo,
    h('p', { class: 'hint' }, 'As palavras reservadas e as do intensivo passam a ser as do aparelho que enviou.')));
}
