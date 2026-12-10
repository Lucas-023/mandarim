/**
 * Mandarin Quest — bootstrap, roteador e contexto compartilhado da interface.
 */
import { Store, localStorageBackend, memoryBackend, STORAGE_KEY } from './core/storage.js';
import { probeServer, fetchState, serverBackend, fetchPack, detectarEstadoOrfao } from './core/serverStore.js';
import {
  temIndexedDB, abrirBanco, carregarEstado, idbBackend, pedirArmazenamentoPersistente,
} from './core/idbStore.js';
import { restoreLexicon, ingestPack, isIngested } from './core/packs.js';
import { activeSession, sessionProgress, describeSession, clearSession } from './core/session.js';
import { validatePack } from './core/packValidation.js';
import { dayKey, maybeAwardDailyBonus } from './core/xp.js';
import { evaluateAchievements } from './core/achievements.js';
import { h, clear } from './ui/dom.js';

import { renderDashboard } from './ui/dashboard.js';
import { renderOnboarding, precisaEntrar } from './ui/onboarding.js';
import { renderMais } from './ui/mais.js';
import { renderPlacement } from './ui/placement.js';
import { renderStudy } from './ui/study.js';
import { renderCards } from './ui/cards.js';
import { renderActivities } from './ui/activities.js';
import { renderHistory } from './ui/history.js';
import { renderSettings } from './ui/settings.js';
import { renderPack } from './ui/pack.js';
import { renderBaralho, avisarIncorporacao } from './ui/baralho.js';
import { renderFalar } from './ui/falar.js';
import { renderHanzi } from './ui/hanzi.js';
import { soltarMicrofone } from './ui/recorder.js';
import { sincronizarCartoes, precisaSincronizar, precisaLigarOuvir, ligarOuvir } from './core/baralho.js';
import { incorporarCurso, precisaIncorporarCurso } from './core/curso.js';
import { sincronizarCaixa, agendarEnvio, descarregarEnvio } from './ui/caixa.js';

/** `aba`: em qual aba do menu a tela mora. Tela que não é a raiz da aba ganha um "voltar". */
const VIEWS = {
  dashboard: { label: 'Hoje', aba: 'dashboard', render: renderDashboard },
  deck: { label: 'Cartões', aba: 'deck', render: renderBaralho },
  study: { label: 'Praticar', aba: 'study', render: renderStudy },
  history: { label: 'Progresso', aba: 'history', render: renderHistory },
  mais: { label: 'Mais', aba: 'mais', render: renderMais },
  pack: { label: 'Pacote do dia', aba: 'study', render: renderPack },
  speak: { label: 'Falar', aba: 'study', render: renderFalar },
  hanzi: { label: 'Hanzi', aba: 'study', render: renderHanzi },
  cards: { label: 'Criar cartões', aba: 'mais', render: renderCards },
  activities: { label: 'Registrar', aba: 'mais', render: renderActivities },
  settings: { label: 'Configurações', aba: 'mais', render: renderSettings },
  placement: { label: 'Teste de nível', aba: 'dashboard', render: renderPlacement },
  onboarding: { label: 'Início', aba: 'dashboard', render: renderOnboarding },
};
const ABAS = ['dashboard', 'deck', 'study', 'history', 'mais'];
const ICONES = {
  dashboard: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  deck: '<rect x="4" y="7" width="12" height="13" rx="2"/><path d="M8 4h10a2 2 0 0 1 2 2v11"/>',
  study: '<path d="m4 20 1-5L16 4l4 4L9 19z"/><path d="m13 7 4 4"/>',
  history: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  mais: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
};

/**
 * Escolhe onde o estado mora, em ordem de preferência:
 *
 *  1. servidor local (data/state.json) — quando o app é aberto pelo computador
 *     com `npm start`. É o único modo em que a geração diária automática roda.
 *  2. IndexedDB do aparelho — o modo do celular (e de qualquer navegador sem
 *     servidor). Cota grande, guarda áudio e sobrevive a fechar tudo.
 *  3. localStorage — último recurso em navegador antigo.
 *  4. memória — nada é salvo; a interface avisa em vermelho.
 *
 * Ao usar o IndexedDB pela primeira vez, o que estiver no localStorage é
 * migrado, para ninguém perder o que estudou antes da mudança.
 */
