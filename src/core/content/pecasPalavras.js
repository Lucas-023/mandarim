/**
 * O que cada caractere quer dizer DENTRO das palavras do curso, para dar lógica a elas
 * (代 "no lugar de" + 词 "palavra" = pronome). Escrito por modelo, não tirado do livro.
 *
 * Linha: caractere, pinyin, sentido. `*` antes do sentido: sozinho não ajuda (só som, ou só existe
 * em uma palavra), então aparece na explicação da palavra mas não vira cartão solto.
 */
const SOLTOS = `
美 měi bonito
韩 hán Coreia
什 shén *só funciona em 什么
么 me *terminação de 什么, 怎么
名 míng nome
字 zì caractere; letra
认 rèn reconhecer
识 shí saber; conhecer
高 gāo alto
兴 xìng ânimo; entusiasmo
老 lǎo velho
师 shī mestre
留 liú ficar; permanecer
学 xué estudar
生 shēng nascer; vida; aluno
习 xí praticar
法 fǎ lei; método
汉 hàn chinês (povo Han)
语 yǔ língua; fala
泰 tài *paz; aqui, nome de lugar
中 zhōng meio; centro; China
英 yīng *herói; aqui, Inglaterra
同 tóng mesmo; junto
爸 bà pai
妈 mā mãe
哥 gē irmão mais velho
弟 dì irmão mais novo
姐 jiě irmã mais velha
妹 mèi irmã mais nova
职 zhí cargo; emprego
工 gōng trabalho
作 zuò fazer
律 lǜ lei; regra
医 yī medicina; curar
少 shǎo pouco
电 diàn eletricidade
子 zǐ filho; terminação de objetos
典 diǎn obra de referência
脑 nǎo cérebro
需 xū precisar
营 yíng administrar (um negócio)
业 yè negócio; tarefa
面 miàn rosto; lado; massa (de farinha)
包 bāo embrulhar; pacote; bolsa
谢 xiè agradecer
客 kè visita; hóspede
气 qì ar; energia
香 xiāng cheiroso
蕉 jiāo bananeira
苹 píng *só existe em 苹果
果 guǒ fruto
手 shǒu mão
机 jī máquina
民 mín povo
币 bì moeda
现 xiàn presente; atual
金 jīn ouro; dinheiro
微 wēi minúsculo; micro
信 xìn carta; mensagem
刷 shuā escovar; passar (cartão)
卡 kǎ cartão
付 fù pagar
宝 bǎo tesouro
怎 zěn como
便 pián *só tem esse som em 便宜
宜 yí *adequado
儿 ér criança; som -r no final
市 shì mercado; cidade
场 chǎng campo; lugar aberto
咖 kā *imita o som de "café"
啡 fēi *imita o som de "café"
牛 niú boi; vaca
奶 nǎi leite
啤 pí *imita o som de "beer"
酒 jiǔ bebida alcoólica
矿 kuàng minério; mina
泉 quán fonte; nascente
瓜 guā melão, abóbora e parentes
草 cǎo capim; erva
莓 méi frutinha tipo morango
橘 jú tangerina
柚 yòu pomelo
芒 máng *imita o som de "mango"
葡 pú *só anda junto: 葡萄
萄 táo *só anda junto: 葡萄
冬 dōng inverno
枣 zǎo jujuba
荔 lì *só existe em 荔枝
枝 zhī galho
猕 mí *só existe em 猕猴, um tipo de macaco
猴 hóu macaco
桃 táo pêssego
蔬 shū verdura; legume
白 bái branco
蒿 hāo erva aromática (artemísia)
秆 gǎn talo; caule
菠 bō *só existe em 菠菜 e 菠萝 (abacaxi)
青 qīng verde; azulado
萝 luó *só anda junto: 萝卜 = nabo, rabanete
卜 bo *só anda junto: 萝卜 = nabo, rabanete
圆 yuán redondo
茄 qié berinjela
油 yóu óleo
尖 jiān pontudo
椒 jiāo pimenta
土 tǔ terra
豆 dòu feijão; grão
葫 hú *só anda junto: 葫芦 = cabaça
芦 lú *só anda junto: 葫芦 = cabaça
蛇 shé cobra
堂 táng salão
藏 zàng *aqui, nome do Tibete
布 bù *aqui, só som
达 dá *aqui, só som
拉 lā *aqui, só som
宫 gōng palácio
浙 zhè *nome da província
江 jiāng rio grande
杭 háng *nome da cidade
州 zhōu cidade; região (em nomes)
湖 hú lago
练 liàn treinar
复 fù repetir; de novo
文 wén escrita; texto
题 tí questão; tema
考 kǎo examinar; fazer prova
试 shì testar; tentar
期 qī período
音 yīn som
知 zhī saber
动 dòng mover; movimento
代 dài substituir; no lugar de
副 fù auxiliar; vice
量 liàng quantidade; medida
变 biàn mudar
调 diào tom; melodia
补 bǔ remendar; completar
充 chōng encher
话 huà fala
句 jù frase
完 wán terminar
整 zhěng inteiro; arrumado
理 lǐ pôr em ordem; razão
连 lián ligar; conectar
线 xiàn linha; fio
选 xuǎn escolher
填 tián preencher
空 kòng/kōng vazio (kòng); ar, céu (kōng)
所 suǒ *aquilo que
择 zé selecionar
正 zhèng reto; correto
确 què exato; certo
拼 pīn juntar; soletrar
声 shēng som; voz
数 shù número
综 zōng reunir
合 hé juntar; combinar
光 guāng luz
盘 pán prato; disco
教 jiào ensinar
图 tú desenho; imagem
馆 guǎn casa; estabelecimento
运 yùn movimentar; transportar
体 tǐ corpo
育 yù educar; criar
超 chāo ultrapassar; super
银 yín prata
道 dào caminho
卫 wèi proteger
间 jiān espaço; cômodo
系 xì ligação
商 shāng comércio
店 diàn loja
地 dì terra; lugar
方 fāng lado; direção; quadrado
桌 zhuō mesa
俄 é *nome da Rússia
罗 luó *aqui, só som
斯 sī *aqui, só som
德 dé *virtude; aqui, Alemanha
巴 bā *aqui, só som
基 jī *aqui, só som
坦 tǎn *aqui, só som
航 háng navegar; voar
邮 yóu correio
局 jú repartição; agência
京 jīng capital
宿 sù passar a noite
舍 shè alojamento
或 huò ou
者 zhě *aquele que
化 huà transformar
辨 biàn distinguir
陶 táo cerâmica
瓷 cí porcelana
易 yì fácil
碎 suì despedaçar
心 xīn coração
轻 qīng leve
放 fàng pôr; soltar
今 jīn agora; atual
星 xīng estrela
以 yǐ *a partir de
准 zhǔn exato
备 bèi preparar
样 yàng jeito; aparência
明 míng claro; brilhante
昨 zuó ontem
快 kuài rápido; alegre
乐 lè/yuè alegre (lè); música (yuè)
礼 lǐ cortesia; presente
物 wù coisa; objeto
时 shí tempo; hora
效 xiào efeito
率 lǜ taxa; proporção
报 bào informar; jornal
纸 zhǐ papel
杂 zá misturado; variado
志 zhì registro escrito
衣 yī roupa
服 fú roupa; servir
例 lì exemplo
如 rú como; tal qual
适 shì adequado
改 gǎi mudar; corrigir
疑 yí duvidar
澡 zǎo banho
然 rán *assim
室 shì sala
始 shǐ começo
午 wǔ meio-dia
常 cháng frequente; comum
晚 wǎn noite; tarde
候 hòu momento; esperar
视 shì ver; olhar
网 wǎng rede
安 ān paz; tranquilo
排 pái fila; pôr em ordem
朋 péng amigo
友 yǒu amigo
影 yǐng sombra; imagem
跑 pǎo correr
步 bù passo
游 yóu nadar; passear
泳 yǒng nadar
睡 shuì dormir
觉 jiào/jué sono (jiào); sentir (jué)
打 dǎ bater; jogar
球 qiú bola
答 dá responder
院 yuàn pátio; instituição
丈 zhàng *medida antiga
夫 fū homem; marido
咱 zán nós (com você junto)
狼 láng lobo
按 àn conforme; apertar
照 zhào iluminar; foto; conforme
顺 shùn seguir; a favor de
序 xù ordem
出 chū sair
活 huó viver; vivo
公 gōng público
园 yuán jardim; parque
风 fēng vento
景 jǐng vista; paisagem
非 fēi não; fora de
漂 piào *só tem esse som em 漂亮
亮 liàng brilhante; claro
新 xīn novo
鲜 xiān fresco
呼 hū soltar o ar; chamar
吸 xī puxar o ar; sugar
发 fā soltar; enviar
得 dé obter
休 xiū descansar; parar
息 xī respiro; pausa
颐 yí *aqui, parte do nome
植 zhí plantar; planta
海 hǎi mar
为 wèi por; para
因 yīn causa
喜 xǐ gostar; alegria
欢 huān alegre
造 zào construir; criar
屋 wū casa; cômodo
汽 qì vapor
车 chē veículo
司 sī administrar
周 zhōu semana
末 mò fim
平 píng plano; comum
校 xiào escola
食 shí comida; comer
码 mǎ código em números
房 fáng casa; quarto
护 hù proteger
`;

