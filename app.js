/* Estoque da loja. Guia em LEIA-ME.md.
   As peças comuns com a área pública ficam no comum.js.
   Partes: 1 utilidades · 2 imagens e referências · 3 conexão e login · 4 lista e gráfico · 5 ficha do item · 6 adicionar */
(() => {
'use strict';

const { $, el, numeros, semAcento, reais, inteiro, texto, guarda, dinheiro, mostraValor, opcoes, plural, tira, recado, soltaRecado, conexao, validaConexao, API, tcgdex, colecaoDaCarta, imagens, colecaoNoScrydex, noScrydex, noTamanho, quadro, doCatalogo, doTcgdex, listaColecoes, opcaoColecao, achaCartas, idImpresso, explicaCatalogo, DIA, buscaCotacoes, precoDeFora, emReais } = window.Comum;

/* ---------- 1. Utilidades ---------- */
const IDIOMAS = [['PT', 'Português'], ['EN', 'Inglês'], ['JP', 'Japonês'], ['ZH', 'Chinês'], ['ES', 'Espanhol'], ['XX', 'Outro']];
const ACABAMENTOS = [['Normal'], ['Reverse'], ['Holo'], ['Outro']];
const ESTADOS = [['NM', 'NM, quase nova'], ['SP', 'SP, pouco usada'], ['MP', 'MP, usada'], ['HP', 'HP, muito usada'], ['D', 'D, danificada']];
const SITUACOES = [['rascunho', 'Guardado'], ['a_venda', 'À venda'], ['reservado', 'Reservado'], ['vendido', 'Vendido']];
/* Onde o item fica. */
const areasDe = t => [['loja', t === 'selado' ? 'Produtos selados' : 'Estoque'], ['bulk', 'Bulk'], ['pessoal', 'Coleção pessoal']];
const FORMATOS = [['BT', 'Blister triplo'], ['B4', 'Blister quádruplo'], ['B1', 'Blister unitário'], ['ETB', 'ETB'], ['CX', 'Caixa de boosters'], ['BO', 'Booster avulso'], ['LT', 'Lata'], ['BX', 'Box ou coleção especial'], ['DK', 'Baralho'], ['OU', 'Outro']];
const MOVIMENTOS = [['entrada', 'Entrada'], ['venda', 'Venda'], ['contagem', 'Contagem'], ['devolucao', 'Devolução de cliente'], ['perda', 'Perda ou dano'], ['abertura', 'Abri o produto'], ['exclusao', 'Tirar tudo do estoque']];
const NOME_MOV = { ...Object.fromEntries(MOVIMENTOS), ajuste: 'Ajuste', exclusao: 'Retirada' };
const nomeDe = (lista, v) => (lista.find(x => x[0] === v) || [])[1] ?? v;


function explica(e) {
  if (['PGRST202', '42703'].includes(e?.code)) return 'Falta preparar o Supabase: rode o arquivo supabase/3-app.sql no SQL Editor. Se você já rodou antes, rode de novo: ele foi atualizado.';
  if (e?.code === '42501') return 'Este login não tem permissão para o estoque.';
  return window.Comum.explica(e);
}
const aoEnviar = (form, fazer) => window.Comum.aoEnviar(form, fazer, explica);

/* ---------- 2. Imagens e referências ---------- */
/* Fotos e imagens escolhidas, guardadas no Supabase. A sua foto vale mais que a imagem do catálogo e só é baixada quando aparece na tela.
   Cartas ficam em fotos_cartas, pelo código da carta. Selados ficam em fotos_selados, por coleção, formato e idioma, e aqui a chave deles começa com "sel:". */
const comFoto = new Set(), fotos = new Map(), externas = new Map(), pedidas = {}, semFotos = {};
const ARQUIVOS = { cartas: { tabela: 'fotos_cartas', campo: 'carta_id', pre: '' }, selados: { tabela: 'fotos_selados', campo: 'produto', pre: 'sel:' } };
const arquivoDe = chave => chave.startsWith('sel:') ? 'selados' : 'cartas';
function chaveDaImagem(i) {
  if (i.tipo === 'selado') { const p = window.Selados.partes(i.sku); return p && 'sel:' + p.produto; }
  return i.carta_id ?? null;
}
async function lerArquivo(qual) {
  const { tabela, campo, pre } = ARQUIVOS[qual]; semFotos[qual] = false;
  for (let ultima = ''; ;) {
    const { data, error } = await sb.from(tabela).select(`${campo},imagem,tem_foto`).gt(campo, ultima).order(campo).limit(1000);
    if (error) { if (['PGRST205', '42P01', '42501', '42703'].includes(error.code)) { semFotos[qual] = true; return; } throw error; }
    if (!data.length) return;
    for (const f of data) { if (f.tem_foto) comFoto.add(pre + f[campo]); if (f.imagem) externas.set(pre + f[campo], f.imagem); }
    ultima = data.at(-1)[campo];
  }
}
async function lerFotos() { comFoto.clear(); fotos.clear(); externas.clear(); await Promise.all([lerArquivo('cartas'), lerArquivo('selados')]); }
/* Junta os pedidos da mesma tela em uma leitura só. */
function foto(chave) {
  if (!fotos.has(chave)) {
    const qual = arquivoDe(chave), { tabela, campo, pre } = ARQUIVOS[qual];
    pedidas[qual] ??= { ids: [], p: new Promise(ok => setTimeout(ok, 20)).then(async () => {
      const { ids } = pedidas[qual]; pedidas[qual] = null;
      return new Map(tira(await sb.from(tabela).select(`${campo},foto`).in(campo, ids)).map(f => [pre + f[campo], f.foto]));
    }) };
    pedidas[qual].ids.push(chave.slice(pre.length));
    const p = pedidas[qual].p.then(m => m.get(chave)); p.catch(() => fotos.delete(chave)); fotos.set(chave, p);
  }
  return fotos.get(chave);
}
function imagemDoItem(i, tamanho = 'low') {
  const legenda = i.nome + (i.id_impresso ? `\n${i.id_impresso}` : ''), chave = chaveDaImagem(i);
  const minha = chave && comFoto.has(chave) ? [() => foto(chave)] : [], externa = chave ? [() => noTamanho(externas.get(chave), tamanho)] : [];
  if (i.tipo === 'carta' && i.carta_id && !i.carta_id.startsWith('man-')) {
    return quadro(legenda, [...minha, ...doTcgdex(i.carta_id, i.idioma, tamanho), ...externa, () => noTamanho(noScrydex(i.carta_id), tamanho)]);
  }
  if (i.tipo === 'selado' && chave) {
    /* Sua foto, a imagem escolhida, a imagem padrão do produto e, se nada servir, o logo da coleção. */
    const logos = ['pt', 'en'].map(l => Object.assign(async () => { const u = (await imagens(l, window.Selados.partes(i.sku).tcgdex)).logo; return u && u + '.webp'; }, { logo: true }));
    const q = quadro(legenda, [...minha, ...externa, () => noTamanho(window.Selados.padrao(i.sku), tamanho), ...logos]); q.classList.add('produto'); return q;
  }
  return quadro(legenda, [...minha, ...externa]);
}

/* ---------- Referência de preço de fora, em reais ----------
   Preço: TCGdex, média de 30 dias do Cardmarket (euro); sem ele, o TCGplayer (dólar).
   Cotação: Banco Central (venda); se não responder, Frankfurter. Nunca muda o seu preço. A regra está no comum.js. */
const refs = new Map(), semRef = new Set(), semResposta = new Set();
/* Selados têm duas referências: o preço dos EUA (TCGplayer, buscado todo dia pelo supabase/9-precos-selados.sql) e o que você viu no Brasil.
   Em refs fica a que vale para as contas: a do Brasil, se houver. As duas nunca se misturam no total estrangeiro nem no gráfico. */
const seladoFora = new Map(), noBrasil = new Map(), doBrasil = r => r?.fonte === 'brasil';
const estrangeira = i => i.tipo === 'selado' ? seladoFora.get(i.id) : refs.get(i.id);
function escolheRef(id) { const r = noBrasil.get(id) ?? seladoFora.get(id); if (r) refs.set(id, r); else refs.delete(id); }
let cotacoes = null, semTabela = false, semSelados = false;
const simbolo = m => m === 'USD' ? 'US$' : '€';
const dataCurta = d => d ? String(d).slice(0, 10).split('-').reverse().join('/') : '';
const temCatalogo = i => i.tipo === 'carta' && i.carta_id && !i.carta_id.startsWith('man-');
const velha = i => temCatalogo(i) && !semRef.has(i.id) && !(Date.now() - Date.parse(refs.get(i.id)?.consultado_em ?? 0) < DIA);
async function lerFonte(fonte, guardaEm) {
  for (let ultimo = 0; ;) {
    const p = tira(await sb.from('precos_atuais').select('*').eq('fonte', fonte).gt('item_id', ultimo).order('item_id').limit(1000));
    if (!p.length) return;
    /* Zero é um preço do Brasil que você apagou. */
    for (const r of p) if (r.valor_brl > 0) guardaEm.set(r.item_id, r); else guardaEm.delete(r.item_id);
    ultimo = p.at(-1).item_id;
  }
}
async function lerSelados() {
  await Promise.all([lerFonte('tcgcsv', seladoFora), lerFonte('brasil', noBrasil)]);
  for (const id of new Set([...seladoFora.keys(), ...noBrasil.keys()])) escolheRef(id);
}
async function lerReferencias() {
  try {
    await Promise.all([lerFonte('tcgdex', refs), lerSelados()]);
    semTabela = false;
  } catch (e) { if (['PGRST205', '42P01', '42501'].includes(e?.code)) semTabela = true; else throw e; }
}
/* Pede ao Supabase os preços dos EUA que faltam no dia, uma coleção por vez. Só relê se algo faltava ou se há item sem preço. */
async function buscaSelados() {
  if (semTabela || !itens.some(i => i.tipo === 'selado' && i.quantidade > 0)) return;
  for (let vez = 0; vez < 40; vez++) {
    const { data, error } = await sb.rpc('app_consultar_selados');
    if (error) { semSelados = error.code === 'PGRST202'; break; }
    semSelados = false; if (!data) break;
  }
  if (!carregado || semSelados) return;
  try { await lerSelados(); } catch { return; }
  dadosGrafico = null; for (const i of itens) if (i.tipo === 'selado') mostraRef(i);
  totalRef(); desenhaGrafico(); if (!$('t-financeiro').hidden) window.Financeiro.desenha();
  if ($('d').open && item()?.tipo === 'selado') precosDoSelado();
}
/* O preço é o mesmo em qualquer língua, mas nem toda carta existe em todas. As japonesas só existem em ja. */
async function cartaDoCatalogo(id) {
  for (const l of ['pt', 'en', 'ja']) { const c = `${l}/cards/${encodeURIComponent(id)}`, d = await tcgdex(c, true); if (d) return { d, link: API + c }; }
  return { d: null };
}
async function consulta(lista, aoAndar, parar = () => false) {
  cotacoes = await buscaCotacoes();
  const fila = [...lista], prontas = []; let feitas = 0, falhas = 0;
  const grava = async () => {
    const l = prontas.splice(0); if (!l.length) return;
    if (!semTabela) { const { error } = await sb.rpc('app_salvar_referencias', { dados: l }); if (error?.code === 'PGRST202' || error?.code === '42501') semTabela = true; else if (error) throw error; }
  };
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let i; !parar() && (i = fila.shift());) {
      try {
        const { d, link } = await cartaDoCatalogo(i.carta_id), p = precoDeFora(d, i.acabamento);
        if (p) {
          const r = { item_id: i.id, fonte: 'tcgdex', valor_brl: emReais(p, cotacoes), moeda: p.moeda, valor_original: p.valor, cotacao: cotacoes[p.moeda].v, cotacao_em: cotacoes[p.moeda].em, link };
          prontas.push(r); refs.set(i.id, { ...r, consultado_em: new Date().toISOString() });
        } else semRef.add(i.id);
      } catch { falhas++; semRef.add(i.id); semResposta.add(i.id); }
      aoAndar?.(++feitas, i);
      if (prontas.length >= 50) await grava();
    }
  }));
  await grava(); return falhas;
}
/* Um preço só: o seu; sem ele, a referência de fora, com "ref." no cartão e em azul na lista, para não confundir na venda. */
function pintaPreco(e, i) {
  if (e.dataset.custo) { e.dataset.preco = i.id; e.textContent = i.custo != null ? reais(i.custo) : 'Sem custo'; e.classList.toggle('longo', e.textContent.length > 11); e.classList.toggle('vazio', i.custo == null); e.title = i.custo != null ? 'Custo por unidade' : 'Informe o custo por unidade na ficha'; return e; }
  const r = refs.get(i.id), meu = i.preco != null; e.dataset.preco = i.id;
  e.textContent = meu ? reais(i.preco) : r ? reais(r.valor_brl) : 'Sem preço';
  e.classList.toggle('longo', e.textContent.length > 11); e.classList.toggle('estimado', !meu && !!r); e.classList.toggle('vazio', !meu && !r);
  e.title = meu ? 'Seu preço' : r ? `${doBrasil(r) ? 'Preço que você viu no Brasil' : 'Referência estrangeira'}. Você ainda não definiu o preço.` : '';
  return e;
}
/* Na aba Produtos selados, o cartão e a lista mostram o custo por unidade, a pedido do Will. O Dashboard e o Financeiro seguem com o preço. */
function pintaNaLista(e, i) { if (tipo === 'selado') e.dataset.custo = '1'; return pintaPreco(e, i); }
function mostraRef(i) { for (const e of document.querySelectorAll(`[data-preco="${i.id}"]`)) pintaPreco(e, i); }
function totalRef() {
  if (!noDashboard()) return;
  const l = doPainel().filter(estrangeira), t = l.reduce((s, i) => s + i.quantidade * estrangeira(i).valor_brl, 0), br = doPainel().filter(i => noBrasil.has(i.id));
  const cambio = m => l.map(estrangeira).filter(r => r.moeda === m).sort((a, b) => a.consultado_em < b.consultado_em ? 1 : -1)[0], eur = cambio('EUR'), usd = !eur && cambio('USD');
  const ultima = l.map(i => estrangeira(i).consultado_em).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1);
  $('r-total').textContent = l.length ? reais(t) : '–';
  $('r-ultima').textContent = ultima ? `Última consulta: ${new Date(ultima).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : '';
  maisValiosas();
  $('r-nota').textContent = [l.length && 'Preço com “ref.”, ou em azul na lista, é a referência estrangeira, usada quando falta o seu preço.',
    br.length && `Pelo preço que você viu no Brasil, ${plural(br.reduce((s, i) => s + i.quantidade, 0), 'produto selado vale', 'produtos selados valem')} ${reais(br.reduce((s, i) => s + i.quantidade * noBrasil.get(i.id).valor_brl, 0))}. Nos selados, ele é usado antes do preço de fora.`,
    eur && `Euro a R$ ${mostraValor(eur.cotacao)} em ${dataCurta(eur.cotacao_em)}.`,
    usd && `Dólar a R$ ${mostraValor(usd.cotacao)} em ${dataCurta(usd.cotacao_em)}.`,
    semTabela && 'Ainda sem histórico: rode de novo o arquivo supabase/3-app.sql.'].filter(Boolean).join(' ');
}
/* Atualiza sozinho o que está na tela e passou de 24 horas, e busca as cartas que nunca tiveram preço.
   O resto espera o botão. */
let vezRef = 0, todas = false;
async function atualizaVisiveis(lista) {
  const vez = ++vezRef, l = [...new Set([...lista, ...itens.filter(i => i.quantidade > 0 && precoVisto(i) == null)])].filter(velha); if (!l.length || todas) return totalRef();
  try { await consulta(l, (_, i) => { mostraRef(i); if (i.id === atual) forasteira(); if (tipo === 'pendente') esperaPendentes(); }, () => vez !== vezRef || todas); totalRef(); abas(); if (!$('t-financeiro').hidden) window.Financeiro.desenha();
    if (carregado) { dadosGrafico = null; desenhaGrafico(); }
    /* Chegou preço novo e a folha depende dele: arruma, se ninguém estiver com uma ficha aberta. */
    if (vez === vezRef && (ordem.por === 'preco' || tipo === 'pendente') && !$('d').open && !$('rapido').open) desenha(); }
  catch (e) { for (const i of l) { semRef.add(i.id); semResposta.add(i.id); mostraRef(i); } if (!noDashboard()) recado(e.message); else $('r-nota').textContent = e.message; }
}

/* ---------- 3. Conexão e login ---------- */
let sb = null, itens = [], carregado = false;
const TELAS = ['entrar', 'estoque', 'demanda', 'financeiro', 'adicionar'];
function tela(nome) {
  for (const t of TELAS) $('t-' + t).hidden = t !== nome;
  $('menu').hidden = $('submenu').hidden = $('acoes').hidden = nome === 'entrar'; abas();
  if (nome === 'adicionar') modo(modoAtual);
  if (nome !== 'entrar' && carregado) history.replaceState(null, '', '#' + onde());
}
function entrada(parte) {
  for (const p of ['f-conexao', 'f-login', 'bloqueio']) $(p).hidden = p !== parte;
  tela('entrar');
}
function bloqueio(titulo, texto) { $('b-titulo').textContent = titulo; $('b-texto').textContent = texto; entrada('bloqueio'); $('acoes').hidden = !sb; }

async function iniciar() {
  let c = conexao();
  if (!c) return entrada('f-conexao');
  try { c = validaConexao(c.url, c.chave); sb = window.supabase.createClient(c.url, c.chave, { auth: { detectSessionInUrl: false } }); }
  catch (e) { sb = null; entrada('f-conexao'); $('f-conexao').querySelector('.aviso').textContent = explica(e); return; }
  $('trocar').hidden = !guarda.ler('conexao');
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') { itens = []; dadosGrafico = null; vezGrafico++; chaveTopo = ''; for (const k of ['g-qtd', 'g-preco', 'g-tabela', 'n-topo']) $(k).replaceChildren(); carregado = false; todas = false; vezRef++; refs.clear(); seladoFora.clear(); noBrasil.clear(); comFoto.clear(); fotos.clear(); externas.clear(); semRef.clear(); semResposta.clear(); $('lista').replaceChildren(); window.Demanda.limpaTudo(); window.Financeiro.limpaTudo(); for (const d of ['d', 'rapido']) if ($(d).open) $(d).close(); entrada('f-login'); } });
  const { data } = await sb.auth.getSession();
  if (data.session) await abrir(); else entrada('f-login');
}
/* "alvo" é a parte do menu a abrir depois de carregar: a do endereço ou a que a pessoa tocou enquanto esperava. */
let alvo = null, abrindo = false;
async function abrir() {
  alvo ??= location.hash.slice(1); if (abrindo) return; abrindo = true;
  try {
    if (!tira(await sb.rpc('app_sou_dono'))) return bloqueio('Área da gestão', 'Esta parte é só para quem cuida da loja. Os seus fichários ficam na área pública, no link abaixo. Se você cuida da loja, libere este login com o arquivo supabase/3-app.sql.');
    tipo = FILTROS[alvo] ?? ''; tela('estoque');
    await carregar(); const parte = alvo; alvo = null;
    if (PARTES.includes(parte) || (FILTROS[parte] ?? '') !== tipo) ir(parte);
  } catch (e) { bloqueio('Não foi possível abrir o estoque', explica(e)); } finally { abrindo = false; }
}
const COLUNAS = 'id,sku,area,tipo,carta_id,nome,colecao,acabamento,estado,idioma,local,quantidade,custo,preco,situacao,formato,unidades_por_caixa,embalagem,referencia_eur,criado_em,atualizado_em,cartas(id_impresso,numero,artista,raridade)';
const achata = ({ cartas, ...i }) => {
  const x = { ...i, id_impresso: cartas?.id_impresso ?? null, numero: cartas?.numero ?? null, artista: cartas?.artista ?? null, raridade: cartas?.raridade ?? null };
  if (x.area === 'sayuri') x.area = 'pessoal'; /* Código de uma versão anterior, que separava essa coleção. */
  x.chave = semAcento([x.nome, x.id_impresso, x.colecao, x.artista, x.local, x.sku].join(' '));
  return x;
};
/* O Supabase entrega no máximo 1.000 linhas por vez, então lê em páginas pelo id. */
async function carregar() {
  const todos = [];
  for (let ultimo = 0; ;) {
    const p = tira(await sb.from('itens_estoque').select(COLUNAS).gt('id', ultimo).order('id').limit(1000));
    if (!p.length) break;
    todos.push(...p.map(achata)); ultimo = p.at(-1).id;
    if (!carregado) $('resumo').textContent = `Carregando… ${inteiro(todos.length)} itens`;
  }
  await lerReferencias(); await lerFotos();
  itens = todos; carregado = true; montaColecoes(); desenha(); buscaSelados();
}
/* Depois de gravar, relê só os itens afetados. */
async function reler(filtro) {
  const novos = tira(await filtro(sb.from('itens_estoque').select(COLUNAS))).map(achata);
  const m = new Map(itens.map(i => [i.id, i])); for (const n of novos) m.set(n.id, n);
  itens = [...m.values()]; dadosGrafico = null; montaColecoes(); desenha(); if (!$('t-demanda').hidden) window.Demanda.desenha(); if (!$('t-financeiro').hidden) window.Financeiro.desenha();
}

aoEnviar($('f-conexao'), async f => { const c = validaConexao(f.url.value, f.chave.value); guarda.por('conexao', c); f.chave.value = ''; await iniciar(); });
aoEnviar($('f-login'), async f => {
  tira(await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value }));
  f.senha.value = ''; await abrir();
});
$('trocar').onclick = () => { localStorage.removeItem('estoque.conexao'); location.reload(); };
$('b-tentar').onclick = () => sb ? abrir() : iniciar();
$('sair').onclick = async () => { const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) recado(explica(error)); };
/* Em Produtos selados, abre no cadastro de selado. Em Cartas avulsas, no de carta, lote ou fora do catálogo. */
function novo() { if (tipo === 'selado') modoAtual = 'selado'; else if (modoAtual === 'selado') modoAtual = 'carta'; tela('adicionar'); }
/* O ícone volta à página inicial: o Estoque de Cartas avulsas, sem busca nem filtros, no alto da página. */
$('inicio').onclick = ev => {
  if (!carregado || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault(); tipo = ''; for (const k of ['q', 'q-colecao', 'q-situacao']) $(k).value = '';
  tela('estoque'); volta(); scrollTo(0, 0);
};

/* ---------- 4. Lista do estoque ---------- */
let pagina = 1, tipo = '', visao = guarda.ler('visao') === 'tabela' ? 'tabela' : 'fotos', folha = guarda.ler('bolsos') || 9;
const POR_FOLHA = { 4: 12, 6: 24, 9: 36 }, POR_LISTA = 50;
if (!POR_FOLHA[folha]) folha = 9;
function montaColecoes() {
  const s = $('q-colecao'), v = s.value, nomes = [...new Set(itens.map(i => i.colecao).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  opcoes(s, [['', 'Todas as coleções'], ...nomes.map(n => [n])]); s.value = nomes.includes(v) ? v : '';
}
const ordemNumero = new Intl.Collator('pt', { numeric: true });
/* O preço é o mesmo do cartão: o seu ou, sem ele, a referência. */
const precoVisto = i => i.preco ?? refs.get(i.id)?.valor_brl;
/* O que comparar, os dois sentidos e se começa pelo segundo. */
const ORDENS = {
  recente: { valor: i => i.id, numero: true, sentidos: ['Antigas', 'Recentes'], inverte: true },
  nome: { valor: i => i.nome, sentidos: ['A a Z', 'Z a A'] },
  colecao: { valor: i => i.colecao, sentidos: ['A a Z', 'Z a A'] },
  id: { valor: i => i.id_impresso, sentidos: ['A a Z', 'Z a A'] },
  preco: { valor: i => tipo === 'selado' ? i.custo : precoVisto(i), numero: true, sentidos: ['Menor', 'Maior'], inverte: true },
  qtd: { valor: i => i.quantidade, numero: true, sentidos: ['Menor', 'Maior'], inverte: true },
};
let ordem = guarda.ler('ordem');
if (!Object.hasOwn(ORDENS, ordem?.por ?? '')) ordem = { por: 'recente', inverte: true };
/* Filtros do topo. Cada item mora em um só, e a coleção pessoal nunca entra nas contas da loja.
   Pendentes é só uma lista de tarefas: repete as cartas sem o seu preço e sem referência, até ganharem um. */
const pendente = i => i.tipo === 'carta' && precoVisto(i) == null && !velha(i) && !semResposta.has(i.id);
const ABAS = [['', i => i.area !== 'pessoal' && i.tipo !== 'selado'], ['pessoal', i => i.area === 'pessoal'],
  ['selado', i => i.area !== 'pessoal' && i.tipo === 'selado'], ['pendente', pendente]];
const naAba = i => ABAS.find(a => a[0] === tipo)[1](i);
/* O resumo com o gráfico fica no Dashboard, com escolha própria: estoque, coleção pessoal ou produtos selados, e a coleção. */
let resumoDe = '';
const noDashboard = () => !$('t-demanda').hidden;
const noResumo = i => ABAS.find(a => a[0] === resumoDe)[1](i);
const historicoDoPainel = () => itens.filter(i => noResumo(i) && (!$('r-colecao').value || i.colecao === $('r-colecao').value));
const doPainel = () => historicoDoPainel().filter(i => i.quantidade > 0);
/* Menu do topo: cada parte tem um endereço, que também fica no fim do link do site (#pessoal, #financeiro...). */
const PARTES = ['adicionar', 'adicionar-produto', 'demanda', 'financeiro'];
const FILTROS = { __proto__: null, cartas: '', pessoal: 'pessoal', pendentes: 'pendente', produtos: 'selado' };
const marcaMenu = window.Menu.monta($('menu'), $('submenu'), ir);
function onde() {
  if (!$('t-demanda').hidden) return 'demanda'; if (!$('t-financeiro').hidden) return 'financeiro';
  if (!$('t-adicionar').hidden) return tipo === 'selado' ? 'adicionar-produto' : 'adicionar';
  return Object.keys(FILTROS).find(k => FILTROS[k] === tipo);
}
function abas() {
  if (!$('t-entrar').hidden) return;
  marcaMenu(onde(), Object.fromEntries(Object.entries(FILTROS).map(([k, v]) => [k, itens.filter(i => i.quantidade > 0 && ABAS.find(a => a[0] === v)[1](i)).length])));
}
function ir(parte) {
  if (!carregado) { alvo = parte; return abrir(); }
  scrollTo(0, 0);
  if (parte === 'demanda') { tela('demanda'); painel(); desenhaGrafico(); return window.Demanda.abre({ sb, itens: () => itens, imagem: imagemDoItem, abreFicha, explica }); }
  if (parte === 'financeiro') { tela('financeiro'); return window.Financeiro.abre({ itens: () => itens, ref: id => refs.get(id), imagem: imagemDoItem, abreFicha }); }
  if (parte === 'adicionar-produto') { tipo = 'selado'; return novo(); }
  if (parte === 'adicionar') { if (tipo === 'selado') tipo = ''; return novo(); }
  tipo = FILTROS[parte] ?? ''; tela('estoque'); volta();
}
function filtrados() {
  const termos = semAcento($('q').value).split(/\s+/).filter(Boolean), col = $('q-colecao').value, sit = $('q-situacao').value;
  const r = itens.filter(i => {
    if (col && i.colecao !== col || !naAba(i) || !termos.every(t => i.chave.includes(t))) return false;
    if (sit === 'zero' ? i.quantidade > 0 : i.quantidade === 0) return false;
    if (sit === 'sempreco' && i.preco != null) return false;
    if (sit === 'bulk' && i.area !== 'bulk') return false;
    if (sit === 'semcaixa' && i.local) return false;
    if (['a_venda', 'reservado'].includes(sit) && i.situacao !== sit) return false;
    return true;
  });
  const { valor, numero } = ORDENS[ordem.por], s = ordem.inverte ? -1 : 1;
  /* Quem não tem o dado fica sempre no fim. Empates seguem coleção e número. */
  return r.sort((a, b) => {
    const x = valor(a), y = valor(b), fx = x == null || x === '', fy = y == null || y === '';
    return fx - fy || (fx ? 0 : s * (numero ? x - y : ordemNumero.compare(x, y))) || ordemNumero.compare(a.colecao ?? '', b.colecao ?? '') || ordemNumero.compare(a.numero ?? '', b.numero ?? '') || b.id - a.id;
  });
}
const versao = i => i.tipo === 'carta' ? [nomeDe(IDIOMAS, i.idioma), i.acabamento, i.estado].filter(Boolean).join(', ')
  : i.tipo === 'selado' ? [nomeDe(IDIOMAS, i.idioma), i.unidades_por_caixa > 1 && `${i.unidades_por_caixa} por caixa`, i.embalagem === 'avariada' && 'com avaria'].filter(Boolean).join(', ')
  : nomeDe(IDIOMAS, i.idioma) ?? '';
const soma = (l, f) => l.reduce((t, i) => t + f(i), 0);
function esperaPendentes() {
  const vivas = itens.filter(i => i.quantidade > 0 && i.tipo === 'carta' && precoVisto(i) == null), mudas = vivas.filter(i => semResposta.has(i.id)).length, buscando = vivas.filter(velha).length;
  $('pd-espera').textContent = [buscando && `Procurando o preço de mais ${plural(buscando, 'carta', 'cartas')}…`, mudas && `O catálogo não respondeu sobre ${plural(mudas, 'carta', 'cartas')}. Recarregue a página para tentar de novo.`].filter(Boolean).join(' ');
}
function painel() {
  $('pendentes').hidden = tipo !== 'pendente'; if (tipo === 'pendente') esperaPendentes();
  if (!noDashboard()) return abas();
  for (const b of $('r-de').children) b.setAttribute('aria-pressed', b.dataset.de === resumoDe);
  const s = $('r-colecao'), v = s.value, nomes = [...new Set(itens.filter(noResumo).map(i => i.colecao).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt'));
  opcoes(s, [['', 'Todas as coleções'], ...nomes.map(n => [n])]); s.value = nomes.includes(v) ? v : '';
  const vivos = doPainel(), produtos = resumoDe === 'selado', selados = vivos.filter(i => i.tipo === 'selado'), principais = produtos ? selados : vivos.filter(i => i.tipo !== 'selado'), ambos = vivos.filter(i => i.preco != null && i.custo != null);
  /* O lucro só aparece quando há item com preço e custo, e só conta esses. */
  const lucro = soma(ambos, i => i.quantidade * (i.preco - i.custo)), pago = soma(ambos, i => i.quantidade * i.custo), sinal = lucro < 0 ? 'queda' : 'alta';
  $('b-lucro').hidden = resumoDe === 'pessoal' || !ambos.length;
  $('n-lucro').textContent = (lucro > 0 ? '+' : '') + reais(lucro); $('n-lucro').className = $('n-pct').className = sinal;
  $('n-lucrot').textContent = `${plural(ambos.length, 'item', 'itens')} com preço e custo, sem taxas`;
  $('n-pct').textContent = pago ? `${lucro > 0 ? '+' : ''}${(lucro / pago * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%` : '';
  const recorte = s.value && ', ' + s.value;
  $('n-titulo').textContent = (produtos ? 'Produtos selados em estoque' : resumoDe === 'pessoal' ? 'Cartas na coleção pessoal' : 'Cartas em estoque') + recorte; $('n-ref').textContent = 'Referência estrangeira' + recorte;
  $('n-cartas').textContent = inteiro(soma(principais, i => i.quantidade));
  $('n-itens').textContent = plural(vivos.length, 'item diferente', 'itens diferentes') + (!produtos && selados.length ? `, com ${plural(soma(selados, i => i.quantidade), 'selado', 'selados')} à parte` : '');
  totalRef(); abas();
}
/* As dez cartas de maior preço, pelo valor que aparece no cartão. */
let chaveTopo = '';
function maisValiosas() {
  const l = doPainel().filter(i => precoVisto(i) > 0).sort((a, b) => precoVisto(b) - precoVisto(a) || b.id - a.id).slice(0, 10), chave = l.map(i => i.id + i.nome).join();
  $('b-topo').hidden = !l.length;
  if (chave === chaveTopo) { for (const i of l) mostraRef(i); return; }
  chaveTopo = chave;
  $('n-topo').replaceChildren(...l.map(i => el('li', {}, el('button', { onclick: () => abreFicha(i.id) }, imagemDoItem(i), el('span', {}, el('b', { textContent: i.nome }), el('small', { textContent: i.id_impresso ?? i.colecao ?? '' })), pintaPreco(el('strong'), i)))));
}
function desenha() {
  painel();
  desenhaGrafico();
  const r = filtrados(), fichario = visao === 'fotos', por = fichario ? POR_FOLHA[folha] : POR_LISTA, total = Math.max(1, Math.ceil(r.length / por));
  pagina = Math.min(Math.max(1, pagina), total);
  const mostra = r.slice((pagina - 1) * por, pagina * por);
  $('pagina').textContent = `Página ${inteiro(pagina)} de ${inteiro(total)}`;
  $('resumo').textContent = `${plural(r.length, 'item', 'itens')}, ${plural(soma(r, i => i.quantidade), 'unidade', 'unidades')}`;
  numeros($('p-numeros'), total, [pagina], p => vira(p - pagina));
  $('q-ordem').querySelector('[value=preco]').textContent = tipo === 'selado' ? 'Custo' : 'Preço';
  $('p-antes').disabled = pagina === 1; $('p-depois').disabled = pagina === total;
  $('v-fotos').setAttribute('aria-pressed', fichario); $('v-tabela').setAttribute('aria-pressed', visao === 'tabela');
  $('tamanhos').hidden = !fichario; for (const b of $('tamanhos').children) b.setAttribute('aria-pressed', Number(b.dataset.folha) === folha);
  setTimeout(atualizaVisiveis, 0, mostra);
  if (!r.length && itens.length) return $('lista').replaceChildren(el('p', { className: 'cartao misto', textContent: tipo === 'pendente' && !itens.some(i => i.quantidade > 0 && pendente(i)) ? 'Nenhuma carta pendente.' : 'Nenhum item com esses filtros. Limpe a busca ou escolha outra coleção.' }));
  if (!fichario) return $('lista').replaceChildren(tabela(mostra));
  /* Bolsos vazios só completam a última fileira. */
  const vazios = Array.from({ length: mostra.length ? (folha - mostra.length % folha) % folha : folha }, () => el('li', { className: 'livre' }, el('button', { className: 'bolso', onclick: novo }, el('b', { textContent: 'Bolso vazio' }), el('small', { textContent: tipo === 'selado' ? 'Adicionar produto' : 'Adicionar carta' }))));
  $('lista').replaceChildren(el('div', { className: 'folha' }, el('ul', { className: `grade g${folha}` }, ...mostra.map(bolso), ...vazios)));
}
/* Volta à primeira página sempre que um filtro muda. */
function volta() { pagina = 1; desenha(); }
const etiqueta = (t, cor) => t && el('span', { className: 'etiqueta ' + cor, textContent: t });
const etiquetaBulk = i => i.area === 'bulk' ? etiqueta('Bulk', 'rosa') : null;
const etiquetas = i => [etiqueta(i.idioma, 'rosa'), etiqueta(i.estado, 'ciano'), i.tipo === 'carta' && i.acabamento !== 'Normal' ? etiqueta(i.acabamento, 'ciano acab') : null, etiquetaBulk(i)];
/* Nome curto da raridade do catálogo, para caber inteiro no cartão. Comum, Incomum, Rara e o que não está aqui ficam sem etiqueta. */
const RARIDADES = [[/ilustração rara especial|special illustration/i, 'SAR'], [/ilustração rara|illustration rare/i, 'AR'], [/secret/i, 'Secreta'], [/hiper|hyper/i, 'Hiper'], [/shiny|brilhante/i, 'Shiny'], [/ace spec/i, 'ACE SPEC'],
  [/promo/i, 'Promo'], [/arte completa|full art/i, 'Full Art'], [/vstar/i, 'VSTAR'], [/vmax/i, 'VMAX'], [/holo( rare)? v$/i, 'V'], [/ultra/i, 'Ultra'], [/radia/i, 'Radiante']];
const raridadeCurta = i => RARIDADES.find(([r]) => r.test(i.raridade ?? ''))?.[1] ?? /\b(ex|EX)\b/.exec(i.nome)?.[1];
/* Acabamento e raridade ficam dentro do cartão, acima do código. Se não couberem lado a lado, descem de linha em vez de cortar. */
const tipos = i => i.tipo !== 'carta' ? null : el('span', { className: 'tipos' }, etiqueta(i.acabamento, 'acab'), etiqueta(raridadeCurta(i), 'raro'));
function bolso(i) {
  const b = el('button', { className: 'bolso', onclick: () => abreFicha(i.id) },
    imagemDoItem(i, folha === 4 ? 'high' : 'low'),
    el('span', { className: 'pe' }, el('b', { textContent: i.nome, title: i.nome }), pintaNaLista(el('strong'), i), tipos(i), i.id_impresso && el('small', { textContent: i.id_impresso }), i.colecao && el('small', { textContent: i.colecao, title: i.colecao }), i.artista && el('small', { textContent: i.artista, title: i.artista })));
  b.setAttribute('aria-label', `${[i.nome, i.tipo === 'carta' && i.acabamento, i.tipo === 'carta' && raridadeCurta(i), i.id_impresso ?? i.colecao].filter(Boolean).join(', ')}, ${i.quantidade} no estoque. Abrir ficha`);
  /* As etiquetas ficam fora do cartão, acima dele, sempre em uma linha. */
  return el('li', {}, el('div', { className: 'topo' }, etiqueta(i.idioma, 'rosa'), etiqueta(i.estado, 'ciano'), etiquetaBulk(i), el('span', { className: 'selo' + (i.quantidade ? '' : ' zero'), textContent: inteiro(i.quantidade) + '×' })), b);
}
/* Lista: uma linha baixa por item, com as ações à direita. A caixa só aparece se algum item da página tiver uma. */
function tabela(l) {
  const comCaixa = l.some(i => i.local);
  const cab = [['', ''], ['Carta', ''], ['Coleção', 'so-larga'], ...comCaixa ? [['Caixa', 'so-larga']] : [], ['Qtd.', 'num'], [tipo === 'selado' ? 'Custo' : 'Preço', 'num'], ['Ações', 'num']];
  const acao = (texto, curto, cor, fazer, i, inativo) => el('button', { className: cor, onclick: fazer, disabled: !!inativo, title: texto, ariaLabel: `${texto} ${i.nome}` }, el('span', { className: 'larga', textContent: texto }), el('span', { className: 'curta', textContent: curto }));
  return el('div', { className: 'tabela cartao misto' }, el('table', {}, el('thead', {}, el('tr', {}, ...cab.map(([t, c]) => el('th', { textContent: t, className: c })))),
    el('tbody', {}, ...l.map(i => el('tr', {}, el('td', {}, imagemDoItem(i)),
      el('td', { className: 'quem' }, el('button', { textContent: i.nome, title: i.nome, onclick: () => abreFicha(i.id) }), el('span', { className: 'topo' }, i.id_impresso && el('small', { textContent: i.id_impresso }), ...etiquetas(i))),
      el('td', { className: 'so-larga' }, el('span', { textContent: i.colecao ?? '' }), i.artista && el('small', { textContent: i.artista })),
      comCaixa ? el('td', { className: 'so-larga', textContent: i.local ?? '' }) : null,
      el('td', { className: 'num', textContent: inteiro(i.quantidade) }), pintaNaLista(el('td', { className: 'num' }), i),
      el('td', { className: 'acoes' }, el('div', {}, acao('Comprar', '+', 'ciano', () => abreRapido(i.id, 'entrada'), i), acao('Vender', '−', 'coral', () => abreRapido(i.id, 'venda'), i, !i.quantidade), acao('Editar', '✎', '', () => abreFicha(i.id), i))))))));
}
let espera;
$('q').oninput = () => { clearTimeout(espera); espera = setTimeout(volta, 150); };
for (const id of ['q-colecao', 'q-situacao']) $(id).onchange = volta;
function ordena(por, inverte) {
  ordem = { por, inverte }; guarda.por('ordem', ordem); mostraOrdem(); volta();
  if (por === 'preco' && tipo !== 'selado' && itens.some(i => i.quantidade > 0 && precoVisto(i) == null && temCatalogo(i) && !semRef.has(i.id))) recado('Algumas cartas ainda não têm preço e ficam no fim. Para buscar, abra Demanda > Dashboard e toque em Atualizar referências.');
}
function mostraOrdem() {
  const t = ORDENS[ordem.por].sentidos[+ordem.inverte]; $('q-ordem').value = ordem.por;
  $('q-sentido').textContent = `${ordem.inverte ? '↓' : '↑'} ${t}`; $('q-sentido').setAttribute('aria-label', `Sentido: ${t}. Tocar para inverter`);
}
$('q-ordem').onchange = () => ordena($('q-ordem').value, !!ORDENS[$('q-ordem').value].inverte);
$('q-sentido').onclick = () => ordena(ordem.por, !ordem.inverte);
mostraOrdem();
const vira = n => { pagina += n; desenha(); $('lista').scrollIntoView({ behavior: 'smooth' }); };
$('p-antes').onclick = () => vira(-1); $('p-depois').onclick = () => vira(1);
for (const b of $('tamanhos').children) b.onclick = () => { folha = Number(b.dataset.folha); guarda.por('bolsos', folha); volta(); };
$('v-fotos').onclick = () => { visao = 'fotos'; guarda.por('visao', visao); volta(); };
$('v-tabela').onclick = () => { visao = 'tabela'; guarda.por('visao', visao); volta(); };
$('r-tudo').onclick = async () => {
  if (todas) { todas = false; return; }
  const l = itens.filter(i => i.quantidade > 0 && temCatalogo(i) && !(Date.now() - Date.parse(refs.get(i.id)?.consultado_em ?? 0) < DIA));
  if (!l.length) return recado('As referências já foram atualizadas nas últimas 24 horas.');
  todas = true; let falhas = 0, erro;
  try { falhas = await consulta(l, (n, i) => { $('r-tudo').textContent = `Parar (${inteiro(n)} de ${inteiro(l.length)})`; mostraRef(i); }, () => !todas); }
  catch (e) { erro = explica(e); }
  todas = false; dadosGrafico = null; $('r-tudo').textContent = 'Atualizar referências'; if (!carregado) return; desenha(); totalRef();
  recado(erro ?? (falhas ? `Referências atualizadas, mas ${plural(falhas, 'carta falhou', 'cartas falharam')}. Tente de novo mais tarde.` : 'Referências atualizadas.'));
};
/* Baixa o que está na tela: o estoque filtrado, a lista da demanda ou a do financeiro. */
function planilhaEstoque() {
  return { nome: 'estoque-app', cabecalho: ['Pokémon', 'Quantidade', 'ID da carta', 'Coleção', 'Artista', 'Idioma', 'Acabamento', 'Estado', 'Caixa', 'Custo', 'Preço', 'Situação', 'Aba', 'Código', 'Referência estrangeira (R$)', 'Referência de', 'Preço visto no Brasil (R$)'],
    linhas: filtrados().map(i => [i.nome, i.quantidade, i.id_impresso, i.colecao, i.artista, nomeDe(IDIOMAS, i.idioma), i.acabamento, i.estado, i.local, i.custo, i.preco, nomeDe(SITUACOES, i.situacao), nomeDe(areasDe(i.tipo), i.area), i.sku, estrangeira(i)?.valor_brl, dataCurta(estrangeira(i)?.consultado_em), noBrasil.get(i.id)?.valor_brl]) };
}
$('baixar').onclick = () => {
  /* Texto que começa com =, +, - ou @ ganha apóstrofo, para o Excel não tratar como fórmula. */
  const c = v => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'"); return `"${s.replace(/"/g, '""')}"`; };
  const { nome, cabecalho, linhas } = !$('t-demanda').hidden ? window.Demanda.planilha() : !$('t-financeiro').hidden ? window.Financeiro.planilha() : planilhaEstoque();
  const u = URL.createObjectURL(new Blob(['\ufeff' + [cabecalho.join(';'), ...linhas.map(l => l.map(c).join(';'))].join('\r\n') + '\r\n'], { type: 'text/csv' }));
  el('a', { href: u, download: `${nome}_${new Date().toLocaleDateString('sv')}.csv` }).click(); setTimeout(() => URL.revokeObjectURL(u), 1e4);
};

