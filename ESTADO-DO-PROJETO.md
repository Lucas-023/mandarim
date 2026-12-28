# Estado do projeto — Mandarin Quest

> **Para quem chega agora (humano ou LLM):** este arquivo substitui a conversa que construiu o
> projeto. Ele registra **o que existe**, **por que foi feito assim** e **o que falta**.
> Leia este arquivo antes de mexer em qualquer coisa. `CLAUDE.md` é a especificação original
> (o "contrato"); `README.md` é o manual de uso; este arquivo é o histórico de decisões.
>
> Última atualização: 2026-12-28. Testes: **396 passando** (`npm test`).

> **ATÉ 2027-01-11 O APP É OUTRO:** `index.html` carrega `src/prova.js`, uma tela só de ler e escrever
> o vocabulário do curso (§3.35). O app completo está na branch **`app-completo`** (commit `83216d0`).
> O resto deste documento descreve o app completo, cujo código continua em `main`, só que sem ser aberto.

---

## 1. O que é, em uma página

App pessoal de estudo de mandarim para um brasileiro que mora na China, joga futebol com colegas
chineses e está fazendo um intensivo. Resolve três perguntas por dia: o que já aprendi, onde tenho
dificuldade, o que estudar agora.

**Sem dependências de runtime.** HTML + CSS + JavaScript (ES modules) puros. Node só para o servidor
local, o gerador de linha de comando e os testes (`node --test`). Nenhum `npm install` é necessário
para rodar o app — isso foi decisão de projeto, não acidente (ver §3.1).

```
Tamanho atual:  núcleo 9.374 linhas · interface 4.106 · servidor/scripts 1.363 · testes 5.545
Conteúdo:       620 entradas no léxico base (122 à mão + 498 do curso) · 592 palavras das lições 1–11 do curso
                no Baralho (1–5: 84 · 6: 142 · 7: 128 · 8: 64 · 9: 74 · 10: 62 · 11: 38; sabidas até a lição 7 (§3.27),
                exceto as que chegaram depois: partes 2–3 da lição 7 e as lições 8–11 entraram como novas) ·
                26 questões de nivelamento · 50 pontos de gramática
```

### Como rodar

```bash
npm start                      # servidor local (recomendado no PC): http://127.0.0.1:8000
HOST=0.0.0.0 npm start         # + acessível pelo celular na mesma Wi-Fi (exige chave)
npm test                       # 396 testes, ~4s, sem rede
npm run csv                    # grava vocabulario-curso.csv com as palavras das lições
npm run anki                   # grava anki/ler.txt e anki/escrever.txt para importar no Anki
npm run generate               # gera o pacote do dia (backend claude-code)
npm run generate:dry           # mostra o prompt exato, sem chamar modelo nenhum
npm run generate:mock          # pacote falso, para testar interface
npm run publicar               # monta publicar/ para o GitHub Pages
npm run seed:demo              # preenche data/state.json com dados FICTÍCIOS
npm run vocab                  # só os flashcards do Baralho, modo foco (sobe o servidor se preciso)
npm run vocab:atalho           # põe "Mandarim — Baralho" no menu de aplicativos (já instalado)
npm run timer:install          # timer do systemd: gera o pacote às 5h
npm run caixa                  # atende os pedidos do celular (caixa postal no GitHub)
npm run caixa:timer            # timer do systemd: confere a caixa a cada 30 min
```

### Repositório e publicação

O projeto tem **repositório git próprio**, na própria pasta (`git init` feito em 2026-10-14, commit
inicial `19b4884`, 84 arquivos), publicado em **`git@github.com:Lucas-023/mandarim.git`** (remote
`origin`, branch `main`, push feito em 2026-10-14 no commit `635c2ca`). Autenticação por **SSH**
(`~/.ssh/id_ed25519`, já registrada no GitHub); o `gh` CLI não está instalado. Para publicar mudanças
basta `git push`.

**Publicado em <https://lucas-023.github.io/mandarim/>** (2026-10-14). Repositório tornado público e
Pages configurado com **Source: GitHub Actions**. O workflow `.github/workflows/pages.yml` roda os
testes, monta `publicar/` e publica a cada push em `main`. Público expõe o **código**, nunca os dados
(ficam no aparelho; `data/` está no `.gitignore` e há teste que falha se vazar para a publicação;
conferido no ar: `data/state.json` dá 404).

**Se o celular não atualizar depois de um push**, a publicação pode ter falhado com "No artifacts named github-pages" (aconteceu em
2026-11-25 e 2026-12-28, passageiro). O workflow tenta uma segunda vez; se falhar de novo, rodar outra vez na aba Actions.

**Caixa postal instalada neste PC (2026-10-14):** repositório privado
`git@github.com:Lucas-023/mandarim-dados.git` clonado em `data/caixa/`; timer de usuário
`mandarin-quest-caixa.timer` (a cada 30 min) ativo; `loginctl enable-linger` ligado, então roda sem
login. Conferido: o serviço roda pelo systemd, puxa por SSH e acha o `claude` no PATH da unidade.
Log: `journalctl --user -u mandarin-quest-caixa.service -n 50`.

### Três modos de armazenamento (decididos em tempo de execução)

| Modo | Quando | Onde ficam os dados | Geração do pacote |
|---|---|---|---|
| `server` | aberto pelo PC com `npm start` | `data/state.json` | `claude -p` ou API, agendada às 5h |
| `device` | celular / app publicado | IndexedDB do aparelho | caixa postal (plano do Claude no PC) ou Claude API com a chave do aparelho |
| `local` | navegador sem IndexedDB | localStorage | não |
| `memory` | armazenamento bloqueado | nada é salvo (avisa em vermelho) | não |

---

## 2. Mapa dos arquivos

```
CLAUDE.md               especificação original (não alterar a especificação; só o bloco de estado no topo)
ESTADO-DO-PROJETO.md    este arquivo
README.md               manual de uso
index.html              página única
styles.css              estilo (tema claro/escuro, celular)
manifest.webmanifest    instalação na tela inicial do celular
icone.svg               ícone
server.mjs              servidor local: estado, pacotes, mídia, geração, acesso pelo celular
src/prova.js            ENTRADA ATUAL (até 2027-01-11): tela única de ler e escrever (§3.35)
src/app.js              bootstrap do app completo, roteador por hash, escolha do armazenamento, teclado global

src/core/               LÓGICA PURA — sem DOM. É o que os testes exercitam.
  storage.js            estado único em JSON, migração, backends (memória/localStorage)
  idbStore.js           IndexedDB: estado e mídia no aparelho, cota, armazenamento permanente
  serverStore.js        persistência via /api, detecção de dados órfãos
  mediaStore.js         áudios: arquivo no servidor OU IndexedDB
  merge.js              mesclagem de dois aparelhos sem perder histórico
  fsrs.js               FSRS-6: estabilidade, dificuldade, retenção, curto prazo, fuzz (o algoritmo do Anki atual)
  content/pecasPalavras.js  sentido de cada caractere dentro das palavras e a lógica de cada uma
  baralho.js            o "Anki" interno: cartões por rascunho aprovado, fila do dia, responder, desfazer, +novos hoje
  prova.js              ler e escrever até 11/01: listas, agenda com data final, ditado, calendário
  provaFrases.js        frases para ler e lacuna entre parecidos (divide a frase, libera, agenda)
  provaIntensivo.js     palavras separadas para um ditado: fila até 2 acertos seguidos, busca
  provaNuvem.js         mesmo progresso em todos os aparelhos pelo repositório privado (três vias)
  compactar.js          texto ↔ gzip em base64
  provaLevar.js         juntar o progresso de dois aparelhos por arquivo
  provaDados.js         progresso dessa tela: data/prova.json + cópia no navegador
  recomecar.js          recomeço da conta (zera tudo, curso inteiro como novo) e cópia para desfazer
  curso.js              palavras das lições do curso → baralho (já sabidas) e migração da antiga aba Vocabulário
  treino.js             treino livre do baralho: repetição fora do agendamento (não mexe no FSRS)
  hanzi.js              aba Hanzi: escolher entre parecidos e montar pelas peças (sem proficiência)
  lexchi.js             teste "Existe?" no formato LexCHI, com as palavras do aluno (sem proficiência)
  fala.js               prática de fala: fila de frases, autoavaliação, conversa simulada (sem proficiência)
  caixaPostal.js        celular ↔ computador por repositório privado do GitHub (pedidos, pacotes, erros)
  progresso.js          progresso entre aparelhos (opcional) pelo mesmo repositório privado: baixa, mescla, envia
  session.js            sessão de exercício persistida (sobrevive a fechar o app)
  xp.js                 XP idempotente, meta diária, sequência, marcos
  skills.js             estimativa por habilidade a partir de evidências
  schedule.js           repetição espaçada (SM-2 simplificado), leeches, fila
  placement.js          motor do nivelamento, correção, relatório
  assessment.js         reavaliação periódica com itens novos
  plan.js               resultado do nivelamento → plano inicial
  exercises.js          geração/correção de exercícios (vocab, leitura, produção, revisão, escuta, ditado)
  flashcards.js         segmentação, pinyin, glosa, duplicatas, rascunhos
  packs.js              ingestão do pacote diário no app
  packValidation.js     schema do pacote gerado (roda no gerador E no app)
  packPipeline.js       orquestração da geração (compartilhada PC/celular)
  briefing.js           o que é enviado ao modelo (e fica auditável); completa pedidos atrasados do celular
  prompts/pack.js       prompt de sistema versionado (pack-v7: sem futebol; temas dosados pela ordem dos objetivos)
  llmBrowser.js         Claude API direto do navegador, streaming
  secrets.js            chave da API, por aparelho, FORA do estado
  ankiExport.js         TSV/CSV + histórico de exportações
  ankiConnect.js        add-on do Anki: notas, mídia, histórico de revisões
  activities.js         sessões e conversas reais
  achievements.js       conquistas comprováveis
  recommendations.js    recomendações explicáveis
  demoData.js           dados fictícios de demonstração
  content/lexicon.js    122 entradas à mão + as palavras do curso (vocabLicoes) + registro em tempo de execução
  content/questions.js  26 itens do nivelamento
  content/grammar.js    50 estruturas em ordem de progressão
  content/palavrasReais.js  GERADO (scripts/gerar-palavras-reais.mjs): 33 mil palavras de 2 caracteres do CC-CEDICT, CC BY-SA 4.0; carregado sob demanda
  content/componentes.js  GERADO (scripts/gerar-componentes.mjs): IDS + radical de 4074 caracteres, LGPL-3
  content/frasesCurso.js  uma frase de exemplo por palavra do curso (446), só com palavras das lições
  content/tracos.js     GERADO (scripts/gerar-tracos.mjs): ordem dos traços de 276 caracteres, Arphic Public License
  content/vocabLicoes.js  592 palavras das lições 1–11 do curso (1–5 de vocab.png; 6–11 dos slides), com pinyin e tradução

src/ui/                 telas (dom.js, dashboard = "Hoje", mais, onboarding = entrada, placement, study, cards, pack,
                        activities, history, settings, audio, recorder, geracao, caixa, baralho, falar, hanzi, lexchi)
tools/generate.js       gerador por linha de comando
tools/caixaPostal.js    atende a caixa postal: pedido do celular → claude -p → pacote no repositório
tools/backends/         claude-code (padrão, testado), api (SDK oficial, NÃO testado), mock
scripts/                timer systemd, semear demonstração, montar publicação, gerar componentes e palavras reais
.github/workflows/      publicação automática no GitHub Pages
tests/                  29 arquivos, 396 testes; tests/helpers/dom-shim.js é um DOM mínimo próprio
data/                   SEUS DADOS (fora do git): state.json, packs/, media/, outbox/, backups/
```

