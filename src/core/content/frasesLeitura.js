/**
 * Frases maiores para o treino de leitura (2026-12-25). Não aparecem no verso dos cartões,
 * para ele ler de verdade em vez de lembrar. Só usam palavras das lições 1–11 (um teste confere).
 * Escritas por modelo de linguagem, não tiradas do livro. Uma por linha: frase|tradução.
 */
const TEXTO = `
您好！请问，您是老师吗？|Olá! Com licença, o senhor é professor?
你好，请问你叫什么名字？你是哪国人？|Oi, com licença, como você se chama? De que país você é?
我是日本人，他也是日本人，你呢？|Eu sou japonês, ele também é japonês, e você?
老师早上好！认识您很高兴。|Bom dia, professor! Prazer em conhecê-lo.
她是法国留学生，也说英语。|Ela é estudante francesa e também fala inglês.
他们一起上课，一起学习汉语。|Eles têm aula juntos e estudam chinês juntos.
请问，他是谁？他是不是汉语老师？|Com licença, quem é ele? Ele é o professor de chinês?
她不是韩国人，她是泰国人。|Ela não é coreana, é tailandesa.
我家有四口人：爸爸、妈妈、哥哥和我。|Na minha família somos quatro: pai, mãe, irmão mais velho e eu.
我爸爸是医生，我妈妈是法语老师。|Meu pai é médico e minha mãe é professora de francês.
我们班有二十个学生，都是留学生。|Nossa turma tem vinte alunos, todos estrangeiros.
我没有哥哥，你有几个哥哥？|Eu não tenho irmão mais velho; quantos você tem?
你哥哥做什么工作？他是不是律师？|Em que seu irmão trabalha? Ele é advogado?
他们两个都不是中国人，是韩国人。|Nenhum dos dois é chinês, são coreanos.
我的同学也很高兴认识你。|Meu colega também tem prazer em conhecer você.
你们班有多少个美国学生？有三个。|Quantos alunos americanos há na sua turma? Três.
请问，这种苹果多少钱一斤？|Com licença, quanto custa meio quilo desta maçã?
太贵了，能便宜一点儿吗？|Está caro demais, pode fazer um pouco mais barato?
我要两斤香蕉和一个西瓜，一共多少钱？|Quero um quilo de bananas e uma melancia; quanto dá tudo?
这台电脑很贵，那台电脑便宜。|Este computador é caro, aquele é barato.
我没有现金，能刷卡吗？|Não tenho dinheiro vivo, posso passar o cartão?
你要买什么？我要一瓶矿泉水和两个面包。|O que você quer comprar? Quero uma garrafa de água mineral e dois pães.
这部手机三千块钱，太贵了！|Este celular custa três mil yuans, é caro demais!
水果很便宜，草莓十块钱一斤。|As frutas estão baratas: morango a dez yuans o meio quilo.
请你读第三课的课文，再做练习。|Leia o texto da lição três e depois faça os exercícios.
每个学生都要复习生词。|Todo aluno precisa revisar as palavras novas.
这杯咖啡多少钱？二十五块。|Quanto custa este café? Vinte e cinco yuans.
我只有一百块钱，不能买这种咖啡。|Só tenho cem yuans, não posso comprar este tipo de café.
期中考试有很多问题，我要复习。|A prova do meio do semestre tem muitas questões, preciso revisar.
图书馆在教学楼的北边，超市在南边。|A biblioteca fica ao norte do prédio de aulas, e o supermercado, ao sul.
请问，银行在哪儿？银行就在超市旁边。|Com licença, onde fica o banco? O banco fica logo ao lado do supermercado.
对不起，我不知道卫生间在哪儿。|Desculpe, não sei onde fica o banheiro.
运动场在宿舍的前边，体育馆在运动场的后边。|O campo fica na frente do dormitório, e o ginásio, atrás do campo.
商店里边有很多人，外边没有人。|Dentro da loja há muita gente, fora não há ninguém.
桌子上有一杯咖啡和一部手机。|Em cima da mesa há um café e um celular.
留学生楼的东边是超市，西边是饭馆。|A leste do prédio dos estrangeiros fica o supermercado, e a oeste, o restaurante.
他去图书馆学习，我去咖啡店买咖啡。|Ele vai estudar na biblioteca, eu vou comprar café na cafeteria.
我们班有俄罗斯人、德国人和巴基斯坦人。|Na nossa turma há russos, alemães e paquistaneses.
你去哪儿？我去商店买面包和牛奶。|Aonde você vai? Vou à loja comprar pão e leite.
我的手机不在书包里，在桌子上。|Meu celular não está na mochila, está em cima da mesa.
我妹妹家有猫，我弟弟家有狗。|Na casa da minha irmã mais nova há gato, e na do meu irmão mais novo há cachorro.
邮局在银行的左边，书店在银行的右边。|O correio fica à esquerda do banco, e a livraria, à direita do banco.
今天是几月几号？今天是十二月二十五号。|Que dia é hoje? Hoje é 25 de dezembro.
我的生日是星期六，你有时间吗？|Meu aniversário é no sábado, você tem tempo?
祝你生日快乐！这是我送你的礼物。|Feliz aniversário! Este é o presente que eu te dou.
今天下课以后，我们一起去吃饭，怎么样？|Hoje depois da aula vamos comer juntos, que tal?
昨天我买了两件衣服，很便宜。|Ontem comprei duas peças de roupa, bem baratas.
我想送妈妈一本书，送弟弟一支笔。|Quero dar um livro à minha mãe e uma caneta ao meu irmão mais novo.
星期天我没有时间，我要准备考试。|Domingo não tenho tempo, preciso me preparar para a prova.
后天我回国，今天要买礼物。|Depois de amanhã volto ao meu país, hoje preciso comprar presentes.
下课以后你去哪儿玩？我去超市买东西。|Aonde você vai se divertir depois da aula? Vou ao supermercado fazer compras.
这本杂志是中文的，那本书是英语的。|Esta revista é em chinês, aquele livro é em inglês.
昨天天气很好，今天天气怎么样？|Ontem o tempo estava bom, e hoje, como está?
我每天早上六点半起床，七点吃早饭。|Todo dia levanto às seis e meia e tomo café às sete.
现在差一刻八点，我们八点上课。|Agora faltam quinze para as oito; temos aula às oito.
我常常先洗澡，然后吃早饭。|Eu costumo tomar banho primeiro e depois tomar café da manhã.
你今天晚上有事儿吗？我们一起看电影吧。|Você tem compromisso hoje à noite? Vamos ver um filme juntos.
图书馆早上八点开门，晚上十点关门。|A biblioteca abre às oito da manhã e fecha às dez da noite.
昨天晚上我没看电视，我在写作业。|Ontem à noite não vi televisão, estava fazendo a lição de casa.
有时候我去游泳，有时候我跟朋友打球。|Às vezes vou nadar, às vezes jogo bola com amigos.
我还没吃午饭，咱们一起去吃吧。|Ainda não almocei, vamos comer juntos.
明天上午九点，我们在电影院前边见面。|Amanhã às nove da manhã nos encontramos na frente do cinema.
中午我睡午觉，下午开始学习。|Ao meio-dia tiro um cochilo, à tarde começo a estudar.
我们学习两个小时，然后喝茶、看书。|Estudamos duas horas, depois tomamos chá e lemos.
他星期天上午洗衣服，下午上网。|No domingo ele lava roupa de manhã e navega na internet à tarde.
北京的风景非常漂亮，空气也很新鲜。|A paisagem de Pequim é muito bonita, e o ar também é bem fresco.
听说西山公园的花很漂亮，咱们去看看吧。|Dizem que as flores do parque Xishan são bonitas, vamos lá ver.
今天太累了，我想休息一下。|Hoje estou cansado demais, quero descansar um pouco.
你为什么不去爬山？因为我很忙。|Por que você não vai subir a montanha? Porque estou muito ocupado.
山上有很多树，山下有一个小茶馆。|No alto da montanha há muitas árvores, e embaixo há uma pequena casa de chá.
我渴了，想喝一点儿茶。|Estou com sede, quero beber um pouco de chá.
星期天大家一起去颐和园玩儿，你去吗？|Domingo todos vão passear juntos no Palácio de Verão, você vai?
我们早上八点出发，中午在公园吃饭。|Saímos às oito da manhã e comemos no parque ao meio-dia.
今天很冷，你饿不饿？咱们去吃饭吧。|Hoje está frio; você está com fome? Vamos comer.
我觉得这个城市很大，人也非常多。|Acho esta cidade grande, e também tem muita gente.
你会说汉语吗？我会说一点儿。|Você sabe falar chinês? Sei falar um pouco.
因为天气太热，人们都去茶馆喝茶。|Como o tempo está quente demais, todos vão à casa de chá tomar chá.
你什么时候去西安？我星期五去。|Quando você vai a Xi'an? Vou na sexta-feira.
我星期一到星期五上班，周末休息。|Trabalho de segunda a sexta e descanso no fim de semana.
上课的时候别打电话，也别看手机。|Durante a aula, não telefone nem olhe o celular.
我喜欢听音乐，我同屋喜欢聊天儿。|Eu gosto de ouvir música, meu colega de quarto gosta de conversar.
请问，你的电话号码是多少？|Com licença, qual é o número do seu telefone?
食堂的菜很便宜，也很好吃。|A comida do refeitório é barata e também gostosa.
我姐姐在上海的汽车公司工作。|Minha irmã mais velha trabalha numa empresa de carros em Xangai.
周末我在房间做饭，不用去食堂。|No fim de semana cozinho no quarto, não preciso ir ao refeitório.
下班以后，他们常常去咖啡馆聊天儿。|Depois do trabalho, eles costumam ir a um café conversar.
我的护照在房间里，不在书包里。|Meu passaporte está no quarto, não está na mochila.
别客气，有问题就给我打电话。|Não há de quê; se tiver algum problema, é só me ligar.
今天是星期六，我不上课。上午我先洗衣服，然后跟同屋去超市买东西。|Hoje é sábado e não tenho aula. De manhã primeiro lavo roupa, depois vou ao supermercado com meu colega de quarto.
我平时很忙，只有周末有时间。星期天我想跟朋友去公园爬山。|Normalmente sou ocupado, só tenho tempo no fim de semana. Domingo quero ir ao parque subir a montanha com amigos.
`;
export const FRASES_LEITURA = TEXTO.trim().split('\n').map((l) => {
  const [zh, pt] = l.split('|');
  return { zh, pt };
});