async function createStore() {
  const probe = await probeServer();
  if (probe.available) {
    try {
      const initialRaw = await fetchState();
      const backend = serverBackend({
        initialRaw,
        onError: (err) => toast(`Falha ao salvar no servidor: ${err.message}`, 'error'),
      });
      const store = new Store(backend);
      store.mode = 'server';
      store.orfao = detectarEstadoOrfao({ servidorRaw: initialRaw });
      registrarDescarga(backend);
      return store;
    } catch (err) {
      console.warn('Servidor respondeu, mas o estado não pôde ser lido:', err);
    }
  }

  if (temIndexedDB()) {
    try {
      const db = await abrirBanco();
      let initialRaw = await carregarEstado(db);
      let migrado = false;
      if (!initialRaw) {
        // Primeira vez no IndexedDB: traz o que estiver no localStorage.
        try {
          const antigo = globalThis.localStorage?.getItem(STORAGE_KEY);
          if (antigo) {
            initialRaw = antigo;
            migrado = true;
          }
        } catch { /* localStorage bloqueado: nada a migrar */ }
      }
      const backend = idbBackend({
        db,
        initialRaw,
        onError: (err) => toast(`Falha ao salvar no aparelho: ${err.message}`, 'error'),
      });
      const store = new Store(backend);
      store.mode = 'device';
      store.db = db;
      store.migradoDoLocalStorage = migrado;
      if (migrado) backend.write(initialRaw);
      registrarDescarga(backend);
      // Pede ao navegador para tratar estes dados como permanentes.
      pedirArmazenamentoPersistente().then((r) => {
        store.persistente = r.ok;
      });
      return store;
    } catch (err) {
      console.warn('IndexedDB indisponível, caindo para localStorage:', err);
    }
  }

  try {
    const store = new Store(localStorageBackend());
    store.mode = 'local';
    store.serverReason = probe.reason || null;
    return store;
  } catch (err) {
    console.warn('Sem armazenamento: os dados desta sessão NÃO serão salvos.', err);
    const store = new Store(memoryBackend());
    store.mode = 'memory';
    store.volatile = true;
    return store;
  }
}

/**
 * Força a gravação quando a aba perde o foco ou é fechada.
 * 'visibilitychange' e 'pagehide' são os eventos confiáveis no celular;
 * 'beforeunload' não dispara em parte dos navegadores móveis.
 */
function registrarDescarga(backend) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') backend.flushNow();
  });
  window.addEventListener('pagehide', () => backend.flushNow());
  window.addEventListener('beforeunload', () => backend.flushNow());
}

let store;
let current = { view: 'dashboard', params: {} };
/** Estado efêmero da UI (exercício em andamento, rascunhos gerados etc.). */
const ui = {};

/** Links antigos: a aba Vocabulário virou parte do Baralho (2026-11-09). */
const ALIASES = { vocab: 'deck' };

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [bruto, query] = raw.split('?');
  const view = ALIASES[bruto] || bruto;
  const params = Object.fromEntries(new URLSearchParams(query || ''));
  // Modos que só existiam no Vocabulário: "lista" agora é o navegador do baralho.
  if (bruto === 'vocab' && params.modo === 'lista') params.modo = 'navegar';
  return { view: VIEWS[view] ? view : 'dashboard', params };
}

function go(view, params = {}) {
  // Modo foco (só os flashcards do Baralho) continua enquanto se navega dentro da aba.
  if (ui.foco && view === 'deck') params = { ...params, foco: '1' };
  const query = new URLSearchParams(params).toString();
  location.hash = `#/${view}${query ? `?${query}` : ''}`;
}

function toast(message, kind = 'info') {
  const host = document.getElementById('toasts');
  const el = h('div', { class: `toast toast-${kind}`, role: 'status' }, message);
  host.append(el);
  setTimeout(() => el.classList.add('toast-out'), 4000);
  setTimeout(() => el.remove(), 4600);
}

/**
 * Aplica uma mutação ao estado: avalia conquistas, verifica o bônus diário,
 * persiste e redesenha. Toda escrita da UI passa por aqui.
 */
function commit(mutator, { silent = false } = {}) {
  const result = mutator(store.state);
  const fresh = evaluateAchievements(store.state);
  maybeAwardDailyBonus(store.state);
  const saved = store.save();
  if (!saved) toast('Não foi possível salvar os dados neste navegador.', 'error');
  for (const a of fresh) toast(`Conquista desbloqueada: ${a.title}`, 'success');
  // Exercício pela metade não muda o briefing (a correção é no fim): só agenda fora dele.
  if (!activeSession(store.state)) agendarEnvio(ctx);
  if (!silent) render();
  return result;
}

function ctx() {
  return { state: store.state, store, go, toast, commit, ui, params: current.params, render };
}

