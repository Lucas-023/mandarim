import test from 'node:test';
import assert from 'node:assert/strict';
import { installDom, byClass, byTag, byText, byButton, byButtonLike } from './helpers/dom-shim.js';

installDom();

const { emptyState, Store, memoryBackend, migrate } = await import('../src/core/storage.js');
const { renderOnboarding, precisaEntrar } = await import('../src/ui/onboarding.js');
const { renderPlacement } = await import('../src/ui/placement.js');
const { renderDashboard } = await import('../src/ui/dashboard.js');
const { renderStudy } = await import('../src/ui/study.js');
const { renderCards } = await import('../src/ui/cards.js');
const { renderActivities } = await import('../src/ui/activities.js');
const { renderHistory } = await import('../src/ui/history.js');
const { renderSettings } = await import('../src/ui/settings.js');
const { renderPack } = await import('../src/ui/pack.js');
const { renderBaralho } = await import('../src/ui/baralho.js');
const { renderFalar } = await import('../src/ui/falar.js');
const { ingestPack, isIngested, packToExercise } = await import('../src/core/packs.js');
const { resetRegistry } = await import('../src/core/content/lexicon.js');
const { PALAVRAS } = await import('../src/core/content/vocabLicoes.js');
const REAL_PACK = JSON.parse(
  await (await import('node:fs/promises')).readFile(new URL('./fixtures/pack-real.json', import.meta.url), 'utf8'),
);
const { recomecar, guardarCopia, lerCopia } = await import('../src/core/recomecar.js');
const { dayKey } = await import('../src/core/xp.js');
const { startPlacement, nextQuestion, submitAnswer, finishPlacement, ordemDasOpcoes } = await import('../src/core/placement.js');
const { buildInitialPlan } = await import('../src/core/plan.js');
const { evaluateAchievements } = await import('../src/core/achievements.js');

/** Contexto de UI equivalente ao de app.js, sem roteador. */
function makeCtx(state = emptyState(), params = {}) {
  const store = new Store(memoryBackend());
  store.state = state;
  const ctx = {
    state, store, params, ui: {}, toasts: [], navigations: [], renders: 0,
    toast: (m, k) => ctx.toasts.push({ m, k }),
    go: (view, p = {}) => ctx.navigations.push({ view, params: p }),
    render: () => (ctx.renders += 1),
    commit: (fn) => {
      const r = fn(state);
      evaluateAchievements(state);
      store.save();
      return r;
    },
  };
  return ctx;
}

function completePlacement(state) {
  startPlacement(state, { minutesPerDay: '15 a 20 minutos' });
  let q;
  while ((q = nextQuestion(state.placementInProgress))) {
    const answer = q.type === 'self_report' ? ['你好'] : q.type === 'open' ? '我叫 Lucas，我是巴西人，每周踢足球两次，请说慢一点。' : q.answer;
    submitAnswer(state, { questionId: q.id, answer });
  }
  const { result, attempt } = finishPlacement(state);
  state.plan = buildInitialPlan(result, { questionnaire: attempt.questionnaire, minutesPerDay: 20 });
  return result;
}

test('entrada: um toque abre a conta, com todas as palavras do curso como cartões novos', () => {
  const ctx = makeCtx();
  const view = renderOnboarding(ctx);
  view.find(byTag('input')).type('Lucas');
  view.find(byButton('Entrar')).click();
  const s = ctx.store.state;
  assert.equal(precisaEntrar(s), false);
  assert.equal(s.profile.name, 'Lucas');
  assert.equal(s.cardDrafts.length, PALAVRAS.length);
  assert.ok(s.deck.cartoes.every((c) => c.estado === 'novo'), 'nada é dado como sabido');
  assert.equal(ctx.navigations.at(-1).view, 'dashboard');
});

test('entrada: conta antiga pode recomeçar ou ser mantida', () => {
  const antiga = () => {
    const bruto = emptyState();
    delete bruto.profile.versaoInicio;
    Object.assign(bruto.profile, { name: 'Lucas', onboardingDone: true, placementDone: true });
    bruto.xpEvents.push({ key: 'x', amount: 170, at: '2026-12-01T10:00:00Z', type: 'review_session' });
    return migrate(bruto);
  };
  assert.equal(precisaEntrar(antiga()), true);

  const ficar = makeCtx(antiga());
  renderOnboarding(ficar).find(byButton('Manter minha conta como está')).click();
  assert.equal(precisaEntrar(ficar.state), false);
  assert.equal(ficar.state.xpEvents.length, 1, 'nada se perde');

  const zerar = makeCtx(antiga());
  renderOnboarding(zerar).find(byButton('Começar do zero')).click();
  assert.equal(zerar.store.state.xpEvents.length, 0);
  assert.equal(zerar.store.state.profile.placementDone, false);
  assert.equal(zerar.store.state.profile.name, 'Lucas');
});

