/**
 * Gera src/core/content/tracos.js: traços, na ordem, dos caracteres das palavras a escrever.
 * Uso: node --dns-result-order=ipv4first scripts/gerar-tracos.mjs   (precisa de rede; só ao mudar o vocabulário)
 */
import { writeFileSync } from 'node:fs';
import { ESCREVER } from '../src/core/prova.js';

const BASE = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/';
const chars = [...new Set(ESCREVER.flatMap((p) => [...p.hanzi]))];
const saida = {};
const fila = [...chars];
async function trabalhar() {
  for (let c = fila.shift(); c; c = fila.shift()) {
    const r = await fetch(`${BASE}${encodeURIComponent(c)}.json`);
    if (!r.ok) throw new Error(`${c}: HTTP ${r.status}`);
    const { strokes, medians } = await r.json();
    // Vai para dentro de um SVG por innerHTML: só passa o que for desenho.
    if (!strokes.every((s) => /^[MLQCZ0-9 .,-]+$/i.test(s))) throw new Error(`${c}: traço inesperado`);
    if (medians.length !== strokes.length) throw new Error(`${c}: medianas não batem`);
    saida[c] = strokes.map((s, i) => [s, medians[i].map(([x, y]) => `${Number(x)} ${Number(y)}`).join(' L ')]);
  }
}
await Promise.all(Array.from({ length: 8 }, trabalhar));
const ordenado = Object.fromEntries(chars.map((c) => [c, saida[c]]));
writeFileSync(new URL('../src/core/content/tracos.js', import.meta.url), `/**
 * Traços de ${chars.length} caracteres, na ordem de escrita: { 你: [[contorno, linha central], ...] }.
 * GERADO por scripts/gerar-tracos.mjs — não edite à mão.
 * Dados: hanzi-writer-data 2.0.1, derivados de Make Me a Hanzi e das fontes da Arphic
 * Technology, sob a Arphic Public License.
 */
export const TRACOS = ${JSON.stringify(ordenado).replaceAll('],"', '],\n"')};
`);
console.log(`${chars.length} caracteres`);
