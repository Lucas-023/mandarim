/** Tela de entrada: um nome e um botão. Conta antiga vê o convite para recomeçar do zero. */
import { h, card, field, button } from './dom.js';
import { recomecar, guardarCopia } from '../core/recomecar.js';
import { VERSAO_INICIO } from '../core/storage.js';
import { PALAVRAS, LICOES } from '../core/content/vocabLicoes.js';

export const GOAL_LABELS = {
  ouvir_cotidiano: 'Entender mandarim falado no dia a dia',
  conversar_simples: 'Iniciar e manter conversas simples',
  revisao_consistente: 'Revisar com consistência (repetição espaçada)',
  corrigir_dificuldades: 'Atacar minhas dificuldades recorrentes',
};

/** A tela de entrada aparece para quem nunca entrou e para conta de antes da versão 2. */
export function precisaEntrar(state) {
  return !state.profile.onboardingDone || (state.profile.versaoInicio ?? 1) < VERSAO_INICIO;
}

export function renderOnboarding(ctx) {
  const { state } = ctx;
  const contaAntiga = state.profile.onboardingDone;
  let nome = state.profile.name || '';

  const entrar = () => {
    if (contaAntiga && !guardarCopia(state)
      && !confirm('Não consegui guardar uma cópia da conta atual neste aparelho. Recomeçar mesmo assim, sem poder desfazer?')) return;
    ctx.store.state = recomecar(state, { nome });
    ctx.store.save();
    ctx.ui.incorporacao = null;
    ctx.go('dashboard');
    ctx.render();
  };

  const wrap = h('div', { class: 'stack entrada' });
  wrap.append(h('div', { class: 'entrada-topo' },
    h('div', { class: 'entrada-zh mono-zh' }, '你好'),
    h('h1', {}, contaAntiga ? 'Vamos recomeçar' : 'Vamos começar')));
  wrap.append(card(null,
    contaAntiga
      ? h('p', {}, 'Nível, XP e histórico voltam a zero. Uma cópia da conta antiga fica guardada neste aparelho.')
      : h('p', {}, 'Para entrar, basta tocar em "Entrar". Nada mais é obrigatório.'),
    h('p', {}, `Já deixei nos seus cartões as ${PALAVRAS.length} palavras das lições 1 a ${LICOES.length} do curso.`),
    field('Como quer ser chamado? (opcional)',
      h('input', { type: 'text', value: nome, placeholder: 'Seu nome', onInput: (e) => { nome = e.target.value; } })),
    h('div', { class: 'actions' },
      button(contaAntiga ? 'Começar do zero' : 'Entrar', entrar),
      contaAntiga
        ? button('Manter minha conta como está', () => {
            ctx.commit((s) => { s.profile.versaoInicio = VERSAO_INICIO; }, { silent: true });
            ctx.go('dashboard');
            ctx.render();
          }, { kind: 'ghost' })
        : button('Já tenho uma cópia: restaurar', () => ctx.go('settings'), { kind: 'ghost' }))));
  return wrap;
}