function renderNav() {
  const nav = document.getElementById('nav');
  clear(nav);
  const ativa = VIEWS[current.view].aba;
  for (const key of ABAS) {
    nav.append(h('button', {
      class: `nav-item${ativa === key ? ' active' : ''}`,
      'aria-current': ativa === key ? 'page' : null,
      onClick: () => go(key),
    },
    h('span', { class: 'nav-icone', html: `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[key]}</svg>` }),
    h('span', {}, VIEWS[key].label)));
  }
}

function render() {
  const main = document.getElementById('view');
  const state = store.state;
  ui.keyHandler = null;
  // Gravação de comparação esquecida aberta não pode segurar o microfone ao trocar de tela.
  soltarMicrofone();

  // A tela de entrada vem antes de tudo, exceto Configurações (num aparelho novo é lá
  // que se restaura uma cópia) e Cartões, que pode ser aberto sozinho pelo atalho.
  if (precisaEntrar(state) && !['onboarding', 'settings', 'deck'].includes(current.view)) {
    current = { view: 'onboarding', params: {} };
    location.hash = '#/onboarding';
  } else if (!precisaEntrar(state) && current.view === 'onboarding') {
    current = { view: 'dashboard', params: {} };
    location.hash = '#/dashboard';
  }

  // Modo foco: #/deck?foco=1 (ou o antigo #/vocab?foco=1) mostra só os flashcards, sem menu, rodapé nem avisos.
  ui.foco = current.view === 'deck' && current.params.foco === '1';
  document.body.classList.toggle('foco', ui.foco);

  // Dentro de um exercício, cartão ou pergunta as abas somem: a tela toda é da tarefa.
  const emTarefa = current.view === 'onboarding'
    || (current.view === 'deck' && ['estudar', 'treino'].includes(current.params.modo))
    || (current.view === 'study' && (activeSession(state) || current.params.exercise))
    || (current.view === 'placement' && state.placementInProgress);
  document.body.classList.toggle('sem-abas', Boolean(emTarefa));

  renderNav();
  clear(main);
  const banners = document.getElementById('banners');
  clear(banners);
  if (store.volatile) {
    banners.append(h('div', { class: 'banner banner-error' },
      'Este navegador bloqueou o armazenamento local: nada será salvo ao fechar a página.'));
  }
  if (store.mode === 'local') {
    banners.append(h('div', { class: 'banner' },
      'Este navegador não tem IndexedDB: os dados ficam no armazenamento simples, com cota pequena. ',
      h('span', { class: 'hint' }, 'Exporte uma cópia de vez em quando (Configurações → Privacidade e dados).')));
  }
  if (store.migradoDoLocalStorage && !ui.migracaoAvisada) {
    ui.migracaoAvisada = true;
    toast('Seus dados anteriores do navegador foram migrados para o armazenamento do aparelho.', 'success');
  }
  if (store.orfao?.encontrado && !ui.orfaoDispensado) {
    banners.append(h('div', { class: 'banner' },
      `Encontrei dados guardados no navegador deste computador (${store.orfao.resumo}) — ` +
      'provavelmente de um dia em que o app foi aberto sem o servidor. ',
      h('button', {
        class: 'link',
        onClick: () => {
          if (!confirm('Substituir o estado atual pelos dados que estavam no navegador?')) return;
          try {
            store.state = JSON.parse(store.orfao.raw);
            restoreLexicon(store.state);
            store.save();
            ui.orfaoDispensado = true;
            toast('Dados do navegador importados para o arquivo do servidor.', 'success');
            render();
          } catch (err) {
            toast(`Falha ao importar: ${err.message}`, 'error');
          }
        },
      }, 'Importar para cá'),
      ' · ',
      h('button', {
        class: 'link',
        onClick: () => {
          ui.orfaoDispensado = true;
          render();
        },
      }, 'Ignorar')));
  }

  const sessao = activeSession(state);
  if (sessao && current.view !== 'study') {
    const p = sessionProgress(sessao);
    banners.append(h('div', { class: 'banner' },
      `Exercício em andamento: ${describeSession(sessao)}. Suas respostas estão salvas. `,
      h('button', { class: 'link', onClick: () => go('study') }, 'Retomar'),
      ' · ',
      h('button', {
        class: 'link',
        onClick: () => {
          commit((s) => clearSession(s));
          toast(`Sessão descartada (${p.answered} resposta(s) não corrigidas).`, 'info');
        },
      }, 'Descartar')));
  }
  if (state.demo) {
    banners.append(h('div', { class: 'banner' },
      'Você está vendo DADOS DE DEMONSTRAÇÃO fictícios. Apague tudo em Configurações para começar de verdade.'));
  }
  if (ui.foco) {
    // Só o que é erro de verdade (nada será salvo) sobrevive no modo foco.
    for (const b of [...banners.children]) if (!b.classList.contains('banner-error')) b.remove();
  }

  const { aba } = VIEWS[current.view];
  if (aba !== current.view && !emTarefa) {
    main.append(h('button', { class: 'voltar', onClick: () => go(aba) }, `‹ ${VIEWS[aba].label}`));
  }
  try {
    main.append(VIEWS[current.view].render(ctx()));
  } catch (err) {
    console.error(err);
    main.append(h('div', { class: 'banner banner-error' }, `Erro ao desenhar a tela: ${err.message}`));
  }
  document.title = `Mandarin Quest — ${VIEWS[current.view].label}`;
  window.scrollTo({ top: 0 });
}

