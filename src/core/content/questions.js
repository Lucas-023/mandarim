/**
 * Banco de questões do nivelamento (versão 2: sem futebol; ids novos nas questões trocadas).
 *
 * Etapas (ver CLAUDE.md §5.2):
 *   B = vocabulário e reconhecimento
 *   C = compreensão de frases e leitura / gramática
 *   D = compreensão auditiva  → NÃO IMPLEMENTADA nesta fase (sem áudio)
 *   E = produção escrita
 *   F = produção oral        → NÃO IMPLEMENTADA nesta fase (sem microfone)
 *
 * Tipos:
 *   'mc'          múltipla escolha
 *   'cloze'       completar frase (múltipla escolha)
 *   'match_py'    associar palavra ao pinyin
 *   'self_report' autoavaliação de conhecimento (NÃO gera evidência de proficiência)
 *   'open'        resposta escrita livre, corrigida por critérios explícitos
 */

export const QUESTION_BANK_VERSION = 'v2';

export const QUESTIONS = [
  // ───────────────────────── Etapa B — vocabulário ─────────────────────────
  {
    id: 'b1', stage: 'B', skill: 'vocabulary', difficulty: 1, type: 'mc',
    prompt: 'O que significa 谢谢?', promptHz: '谢谢', pinyin: 'xièxie',
    options: ['Obrigado', 'Desculpe', 'Até logo', 'Por favor'], answer: 0,
    tags: ['conversa'],
  },
  {
    id: 'b2b', stage: 'B', skill: 'vocabulary', difficulty: 1, type: 'mc',
    prompt: 'O que significa 学生?', promptHz: '学生', pinyin: 'xuésheng',
    options: ['Estudante', 'Professor', 'Colega de trabalho', 'Vendedor'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b3', stage: 'B', skill: 'vocabulary', difficulty: 1, type: 'match_py',
    prompt: 'Qual é o pinyin de 老师?', promptHz: '老师',
    options: ['lǎoshī', 'lǎoshi', 'làoshī', 'lǎosī'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b4', stage: 'B', skill: 'vocabulary', difficulty: 1, type: 'mc',
    prompt: 'O que significa 朋友?', promptHz: '朋友', pinyin: 'péngyou',
    options: ['Amigo', 'Irmão', 'Vizinho', 'Chefe'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b5', stage: 'B', skill: 'vocabulary', difficulty: 2, type: 'mc',
    prompt: 'O que significa 周末?', promptHz: '周末', pinyin: 'zhōumò',
    options: ['Fim de semana', 'Feriado', 'Manhã', 'Mês'], answer: 0,
    tags: ['tempo'],
  },
  {
    id: 'b6b', stage: 'B', skill: 'vocabulary', difficulty: 2, type: 'mc',
    prompt: 'O que significa 超市?', promptHz: '超市', pinyin: 'chāoshì',
    options: ['Supermercado', 'Restaurante', 'Banco', 'Biblioteca'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b7', stage: 'B', skill: 'vocabulary', difficulty: 2, type: 'match_py',
    prompt: 'Qual é o pinyin de 经常?', promptHz: '经常',
    options: ['jīngcháng', 'jīnchang', 'jǐngcháng', 'jīngchǎng'], answer: 0,
    tags: ['tempo'],
  },
  {
    id: 'b8b', stage: 'B', skill: 'vocabulary', difficulty: 2, type: 'mc',
    prompt: 'O que significa 图书馆?', promptHz: '图书馆', pinyin: 'túshūguǎn',
    options: ['Biblioteca', 'Ginásio', 'Hospital', 'Dormitório'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b9b', stage: 'B', skill: 'vocabulary', difficulty: 3, type: 'mc',
    prompt: 'O que significa 帮助?', promptHz: '帮助', pinyin: 'bāngzhù',
    options: ['Ajudar', 'Esperar', 'Começar', 'Perguntar'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b10b', stage: 'B', skill: 'vocabulary', difficulty: 3, type: 'mc',
    prompt: 'O que significa 生病?', promptHz: '生病', pinyin: 'shēngbìng',
    options: ['Ficar doente', 'Descansar', 'Nascer', 'Ficar com raiva'], answer: 0,
    tags: ['cotidiano'],
  },
  {
    id: 'b11', stage: 'B', skill: 'vocabulary', difficulty: 3, type: 'mc',
    prompt: 'Em uma conversa, 没问题 significa:', promptHz: '没问题', pinyin: 'méi wèntí',
    options: ['Sem problema', 'Não sei', 'Não gosto', 'Não entendi'], answer: 0,
    tags: ['conversa'],
  },
  {
    id: 'b12', stage: 'B', skill: 'vocabulary', difficulty: 1, type: 'self_report',
    prompt: 'Marque as palavras que você reconhece e saberia usar em uma frase:',
    items: ['你好', '谢谢', '商店', '周末', '经常', '起床', '帮助', '计划'],
    tags: ['autoavaliacao'],
  },

  // ─────────────── Etapa C — frases, leitura e gramática ───────────────
  {
    id: 'c1', stage: 'C', skill: 'reading', difficulty: 1, type: 'mc',
    prompt: 'Qual é a tradução correta?', promptHz: '我是巴西人。', pinyin: 'Wǒ shì Bāxī rén.',
    options: ['Eu sou brasileiro.', 'Eu moro no Brasil.', 'Eu vou ao Brasil.', 'Eu gosto do Brasil.'],
    answer: 0, tags: ['apresentacao'],
  },
  {
    id: 'c2', stage: 'C', skill: 'reading', difficulty: 1, type: 'mc',
    prompt: 'O que esta pergunta quer saber?', promptHz: '你叫什么名字？', pinyin: 'Nǐ jiào shénme míngzi?',
    options: ['O seu nome', 'A sua idade', 'De onde você é', 'O que você faz'],
    answer: 0, tags: ['apresentacao'],
  },
  {
    id: 'c3b', stage: 'C', skill: 'grammar', difficulty: 1, type: 'cloze',
    prompt: 'Complete: 我 ___ 喝咖啡。(Eu gosto de tomar café.)',
    promptHz: '我 ___ 喝咖啡。',
    options: ['喜欢', '谢谢', '名字', '昨天'], answer: 0, tags: ['cotidiano'],
  },
  {
    id: 'c4', stage: 'C', skill: 'reading', difficulty: 2, type: 'mc',
    prompt: 'Qual é a tradução correta?', promptHz: '你周末有什么计划？', pinyin: 'Nǐ zhōumò yǒu shénme jìhuà?',
    options: [
      'Quais são seus planos para o fim de semana?',
      'Você trabalhou no fim de semana?',
      'Onde você foi no fim de semana?',
      'Você gosta do fim de semana?',
    ],
    answer: 0, tags: ['conversa'],
  },
  {
    id: 'c5b', stage: 'C', skill: 'grammar', difficulty: 2, type: 'cloze',
    prompt: 'Complete: 我每周去 ___ 次超市。(Vou ao supermercado duas vezes por semana.)',
    promptHz: '我每周去 ___ 次超市。',
    options: ['两', '二', '双', '俩'], answer: 0,
    rationale: 'Antes de classificadores como 次 usa-se 两, não 二.',
    tags: ['tempo'],
  },
  {
    id: 'c6b', stage: 'C', skill: 'reading', difficulty: 2, type: 'mc',
    prompt: 'Leia o diálogo. O que B respondeu?',
    promptHz: 'A: 你经常去超市吗？\nB: 是的，我每周去两次。',
    pinyin: 'A: Nǐ jīngcháng qù chāoshì ma?\nB: Shì de, wǒ měi zhōu qù liǎng cì.',
    options: [
      'Que vai duas vezes por semana',
      'Que não gosta de ir',
      'Que foi ontem',
      'Que vai amanhã',
    ],
    answer: 0, tags: ['cotidiano', 'dialogo'],
  },
  {
    id: 'c7', stage: 'C', skill: 'grammar', difficulty: 2, type: 'cloze',
    prompt: 'Complete a pergunta: 你 ___ 说葡萄牙语？(Você sabe falar português?)',
    promptHz: '你 ___ 说葡萄牙语？',
    options: ['会不会', '有没有', '是不是', '要不要'], answer: 0,
    rationale: '会 expressa habilidade aprendida; a forma 会不会 faz a pergunta.',
    tags: ['gramatica'],
  },
  {
    id: 'c8b', stage: 'C', skill: 'reading', difficulty: 3, type: 'mc',
    prompt: 'No diálogo, o que B está pedindo?',
    promptHz: 'A: 快点，电影要开始了！\nB: 等一下，我马上来。',
    pinyin: 'A: Kuài diǎn, diànyǐng yào kāishǐ le!\nB: Děng yíxià, wǒ mǎshàng lái.',
    options: [
      'Que A espere um pouco, porque já está indo',
      'Que A compre os ingressos',
      'Que os dois vejam outro filme',
      'Que A vá sem ele',
    ],
    answer: 0, tags: ['cotidiano', 'dialogo'],
  },
  {
    id: 'c9', stage: 'C', skill: 'grammar', difficulty: 3, type: 'cloze',
    prompt: 'Complete: 我学中文 ___ 半年了。(Estudo chinês há meio ano.)',
    promptHz: '我学中文 ___ 半年了。',
    options: ['已经', '刚才', '一起', '非常'], answer: 0,
    rationale: '已经…了 marca algo que já ocorre há um tempo.',
    tags: ['gramatica'],
  },
  {
    id: 'c10', stage: 'C', skill: 'reading', difficulty: 3, type: 'mc',
    prompt: 'O que a pessoa quis dizer?', promptHz: '你说慢一点，我听不懂。',
    pinyin: 'Nǐ shuō màn yìdiǎn, wǒ tīng bu dǒng.',
    options: [
      'Pediu para falar mais devagar porque não entendeu',
      'Disse que fala devagar',
      'Disse que não quer conversar',
      'Pediu para repetir por escrito',
    ],
    answer: 0, tags: ['conversa'],
  },

  // ───────────────────── Etapa E — produção escrita ─────────────────────
  {
    id: 'e1', stage: 'E', skill: 'writing', difficulty: 1, type: 'open',
    prompt: 'Apresente-se em mandarim: diga seu nome e que é brasileiro. Pode escrever em caracteres ou em pinyin.',
    rubric: {
      minLength: 6,
      criteria: [
        { id: 'nome', label: 'Disse o nome (叫 / jiào ou 我是 / wǒ shì)', any: ['叫', 'jiao', 'jiào', '我是', 'wo shi', 'wǒ shì'] },
        { id: 'origem', label: 'Mencionou o Brasil (巴西 / Bāxī)', any: ['巴西', 'baxi', 'bāxī'] },
        { id: 'pronome', label: 'Usou o pronome 我 / wǒ', any: ['我', 'wo', 'wǒ'] },
      ],
    },
    tags: ['apresentacao'],
  },
  {
    id: 'e2b', stage: 'E', skill: 'writing', difficulty: 2, type: 'open',
    prompt: 'Responda em mandarim: 你每天几点起床？(A que horas você se levanta todo dia?)',
    rubric: {
      minLength: 5,
      criteria: [
        { id: 'hora', label: 'Disse a hora (点 / diǎn)', any: ['点', 'dian', 'diǎn'] },
        { id: 'verbo', label: 'Usou 起床 / qǐchuáng', any: ['起床', 'qichuang', 'qi chuang'] },
        { id: 'pronome', label: 'Usou o pronome 我 / wǒ', any: ['我', 'wo', 'wǒ'] },
      ],
    },
    tags: ['tempo'],
  },
  {
    id: 'e3', stage: 'E', skill: 'writing', difficulty: 2, type: 'open',
    prompt: 'Situação: você não entendeu o que um colega disse. Escreva uma frase pedindo para ele repetir mais devagar.',
    rubric: {
      minLength: 5,
      criteria: [
        { id: 'pedido', label: 'Fez um pedido com 请 / qǐng ou 再说一遍 / zài shuō yí biàn', any: ['请', 'qing', 'qǐng', '再说', 'zai shuo', 'zài shuō', '一遍', 'yi bian', 'yí biàn'] },
        { id: 'devagar', label: 'Pediu para falar devagar (慢 / màn)', any: ['慢', 'man', 'màn'] },
      ],
    },
    tags: ['conversa'],
  },
  {
    id: 'e4b', stage: 'E', skill: 'writing', difficulty: 3, type: 'open',
    prompt: 'Escreva uma frase convidando um colega para comer com você no fim de semana.',
    rubric: {
      minLength: 8,
      criteria: [
        { id: 'tempo', label: 'Mencionou o fim de semana (周末 / zhōumò, ou 星期六/星期天)', any: ['周末', 'zhoumo', '星期六', '星期天', '星期日', 'xingqiliu', 'xingqitian'] },
        { id: 'atividade', label: 'Mencionou comer (吃饭 / chī fàn)', any: ['吃', 'chi fan', 'chifan'] },
        { id: 'convite', label: 'Formulou convite (一起 / 吧 / 怎么样 / 请)', any: ['一起', 'yiqi', '吧', '怎么样', 'zenmeyang', '请', 'qing'] },
      ],
    },
    tags: ['conversa'],
  },
];

export const QUESTIONS_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

/** Etapas declaradas mas não implementadas nesta fase, com o motivo. */
export const UNAVAILABLE_STAGES = [
  {
    stage: 'D',
    skill: 'listening',
    label: 'Compreensão auditiva',
    reason:
      'Esta versão não gera nem reproduz áudio em mandarim. A habilidade fica marcada ' +
      'como NÃO AVALIADA — não é estimada a partir da leitura.',
  },
  {
    stage: 'F',
    skill: 'speaking',
    label: 'Produção oral',
    reason:
      'Esta versão não captura microfone nem faz reconhecimento de fala. A habilidade ' +
      'fica marcada como NÃO AVALIADA. Você pode registrar conversas reais manualmente.',
  },
];

export function questionsByStage(stage) {
  return QUESTIONS.filter((q) => q.stage === stage);
}