test('recomeço: pacotes de antes não voltam, os de amanhã entram', () => {
  const s = emptyState();
  s.packs.push({ date: '2026-12-09', pack: {} });
  const novo = recomecar(s, { agora: new Date(2026, 11, 10, 9) });
  assert.equal(isIngested(novo, '2026-12-09'), true);
  assert.equal(isIngested(novo, '2026-12-10'), true);
  assert.equal(isIngested(novo, '2026-12-11'), false);
});

test('recomeço: a cópia da conta antiga volta inteira', () => {
  const mapa = new Map();
  const disco = { getItem: (k) => mapa.get(k) ?? null, setItem: (k, v) => mapa.set(k, v) };
  const s = emptyState();
  s.profile.name = 'Lucas';
  assert.equal(lerCopia(disco), null);
  assert.equal(guardarCopia(s, disco), true);
  assert.deepEqual(lerCopia(disco), JSON.parse(JSON.stringify(s)));
  assert.equal(guardarCopia(s, { setItem() { throw new Error('cheio'); } }), false, 'sem espaço, avisa');
});

test('nivelamento: a certa não fica sempre na primeira posição, e a ordem não muda ao redesenhar', () => {
  const q = { id: 'b1', options: ['a', 'b', 'c', 'd'] };
  const posicoes = new Set();
  for (let i = 0; i < 40; i += 1) {
    const ordem = ordemDasOpcoes({ id: `pl_${i}` }, q);
    assert.deepEqual([...ordem].sort(), [0, 1, 2, 3]);
    assert.deepEqual(ordem, ordemDasOpcoes({ id: `pl_${i}` }, q));
    posicoes.add(ordem.indexOf(0));
  }
  assert.equal(posicoes.size, 4, 'a certa aparece em todas as posições');
});

test('nivelamento: tocar na alternativa certa vale, esteja onde estiver', () => {
  const state = emptyState();
  startPlacement(state, {});
  const ctx = makeCtx(state);
  renderPlacement(ctx).find(byButton('Não conheço nenhuma')).click();
  for (let i = 0; i < 4; i += 1) {
    ctx.ui.placementFeedback = null;
    const q = nextQuestion(state.placementInProgress);
    renderPlacement(ctx).findAll(byClass('option')).find((o) => o.textContent === q.options[q.answer]).click();
    assert.equal(state.placementInProgress.responses.at(-1).correct, true);
  }
});

test('pacote: alternativas embaralhadas e escuta com áudio', () => {
  const posicoes = new Set();
  const pack = {
    date: '2026-12-11',
    exercises: [
      { type: 'mc', skill: 'listening', difficulty: 1, prompt: 'Ouça', options: ['certa', 'b', 'c', 'd'], answer: 0, audio: { text: '你好' } },
      { type: 'dictation', skill: 'listening', difficulty: 1, prompt: 'Escreva', rubric: { criteria: [] }, audio: { text: '你好' } },
    ],
  };
  for (let i = 0; i < 60; i += 1) {
    const [mc, ditado] = packToExercise(pack).items;
    assert.equal(mc.options[mc.answer], 'certa');
    assert.equal(mc.audio.text, '你好');
    assert.equal(ditado.type, 'dictation');
    posicoes.add(mc.answer);
  }
  assert.equal(posicoes.size, 4);
});

test('baralho: treinar uma lição traz só as palavras dela', () => {
  const ctx = makeCtx(recomecar(emptyState()));
  const botao = renderBaralho(ctx).findAll(byClass('licao')).find((b) => /Lição 10/.test(b.textContent));
  botao.click();
  const treino = ctx.state.deck.treino;
  assert.equal(treino.total, PALAVRAS.filter((p) => p.licao === 10).length);
  assert.equal(ctx.navigations.at(-1).params.modo, 'treino');
});

test('nivelamento: intro é curta e declara etapas e limitações', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  const ctx = makeCtx(state);
  const view = renderPlacement(ctx);
  assert.match(view.textContent, /Chutar faz o resultado sair errado/);
  assert.match(view.textContent, /Etapa D/);
  assert.match(view.textContent, /NÃO AVALIADA/);
  view.find(byButton('Começar o teste')).click();
  assert.ok(state.placementInProgress);
});

