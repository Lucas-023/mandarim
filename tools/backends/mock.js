/**
 * Backend falso: devolve um pacote fixo e válido.
 * Serve para testar o pipeline (validação, ingestão, interface) sem gastar
 * chamada de modelo e sem rede.
 */
export const name = 'mock';

export async function generate({ briefing }) {
  const pack = {
    version: 1,
    date: briefing.date,
    focus: {
      reason: 'Pacote de demonstração gerado localmente, sem modelo de linguagem.',
      tags: ['cotidiano', 'conversa'],
      level: 1,
    },
    vocab: [
      {
        hz: '地铁', py: 'dìtiě', pt: 'metrô', level: 2, tags: ['cotidiano'], status: 'novo',
        example: { hz: '我坐地铁去学校。', py: 'Wǒ zuò dìtiě qù xuéxiào.', pt: 'Vou para a escola de metrô.' },
      },
      {
        hz: '多久一次', py: 'duō jiǔ yí cì', pt: 'com que frequência', level: 2, tags: ['tempo', 'conversa'], status: 'novo',
        example: { hz: '你多久去一次超市？', py: 'Nǐ duō jiǔ qù yí cì chāoshì?', pt: 'Com que frequência você vai ao supermercado?' },
      },
    ],
    dialogue: {
      title: 'Na saída do trabalho',
      context: 'Dois colegas conversando no elevador.',
      lines: [
        { speaker: 'A', hz: '你多久去一次超市？', py: 'Nǐ duō jiǔ qù yí cì chāoshì?', pt: 'Com que frequência você vai ao supermercado?' },
        { speaker: 'B', hz: '我每周去两次。', py: 'Wǒ měi zhōu qù liǎng cì.', pt: 'Eu vou duas vezes por semana.' },
      ],
      questions: [
        {
          prompt: 'O que B respondeu?',
          options: ['Que vai duas vezes por semana', 'Que não vai', 'Que foi ontem', 'Que vai amanhã'],
          answer: 0,
          rationale: '每周两次 = duas vezes por semana.',
        },
      ],
    },
    exercises: [
      {
        type: 'cloze', skill: 'grammar', difficulty: 2, tags: ['tempo'], targets: ['gram:frequencia-ci'],
        prompt: 'Complete: 我每周去 ___ 次超市。', promptHz: '我每周去 ___ 次超市。',
        options: ['两', '二', '双', '俩'], answer: 0,
        rationale: 'Antes de classificador usa-se 两, não 二.',
      },
      {
        type: 'production', skill: 'writing', difficulty: 2, tags: ['conversa'], targets: ['gram:frequencia-ci', '多久一次'],
        prompt: 'Responda em mandarim com que frequência você vai ao supermercado.',
        rubric: {
          minLength: 6,
          criteria: [
            { id: 'freq', label: 'Indicou frequência (每周 / měi zhōu)', any: ['每周', 'mei zhou'] },
            { id: 'verbo', label: 'Usou 去 / qù', any: ['去', 'qu'] },
          ],
        },
      },
    ],
    tonePairs: [
      { a: { hz: '四', py: 'sì', pt: 'quatro' }, b: { hz: '十', py: 'shí', pt: 'dez' }, note: 'Tom 4 descendente contra tom 2 ascendente.' },
    ],
    fieldPhrases: [
      { hz: '没问题！', py: 'Méi wèntí!', pt: 'Sem problema!', when: 'ao aceitar um pedido' },
    ],
    roleplay: {
      title: 'Na saída do trabalho',
      situation: 'Um colega novo puxa conversa na saída do trabalho.',
      turns: [
        {
          partner: { hz: '你经常去超市吗？', py: 'Nǐ jīngcháng qù chāoshì ma?', pt: 'Você vai sempre ao supermercado?' },
          task: 'Diga que vai duas vezes por semana.',
          answers: [
            { hz: '我每周去两次。', py: 'Wǒ měi zhōu qù liǎng cì.', pt: 'Vou duas vezes por semana.' },
          ],
        },
        {
          partner: { hz: '周末一起吃饭吧！', py: 'Zhōumò yìqǐ chī fàn ba!', pt: 'Vamos comer juntos no fim de semana!' },
          task: 'Aceite o convite.',
          answers: [
            { hz: '好啊！', py: 'Hǎo a!', pt: 'Beleza!' },
            { hz: '好，周末见！', py: 'Hǎo, zhōumò jiàn!', pt: 'Combinado, até o fim de semana!' },
          ],
        },
      ],
    },
    grammarNote: {
      pointId: 'frequencia-ci',
      point: 'Frequência com 每…次',
      explanation: 'Para dizer quantas vezes por período: 每 + período + verbo + número + 次.',
      examples: [{ hz: '我每天跑两次。', py: 'Wǒ měitiān pǎo liǎng cì.', pt: 'Eu corro duas vezes por dia.' }],
    },
    coachNotes: ['Pacote de demonstração: use --backend=claude-code para gerar conteúdo de verdade.'],
  };
  return { text: JSON.stringify(pack), meta: { backend: 'mock', model: 'mock', costUsd: 0 } };
}
