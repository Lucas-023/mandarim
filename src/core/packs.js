/**
 * Ingestão dos pacotes diários gerados por LLM.
 *
 * O que um pacote pode fazer no app:
 *  - acrescentar vocabulário ao léxico em execução (melhora segmentação, pinyin
 *    e detecção de duplicatas);
 *  - virar exercícios para ele responder;
 *  - virar cartões do Baralho. Por padrão (config.pacoteDireto, pedido do aluno)
 *    as palavras e frases entram direto, como cartões NOVOS; desligado, nascem
 *    pendentes e esperam aprovação em "Criar cartões".
 *
 * O que um pacote NÃO pode fazer:
 *  - mexer em proficiência, XP, conquistas ou histórico. Pontuação continua
 *    vindo só das respostas dele nos exercícios (ver skills.js). Receber conteúdo
 *    não é ter aprendido nada.
 */
import { uid } from './storage.js';
import { registerEntries } from './content/lexicon.js';
import { saveDrafts } from './flashcards.js';
import { introduceItems, grammarRef } from './schedule.js';
import { grammarPoint } from './content/grammar.js';
import { configBaralho, sincronizarCartoes } from './baralho.js';

/** Quantos pacotes completos ficam guardados no estado (o resto vive em data/packs/). */
export const MAX_STORED_PACKS = 30;

/** Registra no léxico o vocabulário dos pacotes já ingeridos. Chamar no boot. */
export function restoreLexicon(state) {
  return registerEntries(state.lexiconExtra || [], { source: 'pacote (restaurado)' });
}

export function isIngested(state, date) {
  // Pacote de antes do recomeço da conta não volta (recomecar.js).
  if (state.recomecadoEm && date <= state.recomecadoEm) return true;
  return (state.packs || []).some((p) => p.date === date);
}

/**
 * Ingere um pacote já validado.
 * @returns {{ingested: boolean, reason?: string, vocabAdded: object[], draftsAdded: object[]}}
 */
export function ingestPack(state, pack, { at = new Date().toISOString() } = {}) {
  if (!pack || !pack.date) return { ingested: false, reason: 'pacote sem data', vocabAdded: [], draftsAdded: [] };
  if (isIngested(state, pack.date)) {
    return { ingested: false, reason: `o pacote de ${pack.date} já foi ingerido`, vocabAdded: [], draftsAdded: [] };
  }

  const source = `pacote ${pack.date}`;
  const vocabAdded = registerEntries(pack.vocab.filter((v) => !(v.tags || []).includes('futebol')), { source, addedAt: at });
  state.lexiconExtra = [...(state.lexiconExtra || []), ...vocabAdded];

  // Cartões: vocabulário e frases prontas. Direto no baralho, ou pendentes se ele desligou.
  const direto = configBaralho(state).pacoteDireto;
  const candidates = [
    ...pack.vocab.map((v) => ({
      front: v.hz,
      back: v.pt,
      pinyin: v.py,
      example: v.example?.hz || '',
      exampleTranslation: v.example?.pt || '',
      context: (v.tags || []).join(', '),
      difficulty: v.level,
      tags: [...(v.tags || []), 'gerado'],
      kind: 'word',
    })),
    ...(pack.fieldPhrases || []).map((f) => ({
      front: f.hz,
      back: f.pt,
      pinyin: f.py,
      example: '',
      exampleTranslation: '',
      context: f.when || 'frase pronta',
      difficulty: 2,
      tags: [...new Set([...(f.tags || []), 'expressao', 'gerado'])],
      kind: 'sentence',
    })),
  ];

  // Pacote gerado antes de 2026-12-10 ainda pode trazer futebol: não vira cartão.
  const drafts = candidates.filter((c) => !c.tags.includes('futebol')).map((c) => ({
    id: uid('card'),
    status: direto ? 'approved' : 'pending',
    duplicate: false,
    createdAt: at,
    source: `${source} (gerado por ${pack.provenance?.model || 'LLM'})`,
    template: 'zh_pt',
    needsReview: true,
    reviewNotes: [
      'Tradução e pinyin gerados por modelo de linguagem: confirme antes de aprovar.',
    ],
    confidence: { pinyin: 'gerada', translation: 'gerada' },
    ...c,
  }));
  const draftsAdded = saveDrafts(state, drafts);
  // Cartões novos (em ordem de chegada), prontos para o estudo de hoje.
  if (direto && draftsAdded.length) sincronizarCartoes(state, { agora: new Date(at) });

  // Agendamento: tudo que o pacote apresenta entra na fila de revisão hoje
  // mesmo, para voltar amanhã. Sem isso, "novo todo dia" viraria um funil sem
  // fundo: o conteúdo entraria e nunca voltaria.
  const scheduled = introduceItems(state, [
    ...pack.vocab.map((v) => ({ ref: v.hz, type: 'word', label: `${v.hz} — ${v.pt}`, tags: v.tags, source: source })),
    ...(pack.grammarNote?.pointId
      ? [{
          ref: grammarRef(pack.grammarNote.pointId),
          type: 'grammar',
          label: grammarPoint(pack.grammarNote.pointId)?.name || pack.grammarNote.point,
          tags: ['gramatica'],
          source,
        }]
      : []),
  ], { at });

  state.packs = [
    ...(state.packs || []),
    { date: pack.date, ingestedAt: at, pack, studiedExerciseIds: [] },
  ].slice(-MAX_STORED_PACKS);

  return { ingested: true, vocabAdded, draftsAdded, scheduled };
}