test('nivelamento: a questão não revela a resposta antes de responder', () => {
  const state = emptyState();
  startPlacement(state, {});
  const ctx = makeCtx(state);
  // primeira questão é a autoavaliação; responde para chegar a uma de múltipla escolha
  const sr = renderPlacement(ctx);
  sr.find(byButton('Não conheço nenhuma')).click();
  ctx.ui.placementFeedback = null;
  const view = renderPlacement(ctx);
  const options = view.findAll(byClass('option'));
  assert.equal(options.length, 4);
  assert.ok(!view.textContent.includes('Resposta esperada'));
  options[0].click();
  assert.ok(ctx.ui.placementFeedback);
});

test('nivelamento: revelar pinyin registra apoio usado', () => {
  const state = emptyState();
  startPlacement(state, {});
  const ctx = makeCtx(state);
  renderPlacement(ctx).find(byButton('Não conheço nenhuma')).click();
  ctx.ui.placementFeedback = null;
  const view = renderPlacement(ctx);
  const reveal = view.find(byButtonLike('Mostrar pinyin'));
  if (reveal) {
    reveal.click();
    view.findAll(byClass('option'))[0].click();
    assert.equal(state.placementInProgress.responses.at(-1).supportUsed, true);
  }
});

test('relatório do nivelamento mostra habilidades, limitações e plano', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  completePlacement(state);
  const ctx = makeCtx(state, { report: 'latest' });
  const view = renderPlacement(ctx);
  assert.match(view.textContent, /Resultado do teste de nível/);
  assert.match(view.textContent, /听力/);
  assert.match(view.textContent, /não avaliada/);
  assert.match(view.textContent, /não é certificação oficial do HSK/);
  assert.match(view.textContent, /Plano recomendado/);
  assert.match(view.textContent, /Por quê:/);
});

test('hoje: conta nova mostra os primeiros passos e não inventa nível', () => {
  const ctx = makeCtx(recomecar(emptyState()));
  const texto = renderDashboard(ctx).textContent;
  assert.match(texto, /Primeiros passos/);
  assert.match(texto, /sua conta está aberta/);
  assert.match(texto, /Nível ainda não estimado/);
  renderDashboard(ctx).find(byButtonLike('Fazer o teste de nível')).click();
  assert.equal(ctx.navigations.at(-1).view, 'placement');
  // Teste pela metade: diz onde parou.
  startPlacement(ctx.state, {});
  submitAnswer(ctx.state, { questionId: nextQuestion(ctx.state.placementInProgress).id, answer: [] });
  assert.match(renderDashboard(ctx).textContent, /Continuar o teste de nível.*Parou em 1 de/);
});

test('hoje: depois do teste e dos primeiros cartões, sobra só o que fazer', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  completePlacement(state);
  state.deck.registro.push({ id: 'r', at: '2026-01-01T10:00:00Z', nota: 3 });
  const texto = renderDashboard(makeCtx(state)).textContent;
  assert.doesNotMatch(texto, /Primeiros passos/);
  assert.match(texto, /Para hoje/);
  assert.match(texto, /Seu nível/);
});

test('progresso: habilidades sem dado aparecem como não avaliadas, e o Anki só no computador', () => {
  const ctx = makeCtx(emptyState());
  ctx.store.mode = 'device';
  const noCelular = renderHistory(ctx).textContent;
  assert.match(noCelular, /não avaliada/);
  assert.doesNotMatch(noCelular, /Revisões no Anki hoje/);
  ctx.store.mode = 'server';
  assert.match(renderHistory(ctx).textContent, /Nada é estimado se a leitura falhar/);
});

test('sem vozes em chinês, a tela de estudo diz isso em vez de simular escuta', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  completePlacement(state);
  const ctx = makeCtx(state);
  const view = renderStudy(ctx);
  assert.match(view.textContent, /não expõe vozes em chinês/);
  assert.match(view.textContent, /não avaliada/);
  view.find(byButtonLike('Reconhecimento de vocabulário')).click();
  assert.ok(state.activeSession, 'o exercício deveria virar sessão persistida');
  assert.equal(state.activeSession.exercise.items.length, 6);
});

test('exercício completo grava evidência, XP e mostra o resultado', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  const ctx = makeCtx(state);
  renderStudy(ctx).find(byButtonLike('Reconhecimento de vocabulário')).click();

  for (let i = 0; i < 6; i += 1) {
    const view = renderStudy(ctx);
    const sess = state.activeSession;
    const item = sess.exercise.items[sess.index];
    view.findAll(byClass('option'))[item.answer].click();
    renderStudy(ctx).find(byButtonLike('Continuar')).click();
  }
  assert.equal(state.activeSession, null, 'a sessão é encerrada ao concluir');
  const result = renderStudy(ctx);
  assert.match(result.textContent, /6 de 6 corretos/);
  assert.equal(state.skillEvidence.length, 6);
  assert.equal(state.exerciseResults.length, 1);
  assert.ok(state.xpEvents.some((e) => e.key.startsWith('exercise:')));
});