---

## 3. Decisões e por quê

A ordem aqui é de importância, não cronológica. Cada item diz **o que foi decidido**, **por quê** e
**o que quebraria se alguém mudar sem pensar**.

### 3.1 Zero dependências, sem build

O ambiente onde o projeto foi escrito **não tinha acesso ao registro npm**. Em vez de ficar
bloqueado, o projeto virou ES modules puros, que rodam no navegador e no `node --test` sem
transpilação. Efeito colateral bom: o app abre em qualquer máquina, e a pasta publicada tem ~365 KB
(50 arquivos); em 2026-11-07, 506 KB em 60 arquivos. O número exato sai de `npm run publicar`.
**Se mudar:** qualquer dependência quebra o modo celular (o service worker lista arquivos locais) e
obriga build no workflow do GitHub Pages.

### 3.2 XP nunca é proficiência

`xp.js` mede atividade; `skills.js` mede desempenho. Estudar 50 cartões não move habilidade nenhuma.
Há teste explícito para isso (`skills.test.js`: 50 eventos de XP → todas as habilidades seguem
`null`). Exigência da especificação §7.3 e a regra mais fácil de violar por acidente.

### 3.3 Nada é estimado sem evidência

Habilidade sem dado aparece como `nao_avaliada`; com poucos dados, `dados_insuficientes`. O nível
geral só menciona HSK aproximado com 3+ itens respondidos na faixa. Toda pontuação carrega a fórmula
em texto ("precisão ponderada 80% em 7 itens, dificuldade média 1,8, fator 0,76 → 61/100").

### 3.4 Apoio usado reduz o peso do acerto

Revelar o pinyin antes de responder é registrado (`supportUsed`) e multiplica o acerto por 0,7.
Sem isso, o número sobe sem a pessoa melhorar.

### 3.5 O validador do pacote roda duas vezes

`packValidation.js` é chamado no gerador **e** de novo no app, porque `data/packs/*.json` pode ser
editado à mão. Ele **rejeita o pacote inteiro** se o modelo mandar campo de proficiência
(`skills`, `score`, `xp`…), exercício de produção oral, pinyin/tradução vazios, alternativas
repetidas, resposta fora da faixa, ou escuta sem o texto a ser falado.
**Por quê:** conteúdo gerado por LLM é dado não confiável; a fronteira é o schema.

### 3.6 Loop de correção em vez de confiar na primeira resposta

Quando a validação falha, o gerador devolve os erros ao modelo e pede correção (`--retries`, padrão
1). Isso já aconteceu de verdade na primeira geração real (a regra do `any` com mais de 12 itens).
Custo: uma chamada extra. Depois disso relaxei a regra que causou a retentativa.

### 3.7 O pacote tem duas metades obrigatórias

Pedido explícito do usuário: **entrada nova todo dia, sobretudo gramática, sem nunca perder de vista
o que já viu.** O prompt tem orçamento: 10–14 palavras novas + 1 estrutura nova da fila + até 8
palavras devidas reapresentadas **em frases diferentes** + estruturas antigas devidas reaparecendo no
diálogo e em 2+ exercícios. Medido no pacote real: 12 novas + 8 de revisão (8/8 vindas do
agendador), 12/12 exercícios com `targets`.

### 3.8 Currículo gramatical é uma fila, não sorteio

`content/grammar.js` tem 50 estruturas em ordem de dificuldade. O briefing informa as já
apresentadas e a próxima; o modelo ensina **essa**. Se a próxima for trivial para o nível, o prompt
manda resolvê-la em duas linhas e ensinar a seguinte — e o modelo fez exatamente isso no teste real
(passou por `是` e explicou `的`). Há tela para marcar "já domino" e pular a fila.

### 3.9 Agendador próprio em vez de depender do Anki

SM-2 simplificado em `schedule.js`: passos fixos de 1 e 3 dias, depois `intervalo × facilidade`;
erro volta a 1 dia e reduz a facilidade; 4 recaídas marcam o item como problemático (e o pacote muda
o ângulo em vez de repetir o cartão). **Por quê:** o Anki não devolve o estado item-por-item ao
navegador, e sem isso o briefing não sabe o que está esquecido — só o que foi errado ontem.
O agendador decide **quando** um item volta; não é proficiência.

### 3.10 Exercícios declaram o que treinam (`targets`)

Cada item diz quais palavras/estruturas exercita. É assim que o agendador sabe o que foi revisado.
Refs genéricas (nome de tema) são descartadas de propósito. Sem `targets` correto, a repetição
espaçada para de funcionar silenciosamente.

### 3.11 Sessão de exercício persistida

Era o ponto mais frágil: o exercício vivia na memória da aba. Agora cada resposta vai para o estado
e para o disco/IndexedDB. Retoma no mesmo item. **Sessão aberta não gera desempenho** — a correção
só acontece na conclusão, então abandonar pela metade registra zero.

### 3.12 Backend de geração: `claude-code` como padrão

A máquina tinha o Claude Code instalado e autenticado, e **nenhuma** chave de API. `claude -p` virou
o padrão: zero configuração, custo pela assinatura existente. O backend `api` (SDK oficial) está
escrito segundo a documentação, mas **nunca foi executado** — sem npm nem credencial no ambiente.
Está marcado como não testado no código, no README e aqui. O backend do navegador
(`llmBrowser.js`) é independente e usa `fetch` direto, com testes de cabeçalho/streaming/erro.

### 3.13 Chave da API fica fora do estado

`secrets.js` guarda a chave em `localStorage` sob outra chave, **não** no estado do app: assim ela
não entra no JSON exportado nem é sincronizada entre aparelhos. Decisão do usuário (ele escolheu
chave no celular para ter autonomia); os riscos estão escritos na própria tela.

### 3.14 Celular autônomo via GitHub Pages

Service worker exige HTTPS ou localhost — por HTTP na rede local o navegador recusa o registro.
Então "usar no celular sem o PC" obriga hospedagem. O app é 100% estático, então Pages resolve. A
pasta publicada contém **apenas o app**: há teste que falha se `data/`, `server.mjs`, `tools/` ou
`tests/` vazarem.

### 3.15 Mesclagem em vez de "importar"

Com dois aparelhos, importar apagaria o histórico do outro. Como quase tudo aqui só cresce, a união
é a operação correta: eventos por `key`, registros por `id`, pacotes por data, léxico por palavra,
agendamento item a item (fica o revisado mais recentemente), escalares pelo `updatedAt`.

### 3.16 Áudio: TTS é útil, mas é declarado como TTS

A escuta usa a voz do navegador e **gera evidência real** de 听力 — mas o cálculo da habilidade
anexa o aviso: "3 de 3 evidências vêm de voz sintetizada, não de fala natural". Gravar colegas
(`MediaRecorder`) existe justamente porque TTS não substitui gente real. Pronúncia **não** recebe
nota: não há avaliação automática confiável aqui.

### 3.17 Chave obrigatória no acesso pela rede local

Fora do loopback (`HOST=0.0.0.0`), toda requisição — inclusive a página — exige chave, gerada em
`data/lan-token.txt` (permissão 600) e guardada em cookie. Numa Wi-Fi compartilhada, sem isso
qualquer um leria e alteraria o progresso.

### 3.18 Falha nunca é reportada como sucesso

Envio ao AnkiConnect que falhou é registrado como erro, com o estágio; o cartão continua "aprovado",
não "exportado". Mídia que não subiu impede a nota de prometer áudio. Histórico de revisões do Anki
aparece como "indisponível" se o add-on não expõe a ação.

### 3.19 Caixa postal no GitHub em vez de Wi-Fi ou chave no celular

O usuário quis gerar pelo **plano do Claude** (sem pagar API) e usa **iPhone**. A assinatura só roda
no `claude -p` do computador, então o pacote precisa viajar PC → celular. Pela Wi-Fi não dá: o app
publicado é HTTPS e o servidor de casa é HTTP, e o Safari bloqueia conteúdo misto sem exceção (o
Chrome Android tem permissão de "rede local", o iOS não). Um repositório **privado** do GitHub fala
HTTPS com CORS, funciona fora de casa e o PC já tem SSH configurado.
- **Vai o briefing, não o estado:** é o mesmo resumo que iria ao modelo; histórico, cartões e
  gravações não saem do aparelho. Repositório público é recusado no `testarCaixa`.
- **Token fora do estado** (`localStorage`, chave própria), como a chave da API (§3.13).
- **Horário absoluto no pedido (`naoAntesDe`)**: o PC está em America/Sao_Paulo e o celular na China.
  O PC não decide o "hoje"; atende o pedido quando o horário chega (amanhã = 4h no fuso do celular)
  e ignora pedido vencido há 36h. Por isso o timer é `*:00/30`, não "às 5h".
- **Envio quando os dados mudam, não só ao abrir:** todo `commit` fora de exercício em andamento
  agenda o envio (15 s); sair da tela (`visibilitychange`/`pagehide`) manda na hora, com `keepalive`
  no PUT. Sem isso, quem estuda à noite e fecha o app recebe um pacote que não viu a última sessão.
  O digest do briefing evita escrita repetida.
- **Pacote revalidado no celular** (§3.5), e falha do PC vira `erros/DATA.json`, mostrado no
  celular; após 3 falhas no dia o PC para.
**Se mudar:** trocar o briefing pelo estado inteiro vaza dados privados para o GitHub; usar o fuso
do PC gera o pacote no dia errado.

### 3.20 Baralho próprio (FSRS) em vez de depender do Anki no iPhone

O usuário usa iPhone, onde o Anki é pago (AnkiMobile) e não aceita AnkiConnect, e pediu "um pequeno
Anki dentro do app". Decisões:
- **FSRS-6 com os pesos padrão** (era FSRS-4.5 até 2026-11-07; o usuário pediu "igual ao Anki").
  Fórmulas e pesos conferidos contra `py-fsrs` (`fsrs/scheduler.py`), e os vetores de
  `tests/test_basic.py` de lá estão copiados em `baralho.test.js`: se falharem, deixou de ser igual.
  Otimizar os pesos exige centenas de revisões que ainda não existem.
- **Conteúdo = rascunho aprovado** (`cardDrafts` approved/exported); o cartão guarda só o
  agendamento (`state.deck.cartoes`, id `rascunho:modelo`). Editar o rascunho muda o cartão sem cópia.
  Rejeitar apaga os cartões; desligar um tipo de cartão só esconde (o histórico volta).
- **Toda resposta mexe na memória**: no mesmo dia, pela fórmula de curto prazo do FSRS-6 (w17–w19).
  Passos em minutos como no Anki; "Difícil" no 1º passo = média dos dois primeiros, depois repete o
  passo atual. Irmãos (reconhecer/produzir da mesma palavra) nunca no mesmo dia.
- **Fuzz como o do Anki** (mesmas faixas: 15%/10%/5%, a partir de 2,5 dias), mantendo
  Difícil < Bom < Fácil. O sorteio vem do id do cartão + nº de revisões, então a previsão no botão
  bate com o que acontece. `cfg.fuzz = false` desliga (só os testes usam). Intervalo máximo 36500 dias.
- **Autoavaliação não é proficiência:** responder dá XP (`review_session`, uma vez por dia, a partir
  de 10 respostas) e nunca cria `skillEvidence`. Teste cobre.
- **Ponte com o pacote diário:** se a palavra já está em `schedule.js`, a resposta conta lá, uma vez
  por dia (os dois irmãos não aceleram o item duas vezes). Palavra que o pacote nunca viu não é criada.
