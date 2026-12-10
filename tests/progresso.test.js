import test from 'node:test';
import assert from 'node:assert/strict';

import { emptyState } from '../src/core/storage.js';
import { recomecar } from '../src/core/recomecar.js';
import { fila, responder, suspender, configBaralho, ligarOuvir, precisaLigarOuvir, sincronizarCartoes } from '../src/core/baralho.js';
import { incorporarCurso, idCurso } from '../src/core/curso.js';
import { montarTreino } from '../src/core/treino.js';
import { setDraftStatus, editDraft } from '../src/core/flashcards.js';
import { PALAVRAS, LICOES } from '../src/core/content/vocabLicoes.js';
import { FRASES } from '../src/core/content/frasesCurso.js';
import {
  ARQUIVO, empacotar, desempacotar, fundir, assinatura, sincronizarProgresso,
} from '../src/core/progresso.js';

const HOJE = new Date(2026, 11, 10, 9, 0, 0);
const depois = (dias, min = 0) => new Date(2026, 11, 10 + dias, 9, min, 0);
const conta = () => recomecar(emptyState(), { agora: HOJE });
const copia = (x) => JSON.parse(JSON.stringify(x));
const cartao = (s, id) => s.deck.cartoes.find((c) => c.id === id);

/** Nuvem falsa com a regra do sha. */
function nuvem(texto = null) {
  const n = {
    texto, sha: texto ? 's0' : undefined, escritas: 0, antesDeGravar: null,
    async ler() { return n.texto == null ? { ok: true, existe: false } : { ok: true, existe: true, sha: n.sha, texto: n.texto }; },
    async gravarSe(caminho, t, _m, sha) {
      assert.equal(caminho, ARQUIVO);
      const gancho = n.antesDeGravar;
      n.antesDeGravar = null;
      if (gancho) await gancho();
      if (sha !== n.sha) return { ok: false, status: 409, error: 'conflito' };
      n.escritas += 1;
      n.texto = t;
      n.sha = `s${n.escritas}`;
      return { ok: true };
    },
  };
  return n;
}
function aparelho(state) {
  const a = {
    state,
    sincronizar: (n, extra = {}) => sincronizarProgresso(n, {
      lerEstado: () => a.state,
      aplicar: (novo) => { sincronizarCartoes(novo); a.state = novo; },
      ...extra,
    }),
  };
  return a;
}

// ─────────────── frases, ouvir e ordem dos novos ───────────────

test('cada palavra do curso (fora os pares de som) tem frase, só com palavras do curso', () => {
  const lista = PALAVRAS.filter((p) => !p.pronuncia);
  const conhecidas = new Set([...lista.map((p) => p.hanzi), '马丁', '林娜']);
  for (const p of lista) assert.ok(FRASES.has(p.hanzi), `${p.hanzi} sem frase`);
  for (const [hz, f] of FRASES) {
    assert.ok(conhecidas.has(hz), `${hz} não está na lista`);
    assert.ok(f.zh.includes(hz), `${hz} não aparece em ${f.zh}`);
    for (const trecho of f.zh.match(/\p{Script=Han}+/gu)) {
      const ok = [true];
      for (let i = 1; i <= trecho.length; i += 1) ok[i] = ok.some((v, j) => v && j < i && conhecidas.has(trecho.slice(j, i)));
      assert.ok(ok[trecho.length], `palavra de fora do curso em ${f.zh}`);
    }
  }
});

test('conta que já existia recebe as frases; exemplo escrito ou apagado pelo aluno fica', () => {
  const s = conta();
  const d = (hz) => s.cardDrafts.find((x) => x.id === idCurso(hz));
  for (const x of s.cardDrafts) { x.example = ''; delete x.exemploCurso; }
  d('吃').example = '我的例子';
  incorporarCurso(s, { agora: depois(1) });
  assert.equal(d('喝').example, FRASES.get('喝').zh);
  assert.equal(d('吃').example, '我的例子');
  d('喝').example = '';
  incorporarCurso(s, { agora: depois(2) });
  assert.equal(d('喝').example, '', 'apagou: não volta');
});