test('fechar o app no meio do exercício não perde as respostas', () => {
  const state = emptyState();
  const ctx = makeCtx(state);
  renderStudy(ctx).find(byButtonLike('Reconhecimento de vocabulário')).click();

  // responde 2 de 6 e "fecha o navegador"
  for (let i = 0; i < 2; i += 1) {
    const view = renderStudy(ctx);
    const sess = state.activeSession;
    const item = sess.exercise.items[sess.index];
    view.findAll(byClass('option'))[item.answer].click();
    renderStudy(ctx).find(byButtonLike('Continuar')).click();
  }
  const salvo = JSON.parse(JSON.stringify(state)); // o que foi para o disco
  assert.equal(Object.keys(salvo.activeSession.answers).length, 2);
  assert.equal(salvo.skillEvidence.length, 0, 'sessão aberta não registra desempenho');

  // app reaberto a partir do estado salvo
  const ctx2 = makeCtx(salvo);
  const retomado = renderStudy(ctx2);
  assert.match(retomado.textContent, /3\/6/, 'retoma no item seguinte');
  assert.match(retomado.textContent, /salvo automaticamente/);
  assert.equal(Object.keys(salvo.activeSession.answers).length, 2, 'as respostas continuam lá');
});

test('a sessão pode ser descartada sem registrar desempenho', () => {
  const state = emptyState();
  const ctx = makeCtx(state);
  renderStudy(ctx).find(byButtonLike('Reconhecimento de vocabulário')).click();
  const view = renderStudy(ctx);
  const item = state.activeSession.exercise.items[0];
  view.findAll(byClass('option'))[item.answer].click();
  renderStudy(ctx).find(byButton('Descartar sessão')).click();
  assert.equal(state.activeSession, null);
  assert.equal(state.skillEvidence.length, 0);
  assert.equal(state.exerciseResults.length, 0);
});

test('o teclado responde o item e avança', () => {
  const state = emptyState();
  const ctx = makeCtx(state);
  renderStudy(ctx).find(byButtonLike('Reconhecimento de vocabulário')).click();
  const view = renderStudy(ctx);
  assert.match(view.textContent, /1–4 responde/);
  const item = state.activeSession.exercise.items[0];
  let impedido = false;
  ctx.ui.keyHandler({ key: String(item.answer + 1), preventDefault: () => { impedido = true; } });
  assert.equal(impedido, true);
  assert.equal(state.activeSession.answers[item.id], item.answer);
  assert.ok(state.activeSession.feedback.correct);
});

test('gerador de cartões: gera, salva como pendente e exige verso para aprovar', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  const ctx = makeCtx(state);
  const view = renderCards(ctx);
  view.find(byTag('textarea')).type('A: 你周末有什么计划？\nB: 我想和朋友一起踢足球。');
  view.find(byButton('Gerar sugestões')).click();

  const generated = renderCards(ctx);
  assert.match(generated.textContent, /Sugestões/);
  assert.match(generated.textContent, /GLOSA/);
  generated.find(byButton('Salvar selecionados para revisão')).click();
  assert.ok(state.cardDrafts.length > 0);
  assert.ok(state.cardDrafts.every((d) => d.status === 'pending'));
  assert.equal(ctx.ui.cardsTab, 'review');

  const review = renderCards(ctx);
  assert.match(review.textContent, /Revisar sugestões/);
  assert.match(review.textContent, /Nada vai para o Anki sem aprovação/);
});

test('aprovar sem verso é bloqueado', () => {
  const state = emptyState();
  state.cardDrafts.push({
    id: 'c1', status: 'pending', front: '你周末有什么计划？', back: '', pinyin: 'nǐ zhōumò yǒu shénme jìhuà',
    example: '', exampleTranslation: '', context: 'frase', difficulty: 2, tags: ['conversa'],
    template: 'zh_pt', kind: 'sentence', source: 'teste', createdAt: new Date().toISOString(),
    needsReview: true, reviewNotes: ['Tradução é apenas uma glosa.'], confidence: { pinyin: 'alta', translation: 'baixa' },
  });
  const ctx = makeCtx(state);
  ctx.ui.cardsTab = 'review';
  const review = renderCards(ctx);
  assert.match(review.textContent, /glosa/);
  review.find(byButton('Aprovar')).click();
  assert.equal(ctx.toasts.at(-1).k, 'error');
  assert.equal(state.cardDrafts[0].status, 'pending');
});

