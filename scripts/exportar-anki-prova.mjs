/**
 * Grava anki/ler.txt e anki/escrever.txt, para importar no Anki (Arquivo → Importar).
 * Uso: npm run anki
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { LISTAS } from '../src/core/prova.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\t\r\n]+/g, ' ');
const grande = (s) => `<span style="font-size:48px">${esc(s)}</span>`;
const extras = (p) => [p.nota && `<small>${esc(p.nota)}</small>`, p.frase && `${esc(p.frase.zh)}<br><small>${esc(p.frase.pt)}</small>`].filter(Boolean);
const CARTAO = {
  ler: (p) => [grande(p.hanzi), [`<b>${esc(p.pinyin)}</b>`, esc(p.pt), ...extras(p)]],
  escrever: (p) => [`${esc(p.pt)}<br><b>${esc(p.pinyin)}</b>`, [grande(p.hanzi), ...extras(p)]],
};
const pasta = new URL('../anki/', import.meta.url);
mkdirSync(pasta, { recursive: true });
for (const [modo, lista] of Object.entries(LISTAS)) {
  if (!CARTAO[modo]) continue; // os caracteres soltos ficam só no app
  const linhas = lista.map((p) => {
    const [frente, verso] = CARTAO[modo](p);
    return [frente, verso.join('<br><br>'), `licao-${p.licao} ${p.oficial ? 'oficial' : 'extra'}`].join('\t');
  });
  const cabecalho = ['#separator:tab', '#html:true', `#deck:Mandarim::${modo === 'ler' ? 'Ler' : 'Escrever'}`, '#tags column:3'];
  writeFileSync(new URL(`${modo}.txt`, pasta), `${[...cabecalho, ...linhas].join('\n')}\n`);
  console.log(`anki/${modo}.txt: ${linhas.length} cartões`);
}
