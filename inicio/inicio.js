/* Aplicação do cliente: home com notícias, catálogo, carrinho e sorteios.
   Tudo da loja vem de duas funções do Supabase (supabase/10-loja.sql): loja_vitrine e loja_foto. As tabelas do estoque não são lidas aqui. */
(() => {
'use strict';
const { $, el, semAcento, reais, plural, tira, recado, guarda, conexao, validaConexao, imagens, noScrydex, noTamanho, quadro, doTcgdex, opcoes } = window.Comum;
const { icone } = window.Icones;

/* ---------- Partes do site ---------- */
const PARTES = [['inicio', 'Início', 'Início'], ['cards', 'Cards avulsos', 'Cards'], ['selados', 'Produtos selados', 'Selados'], ['fichario', 'Fichário', 'Fichário'], ['sorteios', 'Sorteios', 'Sorteios']];
const ATALHOS = { cards: 'Carta por carta, com estado e idioma', selados: 'Boosters, blisters, caixas e ETBs', fichario: 'Monte o seu e marque o que procura', sorteios: 'Gratuitos, pelo canal. Em breve' };
const ESTADOS = { NM: 'NM, quase nova', SP: 'SP, pouco usada', MP: 'MP, usada', HP: 'HP, muito usada', D: 'D, danificada' };
const IDIOMAS = { PT: 'Português', EN: 'Inglês', JP: 'Japonês', ZH: 'Chinês', ES: 'Espanhol', XX: 'Outro' };
const TIPOS = { lancamento: 'Lançamento', promocao: 'Promoção', evento: 'Evento', aviso: 'Aviso', sorteios: 'Sorteios' };
const NA_HOME = { carta: 10, selado: 4 }, POR_VEZ = 24;
const destino = id => id === 'fichario' ? '../fichario/' : '#' + id;

/* ---------- Desenhos ---------- */
const PONTOS = ['0,0 420,0 180,210', '420,0 760,0 610,190 180,210', '760,0 1000,0 1000,130 610,190', '0,0 180,210 0,400', '180,210 610,190 430,400 0,400', '610,190 1000,130 820,400 430,400', '1000,130 1000,400 820,400'];
const FUNDOS = {
  coral: ['#f58ba0', '#fbd0d8', '#e8738b', '#fac3cd', '#fde3e8', '#a9dbee', '#73c2df'], ouro: ['#f3cf6b', '#fbeab8', '#e2b53f', '#f8dd92', '#fdf3d3', '#f6c98f', '#e9a45f'],
  azul: ['#2d7ba2', '#25678a', '#1d4d66', '#1f5f80', '#1a4259', '#2a7196', '#163848'], roxo: ['#7c4bc4', '#8553cc', '#5b329a', '#6a3db0', '#7848bf', '#4b2885', '#3c1f6e'],
};
const FUNDO_DO_TIPO = { lancamento: 'coral', promocao: 'ouro', evento: 'azul', aviso: 'coral', sorteios: 'roxo' };
/* Só desenhos fixos daqui passam por estas duas funções. Texto do banco nunca vira HTML. */
const desenho = html => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
const facetas = cor => desenho(`<svg aria-hidden="true" class="fac" viewBox="0 0 1000 400" preserveAspectRatio="none">${PONTOS.map((p, i) => `<polygon points="${p}" fill="${FUNDOS[cor][i]}" stroke="${FUNDOS[cor][i]}" stroke-width="1"></polygon>`).join('')}</svg>`);
const tv = () => desenho('<svg aria-hidden="true" class="tv" viewBox="0 0 320 200"><path d="M0 0h296l24 24v176H24L0 176z" fill="#edf8fd"></path><path d="M0 0h140L60 110 0 70z" fill="#f3a9b7"></path><path d="M320 200H190l70-90 60 30z" fill="#8fd0e8"></path><path d="M122 58l86 42-86 42z" fill="#cb4562"></path></svg>');

/* ---------- Loja ---------- */
let sb = null, itens = [], noticias = [], estado = 'carregando';
const carrinho = new Map(Object.entries(guarda.ler('carrinho') ?? {}).map(([id, q]) => [Number(id), Number(q)]).filter(([id, q]) => id > 0 && q > 0 && Number.isInteger(q)));
const item = id => itens.find(i => i.id === id);
const fotos = new Map();
const foto = id => { if (!fotos.has(id)) { const p = Promise.resolve(sb.rpc('loja_foto', { item: id })).then(tira); p.catch(() => fotos.delete(id)); fotos.set(id, p); } return fotos.get(id); };
/* Mesma ordem da gestão: a foto da loja, o catálogo, a imagem escolhida e o segundo catálogo. */
function imagem(i, tamanho = 'low') {
  const minha = i.tem_foto ? [() => foto(i.id)] : [], externa = [() => noTamanho(i.imagem, tamanho)], legenda = i.nome + (i.id_impresso ? `\n${i.id_impresso}` : '');
  if (i.tipo === 'carta') return quadro(legenda, i.carta_id && !i.carta_id.startsWith('man-') ? [...minha, ...doTcgdex(i.carta_id, i.idioma, tamanho), ...externa, () => noTamanho(noScrydex(i.carta_id), tamanho)] : [...minha, ...externa]);
  const p = window.Selados.partes(i.sku ?? ''), logos = p ? ['pt', 'en'].map(l => Object.assign(async () => { const u = (await imagens(l, p.tcgdex)).logo; return u && u + '.webp'; }, { logo: true })) : [];
  const q = quadro(legenda, [...minha, ...externa, () => noTamanho(window.Selados.padrao(i.sku ?? ''), tamanho), ...logos]); q.classList.add('produto'); return q;
}
const linha = i => (i.tipo === 'carta' ? [i.id_impresso ?? i.colecao, i.acabamento !== 'Normal' && i.acabamento, i.estado, i.idioma] : [i.colecao, IDIOMAS[i.idioma], i.embalagem === 'A' && 'embalagem com avaria']).filter(Boolean).join(', ');
const botaoPor = (i, classe) => el('button', { className: classe, textContent: 'Pôr no carrinho', ariaLabel: `Pôr no carrinho: ${i.nome}`, onclick: () => muda(i.id, 1) });
const cartao = i => el('article', { className: 'item' }, el('button', { className: 'ver', onclick: () => abreFicha(i), ariaLabel: `Ver ${i.nome}` }, imagem(i)),
  el('div', { className: 'pe' }, el('h3', { textContent: i.nome }), el('p', { textContent: linha(i) }), el('span', { className: 'preco', textContent: reais(i.preco) }), botaoPor(i, 'quero')));
function abreFicha(i) {
  const d = $('ficha'), dados = i.tipo === 'carta'
    ? [['Coleção', i.colecao], ['Número', i.id_impresso], ['Acabamento', i.acabamento], ['Estado', ESTADOS[i.estado] ?? i.estado], ['Idioma', IDIOMAS[i.idioma] ?? i.idioma], ['Artista', i.artista]]
    : [['Coleção', i.colecao], ['Idioma', IDIOMAS[i.idioma] ?? i.idioma], ['Embalagem', { P: 'Perfeita', A: 'Com avaria' }[i.embalagem] ?? i.embalagem]];
  dados.push(['Em estoque', i.disponivel >= 10 ? '10 ou mais' : plural(i.disponivel, 'unidade', 'unidades')]);
  d.replaceChildren(el('div', {}, imagem(i, 'high'), el('div', { className: 'dados' }, el('h2', { id: 'fi-nome', textContent: i.nome }), el('span', { className: 'preco', textContent: reais(i.preco) }),
    el('dl', {}, ...dados.filter(([, v]) => v).flatMap(([t, v]) => [el('dt', { textContent: t }), el('dd', { textContent: v })])), botaoPor(i, 'bt'), el('button', { className: 'fecha', textContent: 'Fechar', onclick: () => d.close() }))));
  d.showModal(); d.scrollTop = 0;
}

/* ---------- Conta: ver a loja e encher o carrinho não pede login ---------- */
let logado = false;
/* "para" diz à tela de entrar por que a conta foi pedida e para onde voltar. */
const convite = (para, t) => el('a', { className: 'convite', href: `../entrar/?para=${para}`, textContent: t });
function pintaConta() {
  $('entrar').textContent = logado ? 'Minha conta' : 'Entrar'; $('entrar').href = logado ? '../entrar/?conta' : '../entrar/';
  $('s-conta').hidden = logado; pintaCarrinho();
}

/* ---------- Carrinho: fica só neste aparelho e não reserva o produto ---------- */
function muda(id, quanto) {
  const i = item(id), q = (carrinho.get(id) ?? 0) + quanto; if (!i) return;
  if (q > i.disponivel) return recado(i.disponivel === 1 ? 'Só temos uma unidade, e ela já está no seu carrinho.' : `Você já colocou as ${i.disponivel} unidades que pode levar por vez.`);
  if (q > 0) carrinho.set(id, q); else carrinho.delete(id);
  salvaCarrinho(); if (quanto > 0 && $('cesta').hidden) recado(`${i.nome} foi para o carrinho.`);
}
function salvaCarrinho() { guarda.por('carrinho', Object.fromEntries(carrinho)); pintaCarrinho(); }
function pintaCarrinho() {
  const n = [...carrinho.values()].reduce((a, b) => a + b, 0), l = [...carrinho].map(([id, q]) => [item(id), q]).filter(([i]) => i), foco = document.activeElement?.dataset?.passo;
  $('qtd').textContent = n; $('sacola').setAttribute('aria-label', `Carrinho, ${plural(n, 'item', 'itens')}`);
  const passo = (i, t, quanto, rotulo, trava) => { const b = el('button', { textContent: t, ariaLabel: `${rotulo}: ${i.nome}`, disabled: !!trava, onclick: () => muda(i.id, quanto) }); b.dataset.passo = i.id + t; return b; };
  $('cesta').replaceChildren(el('h2', { textContent: 'Seu carrinho', tabIndex: -1 }),
    ...(l.length ? [...l.map(([i, q]) => el('div', { className: 'linha' }, el('span', {}, el('b', { textContent: i.nome }), el('span', { textContent: `${reais(i.preco)}${linha(i) ? ', ' + linha(i) : ''}` })), passo(i, '−', -1, 'Tirar um'), el('b', { textContent: q }), passo(i, '+', 1, 'Pôr mais um', q >= i.disponivel))),
      el('p', { className: 'soma' }, el('span', { textContent: 'Total' }), el('span', { textContent: reais(l.reduce((s, [i, q]) => s + i.preco * q, 0)) })),
      el('p', { className: 'suave', textContent: 'O pagamento pelo site ainda está em preparação. O carrinho fica guardado neste aparelho, mas não reserva os produtos. O frete não está incluído.' }), el('button', { className: 'bt', textContent: 'Finalizar pedido, em breve', disabled: true }),
      ...(logado ? [] : [el('p', { className: 'suave' }, 'Para finalizar, você vai precisar de uma conta grátis. ', convite('comprar', 'Entrar ou criar conta'))])]
      : [el('p', { className: 'suave', textContent: n && estado !== 'pronto' ? 'Os produtos do seu carrinho aparecem quando a loja carregar.' : 'Ainda está vazio. Toque em Pôr no carrinho em um card ou produto.' })]));
  if (foco) ([...$('cesta').querySelectorAll('[data-passo]')].find(b => b.dataset.passo === foco && !b.disabled) ?? $('cesta').querySelector('h2')).focus();
}
/* Depois de ler a loja, tira do carrinho o que já foi vendido e diminui o que passou do estoque. */
function confereCarrinho() {
  let mudou = 0;
  for (const [id, q] of [...carrinho]) { const max = item(id)?.disponivel ?? 0; if (q > max) { mudou++; if (max) carrinho.set(id, max); else carrinho.delete(id); } }
  salvaCarrinho(); if (mudou) recado(mudou === 1 ? 'Um item do seu carrinho mudou, porque o estoque acabou ou diminuiu.' : `${mudou} itens do seu carrinho mudaram, porque o estoque acabou ou diminuiu.`);
}
function abreCarrinho(abre) { $('cesta').hidden = !abre; $('sacola').setAttribute('aria-expanded', abre); if (abre) $('cesta').querySelector('h2').focus({ preventScroll: true }); }

/* ---------- Notícias ---------- */
function slides() {
  const cartas = itens.filter(i => i.tipo === 'carta').slice(0, 3);
  const l = noticias.map(n => ({ ...n, itens: item(n.item_id) ? [item(n.item_id)] : [] }));
  /* Sem notícia escrita, a home mostra o que acabou de chegar. O fichário e os sorteios fecham a lista. */
  if (!l.length && cartas.length) l.push({ tipo: 'lancamento', titulo: 'Acabaram de chegar aos cards avulsos', texto: cartas.map(i => i.nome).filter((n, k, a) => a.indexOf(n) === k).join(', ') + '.', botao: 'Ver cards avulsos', destino: 'cards', itens: cartas });
  if (!l.length) l.push({ tipo: 'aviso', titulo: 'Monte o seu fichário e diga o que procura', texto: 'As cartas marcadas como Procuro mostram o que devemos trazer para a loja.', botao: 'Abrir o fichário', destino: 'fichario', itens: [] });
  l.length = Math.min(l.length, 4);
  l.push({ tipo: 'sorteios', titulo: 'Em breve, sorteios gratuitos para quem participa do canal', texto: 'Comente no vídeo, entre no site e receba o seu token.', botao: 'Conhecer os sorteios', destino: 'sorteios', itens: [] });
  return l;
}
function botaoDaNoticia(n) {
  if (!n.destino) return null;
  const fora = n.destino.startsWith('https://'); if (!fora && !PARTES.some(([id]) => id === n.destino)) return null;
  return el('a', { className: 'bt', textContent: n.botao || 'Saiba mais', href: fora ? n.destino : destino(n.destino), ...(fora ? { target: '_blank', rel: 'noopener noreferrer' } : {}) });
}
function pintaNoticias() {
  const l = slides(), escuro = n => ['azul', 'roxo'].includes(FUNDO_DO_TIPO[n.tipo]);
  const arte = n => n.itens.length ? n.itens.toReversed().map(i => imagem(i, 'high')) : n.tipo === 'evento' ? [tv()] : [el('div', { className: 'tk' }, icone({ sorteios: 'sorteios', promocao: 'selados', aviso: 'fichario' }[n.tipo] ?? 'cards'))];
  $('palco').replaceChildren(...l.map(n => el('article', { className: `slide corte ${escuro(n) ? 'escuro' : 'claro'}` }, facetas(FUNDO_DO_TIPO[n.tipo]), el('div', { className: 'txt' }, el('span', { className: 'tag', textContent: TIPOS[n.tipo] }), el('h2', { textContent: n.titulo }), n.texto ? el('p', { textContent: n.texto }) : null, botaoDaNoticia(n)), el('div', { className: 'leque', ariaHidden: 'true' }, ...arte(n)))));
  const vai = k => { [$('palco'), $('feed'), $('pontos')].forEach((c, q) => [...c.children].forEach((x, i) => q ? (x.querySelector('button') ?? x).setAttribute('aria-current', i === k) : x.classList.toggle('saiu', i !== k))); };
  $('feed').replaceChildren(...l.map((n, k) => el('li', {}, el('button', { onclick: () => vai(k) }, el('small', { textContent: TIPOS[n.tipo] }), n.titulo))));
  $('pontos').replaceChildren(...l.map((n, k) => el('button', { ariaLabel: `Notícia ${k + 1}: ${n.titulo}`, onclick: () => vai(k) }, el('i'))));
  vai(0);
}

/* ---------- Listas ---------- */
const acha = (tipo, q, colecao) => { const t = semAcento(q).split(/\s+/).filter(Boolean); return itens.filter(i => i.tipo === tipo && (!colecao || i.colecao === colecao) && t.every(x => i.chave.includes(x))); };
/* O que dizer quando não há nada para mostrar. */
function semNada(p, tipo, buscou) {
  if (estado === 'carregando') return p.replaceChildren('Carregando a loja…');
  if (estado === 'falhou') return p.replaceChildren('Não conseguimos carregar a loja. Confira a internet. ', el('button', { className: 'quero', textContent: 'Tentar de novo', onclick: carrega }));
  if (estado === 'preparando') return p.replaceChildren('Estamos preparando a loja. Volte em alguns dias.');
  const dica = el('a', { href: '../fichario/', textContent: 'Procuro no fichário' });
  if (buscou && tipo === 'carta') return p.replaceChildren('Nenhuma carta com esse nome. Marque como ', dica, ' para sabermos que você quer.');
  p.replaceChildren(buscou ? 'Nenhum produto com esse nome.' : tipo === 'carta' ? 'Nenhum card à venda agora. Volte em breve.' : 'Nenhum produto selado à venda agora. Volte em breve.');
}
function pintaHome() {
  for (const [tipo, caixa, nome] of [['carta', $('h-cards'), 'cards'], ['selado', $('h-selados'), 'produtos selados']]) {
    const q = tipo === 'carta' ? $('q-inicio').value : '', l = acha(tipo, q), total = itens.filter(i => i.tipo === tipo).length, p = caixa.querySelector('.vazio-aviso'), todos = caixa.querySelector('.ver-todos');
    caixa.querySelector('.grade').replaceChildren(...l.slice(0, NA_HOME[tipo]).map(cartao)); p.hidden = l.length > 0; if (!l.length) semNada(p, tipo, q.trim());
    todos.hidden = !total; todos.textContent = total === 1 ? 'Ver a lista' : `Ver todos os ${total} ${nome}`;
  }
  $('q-inicio').hidden = !itens.some(i => i.tipo === 'carta');
}
let tipoLista = 'carta', quantos = POR_VEZ;
const ORDENS = { menor: (a, b) => a.preco - b.preco, maior: (a, b) => b.preco - a.preco, nome: (a, b) => a.nome.localeCompare(b.nome, 'pt') };
function pintaLista() {
  const l = acha(tipoLista, $('q').value, $('q-colecao').value), ordem = ORDENS[$('q-ordem').value]; if (ordem) l.sort(ordem);
  const g = $('l-grade'); g.classList.toggle('selados', tipoLista === 'selado'); g.replaceChildren(...l.slice(0, quantos).map(cartao));
  $('l-conta').textContent = estado === 'pronto' ? plural(l.length, 'item', 'itens') : ''; $('l-vazio').hidden = l.length > 0; if (!l.length) semNada($('l-vazio'), tipoLista, $('q').value.trim() || $('q-colecao').value);
  $('l-mais').hidden = l.length <= quantos;
}
function preparaLista(tipo) {
  const escolhida = tipo === tipoLista ? $('q-colecao').value : '', nomes = [...new Set(itens.filter(i => i.tipo === tipo).map(i => i.colecao).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  if (tipo !== tipoLista) $('q').value = '';
  tipoLista = tipo; quantos = POR_VEZ; $('l-titulo').textContent = tipo === 'carta' ? 'Cards avulsos' : 'Produtos selados';
  $('q').placeholder = tipo === 'carta' ? 'Buscar carta, coleção ou artista' : 'Buscar produto ou coleção'; $('q').setAttribute('aria-label', $('q').placeholder);
  opcoes($('q-colecao'), [['', 'Todas as coleções'], ...nomes.map(n => [n])]); $('q-colecao').value = nomes.includes(escolhida) ? escolhida : ''; pintaLista();
}

/* ---------- Navegação ---------- */
let onde = null;
function vaiPara() {
  const pedido = location.hash.slice(1), id = PARTES.some(([p]) => p === pedido && p !== 'fichario') ? pedido : 'inicio', lista = id === 'cards' || id === 'selados', mudou = onde !== null && onde !== id;
  if ($('ficha').open) $('ficha').close(); abreCarrinho(false);
  if (mudou && id === 'cards' && onde === 'inicio' && $('q-inicio').value) { if (tipoLista !== 'carta') preparaLista('carta'); $('q').value = $('q-inicio').value; }
  onde = id; $('v-inicio').hidden = id !== 'inicio'; $('v-lista').hidden = !lista; $('v-sorteios').hidden = id !== 'sorteios';
  if (lista) preparaLista(id === 'cards' ? 'carta' : 'selado');
  for (const a of document.querySelectorAll('#nav a,#barra a')) if (a.dataset.parte === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  document.title = id === 'inicio' ? 'Dieiqui TCG' : `${PARTES.find(p => p[0] === id)[1]}, Dieiqui TCG`;
  if (mudou) { scrollTo(0, 0); if (id !== 'inicio') $(lista ? 'l-titulo' : 's-titulo').focus({ preventScroll: true }); }
  if (pedido === 'carrinho') { pintaCarrinho(); abreCarrinho(true); } /* volta de entrar/?para=comprar */
}
function pinta() { pintaNoticias(); pintaHome(); if (!$('v-lista').hidden) preparaLista(tipoLista); pintaCarrinho(); }

/* ---------- Começo ---------- */
async function carrega() {
  estado = 'carregando'; pintaHome(); if (!$('v-lista').hidden) pintaLista();
  try {
    const d = tira(await sb.rpc('loja_vitrine'));
    itens = d.itens.map(i => ({ ...i, preco: Number(i.preco), chave: semAcento([i.nome, i.colecao, i.id_impresso, i.artista].filter(Boolean).join(' ')) })); noticias = d.noticias; estado = 'pronto';
    confereCarrinho();
  } catch (e) { estado = e?.code === 'PGRST202' ? 'preparando' : 'falhou'; }
  pinta();
}
function monta() {
  const link = (id, nome) => { const a = el('a', { href: destino(id), className: 'cor-' + id }, icone(id), el('span', { textContent: nome })); a.dataset.parte = id; return a; };
  $('nav').replaceChildren(...PARTES.map(([id, nome]) => link(id, nome))); $('barra').replaceChildren(...PARTES.map(([id, , curto]) => link(id, curto)));
  $('atalhos').replaceChildren(...PARTES.filter(([id]) => ATALHOS[id]).map(([id, nome]) => el('a', { href: destino(id), className: 'cor-' + id }, el('i'), el('span', { className: 'quadro' }, icone(id)), el('span', {}, el('b', { textContent: nome }), el('small', { textContent: ATALHOS[id] })))));
  for (const x of document.querySelectorAll('[data-icone]')) x.append(icone(x.dataset.icone));
  for (const x of document.querySelectorAll('[data-facetas]')) x.prepend(facetas(x.dataset.facetas));
  /* Exemplo de folha do fichário: cartas do catálogo, não do estoque. */
  $('folha').replaceChildren(...[['sv03.5-006', 0], ['sv03.5-009', 0], ['sv03.5-003', 1], ['sv03.5-025', 0], ['sv03.5-094', 0], ['sv03.5-151', 1]].map(([id, quer]) => el('div', { ariaHidden: 'true' }, quadro('', [...doTcgdex(id, 'PT', 'low'), () => noTamanho(noScrydex(id), 'low')]), el('span', { className: 'marca-q' + (quer ? ' quer' : ''), textContent: quer ? 'Procuro' : 'Tenho' }))));
  /* Contatos opcionais do config.js: sem endereço, o botão não aparece. */
  const c = window.ESTOQUE_CONFIG ?? {};
  $('contatos').replaceChildren(...[[c.canal, 'Canal no YouTube', /^https:\/\/(www\.)?youtube\.com\//], [c.whatsapp && `https://wa.me/${String(c.whatsapp).replace(/\D/g, '')}`, 'Falar no WhatsApp', /^https:\/\/wa\.me\/\d{12,13}$/]].filter(([u, , certo]) => certo.test(u ?? '')).map(([href, textContent]) => el('a', { className: 'bt', href, textContent, target: '_blank', rel: 'noopener noreferrer' })));
}
monta(); vaiPara(); addEventListener('hashchange', vaiPara);
/* Entrar pelo topo volta à parte que estava aberta. */
$('entrar').addEventListener('click', () => { try { sessionStorage.setItem('estoque.volta', location.hash); } catch { /* sem memória: volta ao início */ } });
$('sacola').onclick = () => abreCarrinho($('cesta').hidden);
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('cesta').hidden) { abreCarrinho(false); $('sacola').focus(); } });
$('q-inicio').oninput = pintaHome; $('q').oninput = $('q-colecao').onchange = $('q-ordem').onchange = () => { quantos = POR_VEZ; pintaLista(); };
$('l-mais').onclick = () => { const antes = quantos; quantos += POR_VEZ; pintaLista(); $('l-grade').children[antes]?.querySelector('button').focus(); };
$('ficha').onclick = e => { if (e.target === $('ficha')) $('ficha').close(); };
$('ficha').addEventListener('close', window.Comum.soltaRecado);
/* Outra aba do navegador mexeu no carrinho. */
addEventListener('storage', e => { if (e.key !== 'estoque.carrinho') return; carrinho.clear(); for (const [id, q] of Object.entries(guarda.ler('carrinho') ?? {})) carrinho.set(Number(id), q); pintaCarrinho(); });

const c = conexao();
try { const v = validaConexao(c.url, c.chave); sb = window.supabase.createClient(v.url, v.chave); } catch { estado = 'preparando'; }
if (!sb) return pinta();
pinta(); carrega();
/* A loja é aberta para ver. A conta só é pedida nas ações que precisam dela: veja "Quando o login aparece" no LEIA-ME.md. */
sb.auth.onAuthStateChange((ev, s) => { logado = !!s; pintaConta(); });
})();