test('aprovar cartão editado o deixa pronto para exportar', () => {
  const state = emptyState();
  state.cardDrafts.push({
    id: 'c1', status: 'pending', front: '踢足球', back: 'jogar futebol', pinyin: 'tī zúqiú',
    example: '', exampleTranslation: '', context: 'futebol', difficulty: 1, tags: ['futebol'],
    template: 'zh_pt', kind: 'word', source: 'teste', createdAt: new Date().toISOString(), reviewNotes: [],
    confidence: { pinyin: 'alta', translation: 'alta' },
  });
  const ctx = makeCtx(state);
  ctx.ui.cardsTab = 'review';
  renderCards(ctx).find(byButton('Aprovar')).click();
  assert.equal(state.cardDrafts[0].status, 'approved');

  ctx.ui.cardsTab = 'export';
  const exportView = renderCards(ctx);
  assert.match(exportView.textContent, /Exportar 1 cartão/);
  assert.match(exportView.textContent, /Baixar TSV/);
  assert.match(exportView.textContent, /AnkiConnect/);
  assert.match(exportView.textContent, /Como importar no Anki/);
});

test('registro de conversa concede XP e cria sugestões a partir das expressões', () => {
  const state = emptyState();
  const ctx = makeCtx(state, { tab: 'conversation' });
  const view = renderActivities(ctx);
  const areas = view.findAll(byTag('textarea'));
  areas[0].type('加油\n好球\n传给我');
  view.findAll(byTag('input')).find((i) => i.getAttribute('type') === 'number').type('15');
  view.find(byButton('Registrar conversa')).click();
  assert.equal(state.conversations.length, 1);
  assert.ok(state.xpEvents.some((e) => e.type === 'real_conversation'));
  assert.ok(state.cardDrafts.some((d) => d.front === '加油'));
  assert.equal(state.skillEvidence.length, 0, 'conversa não gera evidência de proficiência');
});

test('histórico declara origem dos dados e avisa quando há pouca evidência', () => {
  const state = emptyState();
  completePlacement(state);
  const view = renderHistory(makeCtx(state));
  assert.match(view.textContent, /XP por dia/);
  assert.match(view.textContent, /Origem dos dados/);
  assert.match(view.textContent, /Só há uma medição/);
  assert.match(view.textContent, /sem dado/);
});

test('configurações salvam metas e permitem apagar tudo', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  const ctx = makeCtx(state);
  const view = renderSettings(ctx);
  const numbers = view.findAll(byTag('input')).filter((i) => i.getAttribute('type') === 'number');
  numbers[0].type('45');
  numbers[1].type('120');
  view.find(byButton('Salvar')).click();
  assert.equal(state.profile.minutesPerDay, 45);
  assert.equal(state.settings.dailyGoalXp, 120);

  renderSettings(ctx).find(byButton('Apagar tudo')).click();
  assert.equal(ctx.store.state.xpEvents.length, 0);
  assert.equal(ctx.store.state.profile.onboardingDone, false);
});

test('configurações expõem as regras de XP e a nota de privacidade', () => {
  const state = emptyState();
  const view = renderSettings(makeCtx(state));
  assert.match(view.textContent, /Regras de XP/);
  assert.match(view.textContent, /XP mede atividade e consistência/);
  assert.match(view.textContent, /localStorage deste navegador/);
  assert.match(view.textContent, /Nenhum texto que você cola é enviado/);
});

test('dados de demonstração preenchem o painel e ficam marcados como fictícios', async () => {
  const { buildDemoState } = await import('../src/core/demoData.js');
  const state = buildDemoState();
  assert.equal(state.demo, true);
  assert.equal(state.placementAttempts.length, 1);
  assert.ok(state.exerciseResults.length >= 4);
  assert.ok(state.conversations.length >= 2);
  assert.ok(state.cardDrafts.some((d) => d.status === 'approved'));
  assert.ok(state.achievements.length >= 2);

  const view = renderDashboard(makeCtx(state));
  assert.match(view.textContent, /Demo \(fictício\)/);
  assert.match(view.textContent, /Seu nível/);
  // Mesmo com dados, escuta e fala continuam não avaliadas.
  const progresso = renderHistory(makeCtx(state)).textContent;
  assert.match(progresso, /听力/);
  assert.match(progresso, /não avaliada/);
});


test('a tela do pacote mostra foco, procedência e esconde o apoio até ser pedido', (t) => {
  t.after(resetRegistry);
  const state = emptyState();
  state.profile.onboardingDone = true;
  ingestPack(state, JSON.parse(JSON.stringify(REAL_PACK)));
  const ctx = makeCtx(state);
  const view = renderPack(ctx);

  assert.ok(view.textContent.includes(`Pacote de ${REAL_PACK.date}`));
  assert.match(view.textContent, /gerado por LLM/);
  assert.match(view.textContent, /Procedência:/);
  assert.ok(view.textContent.includes(`prompt ${REAL_PACK.provenance.promptVersion}`));
  assert.match(view.textContent, /Observações do gerador/);
  assert.match(view.textContent, /não avaliação|não é avaliação|não avalia|comentário de conteúdo/i);

  // O pinyin/tradução das falas começa escondido.
  const hidden = view.findAll((el) => el.classList.contains('pinyin') && el.classList.contains('hidden'));
  assert.ok(hidden.length >= REAL_PACK.dialogue.lines.length);
  view.find(byButton('Revelar tudo')).click();
  const stillHidden = view.findAll((el) => el.classList.contains('pinyin') && el.classList.contains('hidden'));
  assert.ok(stillHidden.length < hidden.length);
});