window.addEventListener('hashchange', () => {
  current = parseHash();
  render();
});

/**
 * Teclado: cada tela que quer atalhos define ui.keyHandler no render.
 * Um único ouvinte global evita acumular listeners a cada redesenho.
 */
document.addEventListener('keydown', (event) => {
  if (!ui.keyHandler) return;
  const alvo = event.target;
  const digitando = alvo && (alvo.tagName === 'INPUT' || alvo.tagName === 'TEXTAREA' || alvo.isContentEditable);
  // Em campo de texto, só atalhos com modificador ou Escape passam.
  if (digitando && !event.ctrlKey && !event.metaKey && event.key !== 'Escape') return;
  try {
    ui.keyHandler(event);
  } catch (err) {
    console.error('Erro no atalho de teclado:', err);
  }
});

/**
 * Ingere o pacote do dia, se houver um no servidor e ainda não tiver entrado.
 * O pacote é revalidado no cliente: o gerador já valida, mas o arquivo pode ter
 * sido editado à mão depois.
 */
async function syncTodayPack() {
  if (store.mode !== 'server') return;
  const today = dayKey();
  if (isIngested(store.state, today)) return;
  let pack;
  try {
    pack = await fetchPack(today);
  } catch (err) {
    console.warn('Não foi possível buscar o pacote do dia:', err);
    return;
  }
  if (!pack) return;
  const check = validatePack(pack);
  if (!check.ok) {
    toast(`O pacote de ${today} foi recusado pela validação (${check.errors.length} problema(s)).`, 'error');
    console.warn('Pacote inválido:', check.errors);
    return;
  }
  const result = commit((s) => ingestPack(s, pack), { silent: true });
  if (result.ingested) {
    toast(
      `Pacote de hoje carregado: ${pack.vocab.length} palavras, ${pack.exercises.length} exercícios. ` +
      `${result.draftsAdded.length} cartão(ões) aguardando revisão.`,
      'success',
    );
    render();
  }
}

/**
 * Registra o service worker, que é o que permite abrir o app offline no celular.
 *
 * Só em contexto seguro (HTTPS) e fora do localhost: durante o desenvolvimento
 * um cache agressivo só atrapalharia, e por HTTP simples na rede local o próprio
 * navegador recusa o registro.
 */
async function registrarServiceWorker() {
  const local = /^(127\.|localhost$|0\.0\.0\.0$|\[::1\]$)/.test(location.hostname);
  if (!globalThis.isSecureContext || local || !navigator.serviceWorker) return;
  try {
    const registro = await navigator.serviceWorker.register('sw.js');
    registro.addEventListener('updatefound', () => {
      toast('Nova versão do app baixada. Ela entra no próximo abrir.', 'info');
    });
  } catch (err) {
    console.warn('Service worker não registrado:', err);
  }
}

(async () => {
  store = await createStore();
  restoreLexicon(store.state);
  // Palavras do curso (e o progresso da antiga aba Vocabulário) entram no baralho.
  if (precisaIncorporarCurso(store.state)) ui.incorporacao = commit((s) => incorporarCurso(s), { silent: true });
  if (precisaLigarOuvir(store.state)) commit((s) => ligarOuvir(s), { silent: true });
  // Cartões aprovados antes de o baralho existir entram nele já na abertura.
  if (precisaSincronizar(store.state)) commit((s) => sincronizarCartoes(s), { silent: true });
  current = parseHash();
  render();
  if (ui.incorporacao && !precisaEntrar(store.state)) avisarIncorporacao(ctx(), ui.incorporacao);
  syncTodayPack();
  sincronizarCaixa(ctx(), { automatico: true });
  // No iPhone o app instalado volta do fundo sem recarregar: sincroniza ao reaparecer.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sincronizarCaixa(ctx(), { automatico: true });
    // Saindo da tela: manda já o que estava esperando (o iOS congela o app logo depois).
    else descarregarEnvio();
  });
  window.addEventListener('pagehide', () => descarregarEnvio());
  registrarServiceWorker();
})();
