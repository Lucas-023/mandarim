/**
 * Uma frase de exemplo por palavra do curso (pedido do aluno em 2026-12-10).
 * Só usam palavras das lições 1–11 e os nomes do livro (um teste confere), para a frase
 * nunca trazer palavra desconhecida. Escritas por modelo de linguagem, não tiradas do livro.
 * Ficam sem frase as palavras do exercício de pares de som (`pronuncia`).
 *
 * Uma por linha: 汉字|frase|tradução.
 */
const TEXTO = `
你|你是学生吗？|Você é estudante?
您|您是老师吗？|O senhor é professor?
零|一、二、三……零！|Um, dois, três... zero!
一|我有一个哥哥。|Eu tenho um irmão mais velho.
二|今天是星期二。|Hoje é terça-feira.
五|我家有五口人。|Na minha família somos cinco.
八|今天八号。|Hoje é dia oito.
你好|你好！你叫什么名字？|Olá! Como você se chama?
您好|老师，您好！|Olá, professor!
好|我们是好朋友。|Nós somos bons amigos.
早上|早上我喝咖啡。|De manhã eu tomo café.
是|我是留学生。|Eu sou estudante estrangeiro.
哪|你是哪国人？|De que país você é?
国|他是哪国留学生？|Ele é estudante de que país?
人|我是中国人。|Eu sou chinês.
我|我叫马丁。|Eu me chamo Martin.
呢|我很好，你呢？|Eu estou bem, e você?
他|他是我弟弟。|Ele é meu irmão mais novo.
美国|他是美国人。|Ele é americano.
韩国|她是韩国留学生。|Ela é estudante coreana.
日本|我想去日本。|Eu quero ir ao Japão.
三|我有三本书。|Eu tenho três livros.
四|教室里有四张桌子。|Há quatro mesas na sala.
十|苹果十块钱一斤。|A maçã custa dez yuans meio quilo.
早上好|老师，早上好！|Bom dia, professor!
请问|请问，银行在哪儿？|Com licença, onde fica o banco?
请|我请你喝咖啡。|Eu te convido para tomar um café.
问|我想问老师一个问题。|Quero fazer uma pergunta ao professor.
叫|我弟弟叫马丁。|Meu irmão mais novo se chama Martin.
什么|你想吃什么？|O que você quer comer?
名字|你叫什么名字？|Qual é o seu nome?
姓|请问，您姓什么？|Com licença, qual é o seu sobrenome?
认识|我认识他爸爸。|Eu conheço o pai dele.
很|今天我很忙。|Hoje estou muito ocupado.
高兴|认识你很高兴。|Prazer em te conhecer.
也|我也是学生。|Eu também sou estudante.
老师|他是我们的汉语老师。|Ele é o nosso professor de chinês.
贵姓|请问，您贵姓？|Com licença, qual é o seu sobrenome?
六|我们班有六个美国人。|Na nossa turma há seis americanos.
七|我七点起床。|Eu me levanto às sete.
九|我们九点上课。|Temos aula às nove.
留学生|我们都是留学生。|Todos nós somos estudantes estrangeiros.
她|她是我妹妹。|Ela é minha irmã mais nova.
学习|我学习汉语。|Eu estudo chinês.
他们|他们都是医生。|Todos eles são médicos.
们|老师们都很忙。|Os professores estão todos ocupados.
一起|我们一起吃饭吧。|Vamos comer juntos.
上课|我们几点上课？|A que horas temos aula?
说|他说英语。|Ele fala inglês.
法国|我妈妈是法国人。|Minha mãe é francesa.
汉语|你学习汉语吗？|Você estuda chinês?
泰国|他的朋友是泰国人。|O amigo dele é tailandês.
吗|你是法国人吗？|Você é francês?
不|我不喝啤酒。|Eu não bebo cerveja.
中国|我在中国学习。|Eu estudo na China.
英语|你说英语吗？|Você fala inglês?
法语|她学习法语。|Ela estuda francês.
谁|他是谁？|Quem é ele?
同学|这是我的同学。|Este é meu colega de classe.
对|对，我是留学生。|Certo, eu sou estudante estrangeiro.
家|我家有四口人。|Na minha família somos quatro.
有|你有时间吗？|Você tem tempo?
口|你家有几口人？|Quantas pessoas há na sua família?
爸爸|我爸爸是律师。|Meu pai é advogado.
妈妈|我妈妈是医生。|Minha mãe é médica.
哥哥|我哥哥在北京工作。|Meu irmão mais velho trabalha em Pequim.
和|我和他是朋友。|Eu e ele somos amigos.
职员|她是银行职员。|Ela é funcionária de banco.
都|我们都很高兴。|Todos nós estamos contentes.
大学生|我哥哥是大学生。|Meu irmão mais velho é universitário.
几|你有几个中国朋友？|Quantos amigos chineses você tem?
做|你爸爸做什么工作？|Em que seu pai trabalha?
工作|我妈妈在银行工作。|Minha mãe trabalha em um banco.
律师|她不是律师。|Ela não é advogada.
医生|我想做医生。|Eu quero ser médico.
你们|你们是哪国人？|De que país vocês são?
班|我们班有十个学生。|Nossa turma tem dez estudantes.
多少|你们班有多少人？|Quantas pessoas há na sua turma?
个|我有一个妹妹。|Eu tenho uma irmã mais nova.
学生|他不是学生，是老师。|Ele não é estudante, é professor.
我们|我们去吃饭吧。|Vamos comer.
两|我买两个面包。|Vou comprar dois pães.
没有|我没有弟弟。|Eu não tenho irmão mais novo.
的|这是我的书。|Este é o meu livro.
想|我想喝水。|Eu quero beber água.
买|我去超市买牛奶。|Vou ao supermercado comprar leite.
电子词典|我想买一部电子词典。|Quero comprar um dicionário eletrônico.
电子|那是一部电子词典。|Aquilo é um dicionário eletrônico.
词典|你有中英词典吗？|Você tem um dicionário chinês-inglês?
电脑|我的电脑在宿舍里。|Meu computador está no dormitório.
部|我买一部手机。|Vou comprar um celular.
百|这件衣服一百块钱。|Esta roupa custa cem yuans.
块|一杯咖啡二十块。|Um café custa vinte yuans.
钱|我没有钱。|Eu não tenho dinheiro.
台|他有两台电脑。|Ele tem dois computadores.
千|这台电脑五千块钱。|Este computador custa cinco mil yuans.
一共|一共多少钱？|Quanto é ao todo?
需要|你需要什么？|Do que você precisa?
营业员|营业员，这个多少钱？|Atendente, quanto custa este?
要|我要一杯茶。|Quero uma xícara de chá.
面包|早饭我吃面包。|No café da manhã eu como pão.
种|你要哪种苹果？|Que tipo de maçã você quer?
这|这是什么？|O que é isto?
谢谢|谢谢你的礼物！|Obrigado pelo presente!
不客气|不客气，再见！|De nada, tchau!
客气|你太客气了！|Você é educado demais!
香蕉|香蕉多少钱一斤？|Quanto custa meio quilo de banana?
斤|我要两斤苹果。|Quero um quilo de maçãs.
苹果|这种苹果很好吃。|Este tipo de maçã é gostoso.
再|我再买一瓶水。|Vou comprar mais uma garrafa de água.
毛|香蕉三块五毛一斤。|A banana custa 3,50 yuans meio quilo.
多少钱|这本书多少钱？|Quanto custa este livro?
元|一共一百元。|São cem yuans ao todo.
角|十角是一元。|Dez jiao são um yuan.
分|现在八点十分。|Agora são oito e dez.
万|这台电脑一万块钱。|Este computador custa dez mil yuans.
那|那是我们的教室。|Aquela é a nossa sala de aula.
手机|我的手机在哪儿？|Onde está meu celular?
人民币|我没有人民币。|Eu não tenho renminbi.
人民|中国人民很客气。|O povo chinês é educado.
现金|我没有现金。|Eu não tenho dinheiro vivo.
微信|你有微信吗？|Você tem WeChat?
刷卡|我刷卡，好吗？|Pago com cartão, tudo bem?
支付宝|我用支付宝。|Eu uso Alipay.
怎么卖|请问，草莓怎么卖？|Com licença, quanto está o morango?
卖|这儿卖水果吗？|Aqui vende fruta?
贵|这件衣服很贵。|Esta roupa é cara.
便宜|这儿的水果很便宜。|As frutas daqui são baratas.
太贵了|太贵了，我不买。|Caro demais, não vou comprar.
便宜一点儿|便宜一点儿，好吗？|Faz mais barato, pode ser?
一点儿|我想喝一点儿水。|Quero beber um pouco de água.
很多|超市里有很多人。|Há muita gente no supermercado.
市场|我去市场买菜。|Vou à feira comprar verduras.
国家|泰国是一个漂亮的国家。|A Tailândia é um país bonito.
给|请给我一杯水。|Por favor, me dê um copo de água.
看|我晚上看书。|À noite eu leio.
中英词典|这本中英词典很贵。|Este dicionário chinês-inglês é caro.
咖啡|我每天喝咖啡。|Eu tomo café todo dia.
杯|我要两杯咖啡。|Quero dois cafés.
牛奶|我早上喝牛奶。|De manhã eu bebo leite.
袋|我买一袋牛奶。|Vou comprar um saco de leite.
啤酒|你喝啤酒吗？|Você bebe cerveja?
瓶|我要一瓶啤酒。|Quero uma garrafa de cerveja.
矿泉水|请给我一瓶矿泉水。|Por favor, me dê uma garrafa de água mineral.
水果|我每天吃水果。|Eu como fruta todo dia.
西瓜|这个西瓜很大。|Esta melancia é grande.
草莓|草莓很贵。|O morango está caro.
橘子|橘子五块钱一斤。|A tangerina custa cinco yuans meio quilo.
柚子|我想买一个柚子。|Quero comprar um pomelo.
芒果|这个芒果不新鲜。|Esta manga não está fresca.
葡萄|你吃葡萄吗？|Você come uva?
梨|我吃一个梨。|Vou comer uma pera.
冬枣|冬枣多少钱一斤？|Quanto custa meio quilo de jujuba?
荔枝|荔枝很好吃。|A lichia é gostosa.
猕猴桃|我买五个猕猴桃。|Vou comprar cinco kiwis.
蔬菜|这儿的蔬菜很新鲜。|As verduras daqui são frescas.
菜|中国菜很好吃。|A comida chinesa é gostosa.
小白菜|小白菜很便宜。|A acelga chinesa é barata.
蒿子秆|那个市场卖蒿子秆。|Aquela feira vende crisântemo comestível.
菠菜|我要一斤菠菜。|Quero meio quilo de espinafre.
青萝卜|这是青萝卜吗？|Isto é rabanete verde?
圆白菜|我买一个圆白菜。|Vou comprar um repolho.
茄子|茄子怎么卖？|Quanto está a berinjela?
油菜|今天的油菜不贵。|A couve chinesa de hoje não está cara.
尖椒|我不吃尖椒。|Eu não como pimentão comprido.
土豆|我买三斤土豆。|Vou comprar um quilo e meio de batata.
西葫芦|西葫芦三块钱一斤。|A abobrinha custa três yuans meio quilo.
蛇豆|那是蛇豆吗？|Aquilo é feijão-serpente?
把|我买一把菠菜。|Vou comprar um maço de espinafre.
人民大会堂|人民大会堂在北京。|O Grande Salão do Povo fica em Pequim.
西藏|我想去西藏玩儿。|Quero passear no Tibete.
布达拉宫|布达拉宫在西藏。|O Palácio de Potala fica no Tibete.
山东|他家在山东。|A casa dele fica em Shandong.
泰山|我们去爬泰山吧。|Vamos subir o Monte Tai.
浙江|杭州在浙江。|Hangzhou fica em Zhejiang.
杭州|杭州非常漂亮。|Hangzhou é muito bonita.
西湖|西湖的风景很漂亮。|A paisagem do Lago Oeste é bonita.
练习|我每天练习汉语。|Eu pratico chinês todo dia.
复习|晚上我复习生词。|À noite eu reviso as palavras novas.
作业|我还没做作业。|Ainda não fiz o dever de casa.
生词|今天的生词很多。|Há muitas palavras novas hoje.
课文|请看课文。|Por favor, olhem o texto.
课|今天没有课。|Hoje não tem aula.
第|今天我们学习第十课。|Hoje estudamos a lição dez.
问题|我有一个问题。|Eu tenho uma pergunta.
考试|明天有考试。|Amanhã tem prova.
期中考试|期中考试是什么时候？|Quando é a prova do meio do semestre?
语音|我们先练习语音。|Primeiro praticamos a pronúncia.
知识|书里有很多知识。|Há muito conhecimento nos livros.
词语|请用这个词语写一个句子。|Por favor, escreva uma frase com esta palavra.
动词|“吃”是动词。|"Comer" é um verbo.
代词|“我”是代词。|"Eu" é um pronome.
副词|“也”是副词。|"Também" é um advérbio.
量词|“本”是量词。|"Ben" é um classificador.
大学|我哥哥在大学工作。|Meu irmão trabalha em uma universidade.
变调|今天我们学习变调。|Hoje estudamos a mudança de tom.
补充|老师给我们补充生词。|O professor nos dá palavras complementares.
对话|我们练习对话吧。|Vamos praticar o diálogo.
句子|请写三个句子。|Por favor, escreva três frases.
完成|我今天完成作业。|Hoje eu termino o dever de casa.
写作|我练习写作。|Eu pratico redação.
整理|我下午整理我的书。|À tarde eu arrumo os meus livros.
连线|请先连线，然后回答问题。|Primeiro ligue com linhas, depois responda às perguntas.
选词填空|今天的作业是选词填空。|O dever de hoje é completar com palavras.
用|我用手机看电影。|Eu uso o celular para ver filmes.
每|我每个星期天都爬山。|Todo domingo eu faço trilha.
次|我每天吃三次饭。|Eu como três vezes por dia.
只|我只有十块钱。|Eu só tenho dez yuans.
能|你明天能来吗？|Você pode vir amanhã?
教学楼|教学楼在图书馆旁边。|O prédio de aulas fica ao lado da biblioteca.
教学|我们在教学楼上课。|Temos aula no prédio de aulas.
楼|那个楼是宿舍。|Aquele prédio é o dormitório.
在|我在家。|Eu estou em casa.
这儿|这儿有卫生间吗？|Aqui tem banheiro?
图书馆|我去图书馆看书。|Vou à biblioteca ler.
边|银行在哪边？|De que lado fica o banco?
北边|超市在银行北边。|O supermercado fica ao norte do banco.
西边|公园在城市西边。|O parque fica a oeste da cidade.
南边|南边有一个饭馆。|Ao sul há um restaurante.
东边|图书馆在教学楼东边。|A biblioteca fica a leste do prédio de aulas.
运动场|我们去运动场跑步吧。|Vamos correr no campo de esportes.
体育馆|我在体育馆打球。|Eu jogo bola no ginásio.
饭馆|我们去饭馆吃晚饭吧。|Vamos jantar no restaurante.
还|我还要一杯水。|Quero também um copo de água.
超市|超市几点关门？|A que horas o supermercado fecha?
上边|书在桌子上边。|O livro está em cima da mesa.
下边|书包在桌子下边。|A mochila está embaixo da mesa.
里边|教室里边有人吗？|Há alguém dentro da sala?
外边|狗在外边。|O cachorro está lá fora.
前边|前边有一个商店。|Na frente há uma loja.
后边|宿舍在教学楼后边。|O dormitório fica atrás do prédio de aulas.
左边|我左边是马丁。|À minha esquerda está o Martin.
右边|卫生间在右边。|O banheiro fica à direita.
旁边|我家旁边有一个公园。|Ao lado da minha casa há um parque.
留学生楼|我回留学生楼。|Vou voltar para o dormitório dos estrangeiros.
银行|请问，银行几点开门？|Com licença, a que horas o banco abre?
中国银行|中国银行在哪儿？|Onde fica o Banco da China?
哪儿|你去哪儿？|Aonde você vai?
那儿|那儿有很多树。|Ali há muitas árvores.
去|我去商店买东西。|Vou à loja fazer compras.
知道|我不知道他的名字。|Eu não sei o nome dele.
跟|我跟朋友去看电影。|Vou ver um filme com um amigo.
吧|我们一起学习吧。|Vamos estudar juntos.
太|今天太忙了。|Hoje estou ocupado demais.
了|太漂亮了！|Que bonito!
卫生间|请问，卫生间在哪儿？|Com licença, onde fica o banheiro?
对不起|对不起，我不知道。|Desculpe, eu não sei.
没关系|没关系，再来一次吧。|Não tem problema, vamos mais uma vez.
商店|那个商店卖衣服。|Aquela loja vende roupas.
地方|这个地方很漂亮。|Este lugar é bonito.
就|银行就在前边。|O banco fica logo ali na frente.
北|北边有一个公园。|Ao norte há um parque.
南|杭州在南边。|Hangzhou fica no sul.
东|请看东边。|Por favor, olhe para o leste.
西|西边有山。|A oeste há montanhas.
东北|他是东北人。|Ele é do nordeste da China.
东南|公园在城市东南。|O parque fica no sudeste da cidade.
西北|西安在中国西北。|Xi'an fica no noroeste da China.
西南|西藏在中国西南。|O Tibete fica no sudoeste da China.
上|手机在桌子上。|O celular está em cima da mesa.
下|书包在桌子下。|A mochila está embaixo da mesa.
里|书包里有三本书。|Há três livros na mochila.
外|门外有人。|Há alguém do lado de fora da porta.
前|门前有一个人。|Há uma pessoa na frente da porta.
后|吃饭后我看电视。|Depois de comer eu vejo televisão.
左|请看左边。|Por favor, olhe para a esquerda.
右|右边是图书馆。|À direita fica a biblioteca.
旁|书店旁有一个咖啡店。|Ao lado da livraria há uma cafeteria.
弟弟|我弟弟很忙。|Meu irmão mais novo está ocupado.
妹妹|我妹妹是大学生。|Minha irmã mais nova é universitária.
猫|猫在桌子下边。|O gato está embaixo da mesa.
狗|我没有狗。|Eu não tenho cachorro.
桌子|桌子上有一杯咖啡。|Há um café em cima da mesa.
俄罗斯|我的同学是俄罗斯人。|Meu colega é russo.
德国|她是德国留学生。|Ela é estudante alemã.
巴基斯坦|他是巴基斯坦人。|Ele é paquistanês.
北航|我在北航学习汉语。|Eu estudo chinês na Beihang.
语法|这个语法我不知道。|Esta gramática eu não sei.
太好了|太好了，明天没有课！|Que ótimo, amanhã não tem aula!
咖啡店|我们在咖啡店见面吧。|Vamos nos encontrar na cafeteria.
书店|书店里有很多书。|Há muitos livros na livraria.
邮局|邮局在银行旁边。|O correio fica ao lado do banco.
中国人|他的女朋友是中国人。|A namorada dele é chinesa.
北京航空航天大学|北京航空航天大学很大。|A Universidade Beihang é grande.
书包|我的书包里有电脑。|Há um computador na minha mochila.
宿舍|我回宿舍睡觉。|Vou voltar ao dormitório para dormir.
学生宿舍|学生宿舍在那儿。|O dormitório dos estudantes fica ali.
今天|今天几号？|Que dia é hoje?
月|我的生日是五月八号。|Meu aniversário é dia oito de maio.
日|十月一日没有课。|No dia 1º de outubro não há aula.
星期|一个星期有七天。|Uma semana tem sete dias.
生日|你的生日是几月几号？|Quando é o seu aniversário?
下课|我们十二点下课。|A aula termina ao meio-dia.
以后|下课以后我去吃饭。|Depois da aula eu vou comer.
准备|我准备明天去北京。|Pretendo ir a Pequim amanhã.
吃|你吃早饭了吗？|Você já tomou café da manhã?
饭|我妈妈做饭。|Minha mãe cozinha.
吃饭|你跟谁一起吃饭？|Com quem você vai comer?
号|明天是十二号。|Amanhã é dia doze.
怎么样|我们去公园，怎么样？|Que tal irmos ao parque?
明天|明天我不忙。|Amanhã não estou ocupado.
昨天|昨天是星期三。|Ontem foi quarta-feira.
前天|前天是他的生日。|Anteontem foi o aniversário dele.
后天|后天有汉语考试。|Depois de amanhã tem prova de chinês.
年|一年有十二个月。|Um ano tem doze meses.
星期一|星期一我有汉语课。|Na segunda tenho aula de chinês.
星期二|星期二下午我打球。|Na terça à tarde eu jogo bola.
星期三|昨天是星期三吗？|Ontem foi quarta-feira?
星期四|星期四你有时间吗？|Você tem tempo na quinta?
星期五|星期五晚上我们看电影。|Na sexta à noite vemos um filme.
星期六|星期六我不上课。|No sábado não tenho aula.
星期日|星期日我去爬山。|No domingo vou fazer trilha.
星期天|这个星期天你忙不忙？|Você está ocupado neste domingo?
星期几|明天是星期几？|Que dia da semana é amanhã?
几号|你的生日是几号？|Que dia é o seu aniversário?
祝|祝你生日快乐！|Feliz aniversário para você!
快乐|祝你们快乐！|Desejo felicidades a vocês!
礼物|我给妈妈买礼物。|Vou comprar um presente para minha mãe.
本|我想买一本词典。|Quero comprar um dicionário.
书|这本书是谁的？|De quem é este livro?
支|我有两支笔。|Eu tenho duas canetas.
笔|这支笔是你的吗？|Esta caneta é sua?
啊|好啊，我们一起去！|Claro, vamos juntos!
时间|我今天没有时间。|Hoje não tenho tempo.
没问题|没问题，明天见！|Sem problema, até amanhã!
中文|我有一本中文书。|Eu tenho um livro em chinês.
天|我在北京玩三天。|Vou passear três dias em Pequim.
回|你几点回家？|A que horas você volta para casa?
回国|我七月回国。|Volto para o meu país em julho.
天气|今天天气怎么样？|Como está o tempo hoje?
东西|你想买什么东西？|O que você quer comprar?
买东西|她去超市买东西。|Ela vai ao supermercado fazer compras.
效率|早上学习效率很好。|De manhã o estudo rende bem.
生日快乐|马丁，生日快乐！|Martin, feliz aniversário!
好啊|好啊，几点见面？|Boa ideia, a que horas nos encontramos?
报纸|我爸爸每天看报纸。|Meu pai lê jornal todo dia.
杂志|这本杂志很便宜。|Esta revista é barata.
衣服|我想买衣服。|Quero comprar roupas.
张|教室里有二十张桌子。|Há vinte mesas na sala.
件|这件衣服很漂亮。|Esta roupa é bonita.
送|我送你一本书。|Vou te dar um livro.
玩|我们去北京玩吧。|Vamos passear em Pequim.
每天|我每天学习汉语。|Eu estudo chinês todo dia.
点|现在三点。|Agora são três horas.
半|我七点半起床。|Eu me levanto às sete e meia.
起床|你几点起床？|A que horas você se levanta?
起|我早上六点起。|De manhã me levanto às seis.
床|我的床很大。|Minha cama é grande.
先|我先洗澡，然后吃饭。|Primeiro tomo banho, depois como.
洗澡|我每天晚上洗澡。|Eu tomo banho toda noite.
洗|我先洗衣服，然后洗澡。|Primeiro lavo roupa, depois tomo banho.
然后|我先吃饭，然后写作业。|Primeiro como, depois faço o dever.
早饭|我七点吃早饭。|Eu tomo café da manhã às sete.
差|现在差五分八点。|Agora faltam cinco para as oito.
刻|现在九点一刻。|Agora são nove e quinze.
教室|我们的教室在三楼。|Nossa sala fica no terceiro andar.
开始|电影几点开始？|A que horas o filme começa?
下午|下午我没有课。|À tarde não tenho aula.
常常|我常常去那个饭馆。|Vou com frequência àquele restaurante.
晚上|晚上你做什么？|O que você faz à noite?
有时候|有时候我在食堂吃饭。|Às vezes eu como no refeitório.
电视|我不看电视。|Eu não vejo televisão.
上网|我晚上上网看电影。|À noite vejo filmes na internet.
几点|现在几点？|Que horas são agora?
中午|中午我们一起吃饭吧。|Vamos comer juntos ao meio-dia.
午饭|我十二点吃午饭。|Eu almoço ao meio-dia.
晚饭|晚饭你想吃什么？|O que você quer jantar?
现在|你现在忙吗？|Você está ocupado agora?
事|我今天有事。|Hoje tenho um compromisso.
开|请开门。|Por favor, abra a porta.
门|门外边有一个人。|Há uma pessoa do lado de fora da porta.
关|请关电视。|Por favor, desligue a televisão.
开门|商店九点开门。|A loja abre às nove.
关门|图书馆晚上十点关门。|A biblioteca fecha às dez da noite.
英文|你有英文书吗？|Você tem livros em inglês?
安排|你今天有什么安排？|Que planos você tem para hoje?
上午|上午我有汉语课。|De manhã tenho aula de chinês.
朋友|我有很多中国朋友。|Eu tenho muitos amigos chineses.
见面|我们几点见面？|A que horas nos encontramos?
电影|这个电影很好看。|Este filme é bom.
再见|老师，再见！|Tchau, professor!
事儿|你有什么事儿？|Você quer alguma coisa?
来|你来我家吧。|Venha à minha casa.
见|我们明天见！|Nos vemos amanhã!
看书|我常常在图书馆看书。|Costumo ler na biblioteca.
看电视|爸爸在家看电视。|O pai vê televisão em casa.
看电影|我们去看电影，怎么样？|Que tal irmos ver um filme?
洗衣服|星期天我洗衣服。|No domingo eu lavo roupa.
中饭|你在哪儿吃中饭？|Onde você almoça?
跑步|我早上去公园跑步。|De manhã vou correr no parque.
喝|你想喝什么？|O que você quer beber?
茶|中国人常常喝茶。|Os chineses tomam chá com frequência.
喝茶|我们去喝茶吧。|Vamos tomar chá.
喝咖啡|你喝咖啡吗？|Você toma café?
游泳|我星期六去游泳。|Vou nadar no sábado.
睡觉|我晚上十一点睡觉。|Durmo às onze da noite.
睡午觉|我中午常常睡午觉。|Costumo tirar um cochilo ao meio-dia.
打球|我跟同学一起打球。|Jogo bola com meus colegas.
小时|我每天学习两个小时。|Estudo duas horas por dia.
没|我没有时间。|Eu não tenho tempo.
还没|我还没吃饭。|Ainda não comi.
写|请写你的名字。|Por favor, escreva o seu nome.
回答|请回答老师的问题。|Por favor, responda à pergunta do professor.
以前|上课以前我吃早饭。|Antes da aula eu tomo café da manhã.
食堂|我们去食堂吃午饭吧。|Vamos almoçar no refeitório.
电影院|电影院在书店后边。|O cinema fica atrás da livraria.
丈夫|她丈夫是医生。|O marido dela é médico.
男|男卫生间在左边。|O banheiro masculino fica à esquerda.
女|我们的汉语老师是女老师。|Nossa professora de chinês é mulher.
男朋友|她的男朋友是法国人。|O namorado dela é francês.
女朋友|你有女朋友吗？|Você tem namorada?
好朋友|林娜是我的好朋友。|A Lina é minha boa amiga.
咱们|咱们一起去吧。|Vamos juntos.
一块|咱们一块去爬山吧。|Vamos juntos fazer trilha.
老狼|老狼，老狼，几点了？|Lobo velho, lobo velho, que horas são?
城市|北京是一个大城市。|Pequim é uma cidade grande.
公园|星期天我们去公园吧。|Vamos ao parque no domingo.
那里|那里的风景非常漂亮。|A paisagem de lá é muito bonita.
山|那里有山有水。|Lá há montanhas e água.
水|我要一杯水。|Quero um copo de água.
树|公园里有很多树。|Há muitas árvores no parque.
花|这个公园的花很漂亮。|As flores deste parque são bonitas.
风景|我们去看风景吧。|Vamos ver a paisagem.
非常|今天我非常高兴。|Hoje estou muito contente.
漂亮|这个城市非常漂亮。|Esta cidade é muito bonita.
空气|山上空气很好。|O ar da montanha é bom.
新鲜|山上的空气很新鲜。|O ar da montanha é puro.
多|公园里人很多。|Há muita gente no parque.
爬山|你跟谁去爬山？|Com quem você vai fazer trilha?
爬|我们一起爬泰山。|Vamos subir juntos o Monte Tai.
呼吸|我想去山上呼吸新鲜空气。|Quero ir à montanha respirar ar puro.
忙|你今天忙不忙？|Você está ocupado hoje?
这个|这个多少钱？|Quanto custa este?
大|这个公园很大。|Este parque é grande.
早|现在很早，我还没起床。|Está cedo, ainda não me levantei.
时候|你什么时候有时间？|Quando você tem tempo?
什么时候|我们什么时候去爬山？|Quando vamos fazer trilha?
人们|人们常常在公园跑步。|As pessoas costumam correr no parque.
玩儿|你想去哪儿玩儿？|Aonde você quer ir passear?
看风景|我想去西湖看风景。|Quero ir ao Lago Oeste ver a paisagem.
北京|北京有很多公园。|Pequim tem muitos parques.
西安|我想去西安玩儿。|Quero passear em Xi'an.
西山公园|我们去西山公园爬山吧。|Vamos fazer trilha no Parque Xishan.
颐和园|颐和园的风景很漂亮。|A paisagem do Palácio de Verão é bonita.
植物园|植物园里有很多花。|Há muitas flores no jardim botânico.
北海公园|北海公园在哪儿？|Onde fica o Parque Beihai?
员|他是一个营业员。|Ele é atendente de loja.
哪个|你是哪个大学的学生？|Você é aluno de qual universidade?
词|这个词是什么？|Que palavra é esta?
共|我们班共有十个学生。|Nossa turma tem ao todo dez alunos.
下面|请看下面的句子。|Veja as frases abaixo.
所给|请用所给的词。|Use as palavras dadas.
读|请读课文。|Leia o texto da lição.
选择|请选择一个词。|Escolha uma palavra.
正确|请选择正确的词。|Escolha a palavra correta.
拼音|这个词的拼音是什么？|Qual é o pinyin desta palavra?
声调|这个词是什么声调？|Que tom tem esta palavra?
标|请标声调。|Marque o tom.
数字|请读下面的数字。|Leia os números abaixo.
钱数|请读下面的钱数。|Leia as quantias abaixo.
综合|我们做综合练习。|Fazemos os exercícios gerais.
光盘|我买一张光盘。|Compro um CD.
那个|那个人是谁？|Quem é aquela pessoa?
或者|我喝茶或者咖啡。|Tomo chá ou café.
看图|请看图说话。|Fale sobre a figura.
一会儿|我休息一会儿。|Vou descansar um momentinho.
儿化|这是儿化词语。|Esta é uma palavra com -r no final.
辨音|我们练习辨音。|Praticamos distinguir os sons.
辨调|我们练习辨调。|Praticamos distinguir os tons.
陶瓷|我买陶瓷杯。|Compro um copo de cerâmica.
易碎|陶瓷易碎。|Cerâmica quebra fácil.
小心|爬山的时候小心！|Cuidado ao subir a montanha!
轻放|小心轻放！|Frágil, manuseie com cuidado!
例如|我喜欢水果，例如苹果。|Gosto de frutas, por exemplo maçã.
合适|这件衣服很合适。|Esta roupa serve bem.
填空|请用量词填空。|Preencha as lacunas com classificadores.
改写|请改写下面的句子。|Reescreva as frases abaixo.
疑问句|这是一个疑问句。|Esta é uma frase interrogativa.
说话|上课的时候别说话。|Não converse durante a aula.
并|请看图说话，并写下来。|Fale sobre a figura e anote.
写下来|请写下来。|Anote, por favor.
按照|请按照顺序说。|Fale na ordem.
顺序|这个顺序很好。|Esta ordem é boa.
说出|请说出你的名字。|Diga o seu nome.
活动|你周末有什么活动？|Que atividades você tem no fim de semana?
听说|听说那个饭馆很好。|Ouvi dizer que aquele restaurante é bom.
出发|我们明天八点出发。|Partimos amanhã às oito.
找|我找我的手机。|Estou procurando o meu celular.
大家|大家都很高兴。|Todos estão contentes.
累|今天我很累。|Hoje estou muito cansado.
觉得|我觉得汉语很好玩儿。|Acho chinês divertido.
休息|我们休息一下吧。|Vamos descansar um pouco.
一下|请看一下。|Dê uma olhada, por favor.
小|前边有一个小商店。|Na frente há uma loja pequena.
茶馆|我们去茶馆喝茶。|Vamos à casa de chá tomar chá.
冷|今天很冷。|Hoje está frio.
热|今天非常热。|Hoje está muito quente.
饿|我饿了，我们去吃饭吧。|Estou com fome, vamos comer.
渴|我很渴，想喝水。|Estou com sede, quero beber água.
为什么|你为什么学习汉语？|Por que você estuda chinês?
因为|因为我很忙，我不去爬山。|Como estou ocupado, não vou fazer trilha.
喜欢|我喜欢喝咖啡。|Eu gosto de tomar café.
好吃|这个菜很好吃。|Este prato é gostoso.
会|你会说英语吗？|Você sabe falar inglês?
行|我看一下你的书，行吗？|Posso dar uma olhada no seu livro?
这里|这里的空气很新鲜。|O ar daqui é puro.
一下儿|我想休息一下儿。|Quero descansar um pouco.
花儿|山上有很多漂亮的花儿。|Na montanha há muitas flores bonitas.
城|这个城很大。|Esta cidade é grande.
城里|城里人很多。|Na cidade há muita gente.
城外|我们去城外爬山。|Vamos fazer trilha fora da cidade.
山山水水|我喜欢这里的山山水水。|Gosto da paisagem daqui.
西山|我们星期天去西山。|Vamos a Xishan no domingo.
造句|请用这个词造句。|Forme uma frase com esta palavra.
同屋|我的同屋是韩国人。|Meu colega de quarto é coreano.
汽车|这是谁的汽车？|De quem é este carro?
公司|爸爸在公司工作。|O pai trabalha na empresa.
从|我从八点到十点学习汉语。|Estudo chinês das oito às dez.
到|从星期一到星期五我都很忙。|De segunda a sexta estou ocupado.
上班|妈妈九点上班。|A mãe entra no trabalho às nove.
周末|周末你做什么？|O que você faz no fim de semana?
平时|你平时几点起床？|A que horas você normalmente se levanta?
学校|我们学校有三个食堂。|Nossa escola tem três refeitórios.
的时候|吃饭的时候他看手机。|Quando come, ele olha o celular.
做饭|你们家谁做饭？|Quem cozinha na sua casa?
聊天儿|我跟朋友聊天儿。|Bato papo com meus amigos.
号码|你的手机号码是多少？|Qual é o número do seu celular?
不用|今天是星期天，我不用上课。|Hoje é domingo, não preciso ter aula.
下班|爸爸六点下班。|O pai sai do trabalho às seis.
上海|我想从北京去上海。|Quero ir de Pequim a Xangai.
米|从这儿到食堂有五百米。|Daqui ao refeitório são quinhentos metros.
姐姐|我姐姐在超市买苹果。|Minha irmã mais velha compra maçãs no supermercado.
咖啡馆|我们在咖啡馆聊天儿。|Batemos papo na cafeteria.
中国菜|我的同屋做中国菜。|Meu colega de quarto faz comida chinesa.
聊|我们聊一下吧。|Vamos conversar um pouco.
听|请听老师说。|Escute o que o professor diz.
音乐|我喜欢中国音乐。|Gosto de música chinesa.
听音乐|学习的时候我听音乐。|Quando estudo, ouço música.
电话|你家有电话吗？|Tem telefone na sua casa?
打电话|我给妈妈打电话。|Telefono para a minha mãe.
电话号码|我知道他的电话号码。|Eu sei o número de telefone dele.
房间|我的房间很小。|Meu quarto é pequeno.
护照|你的护照在哪儿？|Onde está o seu passaporte?
住|我住在学生宿舍。|Eu moro no dormitório dos estudantes.
别|上课的时候别看手机。|Não olhe o celular durante a aula.
别客气|你是我的朋友，别客气！|Você é meu amigo, não faça cerimônia!
不用谢|不用谢，再见！|De nada, tchau!
不用客气|不用客气，大家都是同学。|Não há de quê, somos todos colegas.
成|请把词语整理成句子。|Organize as palavras em frases.
怎么|这个词怎么读？|Como se lê esta palavra?
这种|这种水果很好吃。|Este tipo de fruta é gostoso.
那种|我要那种面包。|Quero aquele tipo de pão.
还有|我有一个哥哥，还有一个妹妹。|Tenho um irmão mais velho e também uma irmã mais nova.
有时间|明天你有时间吗？|Você tem tempo amanhã?
`;

const mapa = new Map();
for (const linha of TEXTO.split('\n')) {
  const [hanzi, zh, pt] = linha.trim().split('|');
  if (hanzi && zh && pt) mapa.set(hanzi, { zh, pt });
}

/** 汉字 → { zh, pt } */
export const FRASES = mapa;