test('a tela do pacote explica o que é enviado ao modelo quando não há pacote', () => {
  const state = emptyState();
  state.profile.onboardingDone = true;
  const ctx = makeCtx(state);
  const view = renderPack(ctx);
  assert.match(view.textContent, /O que é enviado ao modelo/);
  assert.match(view.textContent, /Nome e histórico completo não são enviados/);
  assert.match(view.textContent, /data\/outbox/);
  // Sem servidor e sem chave, a tela mostra os dois caminhos possíveis.
  assert.match(view.textContent, /Sem servidor e sem chave neste aparelho/);
  assert.match(view.textContent, /npm start/);
  assert.match(view.textContent, /Claude API neste aparelho/);
});

test('hoje e praticar levam ao pacote do dia', (t) => {
  t.after(resetRegistry);
  const state = emptyState();
  state.profile.onboardingDone = true;
  ingestPack(state, { ...JSON.parse(JSON.stringify(REAL_PACK)), date: dayKey() });
  const ctx = makeCtx(state);
  renderDashboard(ctx).find(byButtonLike('Pacote do dia')).click();
  assert.equal(ctx.navigations.at(-1).view, 'pack');
  renderStudy(ctx).find(byButtonLike('Pacote do dia')).click();
  assert.equal(ctx.navigations.at(-1).view, 'pack');
});

test('exercícios do pacote rodam na tela de estudo e geram evidência', (t) => {
  t.after(resetRegistry);
  const state = emptyState();
  state.profile.onboardingDone = true;
  ingestPack(state, JSON.parse(JSON.stringify(REAL_PACK)));
  const ctx = makeCtx(state, { exercise: 'pack', date: REAL_PACK.date });
  renderStudy(ctx);
  assert.ok(state.activeSession, 'o exercício do pacote deveria iniciar automaticamente');
  const total = state.activeSession.exercise.items.length;

  for (let i = 0; i < total; i += 1) {
    const view = renderStudy(ctx);
    const sess = state.activeSession;
    const item = sess.exercise.items[sess.index];
    if (item.type === 'open' || item.type === 'dictation') {
      view.find(byTag('textarea')).value = '我一个星期踢两次足球。';
      view.find(byButtonLike('Enviar')).click();
    } else {
      view.findAll(byClass('option'))[item.answer].click();
    }
    renderStudy(ctx).find(byButtonLike('Continuar')).click();
  }
  assert.equal(state.activeSession, null);
  assert.equal(state.skillEvidence.length, total);
  assert.match(renderStudy(ctx).textContent, new RegExp(`de ${total} corretos`));
});

test('configurações expõem backend, custo e o que é enviado na geração', () => {
  const view = renderSettings(makeCtx(emptyState()));
  assert.match(view.textContent, /Geração automática de conteúdo/);
  assert.match(view.textContent, /Claude Code headless/);
  assert.match(view.textContent, /O que sai da sua máquina/);
  assert.match(view.textContent, /instalar-timer/);
  assert.match(view.textContent, /US\$ 0,40 a 0,90/);
});

test('no aparelho, configurações oferecem receber pacotes do computador e dizem o que vai ao GitHub', () => {
  const ctx = makeCtx(emptyState());
  ctx.store.mode = 'device';
  const texto = renderSettings(ctx).textContent;
  assert.match(texto, /Receber pacotes do computador/);
  assert.match(texto, /repositório PRIVADO/);
  assert.match(texto, /Histórico completo, cartões e gravações não saem/);
  ctx.store.mode = 'server';
  assert.doesNotMatch(renderSettings(ctx).textContent, /Receber pacotes do computador/);
});

test('caixa postal: token colado no campo do repositório é explicado, não chamado de "inválido"', async () => {
  const ctx = makeCtx(emptyState());
  ctx.store.mode = 'device';
  const view = renderSettings(ctx);
  const campos = view.findAll((el) => byTag('input')(el) && el.getAttribute('placeholder') === 'dono/mandarim-dados');
  assert.equal(campos.length, 1);
  campos[0].value = 'github_pat_11ABCDEFG';
  await view.find(byButton('Guardar e testar')).click();
  assert.match(ctx.toasts.at(-1).m, /foi colado no campo do REPOSITÓRIO/);
  assert.doesNotMatch(ctx.toasts.at(-1).m, /github_pat_11ABCDEFG/);

  campos[0].value = '';
  await view.find(byButton('Guardar e testar')).click();
  assert.match(ctx.toasts.at(-1).m, /está vazio/);
});