- **Desfazer** guarda o retrato anterior nas últimas 50 respostas; a mesclagem descarta esses retratos.
**Se mudar:** dar evidência de habilidade por revisão viola §3.2; copiar o conteúdo para o cartão
cria duas fontes que divergem ao editar.

### 3.21 O briefing manda o que o aluno JÁ VIU, não o dicionário

Até o pack-v3, `knownWords` era o léxico base inteiro (154 palavras) mais os cartões aprovados, e o
prompt proibia ensinar como novo o que estivesse ali. Resultado medido nos pacotes de 14 e 15/10:
o vocabulário de futebol escrito à mão (传球, 守门员, 换人, 越位…) nunca era ensinado, e mesmo assim
aparecia nas frases ("我是后卫") como se fosse sabido. Agora:
- `seenWords` = itens do agendador + cartões aprovados + vocabulário acertado no nivelamento;
- `candidateWords` = léxico base ainda não visto, em **rodízio** entre os objetivos do perfil (sem
  rodízio o primeiro objetivo ocupava as 30 vagas e o futebol sumia) e por nível dentro de cada um;
- o prompt manda usar nas frases só palavras vistas, do próprio pacote ou de nível 1 básico.
**Se mudar:** voltar a mandar o léxico como "conhecido" reabre o buraco do futebol.

### 3.22 O computador completa o pedido com os pacotes que ele já gerou

O celular pede hoje e amanhã de uma vez, antes de qualquer pacote existir; o de amanhã não sabia o que
o de hoje ensinou, e 是 foi ensinado em 14/10 e de novo em 15/10. Duas mudanças em
`tools/caixaPostal.js`: pedidos são atendidos do **mais antigo para o mais novo**, e cada briefing passa
por `incorporarPacotesAnteriores` (vocabulário vai para `alreadyTaught`, a gramática entra em `seen` e
a fila anda) com os pacotes da caixa da última semana. É idempotente. `atualizarBriefingAntigo`
converte pedidos que ainda chegam no formato pack-v3 (o iPhone só pega a versão nova na 2ª abertura).
**Se mudar:** atender do mais novo primeiro faz o pacote de amanhã ser gerado sem saber do de hoje.

### 3.23 Fala com autoavaliação, nunca com nota

Objetivo nº 1 do usuário é conversar, e nada no app fazia a boca trabalhar. A tela **Falar**
(`src/ui/falar.js`, lógica em `src/core/fala.js`) tem três modos: repetir em voz alta (shadowing),
dizer a partir do português (recuperação ativa falada) e conversa simulada. Decisões:
- **Nota é autoavaliação** (travei / quase / saiu bem). Ordena a fila (travou volta primeiro; saiu bem
  descansa 3 dias), vai para o briefing como `speakingStuck` e dá XP (`speaking_practice` com 8+
  frases no dia; `roleplay` por conversa concluída, ambos 1×/dia). **Nunca** cria `skillEvidence`:
  口语 segue "não avaliada". Teste cobre.
- **Gravação não é guardada** (`gravadorDeComparacao`): voz própria 30×/dia lotaria o aparelho. O
  microfone é solto a cada redesenho (`soltarMicrofone`), senão a gravação esquecida segura o mic
  e, no iPhone, o som sai baixo pelo alto-falante de chamada.
- **Revelar mexe só no DOM**: redesenhar jogaria fora a gravação recém-feita. Só a nota faz `commit`.
- **Conversa simulada vem do pacote** (`roleplay`, pack-v4: tarefa aberta em português + 1–3
  respostas aceitáveis) e, em pacote antigo, é montada do diálogo (você é quem fala em 2º lugar).
  Não há modelo respondendo ao vivo: o usuário escolheu não pagar API, e a caixa postal leva 30 min.
**Se mudar:** dar evidência de habilidade pela autoavaliação viola §3.2; guardar as gravações exige
cota e limpeza que não existem.

### 3.24 Aba Vocabulário: baralho próprio, isolado de propósito (SUPERADO em 2026-11-09, ver §3.25)

O usuário trouxe a lista de vocabulário do curso (`vocab.png`, lições 1–5) e pediu "uma aba apenas de
flash card" com exatamente essas palavras, e disse que a ligação com o resto do app vem depois.
- **Separado do Baralho** (`state.vocabulario`, não `state.deck`): o Baralho é alimentado por
  rascunhos aprovados. Colocar a lista ali misturaria as palavras do curso com as do pacote diário, e
  o usuário pediu uma aba só com elas. O agendamento é o mesmo: `vocabulario.js` reaproveita
  `agendar`/`previsoes` de `baralho.js`, sem cópia do FSRS.
- **Conteúdo fixo no código** (`content/vocabLicoes.js`), com o cartão guardando só o agendamento
  (id `汉字:modelo`). Corrigir uma tradução no arquivo muda o cartão sem perder o progresso.
- **Sem XP, sem `schedule.js`, sem `skillEvidence`**, com teste cobrindo. A ligação foi adiada pelo
  usuário. Quando vier, o caminho natural é a ponte que o Baralho já tem com `schedule.js` (§3.20) e
  mandar essas palavras como `seenWords` no briefing (§3.21).
- O 你 aparece duas vezes na lição 1 da lista original. Ficou um só, porque dois cartões iguais não
  fazem sentido. Talvez o segundo devesse ser 好 (o título é 你好): falta confirmar com o usuário.
- **Modo foco** (`#/vocab?foco=1`): esconde menu e rodapé; `go()` mantém o `foco` enquanto se navega
  dentro da aba. Vocabulário é exceção ao onboarding obrigatório (como Configurações), porque é
  isolado e o usuário quer abri-lo sozinho. `scripts/abrir-vocabulario.sh` sobe o servidor com
  `setsid nohup` (log em `data/servidor.log`) e o deixa ligado.
- **Intensivo:** "+10 novos hoje" grava `config.extras = {dia, n}`, que vale só naquele dia (amanhã
  o limite volta ao padrão sem configuração a desfazer). O **treino livre** não toca em `cartoes`
  nem em `registro`: dezenas de repetições no mesmo dia, com a palavra fresca, mexeriam na
  estabilidade do FSRS (cada "Errei" conta) sem dizer nada sobre a memória de longo prazo. O treino
  em andamento fica em `state.vocabulario.treino` e sobrevive a recarregar (antes vivia em
  `ui.treino` e se perdia; o usuário pediu). Só o "virado" da carta fica na tela. A mesclagem não
  leva o treino: é coisa do aparelho.
- **Irmãos no mesmo dia** (`config.irmaosNoMesmoDia`, padrão falso, como o Baralho): ligado, o
  "produzir" pode sair no mesmo dia que o "reconhecer". O fim do dia mostra quantos estão esperando
  (`irmaosEsperando`, contando só os que caberiam no limite de novos) e oferece "Liberar hoje".
**Se mudar:** fazer o treino livre gravar no agendamento infla `reps` e bagunça os intervalos;
juntar com `state.deck` faz as palavras do curso dependerem de `cardDrafts`. Dar XP
aqui sem pensar duplica o XP diário de revisão com o Baralho.

### 3.25 Um baralho só: curso como já sabido, pacote direto como novo

O usuário pediu (2026-11-09) para centralizar tudo no Baralho: as tarefas do pacote devem pôr
palavras no baralho sozinhas, as 77 do curso podem ser tomadas como sabidas e ficar lá "para não
esquecer", e o que ele sabe tem de ir para o gerador montar frases com isso + palavras novas. Também
disse que futebol "não precisa ser central": o foco é o chinês do cotidiano. Decisões:
- **Curso vira rascunho aprovado com id fixo `curso:<汉字>`** (`src/core/curso.js`). Fixo porque
  os dois aparelhos migram cada um por si; ids iguais fazem a mesclagem juntar. Palavra que já tinha
  rascunho (de pacote ou à mão) é aproveitada, não duplicada. Rejeitada continua rejeitada, e
  `deck.cursoIncluido` (unido na mesclagem) impede que palavra excluída volte.
- **Progresso da aba antiga vai junto**: cartão `汉字:modelo` com estudo vira `curso:汉字:modelo`
  com o mesmo S/D/due; o registro de respostas também (sem o retrato de desfazer). Depois
  `state.vocabulario` fica vazio. Se uma mesclagem trouxer de volta cartões de um aparelho antigo,
  `precisaIncorporarCurso` dispara de novo e vence a revisão mais recente.
- **Nunca estudado = já sabido** (escolha do usuário entre "sabido" e "novo"): estado `revisao`,
  memória inicial de um "Bom" (`memoriaInicial(3)`), `conhecidoDeclarado: true`, `reps: 0`, e
  NENHUMA entrada no registro (declarar não é responder). Espalhado em 7 dias por direção
  (reconhecer nos dias 1–7, produzir nos 8–14; se não sobrou reconhecer, produzir começa amanhã),
  para não chegarem 154 cartões no mesmo dia. Palavra que entrar depois (lição 6+) nasce **nova**.
  Nos dados do PC: 87 cartões com progresso migrados, 113 respostas, 67 "produzir" como sabidos.
- **Pacote direto no baralho** (`deck.config.pacoteDireto`, padrão verdadeiro): palavras E frases
  prontas entram aprovadas, como cartões novos ("tudo como desconhecido", nas palavras dele). A
  especificação (§8.6 do CLAUDE.md) exige revisão antes de adicionar em massa "a menos que o
  usuário ative explicitamente": ele ativou, e a opção desliga nas Opções do baralho. Na primeira
  incorporação, rascunhos pendentes vindos de pacote também entram (texto colado continua pendente).
- **Briefing**: as 77 vão sempre em `seenWords` (no fim da lista, para o corte de 400 não levá-las),
  então não são sugeridas como novas e o prompt manda montar as frases com elas.
- **Prompt pack-v5**: cotidiano é o tema principal; futebol no máximo ~1 em 4 itens, com dias sem
  futebol; `fieldPhrases` deixou de ser "frases de campo" e virou "frases prontas do dia a dia"
  (o nome do campo no JSON ficou, para não quebrar pacotes antigos). Na ingestão, frase pronta não
  ganha mais a etiqueta `futebol` à força. Na interface, "Frases prontas".
- **Treino livre e intensivo saíram do Vocabulário para o Baralho** (`src/core/treino.js`, +10 novos
  hoje, irmãos no mesmo dia): mesmas regras (§3.24), agora com filtros "o que vi hoje" e por origem.
  O treino continua sem tocar no FSRS nem dar XP.
- **Aba Vocabulário removida**; `#/vocab` virou apelido de `#/deck` (o atalho do Linux e links
  salvos continuam abrindo, no modo foco). O Baralho abre sem onboarding, como o Vocabulário abria.
**Correção em 2026-11-10 (pack-v6):** o usuário achou o futebol forte demais e não encontrou onde
ordenar os objetivos. A ordem existia, mas quase não pesava: `candidateWords` dividia as vagas em
partes iguais por tema (futebol em 3º ainda levava 10 de 30) e o limite "≤ 1/4" do prompt era fixo.
Agora (a) o rodízio é **ponderado pela prioridade** (com 3 temas, 3/2/1 por rodada: futebol em
último fica com 5 de 30; em 1º, com 15); (b) o briefing manda `goals` **ordenado por prioridade** e o
prompt dosa os temas por essa ordem, com futebol fora do 1º lugar limitado a 2 palavras, 1 frase e
1 exercício por pacote; (c) o **exemplo de JSON do prompt deixou de ser todo de futebol** (传球,
比赛, zagueiro), porque o modelo copia o tema do exemplo; (d) o cartão de prioridades subiu para o
topo do onboarding, com texto dizendo o que a ordem faz.
**Se mudar:** voltar ao rodízio igual devolve um terço das sugestões ao último tema; exemplo do
prompt com um tema só puxa todos os pacotes para ele.

