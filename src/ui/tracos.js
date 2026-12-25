/** Desenha um caractere e anima os traços na ordem de escrita. */
import { h, clear } from './dom.js';

let serie = 0;

export function svgTracos(tracos, { animar = false } = {}) {
  serie += 1;
  const partes = tracos.map(([contorno, meio], i) => {
    const id = `traco-${serie}-${i}`;
    const [x, y] = meio.split(' L ')[0].split(' ');
    const atraso = `animation-delay:${(i * 0.55).toFixed(2)}s`;
    return {
      forma: animar
        ? `<path class="traco-fundo" d="${contorno}"/><clipPath id="${id}"><path d="${contorno}"/></clipPath>`
          + `<path class="traco-anda" clip-path="url(#${id})" pathLength="1" style="${atraso}" d="M ${meio}"/>`
        : `<path class="traco" d="${contorno}"/>`,
      numero: animar ? `<text x="${x}" y="${900 - Number(y)}" style="${atraso}">${i + 1}</text>` : '',
    };
  });
  return '<svg viewBox="0 0 1024 1024" aria-hidden="true"><path class="traco-grade" d="M512 0V1024M0 512H1024"/>'
    + `<g transform="translate(0,900) scale(1,-1)">${partes.map((p) => p.forma).join('')}</g>`
    + `${partes.map((p) => p.numero).join('')}</svg>`;
}

/** Caixa clicável: mostra o caractere e repete a animação a cada clique. */
export function caixaTracos(ch, tracos, { animar = false } = {}) {
  if (!tracos) return h('span', { class: 'prova-hanzi mono-zh' }, ch);
  const caixa = h('button', {
    class: 'traco-caixa', type: 'button', title: 'Ver a ordem dos traços', 'aria-label': `Ver a ordem dos traços de ${ch}`,
    onClick: () => { clear(caixa); caixa.append(desenho(true)); },
  });
  const desenho = (anima) => h('span', { html: svgTracos(tracos, { animar: anima }) });
  caixa.append(desenho(animar));
  return caixa;
}