test('ouvir: ligado uma vez em quem tinha a opção velha; se desligar depois, fica', () => {
  const s = emptyState();
  s.deck.config = { modelos: { reconhecer: true, produzir: true, ouvir: false } };
  assert.equal(precisaLigarOuvir(s), true);
  ligarOuvir(s);
  assert.equal(configBaralho(s).modelos.ouvir, true);
  s.deck.config.modelos.ouvir = false;
  assert.equal(precisaLigarOuvir(s), false);
});

test('novos: começa pela última lição e, no dia seguinte, intercala ouvir com palavra inédita', () => {
  const s = conta();
  const ultima = LICOES.at(-1).numero;
  const licaoDe = new Map(PALAVRAS.map((p) => [idCurso(p.hanzi), p]));
  const vistas = [];
  for (let i = 0; i < 20; i += 1) {
    const { proximo } = fila(s, { agora: depois(0, i) });
    vistas.push(proximo);
    responder(s, proximo.id, 4, { agora: depois(0, i) });
  }
  assert.ok(vistas.every((c) => c.modelo === 'reconhecer'));
  const primeiras = vistas.map((c) => licaoDe.get(c.draftId));
  const oficiais = PALAVRAS.filter((p) => p.licao === ultima && !p.extra).length;
  assert.ok(primeiras.slice(0, oficiais).every((p) => p.licao === ultima));
  assert.ok(primeiras.every((p) => !p.extra));
  assert.equal(primeiras[oficiais].licao, ultima - 1);
  assert.equal(fila(s, { agora: depois(0, 30) }).contagem.novos, 0, 'limite de 20');

  const tipos = [];
  for (let i = 0; i < 60; i += 1) {
    const { proximo } = fila(s, { agora: depois(1, i) });
    if (!proximo) break;
    if (proximo.estado === 'novo') tipos.push(proximo.modelo);
    responder(s, proximo.id, 4, { agora: depois(1, i) });
  }
  assert.equal(tipos.filter((m) => m === 'ouvir').length, 10);
  assert.equal(tipos.filter((m) => m === 'reconhecer').length, 10);
});

test('sem voz em chinês, o ouvir não aparece nem no dia nem no treino', () => {
  const s = conta();
  for (const c of s.deck.cartoes) if (c.modelo !== 'ouvir') c.suspenso = true;
  assert.ok(fila(s, { agora: HOJE }).proximo);
  assert.equal(fila(s, { agora: HOJE, semAudio: true }).proximo, null);
  assert.ok(montarTreino(conta(), { semAudio: true }).fila.every((x) => x.modelo !== 'ouvir'));
});

// ─────────────── progresso entre aparelhos ───────────────

test('empacotar e desempacotar: o progresso volta igual; lixo é recusado', async () => {
  const s = conta();
  responder(s, fila(s, { agora: HOJE }).proximo.id, 3, { agora: HOJE });
  const texto = await empacotar(s);
  assert.equal(assinatura(await desempacotar(texto)), assinatura(s));
  await assert.rejects(desempacotar('{"versao":1,"estado":{}}'));
  await assert.rejects(desempacotar(''));
});

test('celular e computador terminam iguais, e sincronizar de novo não escreve nada', async () => {
  const n = nuvem();
  const cel = aparelho(conta());
  const pc = aparelho(conta());
  const id = fila(cel.state, { agora: HOJE }).proximo.id;
  responder(cel.state, id, 4, { agora: HOJE });
  await cel.sincronizar(n);
  const outro = fila(pc.state, { agora: HOJE }).proximo;
  responder(pc.state, `${idCurso('吃')}:reconhecer`, 4, { agora: depois(0, 5) });
  assert.ok(outro);
  const r = await pc.sincronizar(n);
  assert.deepEqual([r.ok, r.recebeu, r.enviou], [true, true, true]);
  assert.equal(cartao(pc.state, id).estado, 'revisao', 'o computador viu a resposta do celular');
  assert.equal(pc.state.deck.cartoes.length, PALAVRAS.length * 3, 'sem cartão duplicado');
  await cel.sincronizar(n);
  assert.equal(cartao(cel.state, `${idCurso('吃')}:reconhecer`).estado, 'revisao');
  assert.equal(assinatura(cel.state), assinatura(pc.state));
  const antes = n.escritas;
  await cel.sincronizar(n);
  await pc.sincronizar(n);
  assert.equal(n.escritas, antes);
});

