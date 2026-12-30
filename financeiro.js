/* Financeiro da gestão: quanto cobrar e quanto sobra com a margem sobre o preço. Só faz contas: não grava nada nem muda o seu preço.
   Conta Estoque, Bulk e Produtos selados. A coleção pessoal fica de fora. */
window.Financeiro = (() => {
'use strict';
const { $, el, reais, inteiro, plural, guarda } = window.Comum;
const PADRAO = 20, LINHAS = 50, centavos = v => Math.round(v * 100) / 100;
let ctx = null, margem = guarda.ler('financeiro.margem'), quais = 'tudo', ver = 'todos', linhas = LINHAS;
if (typeof margem !== 'number' || !(margem >= 0 && margem <= 500)) margem = PADRAO;
const pct = () => `+${margem.toLocaleString('pt-BR')}%`;

/* Preço base: referência estrangeira (nos selados, antes dela, o preço visto no Brasil); sem ela, o custo; sem ele, o seu preço.
   O seu preço vem por último de propósito: se ele já tem a margem, ela não é somada duas vezes. */
function conta(i, ref, m) {
  const [base, de] = ref != null ? [Number(ref.valor_brl), ref.fonte === 'brasil' ? 'visto no Brasil' : ref.fonte === 'tcgcsv' ? 'preço nos EUA' : 'referência'] : i.custo != null ? [Number(i.custo), 'custo'] : i.preco != null ? [Number(i.preco), 'seu preço'] : [null, ''];
  if (!(base > 0)) return { i, base: null };
  const venda = centavos(base * (1 + m / 100)), lucro = centavos(venda - base), compara = de !== 'seu preço' && i.preco != null;
  return { i, base, de, venda, lucro, total: centavos(lucro * i.quantidade), compara, abaixo: compara && Number(i.preco) < venda };
}
const contas = () => ctx.itens().filter(i => i.quantidade > 0 && i.area !== 'pessoal' && (quais === 'tudo' || (quais === 'selados') === (i.tipo === 'selado'))).map(i => conta(i, ctx.ref(i.id), margem));
const naLista = () => contas().filter(c => c.base != null && (ver === 'todos' || c.abaixo)).sort((a, b) => b.total - a.total || b.lucro - a.lucro || a.i.nome.localeCompare(b.i.nome, 'pt') || a.i.id - b.i.id);

function abre(c) { ctx = c; linhas = LINHAS; $('fi-margem').value = margem; desenha(); }
function limpaTudo() { ctx = null; for (const k of ['fi-numeros', 'fi-tabela']) $(k).replaceChildren(); }
function desenha() { if (ctx) { numeros(); tabela(); } }
function numeros() {
  const todas = contas(), l = todas.filter(c => c.base != null), sem = todas.length - l.length, soma = f => l.reduce((t, c) => t + f(c), 0), base = soma(c => c.base * c.i.quantidade), lucro = soma(c => c.total), comparadas = l.filter(c => c.compara), abaixo = comparadas.filter(c => c.abaixo).length;
  const n = (titulo, valor, nota, cor = '') => el('div', { className: 'bloco' }, el('h2', { textContent: titulo }), el('p', { className: 'numero' }, el('strong', { textContent: valor, className: cor })), el('p', { textContent: nota }));
  $('fi-numeros').replaceChildren(
    n('Estoque pelo preço base', l.length ? reais(base) : '–', plural(soma(c => c.i.quantidade), 'unidade', 'unidades') + (sem ? `, sem contar ${plural(sem, 'item sem preço', 'itens sem preço')}` : '')),
    n(`Vendendo com ${pct()}`, l.length ? reais(base + lucro) : '–', 'se vender tudo pelo preço com a margem'),
    n(`Lucro com ${pct()}`, l.length ? reais(lucro) : '–', 'antes de taxas, frete, embalagem e impostos', 'alta'),
    n('Abaixo da meta', inteiro(abaixo), comparadas.length ? `de ${plural(comparadas.length, 'item com o seu preço', 'itens com o seu preço')} para comparar` : 'nenhum item com o seu preço para comparar'));
  for (const b of $('fi-quais').children) b.setAttribute('aria-pressed', b.dataset.quais === quais);
}
const fotos = new Map();
function tabela() {
  const l = naLista(); $('fi-cont').textContent = plural(l.length, 'item', 'itens');
  for (const b of $('fi-ver').children) b.setAttribute('aria-pressed', b.dataset.ver === ver);
  if (!l.length) return $('fi-tabela').replaceChildren(el('p', { className: 'suave', textContent: ver === 'abaixo' ? 'Nenhum preço seu está abaixo da meta.' : 'Nenhum item com preço aqui.' }));
  /* A imagem é guardada, para a lista não piscar a cada conta. */
  const foto = i => { const k = i.id + i.nome; if (!fotos.has(k)) fotos.set(k, ctx.imagem(i)); return fotos.get(k); };
  const num = (c, ...t) => el('td', { className: 'num ' + c }, ...t), nota = (textContent, className = '') => el('small', { textContent, className });
  const cab = [['', ''], ['Item', ''], ['Qtd.', 'num'], ['Preço base', 'num so-larga'], [`Com ${pct()}`, 'num'], ['Lucro por unidade', 'num so-larga'], ['Lucro total', 'num'], ['Seu preço', 'num so-larga']];
  $('fi-tabela').replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, ...cab.map(([t, c]) => el('th', { textContent: t, className: c })))),
    el('tbody', {}, ...l.slice(0, linhas).map(c => el('tr', {}, el('td', {}, foto(c.i)),
      el('td', { className: 'quem' }, el('button', { textContent: c.i.nome, title: 'Abrir a ficha', onclick: () => ctx.abreFicha(c.i.id) }), nota([c.i.id_impresso, c.i.colecao].filter(Boolean).join(' · '))),
      num('', inteiro(c.i.quantidade)), num('so-larga', reais(c.base), nota(c.de)), num('', el('b', { textContent: reais(c.venda) }), nota(`base ${reais(c.base)}`, 'so-celular')), num('so-larga', reais(c.lucro)), num('fi-lucro', reais(c.total)),
      num('so-larga', c.i.preco == null ? '–' : reais(c.i.preco), c.compara ? nota(c.abaixo ? 'abaixo da meta' : 'na meta', c.abaixo ? 'queda' : 'alta') : null))))),
    ...l.length > linhas ? [el('button', { className: 'ciano', textContent: `Mostrar mais ${inteiro(Math.min(LINHAS, l.length - linhas))}`, onclick: () => { linhas += LINHAS; tabela(); } })] : []);
}
$('fi-margem').oninput = () => { const v = $('fi-margem').valueAsNumber; if (!(v >= 0 && v <= 500)) return; margem = v; guarda.por('financeiro.margem', v); desenha(); };
$('fi-margem').onblur = () => { $('fi-margem').value = margem; };
for (const b of $('fi-quais').children) b.onclick = () => { quais = b.dataset.quais; linhas = LINHAS; desenha(); };
for (const b of $('fi-ver').children) b.onclick = () => { ver = b.dataset.ver; linhas = LINHAS; tabela(); };

/* Para o botão Baixar planilha: a mesma lista que está na tela, inteira. */
const planilha = () => ({ nome: 'financeiro', cabecalho: ['Item', 'ID da carta', 'Coleção', 'Quantidade', 'Preço base', 'Origem do preço base', 'Margem (%)', 'Preço com a margem', 'Lucro por unidade', 'Lucro total', 'Seu preço', 'Meta'],
  linhas: naLista().map(c => [c.i.nome, c.i.id_impresso, c.i.colecao, c.i.quantidade, c.base, c.de, margem, c.venda, c.lucro, c.total, c.i.preco, c.compara ? c.abaixo ? 'abaixo' : 'ok' : '']) });
return { abre, desenha, limpaTudo, planilha };
})();
