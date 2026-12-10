/** Histórico e relatórios. */
import { h, card as aberto, dobra as card, badge, bar, button, emptyNote, formatDateTime, formatDate } from './dom.js';
import { xpByDay, totalXp, activeDays, computeStreak, dayKey } from '../core/xp.js';
import { estimateAllSkills, SKILL_BY_ID, SKILLS } from '../core/skills.js';
import { errorTags } from '../core/exercises.js';
import { difficultiesByTag } from '../core/placement.js';
import { minutesStudied } from '../core/activities.js';
import { skillTimeline, lastAssessment } from '../core/assessment.js';
import { scheduleStats, seenGrammarIds } from '../core/schedule.js';
import { renderSkillRow, renderPlanCard } from './placement.js';
import { latestAttempt } from '../core/placement.js';
import { grammarProgress, nextGrammarPoints } from '../core/content/grammar.js';
import { achievementStatus } from '../core/achievements.js';
import { buildRecommendations, dismissRecommendation } from '../core/recommendations.js';
import { reviewStats } from '../core/ankiConnect.js';

export function renderHistory(ctx) {
  const { state } = ctx;
  const wrap = h('div', { class: 'stack' });
  const days = 30;
  const series = xpByDay(state, days);
  const max = Math.max(1, ...series.map((d) => d.xp));
  const active = activeDays(state);
  const streak = computeStreak(state);

  const teste = latestAttempt(state);
  wrap.append(aberto('Seu progresso',
    h('div', { class: 'stats' },
      stat('XP total', totalXp(state)), stat('Sequência', `${streak.streak} dia(s)`, `recorde ${streak.longest}`), stat('Dias de estudo', active.size)),
    h('p', { class: 'hint' }, teste ? `Nível estimado: ${teste.result?.overall?.label}.` : 'Nível ainda não estimado: faça o teste de nível.'),
    h('div', { class: 'actions' }, button(teste ? 'Ver resultado do teste' : 'Fazer o teste de nível',
      () => ctx.go('placement', teste ? { report: 'latest' } : {}), { kind: 'secondary' }))));

  const skillCard = aberto('Habilidades');
  skillCard.append(h('p', { class: 'hint' }, 'Estimativa interna de 0 a 100, só com respostas de exercícios. XP não conta aqui.'));
  for (const est of estimateAllSkills(state)) skillCard.append(renderSkillRow(est));
  wrap.append(skillCard);

  const recs = buildRecommendations(state).filter((r) => r.id !== 'do_placement').slice(0, 3);
  if (recs.length) {
    wrap.append(card('Sugestões para você', ...recs.map((r) => h('div', { class: 'rec' },
      h('strong', {}, r.title), h('p', { class: 'hint' }, `Por quê: ${r.why}`),
      h('div', { class: 'actions' },
        button('Fazer', () => ctx.go(r.action.view, r.action.params || {}), { kind: 'secondary' }),
        button('Ignorar', () => ctx.commit((s) => dismissRecommendation(s, r.id)), { kind: 'ghost' }))))));
  }

  const vistas = seenGrammarIds(state);
  const gp = grammarProgress(vistas);
  const proxima = nextGrammarPoints(vistas, { limit: 1 })[0];
  wrap.append(card('Gramática',
    bar(gp.percent), h('p', { class: 'hint' }, `${gp.done} de ${gp.total} estruturas apresentadas.`),
    proxima ? h('p', { class: 'hint' }, `Próxima: ${proxima.name} — ${proxima.pattern}`) : null,
    h('div', { class: 'actions' }, button('Ver a lista', () => ctx.go('pack', { tab: 'gramatica' }), { kind: 'secondary' }))));

  wrap.append(card('Conquistas',
    h('div', { class: 'chips' }, ...achievementStatus(state).map((c) =>
      h('span', { class: `chip${c.unlocked ? ' chip-on' : ''}`, title: c.description }, `${c.unlocked ? '✓ ' : ''}${c.title}`)))));
  if (state.plan) wrap.append(renderPlanCard(state.plan));

  wrap.append(card(`XP por dia (últimos ${days} dias)`,
    h('div', { class: 'chart' }, ...series.map((d) =>
      h('div', {
        class: `chart-bar${d.xp ? '' : ' empty'}`,
        title: `${d.day}: ${d.xp} XP`,
        style: `height:${Math.round((d.xp / max) * 100)}%`,
      }))),
    h('p', { class: 'hint' },
      `Total acumulado: ${totalXp(state)} XP · ${[...active].filter((d) => series.some((s) => s.day === d)).length} dia(s) ` +
      `com atividade nesta janela · sequência atual ${streak.streak} dia(s) (recorde ${streak.longest}). ` +
      `Origem: eventos de XP registrados pelo app, ${series[0].day} a ${series.at(-1).day}.`)));

  const minutes = minutesStudied(state, 30);
  wrap.append(card('Resumo de atividade (30 dias)',
    h('ul', { class: 'tight' },
      h('li', {}, `Tempo registrado: ${minutes.total} min (${minutes.sessions} de estudo, ${minutes.conversations} de conversa)`),
      h('li', {}, `Sessões registradas: ${state.sessions.length}`),
      h('li', {}, `Conversas registradas: ${state.conversations.length}`),
      h('li', {}, `Cartões gerados: ${state.cardDrafts.length} · aprovados: ${state.cardDrafts.filter((d) => d.status === 'approved').length} · exportados: ${state.cardDrafts.filter((d) => d.status === 'exported').length}`),
      h('li', {}, `Exportações bem-sucedidas: ${state.cardExports.filter((e) => e.status === 'ok').length} · com erro: ${state.cardExports.filter((e) => e.status !== 'ok').length}`),
      h('li', {}, state.ankiStats?.ok
        ? `Revisões dentro do Anki: ${state.ankiStats.today} hoje (lido em ${formatDateTime(state.ankiStats.fetchedAt)})`
        : `Revisões dentro do Anki: sem dado${state.ankiStats?.error ? ` — ${state.ankiStats.error}` : ''}`))));


  // Evolução entre medições: nivelamentos e reavaliações na mesma linha do tempo
  const attempts = state.placementAttempts;
  const linha = skillTimeline(state);
  if (linha.length) {
    const tabela = h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Habilidade'),
        ...linha.map((p) => h('th', {}, `${formatDate(p.at)} (${p.tipo})`)))),
      h('tbody', {}, ...SKILLS.map((sk) => h('tr', {},
        h('td', {}, sk.pt),
        ...linha.map((p) => {
          const achado = p.skills.find((x) => x.skill === sk.id);
          return h('td', {}, achado?.score == null ? '—' : `${achado.score}/100`);
        })))));
    wrap.append(card('Evolução das habilidades',
      linha.length === 1
        ? h('p', { class: 'hint' },
            'Só há uma medição: sem base para falar de evolução ainda. A reavaliação fica disponível ' +
            'uma semana depois do nivelamento.')
        : h('p', { class: 'hint' },
            'Reavaliações usam itens diferentes dos anteriores, então a comparação não é inflada por ' +
            'familiaridade com as mesmas questões. Ainda assim, são estimativas internas.'),
      tabela,
      lastAssessment(state)
        ? h('p', { class: 'hint' },
            'Última reavaliação por habilidade: ' +
            lastAssessment(state).porHabilidade
              .map((x) => `${SKILL_BY_ID.get(x.skill).pt} ${x.correct}/${x.total}`)
              .join(' · '))
        : null));
  }

  // Estado do agendamento
  const sched = scheduleStats(state);
  wrap.append(card('Repetição espaçada',
    h('ul', { class: 'tight' },
      h('li', {}, `${sched.total} item(ns) em acompanhamento (${sched.words} palavras, ${sched.grammar} estruturas)`),
      h('li', {}, `${sched.dueToday} devido(s) hoje${sched.overdue ? `, ${sched.overdue} em atraso` : ''}`),
      h('li', {}, `${sched.mature} consolidado(s) (intervalo de 21 dias ou mais)`),
      h('li', {}, `${sched.leeches} problemático(s) (4 recaídas ou mais)`),
      h('li', {}, sched.nextDue ? `Próximo vencimento: ${sched.nextDue}` : 'Nada agendado ainda')),
    h('small', { class: 'hint' },
      'O agendador só conhece itens que passaram por um exercício ou por um pacote deste app. ' +
      'Revisões feitas dentro do Anki não aparecem aqui.')));

  const results = state.exerciseResults.slice().reverse().slice(0, 20);
  wrap.append(card('Resultados de exercícios',
    results.length
      ? h('table', { class: 'table' },
          h('thead', {}, h('tr', {}, h('th', {}, 'Quando'), h('th', {}, 'Tipo'), h('th', {}, 'Acertos'), h('th', {}, 'Habilidades'))),
          h('tbody', {}, ...results.map((r) => h('tr', {},
            h('td', {}, formatDateTime(r.at)),
            h('td', {}, r.kind),
            h('td', {}, `${r.correct}/${r.total}`),
            h('td', {}, [...new Set(r.items.map((i) => SKILL_BY_ID.get(i.skill).pt))].join(', '))))))
      : emptyNote('Nenhum exercício feito ainda.')));

  // Dificuldades recorrentes
  const fromPlacement = attempts.length ? difficultiesByTag(attempts.at(-1).responses) : [];
  const fromExercises = errorTags(state);
  const combined = new Map();
  for (const src of [fromPlacement, fromExercises]) {
    for (const t of src) {
      const e = combined.get(t.tag) || { tag: t.tag, items: 0, misses: 0 };
      e.items += t.items;
      e.misses += t.misses;
      combined.set(t.tag, e);
    }
  }
  const recurring = [...combined.values()]
    .map((e) => ({ ...e, missRate: e.misses / e.items }))
    .sort((a, b) => b.missRate - a.missRate);
  wrap.append(card('Temas e dificuldades',
    recurring.length
      ? h('table', { class: 'table' },
          h('thead', {}, h('tr', {}, h('th', {}, 'Tema'), h('th', {}, 'Itens'), h('th', {}, 'Erros'), h('th', {}, 'Situação'))),
          h('tbody', {}, ...recurring.map((t) => h('tr', {},
            h('td', {}, t.tag),
            h('td', {}, String(t.items)),
            h('td', {}, String(t.misses)),
            h('td', {}, t.items < 2
              ? badge('poucos dados', 'warn')
              : t.missRate >= 0.5 ? badge('dificuldade recorrente', 'error')
                : t.missRate > 0 ? badge('erros isolados', 'neutral') : badge('consistente', 'ok'))))))
      : emptyNote('Sem dados suficientes de temas ainda.'),
    h('small', { class: 'hint' }, 'Um tema só é chamado de dificuldade recorrente com 2 itens ou mais e metade de erros.')));

  if (ctx.store?.mode === 'server' || state.settings.usesAnki) wrap.append(card('Anki', renderAnkiStat(ctx)));

  const convs = state.conversations.slice().reverse();
  wrap.append(card('Conversas reais registradas',
    convs.length
      ? h('div', {}, ...convs.map((c) => h('div', { class: 'rec' },
          h('div', { class: 'row between' },
            h('strong', {}, `${c.context} · ${c.minutes} min`),
            h('small', { class: 'hint' }, formatDateTime(c.at))),
          c.understood ? h('p', {}, `Entendeu: ${c.understood}`) : null,
          c.couldNotSay ? h('p', {}, `Não conseguiu: ${c.couldNotSay}`) : null,
          c.newExpressions.length ? h('div', { class: 'chips' }, ...c.newExpressions.map((e) => h('span', { class: 'chip mono-zh' }, e))) : null)))
      : emptyNote('Nenhuma conversa registrada.')));

  wrap.append(card('Origem dos dados',
    h('p', { class: 'hint' },
      'Tudo nesta página vem de registros feitos neste navegador: respostas de nivelamento, exercícios, ' +
      'sessões e conversas que você registrou, e cartões gerados. Nada é importado do Anki nem estimado ' +
      `sem dados. Hoje: ${dayKey()}.`)));

  return wrap;
}

