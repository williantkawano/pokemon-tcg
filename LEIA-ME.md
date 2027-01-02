# Dieiqui TCG: estoque da loja

Aplicativo para ver e editar o estoque guardado no Supabase, no celular e no computador. As imagens vêm do catálogo gratuito [TCGdex](https://tcgdex.dev). O layout de fichário é em rosa-coral e azul-ciano, com cartões de triângulos.

O site tem duas áreas, com acessos separados:

| Área | Endereço | Quem entra |
| --- | --- | --- |
| Gestão: estoque, bulk, produtos, coleção pessoal | `/pokemon-tcg/` | Só quem está na lista de donos |
| Cliente: loja, carrinho e fichários | `/pokemon-tcg/inicio/` | Qualquer pessoa vê a loja. A conta, em `/pokemon-tcg/entrar/`, só é pedida em algumas ações |

Este repositório é público. Ele tem só o código: nenhuma carta, custo ou senha.

## Primeira configuração (uma vez)

1. **Crie o seu usuário.** No Supabase, abra [Authentication > Users](https://supabase.com/dashboard/project/_/auth/users), clique em **Add user**, informe e-mail e senha e deixe **Auto Confirm User** marcado.
2. **Mantenha o cadastro fechado** até seguir a parte [Abrir a entrada dos clientes](#abrir-a-entrada-dos-clientes). Em [Authentication > Sign In / Providers](https://supabase.com/dashboard/project/_/auth/providers), desligue **Allow new users to sign up**. Assim, ninguém mais cria conta por enquanto.
3. **Prepare o banco.** Abra o [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), cole todo o conteúdo de [`supabase/3-app.sql`](supabase/3-app.sql) e clique em **Run**. O resultado deve mostrar só o seu e-mail. Se você já rodou uma versão antiga deste arquivo, rode a atual de novo: ela não apaga nada.
4. **Conecte o aplicativo.** Abra o `index.html`. Ele pede o endereço do projeto e a chave pública, que começa com `sb_publishable_` e fica em [Settings > API Keys](https://supabase.com/dashboard/project/_/settings/api-keys).
5. **Entre** com o e-mail e a senha do passo 1.

A chave pública pode aparecer no código, porque sozinha ela não abre nada. A **chave secreta** e a **senha do banco** nunca entram no aplicativo nem no Git.

O `config.js` já guarda o endereço e a chave, então nenhum aparelho precisa digitá-los.

## O que dá para fazer

| Tela | Para quê |
| --- | --- |
| Cartas avulsas > Estoque | Folhear o fichário (9×4, 6×4 ou 4×3; três colunas no celular) ou usar a lista, buscar, filtrar, ordenar por data, nome, coleção, ID, preço ou quantidade |
| Resumo (no alto de Demanda > Dashboard) | Escolher **Estoque**, **Coleção pessoal** ou **Produtos selados** e ver o total de cartas, a referência estrangeira, quanto cada um mudou no período e as dez cartas mais valiosas, com rolagem (só no computador). Embaixo de cada número, ver a quantidade em estoque e o valor da referência estrangeira ao longo do tempo, por dia, mês ou ano, com data inicial e final. Dá para filtrar por coleção. Até 29/12/2026 ficava no alto de cada tela: mudou a pedido do Will |
| Menu do topo | Trocar de seção. Veja [Menu em quatro seções](#menu-em-quatro-seções) |
| Lista | Ver uma linha por item e usar **Comprar**, **Vender** e **Editar** à direita. No celular são os botões +, − e ✎ |
| Ficha (toque no item) | Mudar nome, ID, coleção, artista, preço, custo, caixa e situação; registrar entrada, venda, contagem ou perda; mover unidades para outra aba; ver a referência de preço e o histórico |
| Demanda > Dashboard | Ver o resumo das cartas e dos preços estrangeiros. Embaixo, ver o que as pessoas marcaram como **Procuro** nos fichários, do mais ao menos procurado, e o que falta comprar. Veja [Painel de demanda](#painel-de-demanda) |
| Demanda > Financeiro | Ver quanto cobrar e quanto sobra com +20% sobre o preço. Veja [Financeiro](#financeiro) |
| Ícone do topo | Voltar à página inicial. Na gestão, é o Estoque de Cartas avulsas, sem busca nem filtros. Nos fichários, leva quem cuida da loja à gestão e as outras pessoas à lista de fichários |
| Adicionar | Em Cartas avulsas, registrar carta pelo número ou nome, lote ou carta fora do catálogo. Em Produtos selados, registrar selado |

## Menu em quatro seções

Desde 29/12/2026, a pedido do Will. O topo tem quatro seções, cada uma com ícone e cor próprios. A faixa embaixo mostra só as partes da seção aberta.

| Seção | Partes |
| --- | --- |
| Cartas avulsas (coral) | Estoque, com o bulk · Coleção pessoal · Pendentes, as cartas sem o seu preço e sem preço no catálogo · + Adicionar |
| Produtos selados (dourado) | Em estoque · + Adicionar |
| Fichário (azul) | Abre a área dos fichários |
| Demanda (verde) | Dashboard · Financeiro |

- **Ícones animados:** estilo anime, escolhido pelo Will em 29/12/2026 depois de várias rodadas: formas lisas, contorno preto, sombra dura e brilho. A pokébola balança; o pacote pula; o aparelho tipo Pokédex pisca a lente; a lupa procura. São desenhos nossos em SVG, dentro do `menu.js`, e o movimento está no `menu.css`. Mexem com o mouse em cima e duas vezes ao abrir a seção. No celular, mexem ao abrir. Quem pede menos movimento no aparelho vê os ícones parados.
- **Topo baixo:** também a pedido do Will, o topo da gestão tem uns 76 pontos de altura no computador (eram 106). No celular, os nomes das seções ficam curtos (Cartas e Selados) e o Adicionar das cartas vira só um +, para caber tudo em uma linha (uns 120 pontos; eram 208).
- **Só na gestão:** esses itens são da marca Pokémon. Este menu só aparece para quem entra com o login da loja. Nas páginas públicas, use desenhos próprios, como os mascotes da proposta Criaturas.
- **Endereço de cada parte:** o fim do link mostra onde você está, como `#financeiro`. Recarregar a página volta ao mesmo lugar.
- **Nos fichários**, só quem cuida da loja vê este menu. Os visitantes continuam com o menu público.
- **Selado na coleção pessoal** continua aparecendo em Cartas avulsas > Coleção pessoal.
- **Para mudar** nomes, ordem ou partes, mexa em `SECOES`, no `menu.js`. As cores estão no começo do `menu.css`.

## Imagens dos produtos selados

Desde 29/12/2026, a pedido do Will. Cada selado mostra a foto do próprio produto, e não mais só o logo da coleção. É grátis.

- **De onde vem:** do Scrydex, o mesmo segundo catálogo das cartas. O site dele permite usar as imagens em aplicativos e lembra que os direitos são dos donos das artes. Antes de abrir a loja pública, reveja esse uso e prefira fotos suas nos anúncios.
- **Ordem:** a sua foto; a imagem que você escolheu; a imagem padrão do produto; o logo da coleção.
- **Automático:** booster avulso, caixa de boosters, ETB, blister triplo e blister unitário de 41 coleções, de Espada e Escudo (2020) a Reinado Delta (2026), quando o produto existe no catálogo. A embalagem da imagem é a americana, em inglês.
- **Mais de uma versão:** algumas coleções têm dois ETBs ou vários blisters. O aplicativo mostra um deles. Para mudar, abra a ficha e toque em **Trocar imagem**.
- **Lata, box e baralho** variam demais para adivinhar. A ficha abre logo depois do cadastro, com todos os produtos da coleção, para você tocar no certo. O mesmo vale para coleções fora da lista.
- **Blister quádruplo** (4 boosters e 1 carta promocional) entrou em 30/12/2026, a pedido do Will. É uma embalagem da Copag para o Brasil, e a imagem e o preço dela não foram encontrados nos catálogos americanos consultados. A ficha abre depois do cadastro: toque em **Usar minha foto** e anote o preço visto no Brasil. Sem foto, aparece o logo da coleção.
- **Usar minha foto** funciona também nos selados, sem cortar a imagem.
- **Para escolher ou usar foto**, rode uma vez [`supabase/8-imagens-selados.sql`](supabase/8-imagens-selados.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new). A imagem automática não precisa dele.
- **Uma imagem por produto:** o estoque junta dois ETBs diferentes da mesma coleção e idioma em um item só, então eles dividem a mesma imagem.
- **Coleção nova:** acrescente uma linha em `PRODUTOS`, no `selados.js`. O Scrydex não mostra de graça qual número é qual produto, por isso a lista foi conferida a olho. Se ele mudar a numeração, uma imagem pode ficar errada: use **Trocar imagem** e corrija a lista.

## Preços dos produtos selados

Desde 30/12/2026, a pedido do Will. Cada selado pode ter duas referências, na parte **Preços de referência** da ficha. É grátis, sem mensalidade.

- **Preço nos EUA:** chega sozinho, todo dia, entre 6h e 6h45 de Brasília, e também ao abrir o aplicativo, se faltar o do dia. É o preço de mercado do TCGplayer, em dólar, convertido pela cotação do Banco Central. Vem sem frete nem imposto e é da versão em inglês.
- **Preço visto no Brasil:** você anota, por unidade, com o link se quiser. Depois de 30 dias a ficha lembra de conferir. Para apagar, deixe o campo vazio e guarde.
- **Qual vale:** nos cartões e no Financeiro, o do Brasil, se houver; senão, o dos EUA. No Dashboard, o total e o gráfico da referência estrangeira usam só o dos EUA, e o total do Brasil aparece na nota embaixo. Nenhum dos dois muda o seu preço sozinho.
- **Para ligar o preço dos EUA**, rode uma vez [`supabase/9-precos-selados.sql`](supabase/9-precos-selados.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), depois do 3 e do 4. O campo do Brasil não precisa dele.
- **Qual produto é o seu:** quando só um produto da coleção serve para o formato, o aplicativo decide sozinho. Se há dois ETBs ou vários blisters, ou se é lata, box ou baralho, escolha na lista **Produto no TCGplayer**, uma vez só. Trocar de produto apaga os preços guardados do anterior.
- **De onde vem:** do [TCGCSV](https://tcgcsv.com), que repassa de graça os preços do TCGplayer uma vez por dia. As regras dele: consultar pelo servidor, no máximo uma vez por dia, e dizer quem consulta. O Supabase se apresenta só como `EstoqueTCG/1.0`, sem dados seus.
- **Risco:** o TCGCSV é mantido por uma pessoa e pode parar. Nesse caso, a ficha continua com o último preço e a data dele, e o campo do Brasil segue funcionando.
- **Por que não outra fonte:** o Scrydex cobra a partir de US$ 29 por mês. Mercado Livre e MYP não puderam ser lidos automaticamente.
- **O que não tem preço dos EUA:** o blister quádruplo, produtos japoneses e chineses, e coleções antes de Espada e Escudo (2020).
- **Coleção nova:** acrescente uma linha em `privado.grupos_selados`, no `9-precos-selados.sql`, com o número da lista do TCGCSV, e rode o arquivo de novo.

## Financeiro

Mostra quanto cobrar por item e quanto sobra com uma margem de 20% **somada ao preço**: R$ 100,00 vira R$ 120,00. O campo **Margem de lucro** troca os 20%, e o aparelho lembra a escolha. A tela só calcula: não grava nem muda preços.

- **Preço base:** a referência estrangeira (nos selados, antes dela, o preço que você viu no Brasil); sem ela, o custo; sem custo, o seu preço. O seu preço fica por último para a margem não ser somada duas vezes quando ele já a inclui.
- **Abaixo da meta:** itens em que o seu preço é menor que o preço com a margem.
- **O que entra:** Estoque, Bulk e Produtos selados. A coleção pessoal e os itens sem preço ficam de fora.
- **Lucro com +20%** não desconta taxas, frete, embalagem nem impostos, nem usa o que você pagou quando há referência. O **Lucro previsto** do Estoque é outra conta: o seu preço menos o custo.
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
- **Apagar a conta:** em **Minha conta**. Os fichários e o endereço vão junto. A conta de quem cuida da loja não pode ser apagada por ali.
- **Ver uma coleção inteira.** Na busca, basta escolher a coleção. As próximas cartas aparecem ao rolar. O catálogo em português não tem as cartas de algumas coleções, como Coleção Básica e Destinos Ocultos: nesses casos elas vêm em inglês.
- **Busca por artista.** Ao colocar uma carta no fichário, preencha **Artista** com o nome ou parte dele. Dá para juntar com nome, número e coleção. No estoque, digite o artista na busca do topo. Cartas sem artista cadastrado no catálogo não aparecem.
- **Ordenar a busca** por nome, tipo, maior ou menor preço. O preço é a mesma referência estrangeira da gestão (média do Cardmarket ou, sem ela, TCGplayer), em reais. Não é o preço do Brasil nem o da loja. Como o catálogo informa o preço carta por carta, essa ordem funciona em buscas de até 800 cartas.
- **Arrastar com o dedo.** Segure a carta até ela levantar e puxe para outro bolso. Se ele tiver uma carta, as duas trocam. Para ir a outra folha, pare na beirada da tela ou em cima de uma seta. Segurar sem puxar abre a carta grande.
- **Ir direto a uma folha.** Embaixo do fichário ficam os números das folhas. Com mais de 12, as que não cabem ficam na listinha **…**. Os mesmos números aparecem embaixo do estoque e da coleção pessoal, na gestão.
- **Compartilhar o fichário.** O botão **Compartilhar**, no alto do fichário, prepara as cartas para grupos de troca. Dá para enviar tudo, só **Tenho** ou só **Procuro**, com ou sem o preço de referência. Em **Folhas**, toque nos números para enviar só algumas folhas, ou em **Todas**. As saídas são: mensagem pronta para o **WhatsApp**, que pode ser editada antes, ou **Copiar texto**; **Imagens JPG**, com até 20 cartas cada; **PDF** em folha A4, bom para imprimir; e **Planilha**. No celular, imagens e PDF abrem a janela de compartilhar do aparelho. No computador, são baixados. O PDF é montado no próprio navegador, sem serviço de fora. Só sai o que está nos bolsos: nunca custo, estoque ou dados da conta. Se a lista for longa demais para abrir direto no WhatsApp, o texto é copiado para colar no grupo.
- **A gestão não tem mais botão de planilha.** Saiu em 30/12/2026, a pedido do Will. Para uma cópia do estoque, use o **Table Editor** do Supabase, com **Export to CSV** na tabela `itens_estoque`.
- **Carta repetida.** A busca marca com **No fichário** as cartas que já estão nele. Ao tocar em uma delas, o site avisa onde ela está e pergunta se é para colocar mesmo assim.
- **Mover várias cartas de uma vez.** Toque em **Selecionar cartas**, marque as cartas, em uma ou mais folhas, escolha a folha e toque em **Mover**. Elas ocupam os primeiros bolsos livres, na mesma ordem. No computador, também dá para puxar uma área com o mouse a partir de um espaço sem carta, ou usar Ctrl e clique.
- **Preço em cada carta da folha.** Etiqueta pequena embaixo de Procuro ou Tenho, com a mesma referência estrangeira, em reais. Carta sem preço no catálogo fica sem etiqueta. O preço não é gravado: o site o lê ao abrir a folha.
- **Ver a carta grande.** Segure o dedo na carta, na busca ou na folha. Ela fica aberta até tocar em **Fechar** ou fora da carta, e não entra no bolso. No computador, segure o botão do mouse na busca.
- **Cartas japonesas e chinesas** ainda não aparecem na busca do fichário, só as dos catálogos em português e inglês.

### Preparar os fichários no banco

No [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), rode [`supabase/6-ficharios.sql`](supabase/6-ficharios.sql). No fim, ele tenta ler a gestão como um visitante. Se conseguir, desfaz tudo e mostra **PARE**. Se aparecer **Pronto**, confira se a coluna "Quem vê o estoque" tem só o seu e-mail.

### Criar outra parte pública

Copie `fichario/index.html` para uma pasta nova, escreva o script dela e acrescente uma linha em `SECOES`, no `publico/base.js`. Menu, conta e desenho já vêm prontos. Tabela nova precisa de regra de acesso própria, como no `6-ficharios.sql`. Nenhuma parte pública deve ler as tabelas do estoque, que têm custo: use a lista da loja, explicada abaixo.

## Entrada dos clientes

Decisão do Will em 31/12/2026: a loja fica aberta para ver, e o login aparece durante a interação. A primeira versão pedia conta já na chegada e foi trocada antes de publicar, porque poderia afastar quem chega por um link.

### Quando o login aparece

Proposta do Claude, para o Will revisar:

| Ação | Pede conta? | Situação |
| --- | --- | --- |
| Ver notícias, produtos, preços e fotos; buscar e filtrar | Não | Pronto |
| Pôr no carrinho e mudar quantidade | Não. O carrinho fica no aparelho | Pronto |
| Finalizar pedido | Sim | O carrinho já convida a criar a conta. A exigência entra junto com o pagamento |
| Montar, editar e compartilhar fichário | Sim | Pronto |
| Participar de sorteio e ver o token | Sim | A aba já convida a criar a conta. A exigência entra junto com os sorteios |
| Minha conta e, no futuro, meus pedidos | Sim | Minha conta pronta |

Depois de entrar, a pessoa volta para onde estava: o carrinho, os sorteios ou a parte aberta.

### Endereço de entrega

Pedido do Will em 01/01/2027: adiantar o cadastro do endereço, com a localização correta.

- **Quando aparece:** logo depois de entrar, uma vez por aparelho, com **Agora não**. Também fica em **Minha conta**, para cadastrar, mudar ou apagar. Nenhuma forma de entrar traz o endereço completo sozinha.
- **Como funciona:** a pessoa digita o nome e o CEP. Só depois aparecem os outros campos, com rua, bairro, cidade e estado preenchidos. Faltam o número e o complemento.
- **Para o endereço sair certo:** cidade e estado ficam travados quando vêm do CEP; há **Sem número** e **Não sei o meu CEP**; um CEP que não existe pede confirmação antes de guardar. Se a busca de CEP falhar, dá para preencher à mão.
- **Comparação feita em 01/01/2027:** o [guia dos Correios](https://www.correios.com.br/enviar/precisa-de-ajuda/como-enderecar-suas-encomendas) pede nome, rua, número, bairro, CEP, cidade e estado, com complemento se houver e "s/n" sem número. A [Shopify](https://help.shopify.com/pt-BR/manual/checkout-settings/address-collection-preferences) usa os mesmos campos no Brasil, com número e bairro separados e obrigatórios. A [Baymard](https://baymard.com/blog/ecommerce-checkout-usability), que pesquisa compras online, recomenda preencher cidade e estado pelo CEP. Não consegui abrir as telas do Mercado Livre, da Liga Pokémon nem da MYP.
- **O que ficou de fora:** GPS e mapa, porque o envio é pelo endereço escrito, e a localização do celular é um dado a mais para proteger. CPF e telefone, que podem ser pedidos no fechamento do pedido se a transportadora exigir.
- **Para ligar:** rode uma vez [`supabase/11-enderecos.sql`](supabase/11-enderecos.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), antes de abrir o cadastro. Deve aparecer **Pronto**. Sem ele, o site funciona e só não mostra a parte do endereço.
- **Quem vê:** só a própria pessoa, pelo site. Você consegue ver pelo painel do Supabase. O backup semanal passa a ter endereços de clientes: guarde essa pasta com cuidado.
- **Ver um endereço antes de existir a tela de pedidos:** `SELECT u.email, e.* FROM privado.enderecos e JOIN auth.users u ON u.id = e.usuario_id;`
- **Custo:** nenhum. A busca é do [ViaCEP](https://viacep.com.br/), gratuito, que recebe só o CEP e pode bloquear uso em massa. Testado de verdade em 01/01/2027, com CEP de rua, de cidade inteira e inexistente.
- **Para a etapa de pagamento:** a Baymard também recomenda deixar comprar sem conta e oferecer a conta no fim. Vale decidir isso quando o pagamento for construído.

### Formas de entrar

| Forma de entrar | Custo | Observação |
| --- | --- | --- |
| Google | Grátis | Recomendada para abrir primeiro. O cliente não cria senha |
| Discord | Grátis | Sugestão: muitos jogadores de TCG já usam |
| E-mail e senha | Grátis com um Gmail da loja | Precisa do serviço de e-mail do passo 2, para confirmar a conta e trocar a senha |
| X | Cobrado por uso | O X não tem mais plano grátis. Sites que acompanham a tabela citam de US$ 0,001 a US$ 0,01 por consulta de usuário. Confira no painel do X |
| Facebook | Grátis | O botão já está pronto, mas a Meta tem um cadastro próprio, que não foi avaliado |

- **Quem manda é o painel do Supabase.** A página pergunta a ele se o cadastro está aberto e quais formas estão ligadas, e mostra só essas. A exceção é o X, que não aparece na resposta: ligue também `x: true` no `config.js`.
- **Mesma pessoa, uma conta só.** Quem criou a conta com senha e depois usa o Google com o mesmo e-mail confirmado cai na mesma conta. Isso vale para você: se o login da gestão usa o seu Gmail, quem entrar no seu Gmail também entra na gestão. Mantenha a verificação em duas etapas dele ligada.
- **Conta nova é sempre de cliente.** Entrar com Google, X ou Discord nunca dá acesso à gestão.
- **O que o visitante vê** continua limitado pelo `supabase/10-loja.sql`: só itens À venda, sem custo. Pedidos e sorteios, quando existirem, precisam exigir a conta também no banco, e não só na tela.
- **Privacidade e termos** ficam em `privacidade/`. O X exige o endereço deles. É um rascunho escrito pelo Claude, sem revisão de advogado.

### Abrir a entrada dos clientes

Até o passo 6, ninguém cria conta. O passo 6 abre o cadastro.

1. **Publique o código** (junte o PR) e rode o [`supabase/11-enderecos.sql`](supabase/11-enderecos.sql) uma vez.
2. **E-mails.** O envio padrão do Supabase só atende a equipe do projeto, 2 por hora. Crie um Gmail só da loja, ligue a verificação em duas etapas e gere uma **senha de app**. No Supabase, em Authentication > Emails > SMTP, preencha: servidor `smtp.gmail.com`, porta `587`, usuário e remetente com o Gmail da loja, e a senha de app. O Supabase começa com 30 e-mails por hora, e o Gmail comum tem um limite diário, de cerca de 100 a 150 segundo a Mailtrap. Quando houver domínio próprio, troque por um serviço como Resend ou Brevo.
3. **Endereços.** Em Authentication > URL Configuration, ponha `https://williantkawano.github.io/pokemon-tcg/entrar/` em **Site URL** e acrescente `https://williantkawano.github.io/pokemon-tcg/**` em **Redirect URLs**. Se a loja mudar de hospedagem, troque os dois.
4. **Google.** No [Google Auth Platform](https://console.cloud.google.com/auth/overview), crie um projeto, informe nome e e-mail da loja, escolha público **Externo** e **Publish app**. Em **Clients**, crie um cliente do tipo **Web application**, com origem `https://williantkawano.github.io` e endereço de retorno `https://vwmucistdqviqxqunlml.supabase.co/auth/v1/callback`. Copie o Client ID e o Client Secret para Authentication > Sign In / Providers > **Google**, no Supabase, e ligue. A tela do Google vai mostrar o endereço do Supabase, e não o nome da loja, até haver domínio próprio e verificação da marca.
5. **Discord e X, se quiser.**
   - Discord: em [discord.com/developers](https://discord.com/developers/applications), **New Application** > **OAuth2** > **Add Redirect**, com o mesmo endereço de retorno. Copie os dois códigos para o Supabase.
   - X: no painel de desenvolvedor do X, crie o aplicativo, ligue **Request email from users**, escolha **Web App**, use o mesmo endereço de retorno e informe `https://williantkawano.github.io/pokemon-tcg/privacidade/` (com `#termos` no fim para os termos). No Supabase, ligue **X / Twitter (OAuth 2.0)**, e não o Twitter antigo. Por fim, `x: true` no `config.js`.
6. **Abra o cadastro.** Antes, preencha `contato` no `config.js` com o e-mail da loja. Em Authentication > Sign In / Providers, ligue **Allow new users to sign up**, com **Confirm email** ligado, e ponha 8 como tamanho mínimo da senha. Os botões aparecem sozinhos.
7. **Teste** em uma janela anônima: crie uma conta com um e-mail que não seja o seu, monte um fichário e tente abrir a gestão. Ela deve dizer "Área da gestão".

Os segredos (Client Secret e senha de app) vão só no painel do Supabase. Nunca no Git, nem em mensagem para o Claude.

**Antes de divulgar para muita gente:** ligue a proteção contra robôs (CAPTCHA, que ainda exige um ajuste na tela), troque o logo e peça uma revisão da página de privacidade. Atenção às crianças: o ECA Digital, em vigor desde 17/03/2026, pede conta ligada a um responsável até 16 anos, regra que o Ministério da Justiça descreve para redes sociais. Confirme com um advogado se ela alcança a loja e os fichários.

## Aplicação do cliente

Desde 30/12/2026, a pedido do Will, há duas aplicações: a **gestão**, na raiz do site, e a **do cliente**, em `inicio/` (`https://williantkawano.github.io/pokemon-tcg/inicio/`). A página pede para não aparecer no Google, mas abre para quem tiver o link. Na gestão, o botão **App do cliente** (no celular, **Loja**), no alto da tela, abre a home em outra aba.

| Parte | O que faz |
| --- | --- |
| Notícias | Até quatro lançamentos, promoções, eventos ou avisos. Sem nenhuma no ar, mostra sozinha os cards que acabaram de chegar |
| Cards avulsos e Produtos selados | Busca, coleção, ordem, ficha com estado e idioma, e carrinho |
| Carrinho | Fica guardado só no aparelho e não reserva o produto. **Finalizar pedido está desligado** até o pagamento ser decidido |
| Fichário | Leva para `fichario/`, com a mesma conta |
| Sorteios | "Em breve", só com a explicação. Não gera token ainda |

**Para ligar:**

1. Rode uma vez [`supabase/10-loja.sql`](supabase/10-loja.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new), depois do 3, do 5 e do 8. Deve aparecer **Pronto**. Se aparecer **PARE**, nada foi mudado: mande a mensagem para o Claude. Sem ele, a home diz "Estamos preparando a loja".
2. Escolha o que vender: na ficha do item, na gestão, ponha o seu preço e mude a situação para **À venda**. Todo item começa como **Guardado**, que não aparece.
3. Escreva as notícias em `noticias/`. O botão **Notícias** fica no alto da gestão.
4. Se quiser os botões do YouTube e do WhatsApp no rodapé, preencha `canal` e `whatsapp` no `config.js`.

**Para pôr à venda, de uma vez, tudo que está Guardado e já tem preço**, cole isto no SQL Editor. Confira antes se não há nada que você prefira guardar:

```sql
UPDATE public.itens_estoque SET situacao = 'a_venda'
WHERE area = 'loja' AND tipo IN ('carta', 'selado') AND situacao = 'rascunho' AND preco > 0 AND quantidade > 0;
```

**Separação das duas aplicações:** desde 30/12/2026, a pedido do Will, o app do cliente não tem nenhum link para a gestão, nem quando o dono está com o login dele. O fichário é a mesma página nos dois lados: `fichario/` é o do cliente e `fichario/?gestao`, aberto pelo menu da gestão, mostra o menu das quatro seções só para o dono. A conta também é a mesma: quem entra em um lado já está dentro do outro, no mesmo navegador. Para ver o app como um cliente sem conta, use uma janela anônima.

**O que o cliente vê e o que não vê:** só item da loja, À venda, com preço e em estoque. Custo, caixa, histórico, coleção pessoal, bulk e a quantidade exata acima de 10 não saem do banco. O arquivo testa isso sozinho toda vez que é rodado.

**Antes de divulgar o endereço:**

- **Hospedagem:** o GitHub Pages não permite usar o site como loja virtual. Antes de vender, a aplicação do cliente precisa ir para outra hospedagem.
- **Marca:** troque o logo do Jake. A pokébola e o aparelho dos ícones também são ideias de outra empresa. Os desenhos ficam em `publico/icones.js`.
- **Conta de cliente:** siga "Abrir a entrada dos clientes", acima.
- **Sorteios:** mesmo grátis, precisam de autorização do Ministério da Fazenda, que só uma empresa pode pedir.

**Custo:** nenhum. Usa o mesmo Supabase grátis.

## Quem pode ver e mudar o quê

As regras ficam no banco, não só na tela. Mesmo quem mexer no endereço ou no código da página não passa por elas.

| Quem | Vê | Pode mudar |
| --- | --- | --- |
| Visitante sem conta | Notícias no ar e itens À venda, sem custo | Nada. O carrinho fica só no aparelho |
| Cliente com conta | O mesmo, mais os próprios fichários e o próprio endereço | Só os próprios fichários, o endereço e a própria conta. O carrinho fica só no aparelho |
| Dono | Tudo da loja, com custo, e a soma da demanda | Tudo da loja |

Toda conta nova é de cliente. Vira dono só quem entra na lista de donos, pelo SQL Editor. Quem acessa o painel do Supabase ou a chave secreta passa por cima dessas regras: não compartilhe.

**Ver quem é dono:**

```sql
SELECT u.email FROM privado.donos d JOIN auth.users u ON u.id = d.usuario_id;
```

**Dar acesso de dono** (a pessoa precisa ter conta; ela verá o custo e poderá mudar tudo):

```sql
INSERT INTO privado.donos (usuario_id)
SELECT id FROM auth.users WHERE lower(email) = lower('email@da-pessoa.com')
ON CONFLICT DO NOTHING RETURNING 'Acesso dado';
```

**Tirar o acesso** (a conta continua, como cliente). Não tire o seu:

```sql
DELETE FROM privado.donos WHERE usuario_id =
  (SELECT id FROM auth.users WHERE lower(email) = lower('email@da-pessoa.com'))
RETURNING 'Acesso tirado';
```

Se não aparecer "Acesso dado" ou "Acesso tirado", o e-mail não foi achado ou já estava assim. Para bloquear ou apagar a conta de um cliente, use [Authentication > Users](https://supabase.com/dashboard/project/_/auth/users). Ainda não existe um acesso de ajudante, que cuide do estoque sem ver o custo.

## Painel de demanda

A parte **Dashboard**, na seção Demanda da gestão, soma as cartas marcadas como **Procuro** nos fichários e compara com o estoque. Serve para decidir o que comprar e o que já dá para vender.

**Para somar os fichários de todas as pessoas**, rode uma vez [`supabase/7-demanda.sql`](supabase/7-demanda.sql) no [SQL Editor](https://supabase.com/dashboard/project/_/sql/new). Deve aparecer **Pronto**. Sem ele, o painel funciona só com os seus fichários e avisa isso.

| Parte | O que mostra |
| --- | --- |
| Números da demanda | Cartas procuradas, pessoas procurando, quanto da procura você atende hoje e quanto custaria comprar o que falta |
| Barras | Do mais ao menos procurado, por Pokémon, carta ou coleção. Azul é o que tem na loja, coral é o que falta. **Acumulado** é a ideia do Pareto: quanto da procura você cobre do primeiro até aquela linha. A linha tracejada marca onde passa de 80% |
| O que os números dizem | Onde focar, o que comprar primeiro, o que já dá para vender e um aviso quando há menos de 10 pessoas |
| Lista de cartas | O que comprar, o que já está na loja ou tudo. Toque em uma barra para ver só as cartas dela. |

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

O atalho soma só o que entrou desde a última planilha e não desfaz o que você mudou aqui. Não registre a mesma carta nos dois lugares, porque ela contaria em dobro.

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
| Falta preparar o preço dos EUA | Rode o `supabase/9-precos-selados.sql` |
| Falta preparar as fotos | Rode o arquivo que a mensagem indica: `5-fotos.sql` para cartas ou `8-imagens-selados.sql` para selados |
| Sem conexão com o Supabase | O projeto grátis pausa após cerca de uma semana com pouco uso. Reative no painel |
| Esqueci a senha | No Supabase, crie outro usuário e rode o passo 3 com o novo e-mail em `v_email` |

O plano grátis não faz backup. Use `7-Backup-da-nuvem.cmd`, na pasta `estoque-local`, uma vez por semana.

## Arquivos

| Arquivo | O que é |
| --- | --- |
| `index.html`, `estilo.css`, `app.js` | Telas, cores e funcionamento |
| `menu.js`, `menu.css` | Menu das quatro seções, com os ícones animados, e o visual do Financeiro |
| `financeiro.js` | Contas da margem de lucro |
| `demanda.js`, `especies.js` | Painel de demanda e os nomes dos Pokémon que ele usa para juntar as cartas |
| `comum.js` | Peças usadas pelas duas áreas: catálogo, imagens, busca de cartas e conexão |
| `publico/` | Base da área pública: menu, conta e visual |
| `fichario/` | Página dos fichários. O `exporta.js` cuida do botão Compartilhar |
| `inicio/` | Aplicação do cliente: home, catálogo, carrinho e sorteios |
| `entrar/` | Entrar, criar conta e Minha conta |
| `privacidade/` | Política de privacidade e termos de uso (rascunho) |
| `noticias/` | Página em que o dono escreve as notícias da home |
| `publico/icones.js` | Ícones da aplicação do cliente |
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
| `supabase/9-precos-selados.sql` | Busca todo dia o preço dos selados nos EUA. Rode uma vez no SQL Editor, depois do 3 e do 4 |
| `supabase/10-loja.sql` | Lista pública do que está à venda e as notícias, com teste de segurança. Rode uma vez no SQL Editor, depois do 3, do 5 e do 8 |
| `supabase/11-enderecos.sql` | Endereço de entrega dos clientes, com teste de segurança. Rode uma vez no SQL Editor, depois do 3 |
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
