/** Sincronização pela internet: quando roda, o que aparece no início e como ligar em cada aparelho. */
import { h, button } from './dom.js';
import { sincronizar, clienteServidor } from '../core/provaNuvem.js';

const CHAVE = 'mandarim-prova-nuvem';
const CHAVE_BASE = 'mandarim-prova-nuvem-base';
const NO_EXERCICIO_MS = 90 * 1000;
const NO_INICIO_MS = 2000;

/** `gravar` guarda neste aparelho sem marcar novo envio. */
export function criarNuvem({ ctx, gravar, servidor, local = localStorage, espera = setTimeout }) {
  const ler = (k) => { try { return JSON.parse(local.getItem(k)); } catch { return null; } };
  const guardar = (k, v) => { try { local.setItem(k, JSON.stringify(v)); } catch { /* sem espaço: a próxima vez compara sem base */ } };
  let cfg = ler(CHAVE) || {};
  const anotar = (x) => { cfg = { ...cfg, ...x }; guardar(CHAVE, cfg); };
  const base = { ler: () => ler(CHAVE_BASE), gravar: (e) => guardar(CHAVE_BASE, e) };
  let pendente = false;
  let rodando = null;
  let relogio = null;

  async function cliente() {
    if (servidor) return clienteServidor();
    const { lerConfigCaixa, clienteGitHub } = await import('../core/caixaPostal.js');
    const c = lerConfigCaixa({ storage: local });
    return c?.repo && c?.token ? clienteGitHub(c) : null;
  }
  const redesenhar = () => {
    // Trocar a tela com o seletor de arquivo aberto perderia a escolha.
    if (ctx.sessao || Date.now() - (ctx.escolhendoArquivo || 0) < 120000) return;
    const y = globalThis.scrollY;
    ctx.render();
    globalThis.scrollTo?.(0, y);
  };

  async function agora() {
    if (!cfg.ligada) return null;
    if (rodando) { pendente = true; return rodando; }
    rodando = (async () => {
      pendente = false;
      let r;
      try {
        const c = await cliente();
        r = c ? await sincronizar(c, { estado: ctx.estado, base, podeAplicar: () => !ctx.sessao }) : { ok: false, error: 'falta a chave do GitHub neste aparelho' };
      } catch (err) { r = { ok: false, error: err.message }; }
      if (r.recebeu) gravar(ctx.estado);
      anotar(r.ok ? { ultima: new Date().toISOString(), erro: null } : { erro: r.error });
      return r;
    })();
    const r = await rodando;
    rodando = null;
    if (!nuvem.digitando) redesenhar();
    if (pendente && r.ok) agendar();
    if (!r.ok) pendente = true;
    return r;
  }
  function agendar() {
    if (!cfg.ligada) return;
    clearTimeout(relogio);
    relogio = espera(agora, ctx.sessao ? NO_EXERCICIO_MS : NO_INICIO_MS);
  }
  let noExercicio = false;
  const nuvem = {
    get cfg() { return cfg; },
    servidor,
    pedirChave: false,
    digitando: false,
    agora,
    /** Algo foi estudado aqui. No exercício o relógio não recomeça a cada resposta. */
    mudou() {
      const novo = !pendente;
      pendente = true;
      if (novo || !ctx.sessao) agendar();
    },
    /** Chamado a cada tela: ao voltar para o início, envia o que juntou e recebe o do outro. */
    tela() {
      const saiu = noExercicio && !ctx.sessao;
      noExercicio = Boolean(ctx.sessao);
      if (saiu) agendar();
    },
    saindo() { if (pendente) agora(); },
    voltando() { if (!ctx.sessao || pendente) agora(); },
    async ligar(token = null) {
      nuvem.digitando = false;
      if (!servidor) {
        const cx = await import('../core/caixaPostal.js');
        const antiga = cx.lerConfigCaixa({ storage: local });
        const c = { repo: antiga?.repo || cx.repoSugerido(), token: token || antiga?.token };
        if (!c.token || !c.repo) { nuvem.pedirChave = true; redesenhar(); return; }
        const t = await cx.testarCaixa(cx.clienteGitHub(c));
        if (!t.ok) { nuvem.pedirChave = true; anotar({ erro: t.error }); redesenhar(); return; }
        cx.gravarConfigCaixa({ ...antiga, ...c }, { storage: local });
        nuvem.pedirChave = false;
      }
      anotar({ ligada: true, erro: null });
      const r = await agora();
      // Não chegou a funcionar nenhuma vez: não deixar parecendo ligado.
      if (!r.ok && !cfg.ultima) { anotar({ ligada: false }); redesenhar(); }
    },
    desligar() { anotar({ ligada: false, erro: null }); redesenhar(); },
  };
  return nuvem;
}

const hora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
/** Uma linha no topo do início: dá para ver sem rolar se o aparelho está em dia. */
export function linhaNuvem(ctx) {
  const c = ctx.nuvem?.cfg;
  if (!c?.ligada) return null;
  return h('p', { class: 'hint' }, c.erro ? `⚠ Não sincronizou: ${c.erro}.` : c.ultima ? `☁ Sincronizado ${hora(c.ultima)}` : '☁ Sincronizando…');
}

export function partesNuvem(ctx) {
  const n = ctx.nuvem;
  if (!n) return [];
  const c = n.cfg;
  if (c.ligada) {
    return [h('p', {}, 'Ligado neste aparelho. O progresso vai e vem sozinho pela internet.'), linhaNuvem(ctx),
      h('div', { class: 'actions' }, button('Sincronizar agora', () => n.agora(), { kind: 'secondary' }), button('Desligar', () => n.desligar(), { kind: 'ghost' }))];
  }
  const campo = n.pedirChave ? h('input', { type: 'password', class: 'input', placeholder: 'github_pat_…', autocomplete: 'off', 'aria-label': 'Chave do GitHub', onInput: () => { n.digitando = true; } }) : null;
  return [
    h('p', { class: 'hint' }, 'Mesmo progresso no computador e no celular, sozinho, pelo seu repositório privado do GitHub (mandarim-dados). Ligue uma vez em cada aparelho.'),
    c.erro ? h('p', { role: 'status' }, `Não deu: ${c.erro}.`) : null,
    campo ? h('ol', { class: 'tight' },
      h('li', {}, h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'Abra esta página do GitHub'), ' e dê um nome qualquer.'),
      h('li', {}, 'Em "Repository access", escolha "Only select repositories" e marque mandarim-dados.'),
      h('li', {}, 'Em "Permissions", adicione "Contents" com "Read and write".'),
      h('li', {}, 'Gere, copie a chave e cole aqui. Ela fica só neste aparelho.')) : null,
    campo,
    button(campo ? 'Guardar e ligar' : 'Ligar pela internet', () => n.ligar(campo?.value.replace(/\s+/g, '') || null)),
  ];
}