export function latestPack(state) {
  const packs = state.packs || [];
  return packs.length ? packs[packs.length - 1] : null;
}

export function getPack(state, date) {
  return (state.packs || []).find((p) => p.date === date) || null;
}

/**
 * Converte os exercícios do pacote no formato que exercises.js corrige.
 * 'cloze' e 'mc' viram múltipla escolha; 'production' vira resposta aberta.
 */
/** Posição das alternativas sorteada: o modelo quase sempre põe a certa em primeiro. */
function embaralharOpcoes(options, answer) {
  const ordem = options.map((_, i) => i);
  for (let i = ordem.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  return { options: ordem.map((i) => options[i]), answer: ordem.indexOf(answer) };
}

export function packToExercise(pack, { includeDialogue = true } = {}) {
  const items = [];

  for (const ex of pack.exercises || []) {
    const base = {
      id: uid('item'),
      skill: ex.skill,
      difficulty: ex.difficulty,
      prompt: ex.prompt,
      promptHz: ex.promptHz || '',
      pinyin: '',
      tags: ex.tags || [],
      ref: refOf(ex),
      targets: Array.isArray(ex.targets) ? ex.targets : [],
      rationale: ex.rationale || '',
      generated: true,
      ...(ex.audio ? { audio: ex.audio } : {}),
    };
    if (ex.type === 'dictation') {
      items.push({ ...base, type: 'dictation', rubric: ex.rubric });
    } else if (ex.type === 'production') {
      items.push({ ...base, type: 'open', rubric: ex.rubric });
    } else {
      items.push({ ...base, type: 'mc', ...embaralharOpcoes(ex.options, ex.answer) });
    }
  }

  if (includeDialogue) {
    for (const q of pack.dialogue?.questions || []) {
      items.push({
        id: uid('item'),
        type: 'mc',
        skill: 'reading',
        difficulty: pack.focus?.level || 2,
        prompt: q.prompt,
        promptHz: '',
        pinyin: '',
        ...embaralharOpcoes(q.options, q.answer),
        rationale: q.rationale || '',
        tags: [...(pack.focus?.tags || []), 'dialogo'],
        ref: `dialogo:${pack.date}`,
        generated: true,
      });
    }
  }

  return {
    id: `pack_${pack.date}`,
    kind: 'pack',
    title: `Pacote de ${pack.date}`,
    createdAt: pack.provenance?.generatedAt || new Date().toISOString(),
    items,
    note:
      'Exercícios gerados por modelo de linguagem a partir dos seus erros recentes. ' +
      'A correção automática de respostas escritas é por palavras-chave: confiança baixa.',
  };
}

function refOf(ex) {
  const hz = String(ex.promptHz || '').match(/[㐀-䶿一-鿿]+/);
  return hz ? hz[0] : (ex.tags || ['gerado'])[0];
}

/** Texto do diálogo no formato que o gerador de cartões já entende. */
export function dialogueText(pack) {
  return (pack.dialogue?.lines || []).map((l) => `${l.speaker}: ${l.hz}`).join('\n');
}

/** Marca que os exercícios de um pacote já foram feitos (evita refazer sem querer). */
export function markPackStudied(state, date, exerciseId) {
  const entry = getPack(state, date);
  if (!entry) return false;
  if (!entry.studiedExerciseIds.includes(exerciseId)) entry.studiedExerciseIds.push(exerciseId);
  return true;
}