/**
 * Revisões feitas dentro do Anki. Só mostra número se o add-on respondeu;
 * caso contrário diz exatamente por que não há dado.
 */
function renderAnkiStat(ctx) {
  const { state } = ctx;
  const cache = state.ankiStats;
  const valor = cache?.ok ? cache.today : cache?.unsupported ? 'indisponível' : state.settings.usesAnki ? 'não lido' : 'não configurado';
  const dica = cache?.ok
    ? `Lido do Anki em ${formatDateTime(cache.fetchedAt)}.`
    : cache?.error
      ? `Sem dado: ${cache.error}.`
      : 'Precisa do Anki aberto com o AnkiConnect. Nada é estimado se a leitura falhar.';

  const bloco = h('div', { class: 'stat' },
    h('span', { class: 'stat-value' }, String(valor)),
    h('span', { class: 'stat-label' }, 'Revisões no Anki hoje'),
    h('small', { class: 'hint' }, dica),
    h('button', {
      class: 'link',
      onClick: async () => {
        ctx.toast('Consultando o Anki…', 'info');
        const res = await reviewStats({ url: state.settings.ankiConnectUrl });
        ctx.commit((s) => {
          s.ankiStats = res.ok
            ? { ok: true, today: res.today, byDay: res.byDay, fetchedAt: res.fetchedAt }
            : { ok: false, unsupported: Boolean(res.unsupported), error: res.error, fetchedAt: new Date().toISOString() };
        });
        ctx.toast(res.ok ? `Anki: ${res.today} revisão(ões) hoje.` : `Anki: ${res.error}`, res.ok ? 'success' : 'warn');
      },
    }, 'Ler do Anki agora'));
  return bloco;
}

function stat(label, value, hint = '') {
  return h('div', { class: 'stat' },
    h('span', { class: 'stat-value' }, String(value)),
    h('span', { class: 'stat-label' }, label),
    hint ? h('small', { class: 'hint' }, hint) : null);
}
