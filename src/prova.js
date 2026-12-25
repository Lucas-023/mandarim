/** Entrada do app até 11/01/2027. O app completo entra por src/app.js (branch app-completo). */
import { h, clear } from './ui/dom.js';
import { dayKey } from './core/xp.js';
import { ajustarAgenda } from './core/prova.js';
import { carregar, gravador } from './core/provaDados.js';
import { renderProva, tecla } from './ui/prova.js';

const banners = document.getElementById('banners');
function avisar(texto) {
  clear(banners);
  if (texto) banners.append(h('p', { class: 'banner banner-error' }, texto));
}

const { estado, servidor, aviso, enviar } = await carregar();
const ctx = {
  estado,
  sessao: null,
  tracos: null,
  hoje: () => dayKey(),
  salvar: () => gravar(estado),
  render: () => { renderProva(document.getElementById('view'), ctx); window.scrollTo(0, 0); },
};
const gravar = gravador({ servidor, avisar });
avisar(aviso);
if (ajustarAgenda(estado) || enviar) gravar(estado);
document.addEventListener('keydown', (ev) => tecla(ctx, ev));
// Aba deixada aberta de um dia para o outro: o início precisa mostrar o dia novo.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !ctx.sessao) ctx.render(); });
ctx.render();

import('./core/content/tracos.js').then((m) => { ctx.tracos = m.TRACOS; if (ctx.sessao) ctx.render(); })
  .catch(() => avisar('A ordem dos traços não carregou. O resto funciona; recarregue a página para tentar de novo.'));

const local = /^(127\.|localhost$|0\.0\.0\.0$|\[::1\]$)/.test(location.hostname);
if (globalThis.isSecureContext && !local && navigator.serviceWorker) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker não registrado:', err));
}