**Se mudar:** gerar o id do curso com `uid()` duplica as 77 palavras na primeira mesclagem; criar
entradas no registro para os "sabidos" inventa respostas e infla a retenção; tirar o curso do fim
de `seenWords` faz o corte apagá-lo quando o histórico crescer.

### 3.26 Lições 6–7 dos slides: tudo entra, mas com ordem e sem fingir que ele sabe

O usuário trouxe os slides das aulas (`slides_novos/`, 6 .pptx: lição 6 em três partes, revisão
para a prova, lição 7) e pediu "TODAS as palavras que aparecerem em chinês", no baralho "básico e
no que evolui", sem saber a diferença. Leitura adotada: **léxico base** (segmentação, pinyin,
exercícios) **e Baralho** (FSRS). Decisões:
- **Fonte única é `content/vocabLicoes.js`**; o léxico base passou a incluir essas palavras
  (`DO_CURSO` em `lexicon.js`), com a entrada escrita à mão vencendo quando existe nas duas.
  Nível: lições 1–5 = 1, 6+ = 2, extras = 3.
- **`extra: true`** marca o que apareceu nos slides mas não é 生词 da lição (frutas, legumes do
  cartaz, lugares das notas de dinheiro, pagamento, palavras da sala de aula, pares de pronúncia).
  Extra vira cartão, mas **não vai em `seenWords`** (ele não aprendeu aquilo em aula) e
  `PALAVRAS` o põe **no fim** da fila de novos, e **fica fora dos exercícios sorteados**
  (`ehVocabulario`: escuta e ditado contam como evidência; sortear 蒿子秆 mediria azar).
  `pronuncia: true` marca os 42 pares mínimos (牺牲/师生, 白痴/白漆), para achar e suspender.
- **Conferência de "TODAS":** todo caractere chinês dos slides aparece em alguma palavra do curso,
  exceto nomes e 4 sobras de enunciado; a segmentação do texto extraído achou só 大学 de fora, que
  entrou. Enunciados da prova e títulos de slide entraram como extras (对话, 句子, 变调, 补充...).
- **Já sabido só até `ULTIMA_LICAO_SABIDA`** (era 5; virou 7 em §3.27), mesmo na primeira incorporação. Antes, aparelho
  novo ou dados apagados declaravam sabida qualquer palavra da lista: com as lições 6–7 isso seria
  inventar conhecimento.
- **Revisão da prova** (期中考试复习): palavras das lições 1–5 que faltavam na lista (你好, 您好, 好,
  早上好, 对, 没有, 的) foram para o fim dessas lições.
- **De fora, de propósito:** nomes de personagens (马丁, 林娜, 朱云, 马克, 李, 朱老师, 王老师),
  frases inteiras dos exercícios (as palavras delas entraram), sobras de enunciado (所给, 只能, 一次
  como expressão), 中国人民银行 escrito nas notas (entraram 人民, 银行, 中国银行), o que só aparece
  em pinyin (光盘, 本, 张, 花儿, 开花儿 dos exercícios de 一 e 儿化) e o rótulo da caixa na foto
  (陶瓷易碎 小心轻放).
- `palavrasCandidatas` (briefing) exclui toda palavra do curso: já é cartão; sugerir de novo faria
  o pacote trazer um rascunho duplicado.
**Custo conhecido:** a fila de novos é por `criadoEm` (FIFO). Num aparelho que já tinha as 77, são
468 cartões novos (conferido numa cópia de `data/state.json`: 0 já sabidos, 0 cartões existentes
alterados). A 15 por dia, os 7 da revisão + 64 oficiais (~142 cartões) levam ~10 dias e os extras
mais ~22, e as palavras dos pacotes esperam atrás. Saídas: subir "Cartões novos por dia", "+10 novos hoje",
suspender a tag `extra`/`pronuncia` no navegador, ou intercalar origens na fila (não feito).
**Se mudar:** tirar o `extra` de uma palavra a manda ao gerador como "vista"; reordenar `LICOES`
não muda a fila de quem já incorporou (o `createdAt` foi gravado na incorporação).
(O custo acima deixou de valer no mesmo dia: ver §3.27.)

### 3.27 Lições 6–7 também já sabidas; reavaliação cobra o curso

Logo depois de §3.26 o usuário pediu "esse vocabulário todo já em todos os meus treinos", a
avaliação "agora" e, todo dia, a sessão do pacote mais palavras novas, além de treinar tudo sem
fim. Perguntado, disse que **já estudou as lições 6–7 em aula**. Então:
- **`ULTIMA_LICAO_SABIDA` = 7.** Num aparelho novo, as 311 entram como já sabidas (mesmo espalhamento).
- **Migração para quem já tinha as lições 6–7 como novas** (o celular, desde o commit 7ad8f91):
  `deck.licoesSabidasAte` (ausente = 5). Quando é menor que `ULTIMA_LICAO_SABIDA`,
  `precisaIncorporarCurso` dá verdadeiro e `incorporarCurso` converte em já sabidos os cartões
  **ainda novos, com `reps` 0 e sem resposta no registro** das lições no intervalo (reconhecer nos dias
  1–7, produzir nos dias 8–14, a partir do dia da conversão). Cartão já respondido não é tocado. A
  mesclagem leva o maior `licoesSabidasAte`, para não converter de novo. Conferido numa cópia de
  `data/state.json` (estado da versão 7ad8f91 → nova): 454 convertidos, 0 cartões não-novos
  alterados, sobram 4 novos (de pacote); fila de novos livre para os pacotes.
- **Reavaliação** (`assessment.js`, `estoqueDeItens`): além do agendador, entra o vocabulário
  oficial do curso com cartão já em estudo (não novo, não suspenso). Antes ela só via palavras de
  pacote. Extras ficam de fora. O nivelamento (`questions.js`) continua um banco fixo: mudar quebra a
  comparação entre tentativas.
- **Treinar tudo sem fim** já existia: treino livre com "Todo o baralho" pega todo cartão não
  suspenso, inclusive os novos.
**Custo:** ~32 revisões a mais por dia nas próximas duas semanas (454 cartões ÷ 14 dias).

**Lição 7, parte 2** (`15研第7课2.pptx`, 2026-11-18): 生词 去 知道 跟 吧 太 了 (哪儿 银行 东边 já
estavam) no fim das oficiais da lição 7; extras 太好了 咖啡店 书店 邮局 (fotos do Practice) 中国人
北京航空航天大学. Como chegaram depois da incorporação, viram **cartões novos** (24), não sabidos:
`ULTIMA_LICAO_SABIDA` só converte no salto de `licoesSabidasAte`. De fora: nomes (马丁, 山田, 朱老师),
frases do texto e dos exercícios. 北京航空航天大学 (8 caracteres) virou a maior entrada do léxico: o
teste "entrada mais longa amplia a janela" passou a usar uma de 9.

**Lição 7, parte 3** (`16研第7课3.pptx`, 2026-11-23): 生词 卫生间 对不起 没关系 商店 地方 就 (里边 前边 看
那儿 já estavam) no fim das oficiais da lição 7; extras 书包 宿舍 (补充生词; 书店 邮局 桌子 já estavam) e
学生宿舍 (mapa do exercício, imagem). Mesmo caminho da parte 2: viram **cartões novos** (18), não sabidos.
Conferido numa cópia de `data/state.json`: 9 rascunhos novos, 0 cartões existentes alterados. De fora:
阿明 (nome), frases do texto e dos exercícios, caracteres soltos do exercício 七 (书 方 市 学, todos
já dentro de palavras do curso).

### 3.28 Aba Hanzi: reconhecer o caractere inteiro, não o radical

Pedido (2026-11-18): "algo como o LEXCHI" (não achei esse app; o pedido foi descrito assim:
conhecendo poucos hanzi, ele acerta pelo radical que só um dos conhecidos tem). Perguntado,
escolheu os dois exercícios:
- **Escolher entre parecidos**: pista = palavra com o caractere em branco (＿行), pinyin e
  significado; 4 opções que dividem peças com o certo. `parecidos()` pontua radical, peça de
  primeiro nível, componente em qualquer nível e estrutura, e **reveza entre as peças** (银 → 钟 很
  钱): só com o radical em comum, a outra peça entregaria a resposta. Nunca usa um componente do
  próprio caractere (艮 para 银).
- **Montar pelas peças**: escolher as peças de primeiro nível (钅 + 艮) entre as certas e as dos
  parecidos; ordem não importa. Peça repetida (林 = 木+木) vira "parecidos".
- **Retorno**: o certo e os parecidos lado a lado, com pinyin, significado e peças.
- Caracteres treináveis: os das palavras aprovadas do Baralho (até 4 caracteres; frases ficam de
  fora) com decomposição de ≥2 peças. Distratores só do léxico. Ordem: errado por último, nunca
  visto, menos acertos.
- `state.hanziRegistro` (união na mesclagem) só ordena a fila: **não é proficiência, não dá XP,
  não mexe no Baralho**, como o treino livre.
- **Dados**: `content/componentes.js`, gerado do `dictionary.txt` de Make Me a Hanzi (LGPL-3,
  derivado de Unihan e cjklib; aviso no cabeçalho do arquivo). Recorte: GB2312 nível 1 (3755 mais
  comuns), léxico e componentes, recursivo: 4074 caracteres, ~106 KB. O raw.githubusercontent
  baixou a ~3 KB/s; o jsDelivr (comando no cabeçalho do script) baixou em segundos. Palavra de
  pacote com caractere fora do recorte simplesmente não entra no treino.
**Se mudar:** regenerar `componentes.js` depois de mexer no léxico só importa para caracteres raros
(os comuns já estão no recorte).

### 3.29 Teste "Existe?" no formato LexCHI, com as palavras dele