/* ---------- Gráfico: quantidade e referência estrangeira ao longo do tempo ----------
   Quantidade: soma das movimentações. Preço: última referência conhecida de cada item naquele dia, vezes a quantidade.
   Nada é estimado: a linha começa no primeiro registro e na primeira referência. */
let dadosGrafico = null, vezGrafico = 0, periodo = { por: guarda.ler('periodo') || 'dia', de: null, ate: null };
const PERIODOS = { dia: 'Dia', mes: 'Mês', ano: 'Ano' };
if (!Object.hasOwn(PERIODOS, periodo.por)) periodo.por = 'dia';
const formatoDia = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }), diaDe = t => formatoDia.format(new Date(t));
const somaDias = (d, n) => { const x = new Date(d + 'T00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const diaBr = d => d.split('-').reverse().join('/');
async function leTudo(consultaDe) {
  const tudo = [];
  for (let ultimo = 0; ;) { const p = tira(await consultaDe().gt('id', ultimo).order('id').limit(1000)); if (!p.length) return tudo; tudo.push(...p); ultimo = p.at(-1).id; }
}
async function leGrafico() {
  const [mov, precos] = await Promise.all([
    leTudo(() => sb.from('movimentacoes').select('id,item_id,quantidade,ocorrido_em')),
    leTudo(() => sb.from('precos_referencia').select('id,item_id,valor_brl,dia').in('fonte', ['tcgdex', 'tcgcsv'])).catch(e => { if (['PGRST205', '42P01', '42501'].includes(e?.code)) return []; throw e; })]);
  const ordena = l => l.sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.id - b.id);
  return { mov: ordena(mov.map(m => ({ ...m, dia: diaDe(m.ocorrido_em) }))), precos: ordena(precos) };
}
/* Último dia do dia, mês ou ano em que "d" está. */
function fimDe(d, por) {
  if (por === 'dia') return d;
  if (por === 'ano') return d.slice(0, 4) + '-12-31';
  return new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7), 0)).toISOString().slice(0, 10);
}
function pontos({ mov, precos }, ids) {
  mov = mov.filter(m => ids.has(m.item_id)); precos = precos.filter(p => ids.has(p.item_id));
  if (!mov.length) return { l: [] };
  const hoje = diaDe(Date.now()), inicio = mov[0].dia, ate = periodo.ate && periodo.ate < hoje ? periodo.ate : hoje;
  /* Sem data inicial: 30 dias, 12 meses ou tudo. */
  const padrao = { dia: somaDias(ate, -29), mes: new Date(Date.UTC(+ate.slice(0, 4), +ate.slice(5, 7) - 12, 1)).toISOString().slice(0, 10), ano: inicio }[periodo.por];
  const de = [periodo.de || padrao, inicio].sort()[1];
  const l = [], qtd = new Map(), valor = new Map(); let a = 0, b = 0;
  if (de > ate) return { l, inicio };
  for (let d = de; d <= ate; d = somaDias(fimDe(d, periodo.por), 1)) {
    const fim = [fimDe(d, periodo.por), ate].sort()[0];
    for (; a < mov.length && mov[a].dia <= fim; a++) qtd.set(mov[a].item_id, (qtd.get(mov[a].item_id) ?? 0) + mov[a].quantidade);
    for (; b < precos.length && precos[b].dia <= fim; b++) valor.set(precos[b].item_id, Number(precos[b].valor_brl));
    const vivos = [...qtd].filter(x => x[1] > 0), com = vivos.filter(x => valor.has(x[0]));
    l.push({ dia: fim, qtd: soma(vivos, x => x[1]), preco: b ? soma(com, x => x[1] * valor.get(x[0])) : null, com: com.length, itens: vivos.length });
    if (l.length > 400) return { l, inicio, demais: true };
  }
  return { l, inicio, primeira: precos[0]?.dia };
}
const nomeCurto = d => periodo.por === 'ano' ? d.slice(0, 4) : periodo.por === 'mes' ? `${d.slice(5, 7)}/${d.slice(0, 4)}` : diaBr(d).slice(0, 5);
const nomeLongo = d => periodo.por === 'dia' ? diaBr(d) : `${nomeCurto(d)}, até ${diaBr(d)}`;
const compacto = v => v >= 1e4 ? v.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }) : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const svg = (tag, attrs = {}, ...filhos) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); e.append(...filhos.filter(f => f != null)); return e; };
/* Um gráfico de linha com a área preenchida. O de quantidade e o de preço usam as mesmas datas. */
function plota(l, campo, largura) {
  const alt = 112, esq = 34, dir = 12, topo = 10, base = alt - 18, max = Math.max(0, ...l.map(p => p[campo] ?? 0)) || 1;
  const bruto = max / 3, pot = 10 ** Math.floor(Math.log10(bruto)), passo = Math.max([1, 2, 5, 10].find(k => k * pot >= bruto) * pot, campo === 'qtd' ? 1 : 0), teto = Math.ceil(max / passo - 1e-9) * passo;
  const faixa = (largura - esq - dir) / l.length, x = k => esq + faixa * (k + .5), y = v => base - v / teto * (base - topo);
  const s = svg('svg', { width: largura, height: alt, viewBox: `0 0 ${largura} ${alt}`, class: campo === 'qtd' ? 'g-qtd' : 'g-preco', role: 'img', tabindex: 0 });
  for (let v = 0; v <= teto + passo / 2; v += passo) s.append(svg('line', { x1: esq, x2: largura - dir, y1: y(v), y2: y(v), class: 'g-grade' }), svg('text', { x: esq - 6, y: y(v) + 3, class: 'g-eixo', 'text-anchor': 'end' }, compacto(v)));
  const salto = Math.ceil(l.length / Math.max(1, Math.floor((largura - esq - dir) / 58)));
  l.forEach((p, k) => { if ((l.length - 1 - k) % salto === 0) s.append(svg('text', { x: x(k), y: alt - 5, class: 'g-eixo', 'text-anchor': 'middle' }, nomeCurto(p.dia))); });
  s.append(svg('line', { class: 'g-guia', y1: topo, y2: base, x1: -9, x2: -9 }));
  const vale = l.map((p, k) => [k, p[campo]]).filter(p => p[1] != null);
  if (vale.length > 1) {
    const linha = vale.map(([k, v]) => `${x(k)} ${y(v)}`).join('L'), id = 'g-fundo-' + campo;
    s.append(svg('defs', {}, svg('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, svg('stop', { offset: 0, class: 'g-forte' }), svg('stop', { offset: 1, class: 'g-fraco' }))),
      svg('path', { class: 'g-area', fill: `url(#${id})`, d: `M${x(vale[0][0])} ${base}L${linha}L${x(vale.at(-1)[0])} ${base}z` }), svg('path', { class: 'g-linha', d: 'M' + linha }));
  }
  /* Com pouco espaço, só o último ponto aparece; os outros surgem ao tocar. */
  for (const [k, v] of vale) s.append(svg('circle', { class: 'g-ponto' + (faixa < 30 && k !== l.length - 1 ? ' g-some' : ''), 'data-k': k, cx: x(k), cy: y(v), r: 4 }));
  return { s, x, faixa, esq };
}
async function desenhaGrafico() {
  if (!noDashboard()) return;
  const vez = ++vezGrafico, caixa = $('grafico'), dica = $('g-dica'), casa = { qtd: $('g-qtd'), preco: $('g-preco') };
  const avisa = t => { dica.hidden = true; casa.qtd.replaceChildren(el('p', { className: 'g-vazio', textContent: t })); casa.preco.replaceChildren(); $('g-dif-qtd').textContent = $('g-dif-preco').textContent = ''; $('g-numeros').hidden = true; };
  for (const b of $('g-por').children) b.setAttribute('aria-pressed', b.dataset.por === periodo.por);
  let dados = dadosGrafico;
  try { if (!dados) dados = await leGrafico(); } catch (e) { if (vez === vezGrafico) avisa(explica(e)); return; }
  if (vez !== vezGrafico) return;
  dadosGrafico = dados;
  const { l, inicio, primeira, demais } = pontos(dados, new Set(historicoDoPainel().map(i => i.id)));
  if (demais) return avisa('O período tem mais de 400 dias. Escolha datas mais próximas ou agrupe por mês.');
  if (!inicio) return avisa('Ainda não há movimentações com esses filtros.');
  if (!l.length) return avisa(`Não há registros nesse período. Eles começam em ${diaBr(inicio)}.`);
  const largura = Math.max(200, casa.qtd.clientWidth), temPreco = l.some(p => p.preco != null);
  /* Quanto mudou entre o primeiro e o último ponto do gráfico. */
  const muda = (campo, formata) => { const v = l.map(p => p[campo]).filter(x => x != null); if (v.length < 2) return ''; const d = Math.round((v.at(-1) - v[0]) * 100) / 100; return d ? `${d > 0 ? '▲ +' : '▼ −'}${formata(Math.abs(d))} no período` : 'sem mudança no período'; };
  $('g-dif-qtd').textContent = muda('qtd', inteiro); $('g-dif-preco').textContent = muda('preco', reais);
  const gs = [plota(l, 'qtd', largura)]; if (temPreco) gs.push(plota(l, 'preco', largura));
  gs[0].s.setAttribute('aria-label', `Quantidade em estoque de ${diaBr(l[0].dia)} a ${diaBr(l.at(-1).dia)}. No fim: ${inteiro(l.at(-1).qtd)}. Use as setas para ver cada data.`);
  gs[1]?.s.setAttribute('aria-label', `Referência estrangeira de ${diaBr(l[0].dia)} a ${diaBr(l.at(-1).dia)}. No fim: ${l.at(-1).preco == null ? 'sem dado' : reais(l.at(-1).preco)}. Use as setas para ver cada data.`);
  let foco = -1;
  const linhaDica = (cls, v, t) => el('span', { className: cls }, el('b', { textContent: v }), ' ' + t);
  function mostra(k, g) {
    foco = Math.min(Math.max(0, k), l.length - 1); const p = l[foco];
    for (const o of gs) { const c = o.x(foco), guia = o.s.querySelector('.g-guia'); guia.setAttribute('x1', c); guia.setAttribute('x2', c); for (const m of o.s.querySelectorAll('[data-k]')) m.classList.toggle('ativo', +m.dataset.k === foco); }
    dica.replaceChildren(...[el('small', { textContent: nomeLongo(p.dia) }), linhaDica('k-qtd', inteiro(p.qtd), p.qtd === 1 ? 'unidade' : 'unidades'), p.preco == null ? linhaDica('k-preco', '–', 'sem referência ainda') : linhaDica('k-preco', reais(p.preco), 'de referência'), p.preco == null ? null : el('small', { textContent: `${inteiro(p.com)} de ${plural(p.itens, 'item', 'itens')} com referência` })].filter(Boolean));
    dica.hidden = false;
    const c = g.s.parentNode.offsetLeft + g.x(foco), w = dica.offsetWidth; dica.style.left = `${c + 12 + w > caixa.clientWidth ? Math.max(0, c - 12 - w) : c + 12}px`; dica.style.top = `${g.s.parentNode.offsetTop + 6}px`;
  }
  function some() { dica.hidden = true; foco = -1; for (const o of gs) { const guia = o.s.querySelector('.g-guia'); guia.setAttribute('x1', -9); guia.setAttribute('x2', -9); for (const m of o.s.querySelectorAll('.ativo')) m.classList.remove('ativo'); } }
  for (const g of gs) {
    g.s.onpointermove = g.s.onpointerdown = ev => mostra(Math.floor((ev.clientX - g.s.getBoundingClientRect().left - g.esq) / g.faixa), g);
    g.s.onpointerleave = ev => { if (ev.pointerType === 'mouse') some(); }; g.s.onblur = some;
    g.s.onkeydown = ev => { const n = { ArrowLeft: -1, ArrowRight: 1 }[ev.key]; if (n) { ev.preventDefault(); mostra(foco < 0 ? l.length - 1 : foco + n, g); } else if (ev.key === 'Escape') some(); };
  }
  some();
  casa.qtd.replaceChildren(gs[0].s, el('p', { textContent: `Registros desde ${diaBr(inicio)}.` }));
  casa.preco.replaceChildren(gs[1]?.s ?? el('p', { className: 'g-vazio', textContent: primeira ? 'Nenhuma referência guardada até o fim deste período.' : 'Ainda não há referências guardadas. Toque em Atualizar referências para começar o histórico.' }),
    primeira ? el('p', { textContent: `Referências desde ${diaBr(primeira)}. Soma só os itens que já tinham uma na data.` }) : '');
  const td = (t, num) => el('td', { textContent: t, className: num ? 'num' : '' });
  $('g-numeros').hidden = false;
  $('g-tabela').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...['Data', 'Quantidade', 'Referência', 'Itens com referência'].map((t, k) => el('th', { textContent: t, className: k ? 'num' : '' })))),
    el('tbody', {}, ...l.toReversed().map(p => el('tr', {}, td(nomeLongo(p.dia)), td(inteiro(p.qtd), true), td(p.preco == null ? '–' : reais(p.preco), true), td(p.preco == null ? '–' : `${inteiro(p.com)} de ${inteiro(p.itens)}`, true))))));
}
for (const b of $('r-de').children) b.onclick = () => { resumoDe = b.dataset.de; painel(); desenhaGrafico(); };
$('r-colecao').onchange = () => { painel(); desenhaGrafico(); };
for (const b of $('g-por').children) b.onclick = () => { periodo.por = b.dataset.por; guarda.por('periodo', periodo.por); desenhaGrafico(); };
for (const k of ['de', 'ate']) $('g-' + k).onchange = () => { periodo[k] = $('g-' + k).value || null; if (periodo.de && periodo.ate && periodo.de > periodo.ate) return recado('A data inicial precisa vir antes da final.'); desenhaGrafico(); };
let esperaTela; addEventListener('resize', () => { if (!carregado || !noDashboard()) return; clearTimeout(esperaTela); esperaTela = setTimeout(desenhaGrafico, 200); });