// ───────────────────────────── baralho ─────────────────────────────

/** Estado sem as palavras do curso, para testar o baralho isolado (o curso tem testes em curso.test.js). */
function semCurso(s = emptyState()) {
  s.deck.cursoIncluido = PALAVRAS.map((p) => p.hanzi);
  return s;
}

function estadoComBaralho() {
  const s = semCurso();
  s.profile.onboardingDone = true;
  s.cardDrafts.push(
    { id: 'a', front: '踢球', back: 'jogar bola', pinyin: 'tī qiú', status: 'approved', createdAt: '2026-10-01T00:00:00Z' },
    { id: 'b', front: '传球', back: 'passar a bola', pinyin: 'chuán qiú', status: 'pending', createdAt: '2026-10-01T00:00:00Z' },
  );
  return s;
}

test('baralho vazio explica de onde vêm os cartões', () => {
  const texto = renderBaralho(makeCtx(semCurso())).textContent;
  assert.match(texto, /baralho está vazio/);
  assert.match(texto, /Opções do baralho/);
});

test('baralho: aprovado entra sozinho, pendente é apontado para aprovação', () => {
  const ctx = makeCtx(estadoComBaralho());
  const view = renderBaralho(ctx);
  assert.equal(ctx.state.deck.cartoes.length, 2, 'reconhecer + produzir do aprovado');
  assert.match(view.textContent, /1 cartão\(ões\) aguardando sua aprovação/);
  view.find(byButton('Estudar agora')).click();
  assert.deepEqual(ctx.navigations.at(-1), { view: 'deck', params: { modo: 'estudar' } });
});

test('estudar: frente sem resposta; mostrar revela pinyin e os 4 botões com intervalo; Bom registra', () => {
  const ctx = makeCtx(estadoComBaralho(), { modo: 'estudar' });
  let view = renderBaralho(ctx);
  assert.match(view.textContent, /踢球/);
  assert.doesNotMatch(view.textContent, /jogar bola/, 'a resposta não aparece antes da hora');
  view.find(byButton('Mostrar resposta')).click();
  view = renderBaralho(ctx);
  assert.match(view.textContent, /jogar bola/);
  assert.match(view.textContent, /tī qiú/);
  const bom = view.find(byButtonLike('Bom'));
  assert.match(bom.textContent, /10 min/);
  bom.click();
  assert.equal(ctx.state.deck.registro.length, 1);
  assert.equal(ctx.state.deck.registro[0].nota, 3);
});

test('estudar pelo teclado: Espaço mostra, 1 = Errei, Z desfaz', () => {
  const ctx = makeCtx(estadoComBaralho(), { modo: 'estudar' });
  renderBaralho(ctx);
  ctx.ui.keyHandler({ key: ' ', preventDefault() {} });
  renderBaralho(ctx);
  ctx.ui.keyHandler({ key: '1' });
  assert.equal(ctx.state.deck.registro.at(-1).nota, 1);
  renderBaralho(ctx);
  ctx.ui.keyHandler({ key: 'z' });
  assert.equal(ctx.state.deck.registro.length, 0);
});

test('adicionar cartão no baralho: entra aprovado, com pinyin do dicionário, e recusa duplicata', () => {
  const ctx = makeCtx(estadoComBaralho(), { modo: 'adicionar' });
  const view = renderBaralho(ctx);
  const [hz, , pt] = view.findAll(byTag('input'));
  hz.value = '你好';
  pt.value = 'olá';
  view.find(byButton('Adicionar')).click();
  const novo = ctx.state.cardDrafts.find((d) => d.front === '你好');
  assert.equal(novo.status, 'approved');
  assert.ok(novo.pinyin, 'pinyin preenchido pelo léxico');
  assert.ok(ctx.state.deck.cartoes.some((c) => c.draftId === novo.id));
  view.find(byButton('Adicionar')).click();
  assert.match(ctx.toasts.at(-1).m, /já existe/);
});

test('navegar: lista, suspende e exclui', () => {
  const ctx = makeCtx(estadoComBaralho(), { modo: 'navegar' });
  let view = renderBaralho(ctx);
  assert.match(view.textContent, /踢球/);
  assert.doesNotMatch(view.textContent, /传球/, 'pendente não está no baralho');
  view.find(byButton('Suspender')).click();
  assert.ok(ctx.state.deck.cartoes.some((c) => c.suspenso));
  view = renderBaralho(ctx);
  view.find(byButton('Excluir')).click();
  assert.equal(ctx.state.deck.cartoes.length, 0);
  assert.equal(ctx.state.cardDrafts.find((d) => d.id === 'a').status, 'rejected');
});