/** Os que já são palavra em Ler: aqui só o sentido curto que serve dentro das outras palavras. */
const JA_SAO_PALAVRA = `
好 bom
日 dia; sol
本 raiz; origem
请 pedir; por favor
贵 caro
起 levantar
课 aula
对 certo; de frente
家 casa; família
口 boca
员 membro; funcionário
几 quantos
班 turma; turno
个 unidade
没 não ter
有 ter
的 de
部 parte
块 pedaço
共 junto
种 tipo
点 ponto; hora
会 reunião
成 virar; completar
下 embaixo; descer
上 em cima; subir
楼 prédio
在 estar em
边 lado
饭 comida; refeição
还 ainda
行 casa comercial (háng); andar (xíng)
关 fechar; ligação
天 céu; dia
号 número
见 ver
事 assunto
城 cidade
花 flor
别 não (faça)
用 usar
支 sustentar; pagar
给 dar
水 água
菜 verdura; prato
儿 criança; som -r no final
和 harmonia; e
们 plural de pessoas
国 país
词 palavra
东 leste
西 oeste
山 montanha
写 escrever
说 falar
问 perguntar
看 ver
床 cama
门 porta
太 demais
了 mudança; ênfase
聊 conversar
要 querer; precisar
每 cada
分 parte; minuto
后 depois; atrás
前 antes; frente
很 muito
一 um
两 dois
第 ordem (1º, 2º)
卖 vender
买 comprar
再 de novo
`;

