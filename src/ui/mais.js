/** Aba "Mais": o que não é de todo dia. */
import { h, card } from './dom.js';

export function linha(titulo, detalhe, aoTocar) {
  return h('button', { class: 'linha', onClick: aoTocar },
    h('span', { class: 'linha-texto' }, h('strong', {}, titulo), h('small', { class: 'hint' }, detalhe)),
    h('span', { class: 'linha-seta' }, '›'));
}

export function renderMais(ctx) {
  return h('div', { class: 'stack' },
    card('Mais',
      linha('Teste de nível', 'Fazer, refazer ou ver o resultado', () => ctx.go('placement')),
      linha('Criar cartões de um texto', 'Cole uma mensagem ou diálogo em chinês', () => ctx.go('cards')),
      linha('Registrar uma conversa', 'O que você entendeu e o que não soube dizer', () => ctx.go('activities', { tab: 'conversation' })),
      linha('Gramática', 'As estruturas, em ordem', () => ctx.go('pack', { tab: 'gramatica' })),
      linha('Usar no celular e no computador', 'Ligar os aparelhos ao mesmo progresso', () => ctx.go('settings', { abrir: 'aparelhos' })),
      linha('Configurações', 'Metas, pacote do dia, cópia dos dados, recomeçar', () => ctx.go('settings'))),
    h('p', { class: 'hint' },
      'Seus dados ficam neste aparelho (e, se você ligar a sincronia, também no seu repositório privado). As pontuações por habilidade são ',
      'estimativas internas, não certificação oficial do HSK. Conteúdo gerado por modelo de linguagem é sempre marcado.'));
}
