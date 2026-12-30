/* Menu do topo, usado pela gestão (index.html) e pelos fichários, quando quem abre é quem cuida da loja.
   Quatro seções com ícone animado e, embaixo, só as partes da seção aberta. Para mudar nomes, ordem ou criar partes, mexa em SECOES.
   Os ícones são desenhos próprios em SVG. O movimento fica no menu.css. */
window.Menu = (() => {
'use strict';
const { el, inteiro } = window.Comum;
const RAIZ = new URL('./', document.currentScript.src).href;
/* Cada parte é [endereço, nome, "+" quando é para adicionar]. O endereço da parte vira o #final do site. */
const SECOES = [
  { id: 'cartas', nome: 'Cartas avulsas', partes: [['cartas', 'Estoque'], ['pessoal', 'Coleção pessoal'], ['pendentes', 'Pendentes'], ['adicionar', 'Adicionar', true]],
    icone: '<g class="mi-esq"><rect x="15" y="8" width="18" height="26" rx="2.5" fill="#8fd0e8"/><path d="M15 26l18-9v14.5a2.5 2.5 0 01-2.5 2.5h-13a2.5 2.5 0 01-2.5-2.5z" fill="#4ca4ce"/></g><g class="mi-dir"><rect x="15" y="8" width="18" height="26" rx="2.5" fill="#f3a9b7"/><path d="M15 26l18-9v14.5a2.5 2.5 0 01-2.5 2.5h-13a2.5 2.5 0 01-2.5-2.5z" fill="#e8738b"/></g><g class="mi-meio"><rect x="15" y="8" width="18" height="26" rx="2.5" fill="#cb4562"/><path d="M18 11h12v10H18z" fill="#fff"/><path d="M24 12.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.2-2.4 1.2.5-2.6-1.9-1.8 2.6-.4z" fill="#e8c354"/><path d="M18 25h12M18 28.5h8" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></g>' },
  { id: 'produtos', nome: 'Produtos selados', partes: [['produtos', 'Em estoque'], ['adicionar-produto', 'Adicionar', true]],
    icone: '<path class="mi-estrela" d="M24 12l2 4.1 4.5.6-3.3 3.1.8 4.5-4-2.2-4 2.2.8-4.5-3.3-3.1 4.5-.6z" fill="#cb4562"/><path d="M9 21h30v18a2 2 0 01-2 2H11a2 2 0 01-2-2z" fill="#e8c354"/><path d="M39 21v18a2 2 0 01-2 2H17z" fill="#d2a52f"/><path d="M20 21h8v9l-4-3-4 3z" fill="#fff"/><path class="mi-tampa" d="M7 13h34v8H7z" fill="#b98a16"/>' },
  { id: 'ficharios', nome: 'Fichário', partes: [], pagina: 'fichario/',
    icone: '<g transform="translate(24 14) scale(-1 1) skewY(-13)"><path d="M0-2h20v31H0z" fill="#2d7ba2"/><path d="M0 0h18v26H0z" fill="#fff"/><path d="M2.5 3h5.5v8.5H2.5zM10 3h5.5v8.5H10zM2.5 14h5.5v8.5H2.5zM10 14h5.5v8.5H10z" fill="#8fd0e8"/></g><g transform="translate(24 14) skewY(-13)"><path d="M0-2h20v31H0z" fill="#276f94"/><path d="M0 0h18v26H0z" fill="#fff"/><path d="M2.5 3h5.5v8.5H2.5zM10 3h5.5v8.5H10zM2.5 14h5.5v8.5H2.5zM10 14h5.5v8.5H10z" fill="#f3a9b7"/></g><g class="mi-folha"><g transform="translate(24 14) skewY(-13)"><path d="M0 0h18v26H0z" fill="#edf8fd"/><path d="M2.5 3h5.5v8.5H2.5zM10 3h5.5v8.5H10zM2.5 14h5.5v8.5H2.5zM10 14h5.5v8.5H10z" fill="#cb4562"/></g></g><path d="M24 12v31" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>' },
  { id: 'demanda', nome: 'Demanda', partes: [['demanda', 'Dashboard'], ['financeiro', 'Financeiro']],
    icone: '<path class="mi-b1" d="M8 29h8v11H8z" fill="#8fd6bf"/><path class="mi-b2" d="M20 23h8v17h-8z" fill="#46a98a"/><path class="mi-b3" d="M32 17h8v23h-8z" fill="#1f7a5f"/><path class="mi-seta" d="M7 21l11-8 7 4L38 7M31 6.5l8-.5-1.5 8" pathLength="100" fill="none" stroke="#cb4562" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 41.5h38" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>' },
];
const endereco = (s, parte) => s.pagina ? RAIZ + s.pagina : `${RAIZ}#${parte}`;
let botoes = [], partes = [];
/* "abrir" recebe o endereço da parte. Sem ele, cada botão é um link comum, como na página dos fichários. */
function monta(caixa, faixa, abrir) {
  const liga = (a, parte) => { if (abrir) a.onclick = ev => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); abrir(parte); }; return a; };
  botoes = SECOES.map(s => {
    const desenho = el('span', { className: 'mi', ariaHidden: 'true' }); desenho.innerHTML = `<svg viewBox="0 0 48 48">${s.icone}</svg>`;
    const a = el('a', { className: `secao s-${s.id}`, href: endereco(s, s.partes[0]?.[0]) }, desenho, el('span', { textContent: s.nome }));
    return [s.id, s.pagina ? a : liga(a, s.partes[0][0])];
  });
  partes = SECOES.flatMap(s => s.partes.map(([id, nome, mais]) => {
    const conta = el('i', { hidden: true }), a = liga(el('a', { className: 'parte' + (mais ? ' mais' : ''), href: endereco(s, id) }, mais ? '+ ' : '', nome, conta), id);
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