/** A ligação entre as peças e o sentido. É ajuda para lembrar, não etimologia. */
export const LOGICA = {
  代词: 'a palavra que fica no lugar de outra', 动词: 'a palavra do movimento, da ação', 副词: 'a palavra auxiliar, que acompanha o verbo',
  量词: 'a palavra de medida', 生词: '生 aqui é "cru", desconhecido: palavras que você ainda não sabe', 词典: 'obra de referência de palavras',
  词语: 'palavras da língua', 语法: 'o método da língua', 语音: 'o som da língua', 课文: 'o texto da aula',
  句子: '子 é só terminação', 声调: 'a melodia da voz', 拼音: 'juntar os sons', 作业: 'a tarefa a fazer', 复习: 'praticar de novo', 练习: 'treinar e praticar',
  电脑: 'cérebro elétrico', 手机: 'máquina de mão', 电视: 'ver por eletricidade', 电影: 'sombras elétricas', 电话: 'fala elétrica',
  水果: '果 aparece em quase toda fruta: 苹果, 芒果', 苹果: 'o fruto 苹', 芒果: 'o fruto "mango"', 香蕉: 'bananeira cheirosa', 西瓜: 'o melão que veio do oeste',
  草莓: 'a frutinha rasteira, do capim', 橘子: '子 é só terminação', 柚子: '子 é só terminação', 冬枣: 'jujuba que se colhe perto do inverno',
  猕猴桃: 'o pêssego do macaco', 荔枝: 'fruta vendida ainda no galho', 葡萄: 'os dois têm 艹 em cima: é planta', 蔬菜: '菜 aparece em quase toda verdura',
  小白菜: 'a verdura branca pequena', 圆白菜: 'a verdura branca redonda', 菠菜: 'a verdura 菠', 油菜: 'a verdura que dá óleo', 青萝卜: 'o nabo verde',
  茄子: '子 é só terminação', 尖椒: 'a pimenta pontuda', 土豆: 'o "feijão" que cresce na terra', 蛇豆: 'o feijão comprido como cobra',
  西葫芦: 'a cabaça que veio do oeste', 蒿子秆: 'o talo da erva 蒿',
  牛奶: 'leite de vaca', 啤酒: 'a bebida alcoólica "beer"', 矿泉水: 'água de fonte mineral', 面包: 'pacote de massa', 咖啡: 'os dois têm 口: imitam um som',
  现金: 'dinheiro presente, na mão', 微信: 'micromensagem', 刷卡: 'passar o cartão', 支付宝: 'o tesouro dos pagamentos', 人民币: 'a moeda do povo',
  多少: 'muito ou pouco? quanto?', 超市: 'supermercado', 市场: 'o lugar aberto do comércio', 银行: 'a casa da prata', 商店: 'loja de comércio',
  图书馆: 'casa de imagens e livros', 饭馆: 'casa de comida', 茶馆: 'casa de chá', 体育馆: 'casa de educar o corpo', 食堂: 'o salão da comida', 教室: 'a sala de ensinar',
  宿舍: 'alojamento para passar a noite', 卫生间: 'o cômodo da higiene (卫生)', 邮局: 'a agência do correio', 公园: 'jardim público', 植物园: 'jardim das plantas (植物)',
  运动场: 'o campo do esporte (运动)', 老师: '老 aqui é respeito, não idade', 律师: 'mestre das leis', 医生: 'quem cuida com a medicina', 同学: 'quem estuda junto',
  同屋: 'quem divide o mesmo quarto', 留学生: 'aluno que fica no estrangeiro', 学生: 'quem estuda', 大学: 'o estudo grande', 学校: 'escola de estudar',
  东西: 'leste + oeste, mas junto quer dizer "coisa"', 买东西: '东西 junto é "coisa": comprar coisas', 大家: 'a casa grande: todo mundo', 小心: 'coração miúdo, atento',
  非常: 'fora do comum', 知道: 'saber o caminho', 天气: 'o ar do céu', 空气: 'o ar do espaço vazio', 没关系: 'não tem ligação: não importa',
  星期: 'o período das estrelas', 明天: 'o próximo dia claro', 今天: 'o dia de agora', 高兴: 'ânimo lá em cima', 客气: 'jeito de visita: cerimonioso',
  汽车: 'veículo a vapor (nome antigo que ficou)', 报纸: 'o papel que informa', 杂志: 'registros variados', 护照: 'documento que protege', 上网: 'subir na rede',
  北京: 'a capital do norte', 上海: 'em cima do mar', 中国: 'o país do meio', 周末: 'o fim da semana', 号码: 'número em código', 合适: 'combina e serve',
  易碎: 'fácil de despedaçar', 轻放: 'pôr de leve', 改写: 'escrever mudando', 疑问句: 'frase de dúvida e pergunta', 有时候: 'há momentos: às vezes',
  西山公园: 'o parque da montanha do oeste', 北海公园: 'o parque do "mar" do norte (é um lago)', 中午: 'o meio do dia', 上午: 'antes do meio-dia', 下午: 'depois do meio-dia',
};

const linhas = (t) => t.trim().split('\n');
export const PECAS = linhas(SOLTOS).map((l) => {
  const [, hanzi, pinyin, resto] = l.match(/^(\S+) (\S+) (.+)$/);
  return { hanzi, pinyin: pinyin.replace('/', ' / '), pt: resto.replace(/^\*/, ''), cartao: !resto.startsWith('*') };
});
export const SENTIDOS = new Map([
  ...PECAS.map((p) => [p.hanzi, p.pt]),
  ...linhas(JA_SAO_PALAVRA).map((l) => [l.slice(0, l.indexOf(' ')), l.slice(l.indexOf(' ') + 1)]),
]);