/* ---------- 5. Ficha do item ---------- */
let atual = null;
const item = () => itens.find(i => i.id === atual);
opcoes($('f-mov').elements.tipo, MOVIMENTOS); opcoes($('f-ficha').elements.situacao, SITUACOES);
for (const f of [$('f-corrige'), $('f-novo')]) { opcoes(f.elements.idioma, IDIOMAS); opcoes(f.elements.acabamento, ACABAMENTOS); opcoes(f.elements.estado, ESTADOS); }
opcoes($('f-novo').elements.formato, FORMATOS);

function abreFicha(id) {
  atual = id; const i = item(); if (!i) return;
  for (const a of $('d').querySelectorAll('.aviso')) a.textContent = '';
  $('f-mov').reset(); $('f-mov').elements.tipo.value = i.quantidade ? 'venda' : 'entrada'; ajustaMov();
  mostraFoto();
  preencheFicha(); preencheSelado(); topo(); historico(); refsAnteriores();
  if (!$('d').open) $('d').showModal();
  $('d').scrollTop = 0;
}
/* Parte de cima e correção: podem mudar depois de cada gravação. */
function topo() {
  const i = item();
  $('d-nome').textContent = i.nome; $('d-qtd').textContent = inteiro(i.quantidade); $('d-qtdt').textContent = `${i.quantidade === 1 ? 'unidade' : 'unidades'} ${{ loja: 'no estoque', bulk: 'no bulk', pessoal: 'na coleção pessoal' }[i.area]}`;
  $('d-versao').textContent = versao(i);
  $('d-ref').textContent = i.tipo === 'carta' ? 'Nome, ID, coleção e artista mudam em todas as versões desta carta.' : '';
  forasteira(); precosDoSelado();
  const mv = $('f-mover').elements; $('f-mover').hidden = !i.quantidade; opcoes(mv.area, areasDe(i.tipo).filter(([a]) => a !== i.area && !(a === 'loja' && i.tipo === 'lote')));
  mv.quantidade.max = i.quantidade; mv.quantidade.value = i.quantidade;
  const c = $('f-corrige'); c.hidden = i.tipo !== 'carta' || !i.quantidade;
  const e = c.elements; e.idioma.value = i.idioma ?? 'XX'; e.acabamento.value = i.acabamento ?? 'Outro'; e.estado.value = i.estado ?? 'NM'; e.quantidade.max = i.quantidade; e.quantidade.value = i.quantidade;
}
function forasteira() {
  const i = item(), r = i && refs.get(i.id); $('d-fora').hidden = !i || !temCatalogo(i); if (!i) return;
  $('d-usar').hidden = !r;
  $('d-forat').textContent = r ? `Referência estrangeira: ${reais(r.valor_brl)}. Vem de ${simbolo(r.moeda)} ${mostraValor(r.valor_original)} no ${r.moeda === 'USD' ? 'TCGplayer (preço de mercado nos EUA)' : 'Cardmarket (média de 30 dias na Europa)'}, com ${r.moeda === 'USD' ? 'dólar' : 'euro'} a R$ ${mostraValor(r.cotacao)} em ${dataCurta(r.cotacao_em)}. Não é o preço do Brasil.`
    : semRef.has(i.id) ? 'O TCGdex não tem preço para esta versão da carta.' : 'Buscando a referência estrangeira…';
}
function usaPreco(r) { const e = $('f-ficha').elements.preco; e.value = mostraValor(r.valor_brl); e.focus(); recado('Preço preenchido. Ajuste, se quiser, e toque em Salvar ficha.'); }
$('d-usar').onclick = () => usaPreco(refs.get(atual));
/* Preços de referência do selado: o dos EUA, que chega sozinho, e o do Brasil, que você anota. */
const diasDesde = d => Math.floor((Date.now() - Date.parse(d)) / DIA);
function precosDoSelado() {
  const i = item(), f = $('f-selado'); f.hidden = i?.tipo !== 'selado'; if (f.hidden) return;
  const r = seladoFora.get(i.id), b = noBrasil.get(i.id), p = window.Selados.partes(i.sku);
  $('ps-usar').hidden = !r; $('ps-br').hidden = !b;
  $('ps-fora').textContent = r ? `Preço nos EUA: ${reais(r.valor_brl)}. Vem de US$ ${mostraValor(r.valor_original)} no TCGplayer, com dólar a R$ ${mostraValor(r.cotacao)} em ${dataCurta(r.cotacao_em)}. Sem frete nem imposto${i.idioma === 'EN' ? '' : ', e da versão em inglês'}.`
    : semSelados ? 'Falta preparar o preço dos EUA: rode o arquivo supabase/9-precos-selados.sql no SQL Editor e recarregue a página.'
    : !i.quantidade ? 'O preço dos EUA só é buscado para o que está em estoque.'
    : ['JP', 'ZH'].includes(i.idioma) ? 'Não há preço dos EUA para produtos japoneses ou chineses.' : 'Ainda sem preço dos EUA para este produto.';
  if (b) { const dias = diasDesde(b.consultado_em); $('ps-brt').replaceChildren(`Visto no Brasil: ${reais(b.valor_brl)} em ${dataCurta(diaDe(b.consultado_em))}. ${dias > 30 ? `Já tem ${inteiro(dias)} dias: vale conferir de novo. ` : ''}`, /^https?:/.test(b.link ?? '') ? el('a', { href: b.link, target: '_blank', rel: 'noopener noreferrer', textContent: 'Abrir o anúncio' }) : ''); }
  qualSelado(i, p, r);
}
/* Só ao abrir a ficha e depois de guardar, para não apagar o que você está digitando. */
function preencheSelado() { const b = noBrasil.get(atual), e = $('f-selado').elements; e.valor.value = mostraValor(b?.valor_brl); e.link.value = b?.link ?? ''; }
/* Lista do TCGplayer, para trocar o produto ou escolher quando mais de um serve. */
let vezQual = 0;
async function qualSelado(i, p, r) {
  const vez = ++vezQual, casa = $('ps-qual'); casa.hidden = true; if (!p || semSelados || !i.quantidade || ['JP', 'ZH'].includes(i.idioma)) return;
  const { data } = await sb.from('selados_de_fora').select('product_id,nome,preco_usd').eq('colecao', p.tcgdex).order('nome').limit(500);
  if (vez !== vezQual || i.id !== atual || !data?.length) return;
  const s = $('ps-lista'); opcoes(s, [['', 'Escolha o produto igual ao seu'], ...data.map(d => [String(d.product_id), d.nome + (d.preco_usd ? ` (US$ ${mostraValor(d.preco_usd)})` : ' (sem preço)')])]);
  s.value = /\/product\/(\d+)$/.exec(r?.link ?? '')?.[1] ?? ''; casa.hidden = false;
  if (!r) $('ps-fora').textContent = p.formato === 'B4' ? 'O blister quádruplo é feito para o Brasil e costuma não ter preço nos EUA. Anote abaixo o preço que você viu aqui. Só escolha na lista se achar um igual.' : 'Mais de um produto pode ser o seu, ou nenhum tem o nome esperado. Escolha na lista abaixo, só na primeira vez.';
}
$('ps-lista').onchange = async () => {
  const id = atual, s = $('ps-lista'); if (!s.value) return; s.disabled = true;
  try {
    tira(await sb.rpc('app_escolher_selado', { item: id, product_id: Number(s.value) }));
    seladoFora.clear(); await lerSelados(); mudouSelado(id); recado(seladoFora.has(id) ? 'Produto escolhido. O preço dos EUA segue ele a partir de agora.' : 'Produto escolhido, mas ele está sem preço hoje no TCGplayer.');
  } catch (e) { recado(explica(e)); } finally { s.disabled = false; }
};
function mudouSelado(id) { dadosGrafico = null; escolheRef(id); desenha(); if (!$('t-financeiro').hidden) window.Financeiro.desenha(); if (id === atual) { precosDoSelado(); refsAnteriores(); } }
$('ps-usar').onclick = () => usaPreco(seladoFora.get(atual));
$('ps-usar-br').onclick = () => usaPreco(noBrasil.get(atual));
aoEnviar($('f-selado'), async f => {
  const id = atual, valor = dinheiro(f.valor.value), link = texto(f.link.value);
  if (!valor && !noBrasil.has(id)) throw new Error('Digite o preço que você viu.');
  if (link && !/^https?:\/\//.test(link)) throw new Error('O link precisa começar com https://');
  tira(await sb.rpc('app_salvar_referencias', { dados: [{ item_id: id, fonte: 'brasil', valor_brl: valor || 0, moeda: 'BRL', link: valor ? link : null }] }));
  if (valor) noBrasil.set(id, { item_id: id, fonte: 'brasil', valor_brl: valor, moeda: 'BRL', link, consultado_em: new Date().toISOString() }); else noBrasil.delete(id);
  mudouSelado(id); if (id === atual) preencheSelado(); recado(valor ? 'Preço do Brasil guardado.' : 'Preço do Brasil apagado.');
});
async function refsAnteriores() {
  const id = atual; $('s-refs').hidden = true; const selado = item().tipo === 'selado'; if (semTabela || !(selado || temCatalogo(item()))) return;
  const { data } = await sb.from('precos_referencia').select('valor_brl,moeda,valor_original,dia,fonte').eq('item_id', id).order('dia', { ascending: false }).limit(12);
  if (id !== atual || !(data?.length > 1)) return;
  const origem = r => selado ? r.fonte === 'brasil' ? 'Brasil' : 'EUA, ' : '';
  $('s-refs').hidden = false;
  $('d-refs').replaceChildren(...data.map(r => el('li', {}, el('b', { textContent: r.valor_brl > 0 ? reais(r.valor_brl) : 'Apagado' }), el('span', { textContent: origem(r) + (r.moeda === 'BRL' ? '' : `${simbolo(r.moeda)} ${mostraValor(r.valor_original)}`) }), el('span', { textContent: dataCurta(r.dia) }))));
}
function preencheFicha() {
  const i = item(), e = $('f-ficha').elements;
  for (const k of ['nome', 'id_impresso', 'colecao', 'artista', 'local']) e[k].value = i[k] ?? '';
  e.preco.value = mostraValor(i.preco); e.custo.value = mostraValor(i.custo); e.situacao.value = i.situacao;
  for (const l of $('f-ficha').querySelectorAll('[data-so]')) l.hidden = i.tipo !== 'carta';
}
function ajustaMov() {
  const f = $('f-mov'), t = f.elements.tipo.value, q = f.querySelector('[data-campo=quantidade]'), v = f.querySelector('[data-campo=valor]');
  q.hidden = t === 'exclusao'; q.firstElementChild.textContent = t === 'contagem' ? 'Total contado' : 'Quantidade'; f.elements.quantidade.min = t === 'contagem' ? 0 : 1;
  v.hidden = !['venda', 'entrada'].includes(t); v.firstElementChild.textContent = t === 'entrada' ? 'Custo por unidade (R$)' : 'Preço por unidade (R$)';
  f.elements.valor.value = t === 'venda' ? mostraValor(item()?.preco) : '';
}
$('f-mov').elements.tipo.onchange = ajustaMov;
async function historico() {
  const id = atual, h = $('d-hist'); h.replaceChildren(el('li', {}, '', 'Carregando…'));
  try {
    const l = tira(await sb.from('movimentacoes').select('tipo,quantidade,valor_unitario,observacao,ocorrido_em').eq('item_id', id).order('id', { ascending: false }).limit(50));
    if (id !== atual) return;
    h.replaceChildren(...l.map(m => el('li', {}, el('b', { textContent: (m.quantidade > 0 ? '+' : '−') + inteiro(Math.abs(m.quantidade)) }),
      el('span', {}, NOME_MOV[m.tipo] ?? m.tipo, m.valor_unitario != null ? `, ${reais(m.valor_unitario)} cada` : '', m.observacao && el('small', { textContent: m.observacao })),
      el('span', { textContent: new Date(m.ocorrido_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) }))));
    if (!l.length) h.append(el('li', {}, '', 'Nenhuma movimentação.'));
  } catch (e) { if (id === atual) h.replaceChildren(el('li', {}, '', explica(e))); }
}
aoEnviar($('f-mov'), async f => {
  const id = atual, tipo = f.tipo.value, q = tipo === 'exclusao' ? 0 : Number(f.quantidade.value);
  if (!Number.isInteger(q) || f.quantidade.value === '' || (q < 1 && !['contagem', 'exclusao'].includes(tipo))) throw new Error('Digite uma quantidade inteira.');
  const novo = tira(await sb.rpc('app_movimentar', { item: id, tipo, quantidade: q, valor: ['venda', 'entrada'].includes(tipo) ? dinheiro(f.valor.value) : null, observacao: texto(f.observacao.value) }));
  await reler(c => c.eq('id', id)); f.quantidade.value = 1; f.observacao.value = '';
  if (id === atual) { topo(); historico(); }
  recado(`Registrado. Agora são ${inteiro(novo)} no estoque.`);
});
aoEnviar($('f-ficha'), async f => {
  const id = atual, i = item();
  const dados = { nome: f.nome.value, id_impresso: texto(f.id_impresso.value), colecao: texto(f.colecao.value), artista: texto(f.artista.value), local: texto(f.local.value)?.toUpperCase() ?? null, preco: dinheiro(f.preco.value), custo: dinheiro(f.custo.value), situacao: f.situacao.value };
  tira(await sb.rpc('app_salvar_ficha', { item: id, dados }));
  await reler(c => i.carta_id ? c.eq('carta_id', i.carta_id) : c.eq('id', id));
  if (id === atual) { preencheFicha(); topo(); }
  recado('Ficha salva no Supabase.');
});
aoEnviar($('f-corrige'), async f => {
  const id = atual, novo = tira(await sb.rpc('app_corrigir', { item: id, idioma: f.idioma.value, acabamento: f.acabamento.value, estado: f.estado.value, quantidade: Number(f.quantidade.value) }));
  await reler(c => c.in('id', [id, novo])); if (id === atual) abreFicha(novo);
  recado('Correção feita. Você está vendo a versão certa.');
});
aoEnviar($('f-mover'), async f => {
  const id = atual, para = areasDe(item().tipo), q = Number(f.quantidade.value), area = f.area.value, novo = tira(await sb.rpc('app_mover', { item: id, area, quantidade: q }));
  await reler(c => c.in('id', [id, novo]));
  if (id === atual) { topo(); historico(); if (!item().quantidade) $('d').close(); }
  recado(`${plural(q, 'unidade foi', 'unidades foram')} para ${nomeDe(para, area)}.`);
});
/* Foto da carta: recorta no formato da carta, reduz e guarda. Vale para todas as versões dela. A do selado é só reduzida, sem recorte. */
function mostraFoto() {
  const i = item(), chave = chaveDaImagem(i), tem = comFoto.has(chave), q = imagemDoItem(i, 'high'), selado = i.tipo === 'selado'; $('d-img').replaceChildren(q);
  $('d-foto').hidden = !chave; $('d-foto-por').textContent = tem ? 'Trocar foto' : 'Usar minha foto'; $('d-foto-tirar').hidden = !tem;
  /* Sem imagem nos catálogos: mostra sozinho as opções, para você tocar na que tem o mesmo desenho ou é o mesmo produto. */
  buscaImagem++; $('d-procura').hidden = true; $('d-achados').replaceChildren(); $('d-procura-nome').parentNode.hidden = selado;
  $('d-trocar').hidden = !chave || tem || !(selado || externas.has(chave));
  if (chave) q.pronto.then(achou => { if ((!achou || q.classList.contains('logo')) && $('d-img').firstChild === q) selado ? procuraProduto() : procuraImagem(i.nome); });
}
const opcaoDeImagem = (titulo, q, imagem) => el('li', {}, el('button', { type: 'button', title: titulo, ariaLabel: titulo, onclick: () => { const u = imagem(); if (u) gravaImagem({ imagem: u }, chave => externas.set(chave, u), 'Imagem guardada no Supabase.'); } }, q));
/* Produtos da mesma coleção no Scrydex. Ele não diz quantos são: procura de 12 em 12 e para quando uma dúzia inteira não existe. */
async function procuraProduto() {
  const vez = ++buscaImagem, i = item(), { colecao } = window.Selados.partes(i.sku), diz = t => { $('d-achados-msg').textContent = t; };
  $('d-procura').hidden = false; $('d-trocar').hidden = true; $('d-achados').replaceChildren(); diz('Procurando…');
  let achados = 0;
  for (let n = 1; colecao && n <= 96; n += 12) {
    const l = Array.from({ length: 12 }, (_, k) => { const u = window.Selados.endereco(colecao, n + k), q = quadro('', [Object.assign(() => noTamanho(u, 'low'), { ja: true })]); q.classList.add('produto'); return { q, li: opcaoDeImagem(`Imagem ${n + k} de ${i.colecao}`, q, () => u) }; });
    $('d-achados').append(...l.map(x => x.li));
    const ok = await Promise.all(l.map(async x => { const deu = await x.q.pronto; if (!deu) x.li.remove(); return deu; }));
    if (vez !== buscaImagem || i !== item()) return;
    if (!ok.some(Boolean)) break; achados += ok.filter(Boolean).length;
  }
  diz(achados ? 'Toque na imagem igual ao seu produto.' : 'O catálogo não tem produtos desta coleção. Use Usar minha foto.');
}
let buscaImagem = 0, esperaImagem;
async function procuraImagem(nome) {
  const vez = ++buscaImagem, i = item(), s = nome.replace(/\(.*$/, '').trim(), diz = t => { $('d-achados-msg').textContent = t; };
  $('d-procura').hidden = false; $('d-trocar').hidden = true; if (document.activeElement !== $('d-procura-nome')) $('d-procura-nome').value = s;
  $('d-achados').replaceChildren(); if (s.length < 3) return diz('Digite o nome da carta.');
  diz('Procurando…');
  try {
    const l = (await Promise.all(['en', 'pt'].map(l => tcgdex(`${l}/cards?name=${encodeURIComponent(s)}`)))).flatMap(x => x ?? []);
    if (vez !== buscaImagem || i !== item()) return;
    const vistas = new Set(), r = l.filter(c => colecaoNoScrydex(colecaoDaCarta(c.id)) && !vistas.has(c.id) && vistas.add(c.id)).reverse().slice(0, 150);
    diz(r.length ? 'Toque na carta com o mesmo desenho da sua.' : 'Nenhuma carta com esse nome. Tente o nome em inglês.');
    $('d-achados').replaceChildren(...r.map(c => {
      const q = quadro(c.name, doCatalogo(c, 'low')), li = opcaoDeImagem(`${c.name}, ${c.id}`, q, () => q.querySelector('img.ok')?.src.replace(/\/(low\.webp|small\?c=1)$/, ''));
      q.pronto.then(ok => ok || li.remove()); return li;
    }));
  } catch (e) { if (vez === buscaImagem) diz(explicaCatalogo(e)); }
}
$('d-trocar').onclick = () => item().tipo === 'selado' ? procuraProduto() : procuraImagem(item().nome);
$('d-procura-nome').oninput = () => { buscaImagem++; clearTimeout(esperaImagem); esperaImagem = setTimeout(() => $('d').open && procuraImagem($('d-procura-nome').value), 400); };
const faltaFotos = chave => `Falta preparar as fotos: rode o arquivo supabase/${arquivoDe(chave) === 'selados' ? '8-imagens-selados' : '5-fotos'}.sql no SQL Editor e recarregue a página.`;
async function reduz(arquivo, selado) {
  let b; try { b = await createImageBitmap(arquivo); } catch { throw new Error('Não consegui abrir esta imagem. Use uma foto JPG ou PNG.'); }
  const cabe = Math.min(1, 560 / Math.max(b.width, b.height)), c = selado ? el('canvas', { width: Math.max(1, Math.round(b.width * cabe)), height: Math.max(1, Math.round(b.height * cabe)) }) : el('canvas', { width: 420, height: 587 });
  const k = Math.max(c.width / b.width, c.height / b.height), l = b.width * k, a = b.height * k, x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, (c.width - l) / 2, (c.height - a) / 2, l, a); b.close();
  return c.toDataURL('image/jpeg', .8);
}
/* Guarda a foto ou a imagem do item aberto. "dados" pode ser uma função, para reduzir a foto só depois de conferir o banco. */
async function gravaImagem(dados, depois, feito) {
  const chave = chaveDaImagem(item()), qual = arquivoDe(chave), { tabela, campo, pre } = ARQUIVOS[qual], aberto = atual; $('d-foto').disabled = true;
  try {
    if (semFotos[qual]) throw new Error(faltaFotos(chave));
    tira(await sb.from(tabela).upsert({ [campo]: chave.slice(pre.length), ...(typeof dados === 'function' ? await dados() : dados), atualizado_em: new Date().toISOString() }));
    depois(chave); fotos.delete(chave); chaveTopo = ''; desenha(); if (atual === aberto) mostraFoto(); recado(feito);
  } catch (e) { recado(explica(e)); } finally { $('d-foto').disabled = false; }
}
$('d-foto-por').onclick = () => { const chave = chaveDaImagem(item()); if (semFotos[arquivoDe(chave)]) recado(faltaFotos(chave)); else $('d-foto-arquivo').click(); };
$('d-foto-arquivo').onchange = () => {
  const a = $('d-foto-arquivo').files[0], selado = item().tipo === 'selado'; $('d-foto-arquivo').value = ''; if (!a) return;
  gravaImagem(async () => ({ foto: await reduz(a, selado) }), chave => comFoto.add(chave), 'Foto guardada no Supabase.');
};
$('d-foto-tirar').onclick = () => gravaImagem({ foto: null }, chave => comFoto.delete(chave), 'Foto retirada.');
/* Compra e venda rápidas, pelos botões da lista. */
let rapido = null;
function abreRapido(id, tipo) {
  const i = itens.find(x => x.id === id), f = $('f-rapido'), venda = tipo === 'venda'; if (!i) return;
  rapido = { id, tipo }; f.reset(); f.querySelector('.aviso').textContent = '';
  $('rp-titulo').textContent = `${venda ? 'Vender' : 'Comprar'} ${i.nome}`;
  $('rp-info').textContent = [i.id_impresso, versao(i), `${inteiro(i.quantidade)} no estoque`].filter(Boolean).join(' · ');
  $('rp-valort').textContent = venda ? 'Preço por unidade (R$)' : 'Custo por unidade (R$)';
  f.elements.valor.value = venda ? mostraValor(i.preco) : ''; if (venda) f.elements.quantidade.max = i.quantidade; else f.elements.quantidade.max = 99999;
  $('rp-ok').textContent = venda ? 'Registrar venda' : 'Registrar compra';
  $('rapido').showModal(); f.elements.quantidade.select();
}
aoEnviar($('f-rapido'), async f => {
  const { id, tipo } = rapido, q = Number(f.quantidade.value);
  if (!Number.isInteger(q) || q < 1) throw new Error('Digite uma quantidade inteira.');
  const novo = tira(await sb.rpc('app_movimentar', { item: id, tipo, quantidade: q, valor: dinheiro(f.valor.value), observacao: null }));
  await reler(c => c.eq('id', id)); $('rapido').close();
  recado(`${tipo === 'venda' ? 'Venda registrada' : 'Compra registrada'}. Agora são ${inteiro(novo)} no estoque.`);
});
$('rp-cancelar').onclick = () => $('rapido').close();
$('d-fechar').onclick = () => $('d').close();
$('d').addEventListener('close', () => { atual = null; soltaRecado(); });

/* ---------- 6. Adicionar ---------- */
let modoAtual = 'carta', colecoes = null, escolhida = null, busca = 0;
const nf = $('f-novo');
async function carregaColecoes() {
  if (colecoes) return;
  colecoes = await listaColecoes(); const l = colecoes.map(opcaoColecao);
  opcoes($('c-colecao'), [['', 'Todas'], ...l]); opcoes(nf.elements.colecao_id, [['', 'Escolha a coleção'], ['*', 'Várias coleções'], ...l]);
}
function modo(m) {
  modoAtual = m; escolhida = null; $('nv-modos').hidden = m === 'selado'; $('nv-titulo').textContent = m === 'selado' ? 'Adicionar produto selado' : 'Adicionar cartas';
  for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', b.dataset.modo === m);
  $('m-carta').hidden = m !== 'carta'; nf.hidden = m === 'carta'; $('nv-carta').replaceChildren(); nf.querySelector('.aviso').textContent = '';
  for (const l of nf.querySelectorAll('[data-em]')) l.hidden = !l.dataset.em.split(' ').includes(m);
  $('nv-qtd').textContent = m === 'selado' ? 'Caixas ou pacotes' : m === 'lote' ? 'Quantas cartas' : 'Quantidade';
  opcoes(nf.elements.area, areasDe(m).slice(m === 'lote' ? 1 : 0)); nf.elements.area.value = tipo === 'pessoal' ? tipo : m === 'lote' ? 'bulk' : 'loja';
  if (m === 'lote') nf.elements.codigo.value = 'L' + String(Math.max(0, ...itens.map(i => Number(/^lote-L(\d+)(?:~|$)/.exec(i.sku)?.[1] ?? 0))) + 1).padStart(3, '0');
  total();
  carregaColecoes().catch(e => { $('c-msg').textContent = nf.querySelector('.aviso').textContent = explicaCatalogo(e); });
}
for (const b of document.querySelectorAll('[data-modo]')) b.onclick = () => modo(b.dataset.modo);

async function procura() {
  const vez = ++busca, s = $('c-busca').value.trim(), col = $('c-colecao').value; $('c-achados').replaceChildren(); escolhida = null; nf.hidden = true;
  const diz = t => { if (vez === busca) $('c-msg').textContent = t; };
  if (!s && col) return diz('Digite o número ou o nome.');
  if (s) diz('Procurando…');
  try {
    const { cartas: r, falta } = await achaCartas(s, col); if (falta) return diz(falta);
    if (vez !== busca) return;
    diz(!r.length ? 'Nenhuma carta encontrada. Confira o número, ou use Fora do catálogo.' : r.length > 60 ? `${inteiro(r.length)} cartas encontradas. Estas são as 60 primeiras: escolha a coleção para reduzir.` : r.length === 1 ? 'Encontrei esta carta.' : 'Qual destas?');
    if (r.length === 1) return escolhe(r[0]);
    $('c-achados').replaceChildren(...r.slice(0, 60).map(c => el('li', {}, el('button', { className: 'carta', onclick: () => escolhe(c) }, quadro(c.name, doCatalogo(c, 'low')), el('b', { textContent: c.name }), el('small', { textContent: `${c.localId} · ${c.colecao}` })))));
  } catch (e) { diz(explicaCatalogo(e)); }
}
let esperaBusca;
$('c-busca').oninput = () => { busca++; clearTimeout(esperaBusca); esperaBusca = setTimeout(procura, 350); };
$('c-colecao').onchange = () => { procura(); $('c-busca').focus(); };

async function escolhe(c) {
  const vez = ++busca; $('c-msg').textContent = 'Abrindo a carta…';
  try {
    buscaCotacoes().then(c => { cotacoes = c; total(); }, () => {});
    const [d, s] = await Promise.all([tcgdex(`${c.lingua}/cards/${encodeURIComponent(c.id)}`), tcgdex(`${c.lingua}/sets/${encodeURIComponent(colecaoDaCarta(c.id))}`)]);
    if (vez !== busca) return;
    if (!d) throw new Error('O catálogo não tem os detalhes desta carta. Use Fora do catálogo.');
    const v = d.variants ?? {};
    escolhida = { carta_id: d.id, nome: d.name, numero: d.localId, colecao: s?.name ?? c.colecao, artista: texto(d.illustrator), raridade: d.rarity && d.rarity !== 'None' ? d.rarity : null,
      id_impresso: idImpresso(d.localId, s),
      detalhe: d };
    const e = nf.elements, x = escolhida; e.acabamento.value = v.normal ? 'Normal' : v.holo ? 'Holo' : v.reverse ? 'Reverse' : 'Normal'; e.quantidade.value = 1; e.custo.value = e.preco.value = '';
    $('nv-carta').replaceChildren(quadro(x.nome, doCatalogo(d, 'high')), el('p', {}, el('b', { textContent: x.nome })), el('p', { textContent: `${x.id_impresso}, ${x.colecao}` }), el('p', { textContent: x.artista ? `Artista: ${x.artista}` : 'O catálogo não informa o artista. Você pode preencher depois, na ficha.' }));
    $('c-achados').replaceChildren(); $('c-msg').textContent = ''; nf.querySelector('.aviso').textContent = ''; nf.hidden = false; total(); e.quantidade.focus(); e.quantidade.select();
  } catch (e) { if (vez === busca) $('c-msg').textContent = explicaCatalogo(e); }
}
const sufixo = e => `_${e.idioma.value}_${{ Normal: 'N', Reverse: 'R', Holo: 'H', Outro: 'O' }[e.acabamento.value]}_${e.estado.value}`;
const seguro = t => t.replace(/[^\w.+-]/g, x => '~' + x.codePointAt(0).toString(16));
function total() {
  const e = nf.elements; let t = '';
  if (modoAtual === 'carta' && escolhida) {
    const ja = itens.find(i => i.sku === seguro(escolhida.carta_id) + sufixo(e) + (e.area.value === 'loja' ? '' : '~' + e.area.value)), r = precoDeFora(escolhida.detalhe, e.acabamento.value);
    t = [ja && `Você já tem ${inteiro(ja.quantidade)} desta versão em ${nomeDe(areasDe(ja.tipo), ja.area)}. A quantidade será somada.`, r && `Referência estrangeira: ${cotacoes ? `${reais(emReais(r, cotacoes))} (${simbolo(r.moeda)} ${mostraValor(r.valor)})` : `${simbolo(r.moeda)} ${mostraValor(r.valor)}`}. Não é o preço do Brasil.`].filter(Boolean).join(' ');
  } else if (modoAtual === 'selado') t = `${inteiro(e.quantidade.value * e.unidades.value)} unidades no total. O custo e o preço são por unidade.`;
  $('nv-total').textContent = t;
}
nf.addEventListener('input', total);
aoEnviar(nf, async e => {
  const q = Number(e.quantidade.value); if (!Number.isInteger(q) || q < 1) throw new Error('Digite uma quantidade inteira.');
  const d = { tipo: modoAtual === 'mao' ? 'carta' : modoAtual, area: e.area.value, idioma: e.idioma.value, quantidade: q, local: texto(e.local.value)?.toUpperCase() ?? null, custo: dinheiro(e.custo.value), preco: dinheiro(e.preco.value) };
  if (d.tipo === 'carta') Object.assign(d, { acabamento: e.acabamento.value, estado: e.estado.value });
  const col = colecoes?.find(c => c.id === e.colecao_id.value);
  if (modoAtual === 'carta') { if (!escolhida) throw new Error('Escolha a carta.'); const { detalhe, ...c } = escolhida, r = precoDeFora(detalhe, d.acabamento); Object.assign(d, c, { sku: seguro(c.carta_id) + sufixo(e), referencia_eur: r?.moeda === 'EUR' ? r.valor : null }); }
  if (modoAtual === 'mao') { if (!texto(e.nome.value)) throw new Error('Informe o nome.'); Object.assign(d, { nome: texto(e.nome.value), id_impresso: texto(e.id_impresso.value), colecao: texto(e.colecao.value), artista: texto(e.artista.value) }); }
  if (modoAtual === 'selado') {
    if (!col) throw new Error('Escolha a coleção do produto.');
    const u = Number(e.unidades.value); if (!Number.isInteger(u) || u < 1) throw new Error('Digite as unidades em cada caixa.');
    /* O estoque guarda unidades: 5 caixas com 12 viram 60. */
    Object.assign(d, { nome: `${nomeDe(FORMATOS, e.formato.value)} ${col.name}`, colecao: col.name, formato: e.formato.value, unidades_por_caixa: u, embalagem: e.embalagem.value, quantidade: q * u,
      sku: `sel-${seguro(col.id)}_${e.formato.value}_${d.idioma}_${e.embalagem.value === 'perfeita' ? 'P' : 'A'}${u > 1 ? '_' + u : ''}` });
  }
  if (modoAtual === 'lote') {
    const cod = texto(e.codigo.value)?.toUpperCase(); if (!/^L\d{3,4}$/.test(cod ?? '')) throw new Error('O código do lote é L e três números, como L001.');
    if (!col && e.colecao_id.value !== '*') throw new Error('Escolha a coleção do lote.');
    if (itens.some(i => i.sku.split('~')[0] === 'lote-' + cod)) throw new Error(`O lote ${cod} já existe. Abra a ficha dele para somar cartas.`);
    Object.assign(d, { nome: `Lote ${cod}`, colecao: col?.name ?? 'Várias coleções', sku: 'lote-' + cod });
  }
  const semImagem = modoAtual === 'mao' || modoAtual === 'carta' && !!$('nv-carta').querySelector('.vazio');
  const id = tira(await sb.rpc('app_registrar', { dados: d }));
  await reler(c => c.eq('id', id)); if (d.tipo === 'selado') buscaSelados();
  recado(`${d.nome}: ${inteiro(d.quantidade)} ${d.quantidade === 1 ? 'unidade adicionada' : 'unidades adicionadas'}.`);
  e.quantidade.value = 1; for (const k of ['custo', 'preco', 'nome', 'id_impresso', 'artista']) e[k].value = '';
  if (modoAtual === 'carta') { escolhida = null; nf.hidden = true; $('c-busca').value = ''; $('c-msg').textContent = 'Digite a próxima carta.'; $('c-busca').focus(); } else modo(modoAtual);
  /* Sem imagem nos catálogos: abre a ficha, que já mostra as opções para escolher. */
  const nova = (semImagem || d.tipo === 'selado' && !window.Selados.padrao(d.sku)) && itens.find(i => i.id === id), chave = nova && chaveDaImagem(nova); if (chave && !externas.has(chave) && !comFoto.has(chave)) abreFicha(id);
});

iniciar().catch(e => bloqueio('Não foi possível abrir o aplicativo', explica(e)));
})();
