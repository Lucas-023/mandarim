/**
 * "Hoje": o que fazer agora, e nada mais. Números e relatórios ficam em Progresso.
 * Cada tarefa mostra se já foi feita; a primeira por fazer vem destacada.
 */
import { h, card, bar } from './dom.js';
import { temVozChinesa } from './audio.js';
import { dailyGoal, computeStreak, dayKey } from '../core/xp.js';
import { latestAttempt, progressOf } from '../core/placement.js';
import { latestPack } from '../core/packs.js';
import { assessmentStatus } from '../core/assessment.js';
import { estatisticas, fila } from '../core/baralho.js';
import { resumoFala, MINIMO_FRASES_XP } from '../core/fala.js';

function tarefa({ feito, titulo, detalhe, ir }, destaque) {
  return h('button', { class: `linha tarefa${feito ? ' tarefa-feita' : ''}${destaque ? ' tarefa-agora' : ''}`, onClick: ir },
    h('span', { class: 'tarefa-marca', 'aria-label': feito ? 'feito' : 'por fazer' }, feito ? '✓' : ''),
    h('span', { class: 'linha-texto' }, h('strong', {}, titulo), h('small', { class: 'hint' }, detalhe)),
    h('span', { class: 'linha-seta' }, '›'));
}

function lista(tarefas) {
  const agora = tarefas.findIndex((t) => !t.feito);
  return tarefas.map((t, i) => tarefa(t, i === agora));
}

export function renderDashboard(ctx) {
  const { state } = ctx;
  const hoje = dayKey();
  const goal = dailyGoal(state);
  const streak = computeStreak(state);
  const teste = latestAttempt(state);
  const est = estatisticas(state);
  const f = fila(state, { semAudio: !temVozChinesa() });
  const wrap = h('div', { class: 'stack' });

  wrap.append(h('div', { class: 'ola' },
    h('h1', {}, state.profile.name ? `你好, ${state.profile.name}!` : '你好!'),
    h('p', { class: 'hint' },
      `${streak.streak} ${streak.streak === 1 ? 'dia seguido' : 'dias seguidos'} · ${goal.earned} de ${goal.goal} XP hoje`),
    bar(goal.percent)));

  // ---- Primeiros passos: somem quando os dois estão feitos.
  const jaEstudou = (state.deck?.registro || []).length > 0;
  const parcial = state.placementInProgress ? progressOf(state.placementInProgress) : null;
  const primeiros = !teste || !jaEstudou;
  if (primeiros) {
    wrap.append(card('Primeiros passos',
      ...lista([
        { feito: true, titulo: 'Entrar no app', detalhe: 'Pronto, sua conta está aberta', ir: () => {} },
        {
          feito: Boolean(teste),
          titulo: parcial ? 'Continuar o teste de nível' : 'Fazer o teste de nível',
          detalhe: teste ? teste.result?.overall?.label || 'Feito' : parcial ? `Parou em ${parcial.answered} de ${parcial.total}` : '10 minutos, 15 perguntas. Pode deixar para depois',
          ir: () => ctx.go('placement'),
        },
        { feito: jaEstudou, titulo: 'Estudar os primeiros cartões', detalhe: 'As palavras das suas lições', ir: () => ctx.go('deck', { modo: 'estudar' }) },
      ])));
  }

  // ---- Para hoje
  const pacote = latestPack(state);
  const pacoteHoje = pacote?.pack.date === hoje ? pacote.pack : null;
  const faltam = f.contagem.novos + f.contagem.aprendendo + f.contagem.revisao;
  const exercicioFeito = state.exerciseResults.some((r) => dayKey(r.at) === hoje);
  const fala = resumoFala(state);
  const aval = assessmentStatus(state);
  const tarefas = [
    {
      feito: !f.proximo && est.respondidosHoje > 0,
      titulo: 'Cartões',
      detalhe: f.proximo ? `${faltam} para hoje · ${est.respondidosHoje} respondidos` : f.espera ? 'Os que faltam voltam daqui a pouco' : 'Em dia',
      ir: () => ctx.go('deck', f.proximo ? { modo: 'estudar' } : {}),
    },
    pacoteHoje
      ? { feito: exercicioFeito, titulo: 'Pacote do dia', detalhe: `${pacoteHoje.vocab.length} palavras, um diálogo e exercícios`, ir: () => ctx.go('pack', { date: pacoteHoje.date }) }
      : { feito: exercicioFeito, titulo: 'Um exercício rápido', detalhe: '6 perguntas de vocabulário', ir: () => ctx.go('study', { exercise: 'vocab' }) },
    state.packs?.length
      ? { feito: fala.hoje >= MINIMO_FRASES_XP, titulo: 'Falar em voz alta', detalhe: `${Math.min(fala.hoje, MINIMO_FRASES_XP)} de ${MINIMO_FRASES_XP} frases`, ir: () => ctx.go('speak') }
      : null,
    teste && aval.due ? { feito: false, titulo: 'Reavaliação', detalhe: 'Ver o quanto você evoluiu', ir: () => ctx.go('study', { exercise: 'assessment' }) } : null,
  ].filter(Boolean);
  // Com primeiros passos por fazer, o destaque fica só neles.
  wrap.append(card(tarefas.every((t) => t.feito) ? 'Tudo feito por hoje 🎉' : 'Para hoje',
    ...(primeiros ? tarefas.map((t) => tarefa(t, false)) : lista(tarefas))));

  if (teste) {
    wrap.append(h('p', { class: 'hint centro' }, `Seu nível: ${teste.result?.overall?.label || '—'}. `,
      h('button', { class: 'link', onClick: () => ctx.go('placement', { report: 'latest' }) }, 'Ver resultado')));
  } else {
    wrap.append(h('p', { class: 'hint centro' }, 'Nível ainda não estimado: aparece depois do teste.'));
  }
  return wrap;
}
