/**
 * Escreve vocabulario-curso.csv: uma linha por palavra das lições (content/vocabLicoes.js).
 * Uso: npm run csv [-- caminho.csv]
 *
 * Não depende do estado do aluno: é a lista do curso, não o baralho dele (este sai por
 * Cartões → exportar). Começa com BOM porque sem ele o Excel mostra os 汉字 quebrados.
 */
import { writeFileSync } from 'node:fs';
import { LICOES } from '../src/core/content/vocabLicoes.js';
import { FRASES } from '../src/core/content/frasesCurso.js';
import { csvEscape } from '../src/core/ankiExport.js';

const destino = process.argv[2] || 'vocabulario-curso.csv';
const tipo = (p) => (p.pronuncia ? 'par de pronúncia' : p.extra ? 'extra dos slides' : 'vocabulário da lição');
const linhas = [['Hanzi', 'Pinyin', 'Tradução', 'Lição', 'Tipo', 'Nota', 'Exemplo', 'Tradução do exemplo']];
for (const l of LICOES) {
  for (const p of l.palavras) {
    const f = FRASES.get(p.hanzi);
    linhas.push([p.hanzi, p.pinyin, p.pt, l.numero, tipo(p), p.nota || '', f?.zh || '', f?.pt || '']);
  }
}
writeFileSync(destino, `\uFEFF${linhas.map((l) => l.map(csvEscape).join(',')).join('\r\n')}\r\n`);
console.log(`${linhas.length - 1} palavras em ${destino}`);