test('edição, exclusão e suspensão de um lado chegam ao outro', async () => {
  const n = nuvem();
  const cel = aparelho(conta());
  await cel.sincronizar(n);
  const pc = aparelho(copia(cel.state));
  editDraft(pc.state, idCurso('吃'), { back: 'comer!!' });
  setDraftStatus(pc.state, idCurso('喝'), 'rejected');
  suspender(pc.state, `${idCurso('茶')}:ouvir`);
  await pc.sincronizar(n);
  await cel.sincronizar(n);
  assert.equal(cel.state.cardDrafts.find((d) => d.id === idCurso('吃')).back, 'comer!!');
  assert.ok(!cartao(cel.state, `${idCurso('喝')}:reconhecer`), 'excluído some');
  assert.equal(cartao(cel.state, `${idCurso('茶')}:ouvir`).suspenso, true);
});

test('nuvem ilegível: erro, e o arquivo não é sobrescrito', async () => {
  for (const ruim of ['', 'xx', '{"versao":1,"estado":{"schemaVersion":1}}']) {
    const n = nuvem(ruim);
    const r = await aparelho(conta()).sincronizar(n);
    assert.equal(r.ok, false);
    assert.equal(n.escritas, 0);
  }
});

test('o outro aparelho grava no meio: relê, mescla e nada se perde', async () => {
  const n = nuvem();
  const cel = aparelho(conta());
  const pc = aparelho(conta());
  await cel.sincronizar(n);
  responder(cel.state, `${idCurso('吃')}:reconhecer`, 4, { agora: HOJE });
  responder(pc.state, `${idCurso('喝')}:reconhecer`, 4, { agora: HOJE });
  n.antesDeGravar = () => cel.sincronizar(n);
  assert.equal((await pc.sincronizar(n)).ok, true);
  const final = await desempacotar(n.texto);
  assert.equal(final.deck.registro.length, 2);
});

test('exercício aberto recusa a troca e NÃO envia por cima do que veio', async () => {
  const n = nuvem();
  const cel = aparelho(conta());
  responder(cel.state, `${idCurso('吃')}:reconhecer`, 4, { agora: HOJE });
  await cel.sincronizar(n);
  const antes = n.texto;
  const r = await aparelho(conta()).sincronizar(n, { aplicar: () => false });
  assert.equal(r.enviou, false);
  assert.equal(n.texto, antes);
});

test('recomeço pedido nas Configurações vale para todos; o da tela de entrada só mescla', () => {
  const usado = conta();
  responder(usado, `${idCurso('吃')}:reconhecer`, 4, { agora: HOJE });
  const zerado = recomecar(usado, { agora: depois(1), contaNova: true });
  assert.equal(fundir(usado, zerado).substituiu, true);
  assert.equal(fundir(usado, zerado).state.deck.registro.length, 0);
  assert.equal(fundir(zerado, usado).state, zerado, 'o aparelho velho não devolve o que foi zerado');
  const navegadorVelho = recomecar(usado, { agora: depois(1) });
  assert.equal(fundir(usado, navegadorVelho).state.deck.registro.length, 1, 'nada se perde');
});

test('o treino e o desfazer deste aparelho sobrevivem à sincronia', () => {
  const cel = conta();
  responder(cel, `${idCurso('吃')}:reconhecer`, 4, { agora: HOJE });
  cel.deck.treino = { fila: [], total: 1 };
  const pc = conta();
  responder(pc, `${idCurso('喝')}:reconhecer`, 4, { agora: depois(0, 1) });
  const { state } = fundir(cel, pc);
  assert.deepEqual(state.deck.treino, { fila: [], total: 1 });
  assert.ok(state.deck.registro.find((r) => r.cartaoId.includes('吃')).anterior);
  assert.equal(state.deck.registro.length, 2);
});