test('hoje mostra quantos cartões faltam e leva a estudar', () => {
  const ctx = makeCtx(estadoComBaralho());
  renderBaralho(ctx);
  const botao = renderDashboard(ctx).findAll(byClass('tarefa')).find((b) => /^Cartões/.test(b.textContent));
  assert.match(botao.textContent, /para hoje/);
  botao.click();
  assert.deepEqual(ctx.navigations.at(-1), { view: 'deck', params: { modo: 'estudar' } });
});

// ───────────────────────────── Falar ─────────────────────────────

function estadoComPacoteHoje(t) {
  t.after(resetRegistry);
  const s = emptyState();
  s.profile.onboardingDone = true;
  ingestPack(s, JSON.parse(JSON.stringify(REAL_PACK)));
  return s;
}

test('falar: repetir mostra a frase com pinyin e a nota registra e avança', (t) => {
  const ctx = makeCtx(estadoComPacoteHoje(t));
  let view = renderFalar(ctx);
  assert.match(view.textContent, /autoavaliação/i, 'diz que a nota não é avaliação');
  assert.match(view.textContent, new RegExp(REAL_PACK.fieldPhrases[0].hz));
  assert.match(view.textContent, new RegExp(REAL_PACK.fieldPhrases[0].py.replace(/[?？]/g, '.')));
  assert.match(view.textContent, /Frase 1 de/);
  view.find(byButtonLike('Travei')).click();
  assert.equal(ctx.state.falaRegistro.length, 1);
  assert.equal(ctx.state.falaRegistro[0].nota, 'travei');
  view = renderFalar(ctx);
  assert.match(view.textContent, /Frase 2 de/);
  ctx.ui.keyHandler({ key: '3' });
  assert.equal(ctx.state.falaRegistro.at(-1).nota, 'bem');
  assert.equal(ctx.state.skillEvidence.length, 0);
});

test('falar: no modo dizer, a frase em chinês fica escondida até pedir', (t) => {
  const ctx = makeCtx(estadoComPacoteHoje(t), { modo: 'dizer' });
  const view = renderFalar(ctx);
  const resposta = view.find(byClass('fala-resposta'));
  assert.ok(resposta.classList.contains('hidden'));
  assert.ok(view.find(byClass('fala-notas')).classList.contains('hidden'), 'sem nota antes de tentar');
  ctx.ui.keyHandler({ key: '1' });
  assert.equal(ctx.state.falaRegistro.length, 0, 'tecla de nota não vale antes de revelar');
  ctx.ui.keyHandler({ key: ' ', preventDefault() {} });
  assert.ok(!resposta.classList.contains('hidden'));
  ctx.ui.keyHandler({ key: '2' });
  assert.equal(ctx.state.falaRegistro[0].modo, 'dizer');
});

test('falar: conversa simulada esconde a resposta, avança turno a turno e dá XP ao fim', (t) => {
  const ctx = makeCtx(estadoComPacoteHoje(t), { modo: 'conversa' });
  let view = renderFalar(ctx);
  assert.match(view.textContent, /Turno 1 de/);
  assert.match(view.textContent, /Você é B/);
  const turnos = REAL_PACK.dialogue.lines.filter((l) => l.speaker === 'B').length;
  for (let i = 0; i < turnos; i += 1) {
    view = renderFalar(ctx);
    assert.ok(view.find(byClass('fala-resposta')).classList.contains('hidden'));
    view.find(byButtonLike('Ver resposta')).click();
    view.find(byButtonLike('Saiu bem')).click();
  }
  view = renderFalar(ctx);
  assert.match(view.textContent, /Conversa concluída/);
  assert.ok(ctx.state.xpEvents.some((e) => e.type === 'roleplay'));
  assert.equal(ctx.state.falaRegistro.filter((r) => r.modo === 'conversa').length, turnos);
});

test('falar sem pacote explica de onde vêm as frases', () => {
  const view = renderFalar(makeCtx(emptyState()));
  assert.match(view.textContent, /vêm do pacote do dia/);
});

test('o pacote leva à conversa simulada', (t) => {
  const ctx = makeCtx(estadoComPacoteHoje(t));
  renderPack(ctx).find(byButton('Falar: conversa simulada')).click();
  assert.equal(ctx.navigations.at(-1).view, 'speak');
  assert.equal(ctx.navigations.at(-1).params.modo, 'conversa');
});