O "LEXCHI" do pedido de §3.28 era o **LexCHI** (Wen, Qiu, Leong & van Heuven, *Behavior Research
Methods* 2024; itens em https://osf.io/dh3ty/): 60 itens de dois caracteres, 40 palavras e 20
"não-palavras" (dois caracteres reais que não formam palavra), sem tempo, nota de Ghent normalizada
(sim às reais − 2 × sim às falsas) ÷ nº de reais. Há também o LEXTALE_CH (Chan & Chang 2018, caracteres
soltos, pseudocaracteres desenhados). Os itens originais são avançados (烹饪, 慷慨); ele pediu
**"em maioria caracteres que eu conheço"**. Então `core/lexchi.js` monta o teste a cada vez:
- **Reais**: palavras de 2 caracteres do Baralho, por grau (respondida > oficial em estudo > extra
  > nova); pares de `pronuncia` fora.
- **Falsas**, metade de cada: **troca por parecido** (um caractere por um conhecido de mesmo radical
  ou peça igual: 起市 de 超市, 什宜 de 便宜) e **mistura** (começo de uma conhecida + fim de outra).
  Uma palavra que vira falsa não aparece como real.
- **Uma falsa precisa não existir de verdade**: fora do CC-CEDICT, nas duas ordens, e **nenhum dos dois
  caracteres pode ser palavra sozinho** no léxico, nem palavra-função ou sufixo (很 太 不 了 儿 子…).
  Sem essa regra saíam frases válidas que dicionário nenhum lista (打妈 "bater na mãe", 写上, 饭儿).
- Caractere no máximo 2 vezes no teste; nunca mais de 4 do mesmo tipo seguidos (o original, ≤5).
- Modos **teste** (sem correção até o fim; nota vai para o histórico) e **treino** (resposta a cada
  item). Fim: inventadas aceitas com a origem ("很 no lugar de 银") e reais não reconhecidas.
- `state.lexchiTestes` (união na mesclagem). **Não é evidência de proficiência**: os itens saem do
  que ele estuda, então medem o reconhecimento desse vocabulário, não o nível geral.
- **Dicionário**: `content/palavrasReais.js`, palavras de 2 caracteres do CC-CEDICT com os dois
  caracteres entre os 2500 mais comuns ou no léxico (`VERIFICAVEIS`; falsas só usam esses). 118 KB,
  importado sob demanda na primeira abertura do modo.
**Limite conhecido:** "não estar no dicionário" não prova que não é expressão; a regra dos caracteres
soltos corta a maior parte. Se ele apontar uma "inventada" que existe, acrescentar à lista e regenerar.

### 3.30 Lição 8 nasce nova, e palavra que muda de lição leva as etiquetas

`17研第8课1+2.pptx` (2026-11-25), 第八课 今天几号？: 生词 今天 月 日 星期 生日 下课 以后 准备 吃 饭 + 怎么样 号
(的 请 对 já estavam). Decisões:
- **Lição 8 fica NOVA** (`ULTIMA_LICAO_SABIDA` segue 7): os slides são da semana (datas 11.22–11.27
  no quadro), como as partes 2–3 da lição 7. Se ele disser que já domina, subir para 8 converte só
  os cartões nunca respondidos (§3.27).
- **Oficiais além dos 生词**: 明天 昨天 前天 后天 年 星期一…星期日/星期天 星期几 几号 são ensinados
  na linha do tempo e cobrados no quadro de 复习, então NÃO são `extra` (vão em `seenWords`). Extras:
  天 回 回国 天气 东西 买东西 e 效率 (só numa ilustração).
- **号 e 吃饭 saíram da lição 7** (extra; 吃饭 era par de `pronuncia`) e viraram oficiais da 8. O
  rascunho `curso:汉字` é o mesmo; `incorporarCurso` agora refaz as etiquetas do curso (`licao-N`,
  `extra`, `pronuncia`) e o contexto quando a lista muda, mantendo as etiquetas do aluno e o
  agendamento. `precisaIncorporarCurso` detecta rascunho desatualizado. Sem isso o celular manteria
  吃饭 como `pronuncia`, fora do teste "Existe?".
- Conferido com o estado gerado pelo código anterior (`git archive HEAD`): 33 rascunhos, 66 cartões
  novos, 2 rascunhos com etiquetas trocadas, 0 cartões existentes alterados.
- O léxico à mão já tinha 今天 明天 昨天 星期 吃 怎么样 (a entrada à mão vence); como agora são do curso,
  saíram de `candidateWords`. Por isso 累 (futebol + cotidiano) passou a aparecer nas sugestões, e o
  teste de prioridade de `fala.test.js` deixou de contar como futebol a palavra que também é cotidiano.
**Se mudar:** num aparelho novo, 号 e 吃饭 nascem novos (antes eram sabidos pela lição 7). Mudar uma
palavra de lição sem a sincronização das etiquetas deixa o rascunho do celular com a lição antiga.

### 3.31 Lições 8 (parte 3), 9 e 10 (texto 1); o que o curso maior quebrou no briefing

Slides 18–22 (2026-12-10): 119 palavras novas, 238 cartões, todos **novos** (`ULTIMA_LICAO_SABIDA` segue 7).
- **De fora:** nomes (崔浩, 山田, 王影, 李老师), frases, e os enunciados só em imagem (选择合适的量词,
  改写成疑问句, 活动, 顺序...). 补充词语 e vocabulário de exercício entraram como `extra`.
- **Mudaram de lição:** 时间 e 教室 (pares de pronúncia da 7) → 8 e 9, oficiais; 杂志 → 8, extra; 朋友 → 9 e
  水 → 10, oficiais. 看 fica na 6, mas deixa de ser extra (é 生词 da 7). Num aparelho novo, nascem novas.
- **`antes: { pt, nota }`** em `vocabLicoes.js`: 分 era só "fen" e agora é também minuto; notas velhas
  ("Do exercício de pronúncia...") ficariam no celular. `incorporarCurso` troca o texto só se o cartão
  ainda tem exatamente o antigo; o que o aluno editou fica.
- **`MAX_SEEN` 400 → 1000** (`briefing.js`): com 484 palavras do curso, o corte tirava parte delas.
- **Cota do último tema:** o curso esvaziou os candidatos do cotidiano, e o futebol herdava as vagas (9 de
  30, contra o "leve toque" de §3.25). Agora o último tema para em um quinto da lista, e `expressao` não
  puxa frase de futebol para a cota da conversa.
- Conferido partindo do código publicado: 0 cartões existentes alterados, 7 rascunhos atualizados.
**Se mudar:** ao acrescentar lições, olhar quantas palavras o curso tem contra `MAX_SEEN` e quantos
candidatos do cotidiano sobram no léxico à mão (estão acabando: ver §5.3).

### 3.32 Interface nova, recomeço da conta e fim do futebol (2026-12-10)

O usuário mandou uma foto do iPhone: o menu de 9 itens ocupava um terço da tela, e ele não sabia se já
tinha feito o necessário para entrar (tinha feito o nivelamento em 14/10). Pediu conta zerada, app
intuitivo, sem futebol, e todas as palavras dos slides nos cartões.
- **Cinco abas** (Hoje, Cartões, Praticar, Progresso, Mais), barra embaixo no celular. `VIEWS[x].aba`
  diz a qual aba cada tela pertence; tela que não é raiz ganha "‹ voltar". Dentro de cartão, exercício ou
  pergunta as abas somem (`body.sem-abas`).
- **"Hoje" só diz o que fazer.** "Primeiros passos" com marca de feito até o teste e o primeiro cartão.
  Números e relatórios foram para Progresso; o resto recolhe em `dobra()` (`dom.js`).
- **Entrada é um botão.** O questionário (Etapa A da especificação) saiu: travava a entrada e quase não
  mudava nada. O teste de nível é opcional.
- **Recomeço não é automático:** conta com `profile.versaoInicio` < 2 vê a tela "Vamos recomeçar", com
  "Manter minha conta". A cópia vai para `localStorage` (`mandarin-quest:antes-do-recomeco`) e
  Configurações → Recomeçar desfaz. `incorporarCurso(..., {tudoNovo: true})`: nada como já sabido (ele
  disse que não sabe o que domina), 20 novos por dia. `recomecadoEm` impede que a caixa devolva pacotes
  antigos (`isIngested`).
- **Cartões por lição:** botões que abrem o treino livre de uma lição (`montarTreino({licao})`).
- **Futebol fora:** objetivo, quiz, conquista, recomendação, prompt e banco de questões (v2; questão
  trocada ganhou id novo, sufixo `b`). As 32 palavras de futebol saíram do léxico (sobraram as gerais:
  比赛 赢 输 训练), e palavra ou frase de pacote com a etiqueta `futebol` não vira cartão (`ingestPack`). Contas antigas têm
  respostas com ids que não existem mais: `QUESTIONS_BY_ID.get()` pode dar undefined.
**Erros achados no caminho:** (a) no nivelamento a resposta certa era SEMPRE a primeira opção, então
todo resultado anterior a esta data não vale; `ordemDasOpcoes` embaralha. (b) O modelo também põe a certa
em primeiro em vários pacotes; `packToExercise` embaralha. (c) `packToExercise` perdia `audio` e o tipo
`dictation`: a escuta do pacote vinha muda.
**Se mudar:** tirar o embaralhamento volta a inflar a proficiência; recomeçar sem perguntar apaga dados.

### 3.33 Ouvir ligado, frases, ordem pela lição atual e progresso entre aparelhos (2026-12-10)

O usuário pediu opinião sincera e aceitou: ligar o áudio, frases em vez de palavra solta, começar
pela lição da aula, manter o treino livre ("meio infinito") e usar também no computador.
- **`ouvir` vem ligado** (3 cartões por palavra). `ligarOuvir` liga uma vez só em quem tinha salvo as
  opções antigas (`deck.ouvirLigado`). Navegador sem voz chinesa: `fila(..., {semAudio})` os esconde.
- **Novos: lição mais recente primeiro** (`prioridadeNovo`): à mão → oficiais 10…1 → pacotes → extras
  10…1 → pares de som. **Alterna** palavra inédita e irmão de palavra já começada (`alternar`): na ordem
  antiga todo "ouvir" só viria depois das 484 palavras. Com 20 novos por dia, dá umas 10 palavras novas.
- **Frases** (`frasesCurso.js`) escritas por modelo, não pelo livro; um teste garante que só usam
  palavras da lista. `exemploCurso` distingue frase da lista do que o aluno escreveu ou apagou.
- **"Praticar sem parar"**: treino livre com `escolha.semFim`; ao esvaziar, embaralha outra volta.
- **Progresso entre aparelhos** (`progresso.js`): opcional, desligado, por aparelho (`progresso` na
  config da caixa), porque manda o estado INTEIRO ao repositório privado (a §3.19 só manda o briefing).
  Arquivo ilegível é erro, nunca vazio; envia com o sha lido e, em conflito, relê; exercício aberto
  recusa a troca E o envio. `state.conta` (só o recomeço das Configurações a cria) substitui em vez de
  mesclar; o recomeço da tela de entrada não, pois um navegador velho zeraria o celular.
- `merge.js`: para o mesmo rascunho vale o `updatedAt` maior, e para o cartão o maior entre
  `ultimaRevisao` e `alteradoEm`. Antes, editar ou excluir num aparelho não chegava ao outro.
**Limites:** resposta desfeita depois de enviada continua no registro; o modo servidor (`npm start` e o
atalho `npm run vocab`) não participa, é outra conta. No PC usa-se o site publicado. Ao fechar o app, o
envio passa de 64 KB e vai sem `keepalive`; se for cortado, vai na próxima abertura. Testado com GitHub
falso e no Chrome; ainda não contra o GitHub de verdade.
**Se mudar:** enviar sem reler o sha, ou depois de recusar a troca, apaga o estudo do outro aparelho.

### 3.34 Lições 10 (textos 2–3) e 11 (textos 1–2); revisão de todos os slides (2026-12-25)

Slides 23–26, mais a revisão dos 18 .pptx (texto extraído + cada slide renderizado): 108 palavras novas, 324
cartões, todos **novos** (`ULTIMA_LICAO_SABIDA` segue 7). O usuário pediu "todas as palavras que aparecem em todos os slides".
- **Voltaram atrás da exclusão de §3.26/§3.31:** enunciados só em imagem (选择 正确 合适 改写 疑问句 顺序 活动...), a caixa
  da foto (陶瓷 易碎 小心 轻放) e o que só aparece em pinyin (光盘 一会儿) agora são `extra`, na lição do slide.
- **Continuam fora:** nomes de personagens, frases, números compostos, letreiros e marcas nas fotos, sílabas soltas de exercício
  e combinações óbvias (日本菜, 护照号码), citadas na nota da palavra principal.
- **De extra para oficial** (são 生词): 忙 喝 茶 一点儿 → lição 10; 时候 食堂 菜 用 → lição 11.
- **Sentido novo com `antes`:** 一 (yāo em telefone), 家 (classificador), 在 (em + lugar + verbo), 菜, 用, 一点儿.
- **`npm run csv`** (`scripts/exportar-csv.mjs`) grava `vocabulario-curso.csv`, uma linha por palavra do curso, com BOM (Excel).
- Conferido partindo do código publicado: 484 → 592 rascunhos, 0 cartões existentes alterados.
**Se mudar:** o CSV é um retrato; ao acrescentar lições, rodar `npm run csv` de novo.

### 3.35 Tela única de ler e escrever até 11 de janeiro (2026-12-25)

Pedido: aprender até 2027-01-11 a ler quase todas as palavras do CSV e a escrever de memória a maioria; guardar o app
em outra branch e deixar só a parte nova. Ele escreve no **papel**; a tela mostra português + pinyin e ele se corrige.
- **O código antigo ficou em `main`**, sem ser carregado: a caixa postal roda desta pasta pelo systemd e usa `tools/` e
  `src/core/`. Apagar os arquivos quebraria o serviço. **Para voltar:** em `index.html`, trocar `src/prova.js` por
  `src/app.js` e restaurar o `<nav id="nav">` (ou `git checkout app-completo -- index.html scripts/abrir-vocabulario.sh`).
- **Ler: 554** palavras (tudo menos os 38 pares de pronúncia). **Escrever: 287** oficiais (276 caracteres, que bastam para
  escrever 384 das 554; os extras escrevíveis entram no ditado misturado).
- **Agenda própria, não FSRS:** existe data final. Novas = o que falta ÷ dias até **04/01** (51 ler + 27 escrever), e se ajusta
  se ele pular um dia. Intervalos 1, 2, 3, 4 dias; o que passaria do dia 10 é espalhado entre 08 e 10/01. Palavra nova
  acertada de primeira volta em 2 dias. Simulado com 85% de acerto: cada palavra em 3 a 11 dias diferentes (média 5,4), 125
  respostas no 1º dia e pico de uns 480 em 04/01. A primeira versão (novas até 07/01, intervalos até 7 dias) deixava as
  últimas palavras com 2 ou 3 contatos; ele reclamou, com razão. `ajustarAgenda` adianta o que já estava marcado.
- **"Treinar de novo"**: repete o já visto sem limite. Acertar não muda a agenda; errar conta como erro.
  Em Ler e em Escrever há "Muito fácil" (tecla 3; no treino, vale até antes de conferir): `cartao.facil` tira a palavra dos 3 a 5 treinos
  seguintes (`estado.treinos` conta os de Ler e `estado.treinosEscrever` os de Escrever), sem mexer na revisão marcada. "Acertei" no treino ou errar em qualquer lugar tira a marca.
- **HTTP 401 ao gravar**: aba aberta antes de o servidor subir com `HOST=0.0.0.0` fica sem a chave. O progresso fica no
  localStorage daquela origem; abrir a MESMA origem com `?key=` recupera, e ao carregar o app envia ao arquivo o que faltou.
- **Errar na escrita abre "Fixar antes de seguir"** (peças, traços animados, cobrir e escrever) e a palavra volta 8 respostas depois.
- **Progresso em `data/prova.json`** (rota `/api/prova`, backup diário), separado de `data/state.json`, que esta tela não toca.
- **Frases** (`provaFrases.js`, pedido dele: "nas provas vêm várias palavras juntas"): "Ler frases" (clica na palavra que travou e
  ela volta hoje em Ler) e "Qual é o certo?" (lacuna com 4 parecidos, via `parecidos`; a tradução só
  aparece depois da resposta, a pedido dele, e por isso a lacuna cai só em palavra de 2+ caracteres, sem opção que também caberia). Só libera frase com palavras já vistas em
  Ler; `OPACAS` barra as que enganam (东西 não é 东 + 西). São 383: 90 inéditas e maiores (`frasesLeitura.js`, escritas por modelo),
  que não aparecem no verso dos cartões, mais as de `frasesCurso.js` com 7+ caracteres. Progresso em `estado.frases`.
- **Lógica das palavras** (`content/pecasPalavras.js`, pedido dele: palavras dos slides que a professora não ensinou, difíceis de
  decorar "sem saber nada"): 296 dos 473 caracteres só existem dentro de palavras. O verso mostra cada parte com o sentido
  (代 "no lugar de" + 词 "palavra") e a ligação (`LOGICA`); em Ler, "Dica: ver as partes" (tecla D) mostra só as partes antes de conferir.
  Terceira fila, **Caracteres soltos** (`solto:汉字`, 256; os 40 com `*` só têm som ou só existem numa palavra e ficam de fora): 10
  novos por dia até 04/01, sem precisar cobrir todos: 代动副量 (citados por ele) e depois os das palavras mais erradas em Ler. Sentidos escritos por modelo. Não vai para o Anki.
- **Reservadas** (`estado.reservadas[汉字]`, pedido dele: palavras menos importantes atrasavam as outras): "Reservar para depois"
  (tecla R) no cartão, em "Fixar" e em "As que mais escapam". Vale para a palavra inteira, em Ler e Escrever: sai de filas,
  treino, ditado, frases, contagens e calendário, com o progresso guardado; o solto sai quando todas as palavras dele saíram.
  No início, "Trazer 10 de volta" abre vaga no mesmo dia. O cartão mostra "extra dos slides" para ajudar a decidir. O Anki ignora a reserva.
- **Intensivo para o ditado** (`core/provaIntensivo.js`, `ui/provaIntensivo.js`; pedido dele na véspera de um ditado): ele separa palavras
  (tecla I no cartão, em "As que mais escapam" ou na tela de escolher, por lição, busca ou lista colada) em `estado.intensivo[汉字]`.
  Treino só de escrita, "só ouvindo" ou pelo português: errada volta 4 depois; pronta = 2 acertos seguidos no dia, e no dia seguinte
  recomeça. Acertar não adia a revisão; errar conta como erro; palavra nunca praticada entra na agenda de Escrever. "Ditado completo" toca o áudio.
- **Sincronização pela internet** (`core/provaNuvem.js`, `ui/provaNuvem.js`; "não tem um jeito de fazer isso pela internet?"): arquivo
  `ler-escrever.json` (gzip) no repositório privado `mandarim-dados`, o mesmo da caixa. Ligada uma vez em cada aparelho. No **computador** o
  servidor local faz a ponte por git + SSH (`tools/nuvemGit.js`, `/api/nuvem`, clone próprio em `data/nuvem.git`), sem chave; no **celular** usa o
  token da caixa postal (`lerConfigCaixa`) ou pede um. Roda ao abrir, ao voltar ao app ou ao início, a cada 90 s de estudo e ao sair.
  Mesclagem de três vias com a última versão em comum (localStorage): só um lado mudou, vale ele (inclusive desfazer e tirar reserva); os
  dois mudaram, vale o estudo mais recente. No meio de um exercício só envia; o que chega entra ao voltar ao início.
  Palavra desconhecida no arquivo é erro ("versão mais nova"), nunca descarte: descartar pareceria apagar.
- **Levar por arquivo** (`core/provaLevar.js`, `ui/provaLevar.js`), reserva sem internet: Junta: em cada cartão ou frase vale o
  estudo mais recente; `dias` e contadores ficam com o maior (receber duas vezes não muda nada); reservadas e intensivo vêm de quem
  enviou. Tem desfazer. No iPhone, o app da tela de início e o Safari guardam progressos separados.
- `npm run anki` gera os mesmos dois baralhos para o Anki. Usar os dois ao mesmo tempo dobra a revisão.
**Limites:** ele mesmo se corrige; a sincronização precisa ser ligada em cada aparelho. No site publicado o progresso fica só no navegador.
**Se mudar:** ao acrescentar palavra oficial, rodar `node --dns-result-order=ipv4first scripts/gerar-tracos.mjs` (um teste acusa a falta).

---

## 4. Histórico: o que foi feito em cada rodada

| Rodada | Entrega | Motivo |
|---|---|---|
| 1 | Fase 1 completa da especificação: onboarding, nivelamento, painel, XP, flashcards, exportação, histórico, configurações (105 testes) | cumprir `CLAUDE.md` §15 |
| 2 | Análise crítica para intensivo | o usuário pediu avaliação, não código |
| 3 | Pipeline de LLM: servidor local, gerador, schema, ingestão, timer, léxico que cresce (136 testes) | furo nº 1 e nº 2 da análise: conteúdo fixo e léxico de 154 palavras |
| 4 | Agendador SM-2, currículo de 50 estruturas, prompt v2 com orçamento novo/revisão (158 → 193) | pedido: material novo todo dia sem esquecer o antigo |
| 5 | Áudio (TTS, ditado, gravação, mídia no Anki), sessão persistida, teclado, aprovação em massa, reavaliação semanal, leitura do Anki, import JSON (193 → 202) | pedido: "faça tudo, especialmente salvar progresso se eu parar" |
| 6 | Rede local com chave, manifesto, CSS de celular, resgate de dados órfãos (202 → 210) | pergunta: "dá para usar no celular?" |
| 7 | IndexedDB, service worker, Claude API no navegador, mesclagem, publicação no Pages (210 → 223) | pedido: celular **sem** o PC ligado |
| 8 | Este documento, ponteiro no `CLAUDE.md`, repositório próprio do projeto e commit inicial | pedido: não gastar tokens recontando a história a cada sessão |
| 9 | Push para `github.com/Lucas-023/mandarim` (remote `origin`, SSH) | pedido: ter o repositório chamado `mandarim` |
| 10 | Repositório público + Pages via Actions; app no ar em `lucas-023.github.io/mandarim` | pedido: usar no celular |
| 11 | Configurações acessíveis antes do onboarding; caixa postal no GitHub para gerar pelo plano do Claude no PC (223 → 245) | pedido: não pagar API, iPhone |
| 12 | Baralho interno com FSRS ("um pequeno Anki"): estudo com 4 notas, navegador, adicionar, estatísticas, mesclagem (245 → 272) | pedido: Anki no iPhone sem pagar AnkiMobile |
| 13 | Briefing com `seenWords`/`candidateWords` (o léxico deixou de ir como "conhecido"); pedidos atendidos em ordem e completados com pacotes já gerados; tela Falar (repetir, dizer, conversa simulada) com autoavaliação; prompt pack-v4 com `roleplay`; recomendações desatualizadas corrigidas (272 → 294). Geração real com pack-v4 conferida: válida na 1ª tentativa, US$ 0,52, ensinou 守门员/传球/进球 | pedido: "o que falta para eu realmente aprender" — diagnóstico achou o bug do futebol e a falta de fala |
| 14 | Aba **Vocabulário**: flashcards FSRS só com as 77 palavras das lições 1–5 do curso, isolada do resto (sem XP, pacote ou proficiência), com mesclagem entre aparelhos; teste da linha do tempo deixou de depender da data (294 → 306) | pedido: "uma aba só de flash card com todas essas palavras; depois liga com o resto" |
| 15 | Modo foco `#/vocab?foco=1` (só os flashcards, sem menu nem rodapé; abre sem onboarding), `npm run vocab` e atalho no menu do Linux, instalado em `~/.local/share/applications/mandarim-vocabulario.desktop` (306 → 307) | pedido: abrir só esses flashcards no computador |
| 16 | Intensivo no Vocabulário: "+10 novos hoje" (limite extra só no dia) e treino livre fora do agendamento (errado volta 4 cartões depois até acertar; "só os que errei") (307 → 313) | pergunta: "só posso estudar uma vez por dia? e se eu quiser um intensivão?" |
| 17 | Correção: no modo servidor, nenhuma gravação funcionava desde 13/10 (estado > 64 KB com `keepalive`); agora `keepalive` só abaixo de 60 KB, medido em bytes (313 → 314) | relato: "falha ao salvar fetch toda vez que respondo" |
| 18 | FSRS-4.5 → **FSRS-6** (curto prazo, decaimento w20), fuzz e intervalo máximo de 100 anos como no Anki, "Difícil" nos passos corrigido; vetores oficiais do py-fsrs nos testes. Vale para Baralho e Vocabulário. Cartões antigos seguem com o S/D que tinham (314 → 318) | pedido: "se não for igual ao Anki, deixe igual" |
| 19 | Treino livre salvo no estado (sobrevive a recarregar, botão "Continuar treino"); opção de reconhecer e produzir no mesmo dia, oferecida no fim do dia (318 → 321) | pergunta: "se eu recarregar vai esquecer tudo? queria treinar com todos sem refazer o reconhecimento" |
| 20 | **Um baralho só**: as 77 palavras do curso entram no Baralho como já sabidas (progresso da aba Vocabulário migrado), palavras e frases do pacote entram sozinhas como cartões novos, curso vai como `seenWords` no briefing, treino livre e "+10 novos" no Baralho, aba Vocabulário removida (`#/vocab` → `#/deck`), prompt pack-v5 com foco no cotidiano (321 → 318: saíram os testes da aba, entraram `curso.test.js`) | pedido: "centralizar tudo no mesmo", "palavras sabidas como informação para as tarefas", "futebol não precisa ser central" |
| 21 | Prioridade dos objetivos passa a dosar o conteúdo: rodízio ponderado em `candidateWords`, `goals` ordenado no briefing, prompt pack-v6 (futebol fora do 1º lugar = toque leve; exemplos do prompt no cotidiano); cartão de prioridades no topo do onboarding; texto de boas-vindas corrigido (havia áudio e envio de resumo desde a rodada 5/11) (318 → 319) | "prioridade menor no futebol, foco no cotidiano com um leve toque" e "não vi a parte de ordenar" |
| 22 | **Lições 6–7 dos slides** (`slides_novos/`) no curso: 234 palavras novas (7 da revisão para a prova nas lições 1–5, 64 oficiais das lições 6–7, 163 extras: frutas, legumes, lugares, sala de aula, 42 pares de pronúncia), também no léxico base; já sabido só até a lição 5; extras fora de `seenWords`, dos exercícios sorteados e no fim da fila (319 → 320) | pedido: "TODAS as palavras que aparecerem em chinês na pasta slides_novos" |
| 23 | **Lições 6–7 também já sabidas** (`ULTIMA_LICAO_SABIDA` = 7, migração por `deck.licoesSabidasAte` só para cartões nunca respondidos) e reavaliação cobrando o vocabulário oficial do curso em estudo (320 → 322) | "quero que esse vocabulário todo já esteja em todos os meus treinos"; "já estudei em aula" |
| 24 | Lição 7, parte 2 (去 知道 跟 吧 太 了 + 6 extras) e **aba Hanzi** (escolher entre parecidos, montar pelas peças; decomposição de Make Me a Hanzi) (322 → 328) | "algo como o LEXCHI... vejo um radical que tem em poucos ou só um que eu conheço e pronto já sei qual é" |
| 25 | Teste **"Existe?"** no formato LexCHI na aba Hanzi: palavras reais do Baralho e inventadas por troca de parecido ou mistura, checadas contra o CC-CEDICT; nota de Ghent e histórico (328 → 334) | "eu gostaria que usasse em maioria caracteres que eu conheço... o teste existe" |
| 26 | Lição 7, parte 3 (`16研第7课3.pptx`): 卫生间 对不起 没关系 商店 地方 就 + extras 书包 宿舍 学生宿舍, como cartões novos (334 → 334) | "adicione o que falta dos slides_novos ao app" |
| 27 | **Lição 8** (`17研第8课1+2.pptx`, 今天几号): 33 palavras novas como cartões novos (datas, dias da semana, 生日 下课 以后 准备 吃 饭 怎么样); 号 e 吃饭 passam da lição 7 para a 8, com as etiquetas do rascunho refeitas pela lista (334 → 335) | "adicione os novos slides" |
| 28 | **Lições 8 (parte 3), 9 e 10 (texto 1)** dos slides: 119 palavras novas; textos antigos corrigidos (`antes`); briefing: `MAX_SEEN` 1000 e cota do último tema (335 → 336) | "atualize com os novos slides" |
| 29 | **Interface nova** (5 abas embaixo, "Hoje" com o que fazer, entrada de um botão), **recomeço da conta** com desfazer, cartões por lição, futebol removido, banco de questões v2; corrigido o nivelamento em que a certa era sempre a 1ª (336 → 342) | foto do iPhone: "essa aba superior ocupa um terço da tela", "tudo muito confuso", "esqueça essas coisas de futebol" |
| 30 | **Ouvir** ligado, **frase** em cada palavra do curso, novos pela **lição mais recente**, "Praticar sem parar" e **progresso entre celular e computador** (opcional); corrigido o pinyin automático ao adicionar ou editar cartão (342 → 355) | "acha que esse app está bem desenhado?"; "manter o baralho... treino meio infinito"; "usar isso tudo no computador" |
| 31 | **Lições 10 (textos 2–3) e 11 (textos 1–2)** e revisão de todos os slides: 108 palavras novas com frase; `npm run csv` gera `vocabulario-curso.csv` (355 → 355) | "revise tudo para ter certeza que todas as palavras... e depois escreva um csv" |
| 32 | **Tela única de ler e escrever** até 11/01/2027, app completo na branch `app-completo`, `npm run anki` (355 → 373) | "guarde tudo isso que tem de app hoje e coloque em outra branch e transforme o app nessa parte nova" |

---

## 5. O que falta

Em ordem de valor para um intensivo. Cada item tem contexto suficiente para começar sem reler nada.

### 5.1 O agendador ignora o que você revisa dentro do Anki (o de verdade)
O painel já consegue **ler** quantas revisões você fez (`ankiConnect.reviewStats`), mas o agendador
não usa esse dado. Então um cartão revisado no Anki continua aparecendo como devido aqui.
**Caminho:** mapear nota do Anki → `ref` do agendador (provavelmente pela frente do cartão) e, ao ler
o histórico, empurrar o `due` dos itens correspondentes. Cuidado: não inventar `reps`/`ease` a
partir de dados que o add-on não dá.

### 5.0 Palavras do curso ainda não estão no agendador do pacote
Desde §3.25 elas estão no Baralho e vão como `seenWords`, mas não existem em `schedule.js`: o pacote
as usa nas frases, mas nunca as traz de volta como `review.dueWords` (o Baralho cuida da revisão).
Se quiser que o pacote também as reencontre, o caminho é `introduceItems` para as 77 na primeira
incorporação, com `introducedAt` antigo, sem `reps` inventados. Lições novas entram como objetos em
`content/vocabLicoes.js` (viram cartões novos sozinhas; se ele já as viu em aula, subir `ULTIMA_LICAO_SABIDA`: §3.27). Confirmar com o usuário o 你
repetido da lição 1. Fila de novos sem intercalar origens (com o curso todo sabido, hoje só pacotes passam por ela).

### 5.1b Baralho: próximos passos naturais
`src/core/baralho.js` cobre o essencial do Anki. O que falta, em ordem de valor: otimizar os pesos do
FSRS com o histórico (`state.deck.registro` já guarda nota, data, S e D de cada resposta — precisa de
centenas de revisões antes); tipo de cartão "completar a frase" usando o
exemplo; mapa de calor de dias estudados. Cuidado: nada disso pode virar evidência de proficiência.

### 5.2 Currículo gramatical acaba em 50 pontos
Cobre até perto de HSK 3. Para um intensivo longo, faltam estruturas de HSK 4+. Acrescentar em
`content/grammar.js` mantendo a ordem de dificuldade (a fila é a ordem do array).

### 5.3 Léxico base ainda é pequeno
122 entradas escritas à mão + as do curso (§3.26) + o que os pacotes acrescentam. Para mineração de texto real, o ideal
seria importar CC-DICT/CC-CEDICT (~120 mil entradas) para IndexedDB e consultar de lá.
**Por que não foi feito:** sem rede no ambiente de desenvolvimento para baixar o dicionário.
`content/lexicon.js` já tem registro em tempo de execução (`registerEntries`), então o caminho está
aberto: basta uma função que carregue o dicionário e registre em lote.

### 5.4 Backend `api` (SDK oficial) nunca executado
`tools/backends/api.js` segue a documentação mas nunca rodou. Antes de confiar: `npm install
@anthropic-ai/sdk`, rodar com `--dry-run`, depois de verdade. O caminho do navegador
(`llmBrowser.js`) é o que foi testado de fato.

### 5.5 Fala: próximos passos
Gravar e comparar com o TTS existe (tela Falar), com autoavaliação. O que falta, em ordem de valor:
- **Transcrição como espelho**: `webkitSpeechRecognition` com `lang='zh-CN'` mostrando "o que o
  reconhecedor entendeu" depois de falar. Útil como pista de tom, nunca como nota (dá falso positivo
  e negativo demais). No iPhone só funciona no Safari com Siri ligada, e talvez não no app instalado
  na tela inicial: testar no aparelho antes de confiar.
