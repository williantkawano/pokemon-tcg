/* Painel de demanda da gestão. Soma as cartas marcadas como "Procuro" nos fichários e cruza com o estoque da loja.
   Partes: 1 contas (sem tela) · 2 leitura · 3 desenho. O app.js chama Demanda.abre e entrega o que ela precisa do estoque. */
window.Demanda = (() => {
'use strict';
const { $, el, semAcento, reais, inteiro, plural, tira, guarda, colecaoDaCarta, lePrecos, precoLido } = window.Comum;

/* ---------- 1. Contas ---------- */
/* O Pokémon sai do nome da carta: "Mega Charizard X ex" e "Charizard de Blaine" contam como Charizard.
   Carta com dois Pokémon, como "Reshiram e Charizard-GX", forma um grupo próprio, para não contar a mesma procura duas vezes.
   Treinador e Energia ficam com o nome da carta. */
const limpa = s => semAcento(s).replace(/’/g, "'").replace(/\s+(?=[♀♂])/g, '');
const especies = new Map(); for (const x of window.ESPECIES) for (const n of x.split('=')) especies.set(limpa(n), x.split('=')[0]);
const ACHA = new RegExp(`(?<![\\p{L}\\d])(?:${[...especies.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\d])`, 'gu');
const pokemonDe = nome => [...new Set([...limpa(nome).matchAll(ACHA)].map(m => especies.get(m[0])))].join(' e ') || nome;

/* Junta as linhas por carta e compara com o estoque. "estoque" é um Map de carta_id para unidades. */
function porCarta(linhas, estoque) {
  const m = new Map();
  for (const l of linhas) {
    const c = m.get(l.carta_id) ?? { carta_id: l.carta_id, nome: l.nome, id_impresso: l.id_impresso, colecao: l.colecao, idioma: l.idioma, pokemon: pokemonDe(l.nome), procuras: 0, quem: new Set() };
    c.procuras += l.quantidade; c.quem.add(l.pessoa); m.set(l.carta_id, c);
  }
  for (const c of m.values()) { c.estoque = estoque.get(c.carta_id) ?? 0; c.atende = Math.min(c.procuras, c.estoque); c.falta = c.procuras - c.atende; }
  return [...m.values()];
}
const GRUPOS = {
  pokemon: { nome: 'Pokémon', um: 'Pokémon', varios: 'Pokémon', chave: c => c.pokemon, titulo: c => c.pokemon },
  carta: { nome: 'Carta', um: 'carta', varios: 'cartas', chave: c => c.carta_id, titulo: c => [c.nome, c.id_impresso].filter(Boolean).join(' · ') },
  colecao: { nome: 'Coleção', um: 'coleção', varios: 'coleções', chave: c => colecaoDaCarta(c.carta_id), titulo: c => c.colecao ?? 'Sem coleção' },
};
/* Do mais procurado ao menos. "acumulado" é a parte da procura somada até ali. Classe A: os que chegam a 80%. B: até 95%. C: o resto. */
function pareto(cartas, por) {
  const g = GRUPOS[por], m = new Map();
  for (const c of cartas) {
    const k = g.chave(c), x = m.get(k) ?? { chave: k, titulo: g.titulo(c), procuras: 0, atende: 0, falta: 0, quem: new Set(), cartas: 0 };
    for (const v of ['procuras', 'atende', 'falta']) x[v] += c[v]; for (const p of c.quem) x.quem.add(p); x.cartas++; m.set(k, x);
  }
  const l = [...m.values()].sort((a, b) => b.procuras - a.procuras || b.quem.size - a.quem.size || b.falta - a.falta || a.titulo.localeCompare(b.titulo, 'pt', { numeric: true })), total = l.reduce((s, x) => s + x.procuras, 0);
  let antes = 0; for (const x of l) { x.classe = antes < total * .8 ? 'A' : antes < total * .95 ? 'B' : 'C'; antes += x.procuras; x.acumulado = antes / total; }
  return l;
}

/* ---------- 2. Leitura ---------- */
/* Sem o arquivo 7-demanda.sql, as regras do banco só deixam ver os próprios fichários: o painel mostra esses e avisa. */
async function le(sb) {
  const r = await sb.rpc('app_demanda');
  if (!r.error) return { linhas: r.data, completo: true };
  if (r.error.code !== 'PGRST202') throw r.error;
  const m = new Map();
  for (let de = 0; ; de += 1000) {
    const p = tira(await sb.from('fichario_cartas').select('carta_id,nome,id_impresso,colecao,idioma').eq('situacao', 'procuro').order('fichario_id').order('bolso').range(de, de + 999));
    for (const c of p) { const x = m.get(c.carta_id) ?? { ...c, pessoa: 1, meu: true, quantidade: 0 }; x.quantidade++; m.set(c.carta_id, x); }
    if (p.length < 1000) return { linhas: [...m.values()], completo: false };
  }
}

/* ---------- 3. Desenho ---------- */
const BARRAS = 15, LINHAS = 50, MAX_PRECOS = 800, POUCA_GENTE = 10;
let ctx = null, dados = null, cartas = [], grupos = [], foco = null, todasBarras = false, linhas = LINHAS, vez = 0, avisoPreco = '';
let por = guarda.ler('demanda.por'), ver = 'falta', deQuem = 'todos';
if (!Object.hasOwn(GRUPOS, por ?? '')) por = 'pokemon';
const pct = v => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + '%';
const soma = (l, k) => l.reduce((s, x) => s + x[k], 0);
const lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0];

async function abre(c) {
  ctx = c; const v = ++vez; $('dm-aviso').hidden = false; if (!dados) { $('dm-aviso').textContent = 'Carregando…'; $('dm-corpo').hidden = true; }
  try { const d = await le(c.sb); if (v !== vez) return; dados = d; desenha(); }
  catch (e) { if (v !== vez) return; dados = null; $('dm-corpo').hidden = true; $('dm-aviso').textContent = ['PGRST205', '42P01'].includes(e?.code) ? 'Falta preparar os fichários: rode o arquivo supabase/6-ficharios.sql no SQL Editor.' : c.explica(e); }
}
function limpaTudo() { vez++; dados = null; cartas = []; grupos = []; foco = null; deQuem = 'todos'; for (const k of ['dm-numeros', 'dm-dicas', 'dm-barras', 'dm-tabela']) $(k).replaceChildren(); $('dm-corpo').hidden = true; $('dm-aviso').textContent = ''; }
function desenha() {
  if (!dados) return;
  const clientes = new Set(dados.linhas.filter(l => !l.meu).map(l => l.pessoa)).size, temMeus = dados.linhas.some(l => l.meu);
  $('dm-quem').parentNode.hidden = !(clientes && temMeus); if (!(clientes && temMeus)) deQuem = 'todos'; $('dm-quem').value = deQuem;
  $('dm-aviso').textContent = !dados.linhas.length ? 'Ninguém marcou cartas como Procuro ainda. Abra Fichários, coloque uma carta e escolha Procuro: ela aparece aqui.'
    : !dados.completo ? 'Mostrando só os seus fichários. Para somar os das outras pessoas, rode o arquivo supabase/7-demanda.sql no SQL Editor do Supabase.'
    : !clientes ? 'Por enquanto, só os seus fichários têm cartas marcadas como Procuro. Ainda não é a procura de clientes.' : '';
  $('dm-aviso').hidden = !$('dm-aviso').textContent; $('dm-corpo').hidden = !dados.linhas.length; if (!dados.linhas.length) return;
  const estoque = new Map(); for (const i of ctx.itens()) if (i.tipo === 'carta' && i.area !== 'pessoal' && i.quantidade > 0) estoque.set(i.carta_id, (estoque.get(i.carta_id) ?? 0) + i.quantidade);
  cartas = porCarta(dados.linhas.filter(l => deQuem === 'todos' || l.meu === (deQuem === 'meus')), estoque);
  agrupa(); precos();
}
function agrupa() {
  grupos = pareto(cartas, por); if (foco && !grupos.some(g => g.chave === foco)) foco = null;
  for (const b of $('dm-por').children) b.setAttribute('aria-pressed', b.dataset.por === por);
  numeros(); dicas(); barras(); tabela();
}
/* Os preços chegam depois e entram nos números, nas dicas e na lista. */
async function precos() {
  const v = vez, ids = [...cartas].sort((a, b) => b.falta - a.falta || b.procuras - a.procuras).slice(0, MAX_PRECOS).map(c => c.carta_id), pinta = () => { if (v === vez && dados) { numeros(); dicas(); tabela(); } };
  let ultimo = 0; avisoPreco = 'Buscando os preços…';
  try { const falhas = await lePrecos(ids, () => { if (Date.now() - ultimo > 600) { ultimo = Date.now(); pinta(); } }, () => v !== vez); avisoPreco = falhas ? `${plural(falhas, 'preço não carregou', 'preços não carregaram')}. Abra a aba de novo para tentar.` : ''; }
  catch { avisoPreco = 'Não consegui carregar os preços agora.'; }
  pinta();
}
function valorFalta(l) { const f = l.filter(c => c.falta), com = f.filter(c => precoLido(c.carta_id) != null); return { valor: com.reduce((s, c) => s + c.falta * precoLido(c.carta_id), 0), com: com.length, sem: f.length - com.length }; }
function numeros() {
  const total = soma(cartas, 'procuras'), atende = soma(cartas, 'atende'), gente = new Set(cartas.flatMap(c => [...c.quem])).size, v = valorFalta(cartas), pokemon = new Set(cartas.map(c => c.pokemon)).size;
  const n = (titulo, valor, nota) => el('div', { className: 'bloco' }, el('h2', { textContent: titulo }), el('p', { className: 'numero' }, el('strong', { textContent: valor })), el('p', { textContent: nota }));
  $('dm-numeros').replaceChildren(
    n('Cartas procuradas', inteiro(total), `${plural(cartas.length, 'carta diferente', 'cartas diferentes')}, de ${inteiro(pokemon)} Pokémon ou treinadores`),
    n('Pessoas procurando', inteiro(gente), 'com pelo menos uma carta em Procuro'),
    n('Você atende hoje', pct(atende / total), `${inteiro(atende)} de ${inteiro(total)} procuras têm a carta na loja`),
    n('Comprar o que falta', v.com ? reais(v.valor) : '–', avisoPreco || (v.com || v.sem ? 'pela referência estrangeira' + (v.sem ? `, sem contar ${plural(v.sem, 'carta sem preço', 'cartas sem preço')}` : '') : 'nada em falta')));
}
/* Frases tiradas dos números. Só entram quando há o que dizer. */
function dicas() {
  const g = GRUPOS[por], total = soma(cartas, 'procuras'), gente = new Set(cartas.flatMap(c => [...c.quem])).size, a = grupos.filter(x => x.classe === 'A'), l = [];
  const nomes = x => lista(x.slice(0, 3).map(y => y.titulo));
  if (grupos.length > 2) l.push(a.length <= grupos.length / 2
    ? ['Onde focar', `${inteiro(a.length)} de ${inteiro(grupos.length)} ${g.varios} somam ${pct(a.at(-1).acumulado)} da procura. ${a.length > 3 ? 'Os primeiros são' : 'São'} ${nomes(a)}.`]
    : ['Onde focar', `A procura está espalhada: são precisos ${inteiro(a.length)} de ${inteiro(grupos.length)} ${g.varios} para chegar a 80%. ${grupos[0].procuras / total >= .2 ? `Mas ${grupos[0].titulo} sai na frente, com ${pct(grupos[0].procuras / total)} sozinho.` : 'Ainda não há um favorito claro.'}`]);
  const falta = grupos.filter(x => x.falta).sort((x, y) => y.falta - x.falta || y.quem.size - x.quem.size);
  if (falta.length) { const x = falta[0], v = valorFalta(cartas.filter(c => g.chave(c) === x.chave)); l.push(['Comprar primeiro', `${x.titulo}: ${x.falta === 1 ? 'falta' : 'faltam'} ${plural(x.falta, 'carta', 'cartas')} para ${plural(x.quem.size, 'pessoa', 'pessoas')}${v.com ? `, cerca de ${reais(v.valor)} pela referência${v.sem ? ' das que têm preço' : ''}` : ''}.`]); }
  const prontas = cartas.filter(c => c.atende).sort((x, y) => y.procuras - x.procuras);
  if (prontas.length) { const sem = prontas.filter(c => !ctx.itens().some(i => i.carta_id === c.carta_id && i.area !== 'pessoal' && i.quantidade > 0 && i.preco != null)).length;
    l.push(['Vender já', `${plural(prontas.length, 'carta procurada está', 'cartas procuradas estão')} na loja, como ${lista([...new Set(prontas.map(c => c.nome))].slice(0, 3))}.${sem ? ` ${sem === prontas.length ? (sem === 1 ? 'Ela ainda não tem' : 'Nenhuma tem') : plural(sem, 'ainda não tem', 'ainda não têm')} o seu preço.` : ''}`]); }
  if (gente < POUCA_GENTE) l.push(['Cuidado com a amostra', `Os números vêm de ${plural(gente, 'pessoa', 'pessoas')}. Use como pista, não como certeza, até ter pelo menos ${POUCA_GENTE}.`]);
  $('dm-dicas').replaceChildren(...l.map(([t, x]) => el('li', {}, el('b', { textContent: t }), el('span', { textContent: x }))));
}
function barras() {
  const g = GRUPOS[por], max = grupos[0]?.procuras ?? 1, mostra = todasBarras ? grupos : grupos.slice(0, BARRAS), corte = grupos.findLastIndex(x => x.classe === 'A');
  $('dm-titulo').textContent = por === 'pokemon' ? 'Pokémon mais procurados' : por === 'carta' ? 'Cartas mais procuradas' : 'Coleções mais procuradas';
  $('dm-barras').replaceChildren(...mostra.flatMap((x, k) => {
    const parte = (classe, v) => { if (!v) return null; const s = el('span', { className: classe }); s.style.flexGrow = v; return s; };
    const trilho = el('span', { className: 'dm-barra' }, parte('dm-tem', x.atende), parte('dm-falta', x.falta)); trilho.style.width = `${x.procuras / max * 100}%`;
    const b = el('button', { onclick: () => { foco = foco === x.chave ? null : x.chave; linhas = LINHAS; barras(); tabela(); if (foco) $('dm-lista').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } },
      el('span', { className: 'dm-nome', textContent: x.titulo }), el('span', { className: 'dm-trilho' }, trilho, el('b', { textContent: inteiro(x.procuras) })), el('span', { className: 'dm-acum', textContent: pct(x.acumulado) }));
    const resumo = `${plural(x.procuras, 'procura', 'procuras')} de ${plural(x.quem.size, 'pessoa', 'pessoas')}. Na loja: ${inteiro(x.atende)}. Falta: ${inteiro(x.falta)}.`;
    b.setAttribute('aria-label', `${k + 1}º, ${x.titulo}. ${resumo} Acumulado ${pct(x.acumulado)}. Ver as cartas`); b.setAttribute('aria-pressed', foco === x.chave);
    const dica = () => mostraDica(b, x); b.onpointerenter = ev => { if (ev.pointerType === 'mouse') dica(); }; b.onfocus = () => { if (b.matches(':focus-visible')) dica(); }; b.onpointerleave = b.onblur = () => { $('dm-dica').hidden = true; };
    return [el('li', {}, b), k === corte && k < grupos.length - 1 ? el('li', { className: 'dm-corte', textContent: `Até aqui, ${pct(x.acumulado)} da procura` }) : null].filter(Boolean);
  }));
  $('dm-dica').hidden = true; $('dm-mais').hidden = grupos.length <= BARRAS; $('dm-mais').textContent = todasBarras ? `Ver só os ${BARRAS} primeiros` : `Ver todos (${inteiro(grupos.length)})`;
}
function mostraDica(b, x) {
  const d = $('dm-dica'), t = (cls, v, s) => el('span', { className: cls }, el('b', { textContent: v }), ' ' + s);
  d.replaceChildren(el('small', { textContent: x.titulo }), t('k-tem', inteiro(x.atende), 'na loja'), t('k-falta', inteiro(x.falta), 'em falta'), el('small', { textContent: `${plural(x.quem.size, 'pessoa', 'pessoas')} · ${plural(x.cartas, 'carta diferente', 'cartas diferentes')}` }), el('small', { textContent: `Acumulado ${pct(x.acumulado)}` }));
  d.hidden = false; const q = $('dm-quadro').getBoundingClientRect(), r = b.querySelector('.dm-barra').getBoundingClientRect(), y = b.getBoundingClientRect();
  d.style.left = `${Math.max(0, Math.min(r.left - q.left + Math.min(r.width, 160), q.width - d.offsetWidth))}px`; d.style.top = `${y.bottom - q.top + 2}px`;
}
const naLista = () => cartas.filter(c => (!foco || GRUPOS[por].chave(c) === foco) && (ver === 'todas' || (ver === 'falta' ? c.falta : c.atende)))
  .sort((a, b) => (ver === 'falta' ? b.falta - a.falta : ver === 'loja' ? b.atende - a.atende : 0) || b.procuras - a.procuras || b.quem.size - a.quem.size || (precoLido(b.carta_id) ?? 0) - (precoLido(a.carta_id) ?? 0) || a.nome.localeCompare(b.nome, 'pt') || a.carta_id.localeCompare(b.carta_id));
const imagens = new Map();
function tabela() {
  const l = naLista(), g = grupos.find(x => x.chave === foco);
  $('dm-ltitulo').textContent = ({ falta: 'Cartas para comprar', loja: 'Cartas para vender já', todas: 'Todas as cartas procuradas' })[ver] + (g ? `: ${g.titulo}` : '');
  $('dm-limpar').hidden = !g; for (const b of $('dm-ver').children) b.setAttribute('aria-pressed', b.dataset.ver === ver);
  $('dm-cont').textContent = plural(l.length, 'carta', 'cartas');
  if (!l.length) return $('dm-tabela').replaceChildren(el('p', { className: 'suave', textContent: ver === 'loja' ? 'Nenhuma destas cartas está na loja.' : 'Nenhuma carta em falta aqui.' }));
  /* A imagem é guardada, para a lista não piscar quando os preços chegam. */
  const foto = c => { if (!imagens.has(c.carta_id)) imagens.set(c.carta_id, ctx.imagem({ ...c, tipo: 'carta', sku: '' })); return imagens.get(c.carta_id); };
  const num = (t, c = '') => el('td', { className: 'num ' + c, textContent: t }), cab = [['', ''], ['Carta', ''], ['Coleção', 'so-larga'], ['Procuras', 'num'], ['Pessoas', 'num so-larga'], ['Na loja', 'num'], ['Falta', 'num'], ['Referência', 'num']];
  $('dm-tabela').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...cab.map(([t, c]) => el('th', { textContent: t, className: c })))),
    el('tbody', {}, ...l.slice(0, linhas).map(c => { const i = ctx.itens().find(x => x.carta_id === c.carta_id && x.area !== 'pessoal' && x.quantidade > 0), v = precoLido(c.carta_id);
      return el('tr', {}, el('td', {}, foto(c)), el('td', { className: 'quem' }, i ? el('button', { textContent: c.nome, title: 'Abrir a ficha no estoque', onclick: () => ctx.abreFicha(i.id) }) : el('b', { textContent: c.nome }), el('small', { textContent: c.id_impresso ?? '' })),
        el('td', { className: 'so-larga', textContent: c.colecao ?? '' }), num(inteiro(c.procuras)), num(inteiro(c.quem.size), 'so-larga'), num(inteiro(c.estoque)), num(inteiro(c.falta)), num(v == null ? '–' : reais(v))); }))),
    ...l.length > linhas ? [el('button', { className: 'ciano', textContent: `Mostrar mais ${inteiro(Math.min(LINHAS, l.length - linhas))}`, onclick: () => { linhas += LINHAS; tabela(); } })] : []);
}
for (const b of $('dm-por').children) b.onclick = () => { por = b.dataset.por; guarda.por('demanda.por', por); foco = null; todasBarras = false; linhas = LINHAS; agrupa(); };
for (const b of $('dm-ver').children) b.onclick = () => { ver = b.dataset.ver; linhas = LINHAS; tabela(); };
$('dm-quem').onchange = () => { deQuem = $('dm-quem').value; foco = null; vez++; desenha(); };
$('dm-mais').onclick = () => { todasBarras = !todasBarras; barras(); };
$('dm-limpar').onclick = () => { foco = null; barras(); tabela(); };

/* Para o botão Baixar planilha: a mesma lista que está na tela, inteira. */
const planilha = () => ({ nome: 'demanda', cabecalho: ['Pokémon', 'Carta', 'ID da carta', 'Coleção', 'Procuras', 'Pessoas', 'Na loja', 'Falta', 'Referência estrangeira (R$)', 'Total do que falta (R$)'],
  linhas: naLista().map(c => { const v = precoLido(c.carta_id); return [c.pokemon, c.nome, c.id_impresso, c.colecao, c.procuras, c.quem.size, c.estoque, c.falta, v, v == null ? null : Math.round(v * c.falta * 100) / 100]; }) });
return { abre, desenha, limpaTudo, planilha };
})();
