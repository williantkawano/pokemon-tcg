/* Menu do topo, usado pela gestão (index.html) e pelos fichários, quando quem abre é quem cuida da loja.
   Quatro seções com ícone animado e, embaixo, só as partes da seção aberta. Para mudar nomes, ordem ou criar partes, mexa em SECOES. "curto" é o nome no celular.
   Os ícones são pixel art nossa (menu-icones.png), inspirada em itens de Pokémon a pedido do Will: pokébola, mochila, aparelho tipo
   Pokédex e navegador tipo PokéNav. São ideias da marca Pokémon: este menu só aparece para quem cuida da loja, e estes ícones não
   devem ir para as páginas abertas ao público. O movimento fica no menu.css. */
window.Menu = (() => {
'use strict';
const { el, inteiro } = window.Comum;
const RAIZ = new URL('./', document.currentScript.src).href;
/* Cada parte é [endereço, nome, "+" quando é para adicionar]. O endereço da parte vira o #final do site. */
const SECOES = [
  { id: 'cartas', nome: 'Cartas avulsas', curto: 'Cartas', partes: [['cartas', 'Estoque'], ['pessoal', 'Coleção pessoal'], ['pendentes', 'Pendentes'], ['adicionar', 'Adicionar', true]] },
  { id: 'produtos', nome: 'Produtos selados', curto: 'Selados', partes: [['produtos', 'Em estoque'], ['adicionar-produto', 'Adicionar', true]] },
  { id: 'ficharios', nome: 'Fichário', partes: [], pagina: 'fichario/' },
  { id: 'demanda', nome: 'Demanda', partes: [['demanda', 'Dashboard'], ['financeiro', 'Financeiro']] },
];
const endereco = (s, parte) => s.pagina ? RAIZ + s.pagina : `${RAIZ}#${parte}`;
let botoes = [], partes = [];
/* "abrir" recebe o endereço da parte. Sem ele, cada botão é um link comum, como na página dos fichários. */
function monta(caixa, faixa, abrir) {
  const liga = (a, parte) => { if (abrir) a.onclick = ev => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); abrir(parte); }; return a; };
  botoes = SECOES.map(s => {
    const a = el('a', { className: `secao s-${s.id}`, href: endereco(s, s.partes[0]?.[0]), ariaLabel: s.nome }, el('span', { className: 'mi' }), el('span', { className: 'm-nome', textContent: s.nome }), el('span', { className: 'm-curto', textContent: s.curto || s.nome }));
    return [s.id, s.pagina ? a : liga(a, s.partes[0][0])];
  });
  partes = SECOES.flatMap(s => s.partes.map(([id, nome, mais]) => {
    const conta = el('i', { hidden: true }), a = liga(el('a', { className: 'parte' + (mais ? ' mais' : ''), href: endereco(s, id), ariaLabel: mais ? nome : null }, mais ? '+' : '', el('span', { textContent: (mais ? ' ' : '') + nome }), conta), id);
    return { id, secao: s.id, a, conta };
  }));
  caixa.replaceChildren(...botoes.map(b => b[1])); faixa?.firstElementChild.replaceChildren(...partes.map(p => p.a));
  /* Mostra só as partes da seção aberta. "contas" é { endereço: quantidade }. */
  return function marca(onde, contas = {}) {
    const secao = partes.find(p => p.id === onde)?.secao ?? onde;
    for (const [id, a] of botoes) id === secao ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    for (const p of partes) {
      p.a.hidden = p.secao !== secao; p.id === onde ? p.a.setAttribute('aria-current', 'page') : p.a.removeAttribute('aria-current');
      p.conta.hidden = contas[p.id] == null; p.conta.textContent = contas[p.id] == null ? '' : inteiro(contas[p.id]);
    }
    if (faixa) { faixa.className = `s-${secao}`; faixa.hidden = !partes.some(p => p.secao === secao); }
  };
}
return { monta };
})();