- **Conversa ao vivo** com modelo respondendo: exige chave da API no aparelho (o usuário escolheu não
  pagar) ou um servidor acessível de fora. O roteiro do pacote cobre o essencial sem isso.
- Frases do modo Falar ainda não alimentam o agendador (`schedule.js`): só a fila da própria tela.

### 5.6 Mesclagem não tem desfazer
Resolve conflito por regra fixa e relata o que fez, mas não guarda versão anterior. Exportar antes é
a recomendação atual. Um "desfazer última mesclagem" seria barato (guardar o estado anterior em
IndexedDB sob outra chave).

### 5.7 Relatórios semanais automáticos (Fase 2 da especificação)
O histórico mostra tudo, mas ninguém resume. Um resumo semanal ("você consolidou 23 itens, 4 viraram
problemáticos, o tema futebol caiu de 60% para 30% de erro") seria útil e usaria só dados que já
existem.

### 5.8 Detecção de duplicata contra o Anki de verdade
Hoje a duplicata é detectada contra os cartões **deste app**. `ankiConnect.findDuplicates` existe,
mas não está ligado ao fluxo de aprovação.

### 5.9 Testes de interface usam um DOM próprio (para ver de verdade, armadilha 28)
`tests/helpers/dom-shim.js` é um DOM mínimo escrito à mão, não um navegador. Pega erro de render e de
fluxo, não pega problema de CSS, foco, rolagem ou toque. Validação visual real ainda é manual.

### 5.10 Caixa postal ainda não rodou contra o GitHub de verdade
`tests/caixaPostal.test.js` cobre a lógica com um GitHub falso (regras de sha, 404, rede caindo) e
o lado do PC com repositório git real local. A API de conteúdo do GitHub, o CORS no Safari do iPhone
e o token fine-grained só serão confirmados na primeira configuração real. Se algo divergir, o
ponto de mexer é `clienteGitHub` em `src/core/caixaPostal.js`.

---

## 6. Armadilhas que já custaram tempo

Registradas para ninguém cair de novo.

1. **Havia um `.git` solto em `/home/lucas`** — um `git init` acidental, nunca usado (zero commits,
   zero arquivos rastreados, sem remote). O perigo era real: `git add -A` a partir da pasta do
   projeto resolveria para aquele repositório e comitaria a pasta pessoal inteira (`.ssh`, `.aws`,
   `.gnupg`, histórico do bash) — e o destino era o GitHub. Hoje o projeto tem repositório próprio.
   **Sempre confira `git rev-parse --show-toplevel` antes do primeiro `git add` em um projeto novo.**
2. **Node 18 nesta máquina dá segfault** em `buildDemoState()` seguido de `import()` dinâmico no mesmo
   one-liner. Os caminhos reais (imports estáticos) não têm problema; é quirk de script improvisado.
   Se acontecer, mover o código para um arquivo com imports no topo (`scripts/semear-demo.mjs`).
3. **`maxEntryLen()` é função, não constante.** O léxico cresce em tempo de execução; quem importar
   um valor fixo vai segmentar errado as palavras novas.
4. **`resetRegistry()` nos testes.** Qualquer teste que registre vocabulário precisa de
   `t.after(resetRegistry)`, senão contamina os seguintes (o registro é módulo-global).
5. **`speakButton` usa o helper `h()`.** Montar elemento à mão com `textContent` quebrou o DOM dos
   testes e, de quebra, saiu do padrão da base.
6. **`autoPlay` precisa de chave por item.** Sem `autoKey`, o áudio toca de novo a cada redesenho.
7. **`trim()` em TSV come a coluna vazia final.** Teste de exportação deve comparar por coluna, não
   pelo fim da linha.
8. **`DATA_DIR` reabriu um furo de segurança:** com os dados em outro lugar, a pasta `data/` do
   projeto voltou a ser servida como estática, incluindo a chave da rede local. Hoje há lista de
   diretórios privados e teste cobrindo.
9. **Rede de celular cai.** Toda chamada de rede precisa devolver `{ok:false, error}` em vez de
   lançar exceção: já quebrou no `mediaStore`.
10. **Service worker não registra em HTTP simples.** Por isso o modo offline exige HTTPS (Pages).
11. **Os primeiros runs do Pages falham em `configure-pages`** se o push vier antes de ligar o Pages
    (e repositório privado em conta gratuita não tem Pages). Depois de ligar: aba **Actions** do
    repositório (não Settings → Actions) → workflow → *Run workflow*.
12. **Onboarding obrigatório escondia as Configurações.** O roteador mandava toda tela de volta ao
    onboarding; no celular novo não dava para colar chave nem restaurar backup. Hoje `settings` é
    exceção em `render()` (`src/app.js`).
13. **O PC e o celular estão em fusos diferentes** (America/Sao_Paulo × China, 11h). Qualquer lógica
    de "hoje" que rode no PC para o celular usa o relógio errado — ver §3.19.
14. **Atualização no celular leva duas aberturas.** O service worker serve do cache e baixa em
    segundo plano: a versão nova só aparece ao fechar e abrir de novo.
15. **`h()` ignora atributo com valor `false`.** Para `spellcheck="false"` passe a string `'false'`.
16. **"Repositório inválido" no iPhone:** o campo parecia preenchido (era só a dica em cinza), o
    teclado troca hífen por traço tipográfico, e o token pode ser colado no campo errado. Hoje o campo
    vem preenchido a partir do endereço do Pages, `normalizarRepo` tolera o teclado e o token no
    lugar errado é explicado. Valores são lidos do campo no toque, não do evento `input`.
17. **`knownWords` era o dicionário, não o aluno.** Ninguém percebeu por duas rodadas porque os
    pacotes saíam válidos e bonitos; só comparar o vocabulário ensinado com o léxico mostrou que o
    futebol nunca entrava. Ao mexer no briefing, olhe o que o modelo **deixou de** ensinar.
18. **Elemento passado como `extras` some quando o widget retorna cedo.** `gravadorDeComparacao`
    devolvia só o aviso quando o navegador não grava, e o botão "Ver resposta" ia junto. Quem recebe
    filhos de fora precisa anexá-los em todos os caminhos.
19. **`pkill -f "server.mjs"` mata o próprio shell** que roda o comando (o padrão aparece na linha
    de comando do bash). Para parar o servidor de teste, use o PID (`pgrep -af`, `kill <pid>`).
20. **`npm run generate --state=... --out=...` ainda grava o briefing em `data/outbox/`** do projeto.
    Ao testar com dados temporários, apague a cópia depois.
21. **Teste com data fixa contra dados de demonstração relativos a hoje.** `buildDemoState()` data o
    nivelamento a partir de *agora*. Um teste que gravava uma reavaliação em `2026-10-20` passou a
    falhar quando o calendário passou dessa data (a reavaliação ficava "antes" do nivelamento). Ao
    misturar dados de demonstração com datas, use o relógio atual ou datas relativas.

22. **`keepalive` com corpo acima de 64 KB é recusado pelo navegador** com um seco "Failed to fetch",
    sem o pedido chegar ao servidor (nada no log). O `serverBackend` mandava o estado inteiro com
    `keepalive: true`. Quando o estado passou de 64 KB (por volta de 13/10), o modo servidor parou de
    gravar em silêncio: só aparecia o aviso de erro, e o `state.json` ficou parado nessa data. Hoje
    `keepalive` só vale abaixo de `KEEPALIVE_MAX` (60 KB, medido em **bytes**, porque cada 汉字 ocupa
    3). A caixa postal já fazia isso. Qualquer `fetch` novo com `keepalive` precisa do mesmo cuidado.

23. **Executar código baixado da internet é bloqueado** pelo modo automático do Claude Code (rodar o
    `py-fsrs` baixado para comparar foi negado). Para conferir contra uma referência, **leia** os
    valores esperados dos testes dela e copie-os como vetores nos testes daqui, como em
    `baralho.test.js`.
24. **Inserir linha numa tabela casando com o fim de outra linha** quebra a tabela se a linha casada
    não terminar ali (a §4 perdeu o fim da linha 14 assim). Case com a linha inteira, `\n` incluso.
25. **Todo estado novo ganha os cartões do curso ao abrir o Baralho** (§3.25; 592 desde §3.26, só
    168 como sabidos). Teste de interface
    que espera baralho vazio, ou conta cartões, precisa marcar o curso como já incorporado:
    `s.deck.cursoIncluido = PALAVRAS.map((p) => p.hanzi)` (é o `semCurso()` de `tests/ui.test.js`).
26. **Slides .pptx: o texto extraído não é tudo.** Exercícios, o texto 3 da lição 6, o cartaz de
    legumes e os pares de pronúncia da lição 7 são **imagens**. O que funcionou: texto dos
    `ppt/slides/slideN.xml` (tags `<a:t>`) + `soffice --headless --convert-to pdf` + `pdftoppm` em
    folhas de miniaturas, lendo as imagens. Não há tesseract com chinês instalado. Os slides usam
    `ɡ` (U+0261) no pinyin e têm erros de tom (`yìdiánr`, `jú zǐ`): pinyin foi reescrito à mão.
    `9研第6课1(1).pptx` é a versão corrigida de `9研第6课1.pptx`.
27. **Push certo não é site atualizado.** Em 2026-11-25 o `deploy-pages@v4` falhou duas vezes com
    "No artifacts named github-pages" com o artefato lá (297 KB): as ações v3/v4 de 2023–24 deixaram de
    se entender com o serviço de artefatos. Resolvido com `configure-pages@v6`, `upload-pages-artifact@v5`
    (com `include-hidden-files` para o `.nojekyll`) e `deploy-pages@v5`. Depois de um push, conferir o
    run (`curl -s "https://api.github.com/repos/Lucas-023/mandarim/actions/runs?per_page=1"`, repositório
    público, sem token) e o arquivo publicado, não só o `git push`.
28. **Ver a tela de verdade:** `google-chrome --headless --virtual-time-budget --screenshot` sai em branco
    (o tempo virtual não espera o IndexedDB). Funciona: `--remote-debugging-port` + CDP por
    `websockets` (Python), com `Emulation.setDeviceMetricsOverride` 390×844. Perfil novo a cada teste.

---

## 7. Convenções do código

- **Português** em nomes de função nova, comentários, interface e mensagens de erro. O código mais
  antigo (núcleo da Fase 1) tem nomes em inglês; não vale reescrever só por consistência.
- **Comentário explica o porquê**, não o quê. Decisão de projeto merece comentário; laço não.
- **Lógica pura em `src/core`** (sem DOM), interface em `src/ui`. O que entra no núcleo precisa de
  teste em `node --test`.
- **Testes descrevem comportamento em português** ("fechar o app no meio do exercício não perde as
  respostas"), e testam a regra, não a implementação.
- **Toda estimativa carrega a explicação em texto.** Se um número aparecer na tela sem poder
  justificar-se, está errado por construção.

---

## 8. Como manter este documento (leia antes de encerrar qualquer trabalho)

Este arquivo só serve se estiver correto. A regra é simples: **conhecimento que ficou só na
conversa está perdido.** Antes de encerrar uma tarefa relevante, passe por esta lista.

### Gatilhos: quando atualizar

| O que aconteceu | O que atualizar |
|---|---|
| Entreguei uma funcionalidade | linha nova em **§4**; remover/encolher o item correspondente em **§5**; marcar na tabela de situação do `README.md` |
| Tomei uma decisão de projeto (escolhi X em vez de Y) | item novo em **§3**, com o motivo **e** o que quebra se alguém mudar sem pensar |
| Perdi tempo com algo não óbvio (bug de ambiente, pegadinha de API, teste frágil) | item novo em **§6** — é a seção que mais economiza tempo futuro |
| Criei ou movi arquivo no núcleo | **§2** (mapa dos arquivos) |
| Descobri um limite honesto novo (algo que o sistema não consegue fazer bem) | **§5** se é para fazer, *Limitações conhecidas* do `README.md` se é para conviver |
| Mudei número visível (testes, léxico, gramática, tamanho) | cabeçalho (**data e contagem de testes**), **§1** e onde mais aparecer |
| Mudei como se roda, publica ou configura | **§1** e `README.md` |

### Como manter os números certos

Não escreva de memória. Estes comandos regeneram tudo que o documento afirma:

```bash
npm test 2>&1 | grep -E '^# (tests|pass|fail)'        # contagem de testes
ls tests/*.js | wc -l                                  # arquivos de teste
node -e "Promise.all([import('./src/core/content/lexicon.js'),import('./src/core/content/questions.js'),import('./src/core/content/grammar.js')]).then(([l,q,g])=>console.log('léxico',l.LEXICON.length,'| questões',q.QUESTIONS.length,'| gramática',g.GRAMMAR_SYLLABUS.length))"
node -e "import('./src/core/prompts/pack.js').then(m=>console.log(m.PROMPT_VERSION))"   # versão do prompt
npm run publicar | head -1                             # tamanho da publicação
cat src/core/*.js src/core/*/*.js | wc -l              # linhas do núcleo
```

### Regras de escrita deste documento

- **§3 é o coração.** Uma decisão sem motivo registrado será desfeita por alguém que não sabia o
  motivo. Sempre escreva *por quê* e *o que quebra*.
- **§5 é fila, não desejo.** Cada item precisa de contexto suficiente para alguém começar sem
  reler nada: onde mexer, o que já existe, qual o cuidado.
- **§6 é a seção mais valiosa.** Se algo custou mais de dez minutos para descobrir, vai para lá.
- **Não inflar.** Item concluído sai de §5; história vira uma linha em §4, não um parágrafo.
- **Honestidade acima de completude.** Se algo foi escrito mas nunca executado (como o backend
  `api`), o documento diz isso com essas palavras.

### Checklist de encerramento

```
[ ] npm test passando, com a contagem atualizada no cabeçalho e na §1
[ ] §4 tem a linha da entrega
[ ] §5 não lista mais o que acabou de ser feito
[ ] §6 tem o que custou tempo nesta rodada
[ ] README.md atualizado se mudou uso, limite ou situação
[ ] data/ e chaves continuam fora do git (git status --ignored)
```
