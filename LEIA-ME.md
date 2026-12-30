# Dieiqui TCG: estoque da loja

Aplicativo para ver e editar o estoque guardado no Supabase, no celular e no computador. As imagens vêm do catálogo gratuito [TCGdex](https://tcgdex.dev). O layout de fichário é em rosa-coral e azul-ciano, com cartões de triângulos.

O site tem duas áreas, com acessos separados:

| Área | Endereço | Quem entra |
| --- | --- | --- |
| Gestão: estoque, bulk, produtos, coleção pessoal | `/pokemon-tcg/` | Só quem está na lista de donos |
| Pública: fichários e, no futuro, home, marketplace e playground | `/pokemon-tcg/fichario/` | Qualquer pessoa, com conta própria |
| Pública: sorteios, por enquanto só um aviso de "em breve" | `/pokemon-tcg/sorteios/` | Qualquer pessoa, mesmo sem conta |

Este repositório é público. Ele tem só o código: nenhuma carta, custo ou senha.

## Primeira configuração (uma vez)

1. **Crie o seu usuário.** No Supabase, abra [Authentication > Users](https://supabase.com/dashboard/project/_/auth/users), clique em **Add user**, informe e-mail e senha e deixe **Auto Confirm User** marcado.
2. **Mantenha o cadastro fechado** até seguir a parte [Abrir os fichários ao público](#abrir-os-fichários-ao-público). Em [Authentication > Sign In / Providers](https://supabase.com/dashboard/project/_/auth/providers), desligue **Allow new users to sign up**. Assim, ninguém mais cria conta por enquanto.
3. **Prepare o banco.** Abra o [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/3-app.sql`](supabase/3-app.sql) e clique em **Run**. O resultado deve mostrar só o seu e-mail. Se você já rodou uma versão antiga deste arquivo, rode a atual de novo: ela não apaga nada.
4. **Conecte o aplicativo.** Abra o `index.html`. Ele pede o endereço do projeto e a chave pública, que começa com `sb_publishable_` e fica em [Settings > API Keys](https://supabase.com/dashboard/project/_/settings/api-keys).
5. **Entre** com o e-mail e a senha do passo 1.

A chave pública pode aparecer no código, porque sozinha ela não abre nada. A **chave secreta** e a **senha do banco** nunca entram no aplicativo nem no Git.

O `config.js` já guarda o endereço e a chave, então nenhum aparelho precisa digitá-los.

## O que dá para fazer

| Tela | Para quê |
| --- | --- |
| Cartas avulsas > Estoque | Folhear o fichário (9×4, 6×4 ou 4×3; três colunas no celular) ou usar a lista, buscar, filtrar, ordenar por data, nome, coleção, ID, preço ou quantidade e baixar a planilha |
| Resumo (no alto de Demanda > Dashboard) | Escolher **Estoque**, **Coleção pessoal** ou **Produtos selados** e ver o total de cartas, a referência estrangeira, quanto cada um mudou no período e as dez cartas mais valiosas, com rolagem (só no computador). Embaixo de cada número, ver a quantidade em estoque e o valor da referência estrangeira ao longo do tempo, por dia, mês ou ano, com data inicial e final. Dá para filtrar por coleção. Até 29/12/2026 ficava no alto de cada tela: mudou a pedido do Will |
| Menu do topo | Trocar de seção. Veja [Menu em cinco seções](#menu-em-cinco-seções) |
| Lista | Ver uma linha por item e usar **Comprar**, **Vender** e **Editar** à direita. No celular são os botões +, − e ✎ |
| Ficha (toque no item) | Mudar nome, ID, coleção, artista, preço, custo, caixa e situação; registrar entrada, venda, contagem ou perda; mover unidades para outra aba; ver a referência de preço e o histórico |
| Demanda > Dashboard | Ver o resumo das cartas e dos preços estrangeiros. Embaixo, ver o que as pessoas marcaram como **Procuro** nos fichários, do mais ao menos procurado, e o que falta comprar. Veja [Painel de demanda](#painel-de-demanda) |
| Demanda > Financeiro | Ver quanto cobrar e quanto sobra com +20% sobre o preço. Veja [Financeiro](#financeiro) |
| Ícone do topo | Voltar à página inicial. Na gestão, é o Estoque de Cartas avulsas, sem busca nem filtros. Nos fichários, leva quem cuida da loja à gestão e as outras pessoas à lista de fichários |
| Adicionar | Em Cartas avulsas, registrar carta pelo número ou nome, lote ou carta fora do catálogo. Em Produtos selados, registrar selado |

## Menu em cinco seções

Desde 29/12/2026, a pedido do Will. O topo tinha quatro seções; Sorteios entrou no mesmo dia, também a pedido dele. Cada uma tem ícone e cor próprios. A faixa embaixo mostra só as partes da seção aberta.

| Seção | Partes |
| --- | --- |
| Cartas avulsas (coral) | Estoque, com o bulk · Coleção pessoal · Pendentes, as cartas sem o seu preço e sem preço no catálogo · + Adicionar |
| Produtos selados (dourado) | Em estoque · + Adicionar |
| Fichário (azul) | Abre a área dos fichários |
| Demanda (verde) | Dashboard · Financeiro |
| Sorteios (roxo) | Abre a página dos sorteios, a mesma que os visitantes veem |

- **Ícones animados:** estilo anime, escolhido pelo Will em 29/12/2026 depois de várias rodadas: formas lisas, contorno preto, sombra dura e brilho. A pokébola balança; o pacote pula; o aparelho tipo Pokédex pisca a lente; a lupa procura; o bilhete pula. São desenhos nossos em SVG, dentro do `menu.js`, e o movimento está no `menu.css`. Mexem com o mouse em cima e duas vezes ao abrir a seção. No celular, mexem ao abrir. Quem pede menos movimento no aparelho vê os ícones parados.
- **Topo baixo:** também a pedido do Will, o topo da gestão tem uns 76 pontos de altura no computador (eram 106). No celular, os nomes das seções ficam curtos (Cartas e Selados) e o Adicionar das cartas vira só um +, para caber tudo em uma linha (uns 120 pontos; eram 208).
- **Só na gestão:** esses itens são da marca Pokémon. Este menu só aparece para quem entra com o login da loja. Nas páginas públicas, use desenhos próprios, como os mascotes da proposta Criaturas.
- **Endereço de cada parte:** o fim do link mostra onde você está, como `#financeiro`. Recarregar a página volta ao mesmo lugar.
- **Nos fichários**, só quem cuida da loja vê este menu. Os visitantes continuam com o menu público.
- **Selado na coleção pessoal** continua aparecendo em Cartas avulsas > Coleção pessoal.
- **Para mudar** nomes, ordem ou partes, mexa em `SECOES`, no `menu.js`. As cores estão no começo do `menu.css`.

## Sorteios gratuitos

Preparado em 29/12/2026, a pedido do Will. **Ainda é só uma página de "em breve"**: ela não recebe participação, não gera token e não grava nada. Não tem custo e não precisa de nada no Supabase.

**A ideia do Will:** sortear produtos selados entre quem interage com o canal no YouTube. A pessoa comenta no vídeo, entra no aplicativo e recebe um token de participação. Não haverá rifa paga, e ninguém precisa comprar nem pagar.

### Antes do primeiro sorteio de verdade

Pesquisa de 29/12/2026. Confirme com um contador ou advogado antes de anunciar prêmio ou data.

- **Ser gratuito não dispensa autorização.** Distribuir prêmio como propaganda depende de autorização prévia do Ministério da Fazenda ([Lei 5.768/1971](https://www.planalto.gov.br/ccivil_03/leis/l5768compilado.htm), art. 1º). Sem ela, a multa pode chegar ao valor total dos prêmios, com proibição de até dois anos.
- **Só empresa pode pedir**, com impostos em dia ([página do serviço](https://www.gov.br/pt-br/servicos/obter-autorizacao-para-atividades-de-distribuicao-gratuita-de-premios-a-titulo-de-propaganda-ou-de-captacao-de-poupanca-popular)). Ela não diz se MEI serve: pergunte ao contador.
- **Prazo e custo:** o pedido é feito de 40 a 120 dias antes do início. A taxa começa em R$ 27,00, para prêmios de até R$ 1.000,00 ([Portaria 7.638/2022](https://www.normaslegais.com.br/legislacao/portaria-seae-me-7638-2022.htm)). A página do serviço também cita Imposto de Renda de 20% sobre o prêmio.
- **Como sortear:** a mesma portaria liga o sorteio ao resultado da Loteria Federal. O token deve ser um número que combine com isso, não um código qualquer.
- **Concurso cultural** (premiar a melhor resposta, sem sorte) dispensa autorização, mas perde a dispensa se acontecer dentro de rede social, fizer propaganda ou der produto da própria loja. Não é um atalho fácil para este caso.
- **YouTube:** a [política de concursos](https://support.google.com/youtube/answer/1620498?hl=en) exige participação grátis, regulamento próprio e aviso de privacidade. A [política de engajamento falso](https://support.google.com/youtube/answer/3399767?hl=en-GB) permite pedir comentário, mas proíbe conteúdo que só exista para gerar comentários e curtidas. O sorteio deve acompanhar um vídeo de verdade.

### O que falta decidir e construir

1. **Provar de quem é o comentário.** Sugestão: o site dá um código curto, a pessoa o escreve no comentário e o sistema confere. Assim ninguém usa o comentário de outro, e não é preciso pedir acesso à conta do Google. Isso inverte a ordem da ideia: entrar primeiro, comentar depois.
2. **Regras:** quantos tokens por pessoa, idade mínima, quem paga o frete e o prazo para retirar o prêmio.
3. **Cadastro aberto**, com e-mail funcionando. Veja [Abrir os fichários ao público](#abrir-os-fichários-ao-público).
4. **No Supabase:** tabelas de sorteios e tokens, com regra de acesso própria.
5. **Na gestão:** criar o sorteio, escolher o selado do estoque, encerrar e registrar quem ganhou.

**Para mudar o texto da página**, mexa em `sorteios/index.html`. Para esconder a aba, tire a linha dela em `SECOES`, no `publico/base.js` (visitantes) e no `menu.js` (gestão).

## Imagens dos produtos selados

Desde 29/12/2026, a pedido do Will. Cada selado mostra a foto do próprio produto, e não mais só o logo da coleção. É grátis.

- **De onde vem:** do Scrydex, o mesmo segundo catálogo das cartas. O site dele permite usar as imagens em aplicativos e lembra que os direitos são dos donos das artes. Antes de abrir a loja pública, reveja esse uso e prefira fotos suas nos anúncios.
- **Ordem:** a sua foto; a imagem que você escolheu; a imagem padrão do produto; o logo da coleção.
- **Automático:** booster avulso, caixa de boosters, ETB, blister triplo e blister unitário de 41 coleções, de Espada e Escudo (2020) a Reinado Delta (2026), quando o produto existe no catálogo. A embalagem da imagem é a americana, em inglês.
- **Mais de uma versão:** algumas coleções têm dois ETBs ou vários blisters. O aplicativo mostra um deles. Para mudar, abra a ficha e toque em **Trocar imagem**.
- **Lata, box e baralho** variam demais para adivinhar. A ficha abre logo depois do cadastro, com todos os produtos da coleção, para você tocar no certo. O mesmo vale para coleções fora da lista.
- **Usar minha foto** funciona também nos selados, sem cortar a imagem.
- **Para escolher ou usar foto**, rode uma vez [`supabase/8-imagens-selados.sql`](supabase/8-imagens-selados.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new). A imagem automática não precisa dele.
- **Uma imagem por produto:** o estoque junta dois ETBs diferentes da mesma coleção e idioma em um item só, então eles dividem a mesma imagem.
- **Coleção nova:** acrescente uma linha em `PRODUTOS`, no `selados.js`. O Scrydex não mostra de graça qual número é qual produto, por isso a lista foi conferida a olho. Se ele mudar a numeração, uma imagem pode ficar errada: use **Trocar imagem** e corrija a lista.

## Financeiro

Mostra quanto cobrar por item e quanto sobra com uma margem de 20% **somada ao preço**: R$ 100,00 vira R$ 120,00. O campo **Margem de lucro** troca os 20%, e o aparelho lembra a escolha. A tela só calcula: não grava nem muda preços.

- **Preço base:** a referência estrangeira; sem ela, o custo; sem custo, o seu preço. O seu preço fica por último para a margem não ser somada duas vezes quando ele já a inclui.
- **Abaixo da meta:** itens em que o seu preço é menor que o preço com a margem.
- **O que entra:** Estoque, Bulk e Produtos selados. A coleção pessoal e os itens sem preço ficam de fora.
- **Lucro com +20%** não desconta taxas, frete, embalagem nem impostos, nem usa o que você pagou quando há referência. O **Lucro previsto** do Estoque é outra conta: o seu preço menos o custo.
- **Baixar planilha**, nesta tela, baixa esta lista.
- **O que ainda não faz:** não mostra as vendas já feitas nem as receitas por mês.

## Como o aplicativo decide

- **O Supabase é a origem do estoque.** O que você muda no aplicativo vale.
- **A quantidade só muda por movimentação.** Toda entrada e saída fica no histórico, que ninguém altera nem apaga. Para retirar um item, use **Tirar tudo do estoque**.
- **Cada versão é um item.** A mesma carta em Normal e em Reverse são dois itens. Se errou a versão, use **Corrigir idioma, acabamento ou estado**: as unidades passam para o item certo.
- **Nome, ID, coleção e artista são da carta.** Mudar em uma versão muda em todas.
- **Lucro previsto** é preço menos custo, só dos itens que têm os dois. Só aparece no resumo quando existe pelo menos um item assim. Não desconta taxas, embalagem nem impostos.
- **Imagem (regra permanente, vale para toda carta nova):** o aplicativo procura sozinho, nesta ordem, e para na primeira que achar:
  1. a sua foto, se você tiver colocado uma;
  2. o TCGdex, no idioma da carta e depois em outro;
  3. o endereço guardado para aquela carta em `fotos_cartas`;
  4. o Scrydex, um segundo catálogo público, em todas as coleções que ele tem. O texto pode estar em inglês ou japonês, com a mesma arte;
  5. se nada servir, mostra o nome, e a ficha lista cartas com o mesmo nome em **Escolher a imagem**. Toque na que tem o mesmo desenho e ela fica guardada. **Trocar imagem** refaz a escolha.
- **O que não dá para achar sozinho:** cartas registradas em **Fora do catálogo**, como as chinesas, porque não têm um código nos catálogos, e um mesmo Pokémon tem dezenas de desenhos. Por isso a ficha abre logo depois do registro, para você escolher. Também ficam sem imagem automática algumas coleções japonesas antigas, como as da era e-Card. **Usar minha foto** é a última opção.
- Guardar imagem ou foto de carta precisa do arquivo `supabase/5-fotos.sql` rodado uma vez. Os selados têm regra própria: veja [Imagens dos produtos selados](#imagens-dos-produtos-selados).
- **Para manter:** a regra que liga a coleção do TCGdex à do Scrydex está em `colecaoNoScrydex`, no `comum.js`. Coleção nova que não aparecer entra na lista `SCRYDEX`. O Scrydex devolve o verso de uma carta quando não tem a imagem, e o aplicativo reconhece e descarta esse verso.
- **Bulk** é para vender por volume e aparece em Estoque com a etiqueta Bulk. Para ver só ele, escolha **Só bulk** no filtro. Lotes ficam sempre em Bulk ou na coleção pessoal. Uma carta movida para Bulk vai sem preço, porque o preço avulso não vale para o volume.
- **Coleção pessoal** nunca entra no lucro nem na contagem da loja. A mesma carta pode ter unidades na loja e na coleção: são dois itens, e o código do segundo termina em `~pessoal`. No resumo do Dashboard, cada uma tem a sua visão.
- **Pendentes** é uma lista de tarefas. A carta continua na aba dela e sai de Pendentes quando ganha um preço, seu ou do catálogo. As cartas chinesas não existem no catálogo, então sempre começam aqui.
- **Cartas que nunca tiveram preço** são consultadas sozinhas quando o aplicativo abre.
- **Referência estrangeira** vem da TCGdex: média de 30 dias do Cardmarket (Europa, euro) ou, na falta dela, preço de mercado do TCGplayer (Estados Unidos, dólar). Não é o preço do Brasil, não separa idioma nem estado e nunca muda o seu preço sozinha.
- **Preço nos cartões e na lista:** é o seu. Se você ainda não definiu um, aparece a referência estrangeira: com "ref." ao lado do preço nos cartões e em azul na lista. O lucro previsto usa só os preços que você definiu.
- **Ordenar por preço** usa o valor que aparece no cartão. Quem não tem preço fica no fim, nos dois sentidos.
- **Cotação:** Banco Central, última venda publicada. Se ele não responder, o aplicativo usa o Frankfurter. A ficha mostra a cotação e a data usadas.
- **Gráfico:** a quantidade vem das movimentações e o preço vem das referências guardadas em cada dia. Nada é estimado. A linha começa no primeiro registro e na primeira referência. Com um dia só, aparece apenas um ponto. Em dia sem consulta, vale a última referência conhecida. Uma subida do valor pode ser só uma carta que ganhou referência: passe o dedo ou o mouse para ver quantos itens entraram na conta. Com dezenas de milhares de referências, será melhor passar essa soma para o Supabase.
- **Todo dia, sozinho:** com o arquivo `supabase/4-precos-diarios.sql` rodado uma vez, o Supabase consulta todas as cartas em estoque entre 6h e 6h55 de Brasília, mesmo com o aplicativo fechado. É grátis e não usa chave. O resumo do Dashboard mostra a última consulta. Se o projeto grátis pausar, a rotina para junto. Para desligar, rode `SELECT cron.unschedule('precos-diarios');`.
- **Ao usar o aplicativo:** atualiza as cartas que estão na tela, se a referência tiver mais de 24 horas. **Atualizar referências**, no Dashboard, faz o estoque todo e a coleção pessoal. O Supabase guarda uma referência por dia na tabela `precos_referencia`, que também servirá para outras fontes, como a MYP.

## Fichários personalizados (área pública)

Cada pessoa cria uma conta e monta os próprios fichários. A seção **Fichário**, na gestão, leva até lá, e o seu login serve nas duas áreas.

- **Folhas de 3×3, 4×3 ou 4×4** (colunas × linhas), até 40 folhas por fichário e 20 fichários por conta. Dá para mudar o tamanho depois: nenhuma carta se perde, mas algumas podem trocar de folha.
- **Cada bolso** aceita qualquer carta do catálogo, mesmo que a loja não tenha, marcada como **Procuro** ou **Tenho**. O fichário não mostra o estoque nem preços.
- **Mudar de lugar:** arraste com o mouse ou com o dedo, ou abra a carta e toque em **Mover para outro bolso**. Se o bolso tiver outra carta, as duas trocam.
- **Abrir como um fichário de verdade.** No computador, a capa fica à esquerda e a folha 1 à direita. Depois vêm 2 e 3, 4 e 5. No celular aparece uma folha por vez, sem a capa.
- **Personalizar:** nome e seis cores.
- **Quem vê:** só a própria pessoa. Outro visitante não abre o fichário nem com o endereço dele. Pelo painel do Supabase, o dono do projeto consegue ver todos. O painel de demanda mostra só a soma, sem dizer de quem é.
- **Apagar a conta:** em **Minha conta**. Os fichários vão junto. A conta de quem cuida da loja não pode ser apagada por ali.
- **Ver uma coleção inteira.** Na busca, basta escolher a coleção. As próximas cartas aparecem ao rolar. O catálogo em português não tem as cartas de algumas coleções, como Coleção Básica e Destinos Ocultos: nesses casos elas vêm em inglês.
- **Busca por artista.** Ao colocar uma carta no fichário, preencha **Artista** com o nome ou parte dele. Dá para juntar com nome, número e coleção. No estoque, digite o artista na busca do topo. Cartas sem artista cadastrado no catálogo não aparecem.
- **Ordenar a busca** por nome, tipo, maior ou menor preço. O preço é a mesma referência estrangeira da gestão (média do Cardmarket ou, sem ela, TCGplayer), em reais. Não é o preço do Brasil nem o da loja. Como o catálogo informa o preço carta por carta, essa ordem funciona em buscas de até 800 cartas.
- **Arrastar com o dedo.** Segure a carta até ela levantar e puxe para outro bolso. Se ele tiver uma carta, as duas trocam. Para ir a outra folha, pare na beirada da tela ou em cima de uma seta. Segurar sem puxar abre a carta grande.
- **Ir direto a uma folha.** Embaixo do fichário ficam os números das folhas. Com mais de 12, as que não cabem ficam na listinha **…**. Os mesmos números aparecem embaixo do estoque e da coleção pessoal, na gestão.
- **Carta repetida.** A busca marca com **No fichário** as cartas que já estão nele. Ao tocar em uma delas, o site avisa onde ela está e pergunta se é para colocar mesmo assim.
- **Mover várias cartas de uma vez.** Toque em **Selecionar cartas**, marque as cartas, em uma ou mais folhas, escolha a folha e toque em **Mover**. Elas ocupam os primeiros bolsos livres, na mesma ordem. No computador, também dá para puxar uma área com o mouse a partir de um espaço sem carta, ou usar Ctrl e clique.
- **Preço em cada carta da folha.** Etiqueta pequena embaixo de Procuro ou Tenho, com a mesma referência estrangeira, em reais. Carta sem preço no catálogo fica sem etiqueta. O preço não é gravado: o site o lê ao abrir a folha.
- **Ver a carta grande.** Segure o dedo na carta, na busca ou na folha. Ela fica aberta até tocar em **Fechar** ou fora da carta, e não entra no bolso. No computador, segure o botão do mouse na busca.
- **Cartas japonesas e chinesas** ainda não aparecem na busca do fichário, só as dos catálogos em português e inglês.

### Abrir os fichários ao público

Siga nesta ordem. Até o passo 4, nada fica aberto a visitantes.

1. **Prepare o banco.** No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), rode [`supabase/6-ficharios.sql`](supabase/6-ficharios.sql). No fim, ele tenta ler a gestão como um visitante. Se conseguir, desfaz tudo e mostra **PARE**. Se aparecer **Pronto**, confira se a coluna "Quem vê o estoque" tem só o seu e-mail.
2. **Preencha o `config.js`** com o endereço do projeto e a chave pública. Feito em 29/12/2026. Com `cadastro: false`, a página só oferece Entrar e avisa que o cadastro ainda não está aberto.
3. **Configure o envio de e-mails.** O envio padrão do Supabase só entrega para a equipe do projeto, no máximo 2 por hora. Para o público, ligue um serviço próprio em Authentication > Emails > SMTP ([guia do Supabase](https://supabase.com/docs/guides/auth/auth-smtp)). Em Authentication > URL Configuration, ponha `https://williantkawano.github.io/pokemon-tcg/fichario/` em **Site URL**.
4. **Abra o cadastro.** Ligue **Allow new users to sign up**, com **Confirm email** ligado. Depois, troque `cadastro` para `true` no `config.js`, para o botão Criar conta aparecer.

Antes de divulgar para muita gente: troque o logo (veja no fim), ligue a proteção contra robôs (CAPTCHA, que ainda exige um ajuste na tela) e reveja as regras da LGPD e do ECA Digital, porque crianças podem usar o site.

### Criar outra parte pública

Home, marketplace e playground ainda não existem. Para criar uma: copie `fichario/index.html` para uma pasta nova, escreva o script dela e acrescente uma linha em `SECOES`, no `publico/base.js`. Menu, conta e desenho já vêm prontos. Tabela nova precisa de regra de acesso própria, como no `6-ficharios.sql`. O marketplace não deve ler as tabelas do estoque, que têm custo: ele precisa de uma lista separada, só com o que pode ser mostrado.

## Painel de demanda

A parte **Dashboard**, na seção Demanda da gestão, soma as cartas marcadas como **Procuro** nos fichários e compara com o estoque. Serve para decidir o que comprar e o que já dá para vender.

**Para somar os fichários de todas as pessoas**, rode uma vez [`supabase/7-demanda.sql`](supabase/7-demanda.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new). Deve aparecer **Pronto**. Sem ele, o painel funciona só com os seus fichários e avisa isso.

| Parte | O que mostra |
| --- | --- |
| Números da demanda | Cartas procuradas, pessoas procurando, quanto da procura você atende hoje e quanto custaria comprar o que falta |
| Barras | Do mais ao menos procurado, por Pokémon, carta ou coleção. Azul é o que tem na loja, coral é o que falta. **Acumulado** é a ideia do Pareto: quanto da procura você cobre do primeiro até aquela linha. A linha tracejada marca onde passa de 80% |
| O que os números dizem | Onde focar, o que comprar primeiro, o que já dá para vender e um aviso quando há menos de 10 pessoas |
| Lista de cartas | O que comprar, o que já está na loja ou tudo. Toque em uma barra para ver só as cartas dela. **Baixar planilha**, nesta aba, baixa esta lista |

Como as contas são feitas:

- **Procura** é cada bolso marcado como Procuro. Quem põe a mesma carta em dois bolsos conta 2 procuras e 1 pessoa.
- **Pokémon:** sai do nome da carta. "Charizard ex", "Mega Charizard X ex" e "Charizard de Blaine" contam como Charizard. Carta com dois Pokémon forma um grupo próprio. Treinador e Energia ficam com o próprio nome. A regra acertou 99,9% das cartas do catálogo em 30/12/2026. Os nomes estão no `especies.js`: Pokémon novo entra no fim da lista.
- **Tem na loja:** a mesma carta em Estoque ou Bulk, em qualquer idioma, acabamento ou estado. A coleção pessoal fica de fora. Cartas japonesas, chinesas e fora do catálogo não entram na comparação, porque o fichário não as oferece.
- **Preço:** a referência estrangeira, em reais, lida ao abrir a aba, para até 800 cartas. Não é o preço do Brasil nem o seu custo de compra.
- **Seus fichários também contam.** Quando houver clientes, o filtro **Fichários** separa os deles dos seus.
- **Privacidade:** o painel não recebe nome, e-mail nem código de conta, só um número por pessoa. A tela de cadastro avisa que a loja soma as cartas em Procuro.
- **O que ainda não faz:** não guarda o passado, então não mostra se a procura por um Pokémon está subindo ou caindo.

## Cartas registradas por foto

A leitura por foto continua na tela antiga, dentro do Claude. Depois de ler as fotos:

1. Nela, abra Estoque e toque em **Baixar planilha**.
2. Ponha o arquivo em `T:\pokemon-tcg\estoque-local\importar`.
3. Abra `6-Enviar-para-nuvem.cmd`.

O atalho soma só o que entrou desde a última planilha e não desfaz o que você mudou aqui. Não registre a mesma carta nos dois lugares, porque ela contaria em dobro. Não ponha na pasta a planilha baixada deste aplicativo.

## Publicar na internet

Em Settings > Pages do repositório, escolha **Deploy from a branch**, `main` e `/ (root)`. O endereço será `https://williantkawano.github.io/pokemon-tcg/`. Qualquer pessoa verá a tela de login, mas só quem estiver liberado vê o estoque. Os fichários ficam em `https://williantkawano.github.io/pokemon-tcg/fichario/`.

## Se algo der errado

| Mensagem | O que fazer |
| --- | --- |
| Falta preparar o Supabase | Faça o passo 3, com o arquivo atual |
| Área da gestão | Este login não está na lista de donos. Se for o seu, rode o passo 3 com o seu e-mail na linha `v_email` |
| Em breve (nos fichários) | Preencha o `config.js` |
| Esta parte do site ainda está sendo preparada | Rode o `supabase/6-ficharios.sql` |
| Mostrando só os seus fichários (na Demanda) | Rode o `supabase/7-demanda.sql` |
| Falta preparar as fotos | Rode o arquivo que a mensagem indica: `5-fotos.sql` para cartas ou `8-imagens-selados.sql` para selados |
| Sem conexão com o Supabase | O projeto grátis pausa após cerca de uma semana com pouco uso. Reative no painel |
| Esqueci a senha | No Supabase, crie outro usuário e rode o passo 3 com o novo e-mail em `v_email` |

O plano grátis não faz backup. Use `7-Backup-da-nuvem.cmd`, na pasta `estoque-local`, uma vez por semana.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html`, `estilo.css`, `app.js` | Telas, cores e funcionamento |
| `menu.js`, `menu.css` | Menu das cinco seções, com os ícones animados, e o visual do Financeiro |
| `financeiro.js` | Contas da margem de lucro |
| `demanda.js`, `especies.js` | Painel de demanda e os nomes dos Pokémon que ele usa para juntar as cartas |
| `comum.js` | Peças usadas pelas duas áreas: catálogo, imagens, busca de cartas e conexão |
| `publico/` | Base da área pública: menu, conta e visual |
| `fichario/` | Página dos fichários |
| `sorteios/` | Página dos sorteios gratuitos, só com o aviso de "em breve" |
| `selados.js` | Qual imagem do Scrydex é de cada produto selado |
| `config.js` | Endereço e chave pública. Opcional para a gestão, obrigatório para a área pública |
| `facetas.css` | Desenho Facetas de todas as abas: formas cortadas, letra e peças prontas |
| `supabase/1-estrutura.sql`, `2-acesso.sql` | Tabelas e regras já aplicadas pelo atalho 6. Estão aqui como registro |
| `supabase/3-app.sql` | Funções que o aplicativo usa para gravar, e a liberação do seu login |
| `supabase/4-precos-diarios.sql` | Rotina que atualiza a referência estrangeira todo dia. Rode uma vez no SQL Editor, depois do 3 |
| `supabase/5-fotos.sql` | Imagens de outros catálogos e fotos suas, para cartas sem imagem no TCGdex. Rode uma vez no SQL Editor, depois do 3 |
| `supabase/6-ficharios.sql` | Tabelas dos fichários, regras de acesso e teste de segurança. Rode uma vez no SQL Editor, depois do 3 |
| `supabase/7-demanda.sql` | Soma a procura de todos os fichários para o painel de demanda, com teste de segurança. Rode uma vez no SQL Editor, depois do 6 |
| `supabase/8-imagens-selados.sql` | Guarda a imagem escolhida ou a sua foto de cada selado. Rode uma vez no SQL Editor, depois do 3 |
| `facetas.svg`, `facetas-fundo.svg`, `facetas-faixa.svg` | Triângulos dos cartões, do fundo da página e das faixas do topo e das janelas |
| `vendor/` | Biblioteca do Supabase 2.121.0 e fontes Figtree e Oxanium, com as licenças |

## Trocar o nome, o logo e as cores

- **Logo:** substitua o arquivo `logo.svg` por outro com o mesmo nome, quadrado. O atual é um desenho provisório inspirado no Jake, de Hora de Aventura, personagem da Cartoon Network. Troque antes de usar a marca em uma loja pública.
- **Nome:** "Dieiqui TCG" é provisório. Está no `index.html` (título e cabeçalho) e no `app.webmanifest`.
- **Cores:** primeiras linhas do `estilo.css`. O mosaico de triângulos dos cartões tem as cores dentro do `facetas.svg`.
- **Cartões:** desenho Facetas, escolhido em 29/12/2026: fundo de triângulos em coral e azul, etiquetas inclinadas, carta com canto redondo e preço em uma faixa coral. A letra do preço diminui em cartões estreitos, para o valor nunca ser abreviado. A fonte é a Oxanium. As regras ficam no `estilo.css`, na parte "Fichário". Desde 29/12/2026, a pedido do Will, o acabamento (Normal, Reverse, Holo) e a raridade (como ex, AR e SAR) ficam dentro do cartão, acima do código, porque no alto o nome era cortado. A raridade vem do catálogo e os nomes curtos ficam em `RARIDADES`, no `app.js`. Comum, Incomum e Rara não ganham etiqueta. No cartão, os dois aparecem em negrito, sublinhados, sem fundo e sem espaço até o código: o acabamento em azul e a raridade em azul-escuro. Na lista, o acabamento continua com fundo.
- **Todas as abas:** desde 29/12/2026 seguem o tom dos cartões, a pedido do Will: cantos cortados, botões inclinados, triângulos claros no fundo e fonte Oxanium em títulos, botões e números. Textos longos e campos continuam na Figtree, que é mais fácil de ler. As regras ficam no `facetas.css`, carregado depois do `estilo.css`. Para voltar ao desenho antigo das telas, basta tirar a linha do `facetas.css` no `index.html`.
- **Telas novas:** use as peças prontas do `facetas.css`: `.f-painel` (caixa com cantos cortados), `.f-faixa` (faixa coral), `.f-etiqueta` (rótulo inclinado, com `.azul`, `.claro` ou `.tinta`) e `.f-mosaico` (fundo de triângulos). Botões, campos, tabelas e janelas já saem no desenho certo.

Projeto pessoal, sem vínculo com a Nintendo, a Creatures, a GAME FREAK ou a The Pokémon Company.
