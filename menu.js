/* Menu do topo, usado pela gestão (index.html) e pelos fichários, quando quem abre é quem cuida da loja.
   Cinco seções com ícone animado e, embaixo, só as partes da seção aberta. Para mudar nomes, ordem ou criar partes, mexa em SECOES. "curto" é o nome no celular.
   Os ícones são desenhos nossos em SVG, no estilo anime escolhido pelo Will: pokébola, pacote, aparelho tipo Pokédex, lupa e bilhete. A pokébola
   e o aparelho são ideias da marca Pokémon: este menu só aparece para quem cuida da loja, e estes ícones não devem ir para as páginas
   abertas ao público. O movimento fica no menu.css. */
window.Menu = (() => {
'use strict';
const { el, inteiro } = window.Comum;
const RAIZ = new URL('./', document.currentScript.src).href;
/* Cada parte é [endereço, nome, "+" quando é para adicionar]. O endereço da parte vira o #final do site. */
const SECOES = [
  { id: 'cartas', nome: 'Cartas avulsas', curto: 'Cartas', partes: [['cartas', 'Estoque'], ['pessoal', 'Coleção pessoal'], ['pendentes', 'Pendentes'], ['adicionar', 'Adicionar', true]],
    icone: '<g class="mi-bola"><g transform="translate(15.4 16.8) scale(.88) rotate(-14) translate(-16 -16)"><clipPath id="mi-r0"><path d="M16 3a13 13 0 1 0 .01 0z"/></clipPath><g clip-path="url(#mi-r0)"><path d="M16 3a13 13 0 1 0 .01 0z" fill="#fff"/><path d="M0 0h32v16H0z" fill="#f0404f"/><path d="M32 4v28H4C20 30 27 20 24 4z" fill="#8a1f3c" opacity=".22"/><path d="M8 11.4A9.4 9.4 0 0113 7.2" fill="none" stroke="#fff" stroke-width="2.4"/></g><g fill="none" stroke="#12131c" stroke-width="1.4"><path d="M3 16h26"/></g><path d="M16 3a13 13 0 1 0 .01 0z" fill="none" stroke="#12131c" stroke-width="2.3"/><circle cx="16" cy="16" r="4.2" fill="#fff" stroke="#12131c" stroke-width="2.2"/><circle cx="16" cy="16" r="1.8" fill="#fff" stroke="#12131c" stroke-width="1"/><path class="mi-est" d="M27 0.59Q27 5 31.4 5Q27 5 27 9.4Q27 5 22.6 5Q27 5 27 0.59z" fill="#ffe066" stroke="#12131c" stroke-width="1.1"/></g></g>' },
  { id: 'produtos', nome: 'Produtos selados', curto: 'Selados', partes: [['produtos', 'Em estoque'], ['adicionar-produto', 'Adicionar', true]],
    icone: '<g class="mi-pacote"><g transform="translate(15.4 16.8) scale(.88) rotate(10) translate(-16 -16)"><clipPath id="mi-r1"><path d="M7 3l3 1.8L13 3l3 1.8L19 3l3 1.8L25 3v26l-3-1.8-3 1.8-3-1.8-3 1.8-3-1.8L7 29z"/></clipPath><g clip-path="url(#mi-r1)"><path d="M7 3l3 1.8L13 3l3 1.8L19 3l3 1.8L25 3v26l-3-1.8-3 1.8-3-1.8-3 1.8-3-1.8L7 29z" fill="#ffc62e"/><path d="M0 0h32v8H0zM0 24h32v8H0z" fill="#f0404f"/><path d="M32 0v32H13L23 0z" fill="#8a1f3c" opacity=".22"/><path d="M10.4 21V11.4" fill="none" stroke="#fff" stroke-width="2.2"/></g><g fill="none" stroke="#12131c" stroke-width="1.4"><path d="M7 8h18M7 24h18"/></g><path d="M7 3l3 1.8L13 3l3 1.8L19 3l3 1.8L25 3v26l-3-1.8-3 1.8-3-1.8-3 1.8-3-1.8L7 29z" fill="none" stroke="#12131c" stroke-width="2.3"/><path d="M17.6 9.4l-6 7.6h4l-1.4 5.8 6.2-8h-4.2z" fill="#fff" stroke="#12131c" stroke-width="1.4"/><path class="mi-est" d="M26.5 1.79Q26.5 6 30.7 6Q26.5 6 26.5 10.2Q26.5 6 22.3 6Q26.5 6 26.5 1.79z" fill="#fff" stroke="#12131c" stroke-width="1.1"/></g></g>' },
  { id: 'ficharios', nome: 'Fichário', partes: [], pagina: 'fichario/',
    icone: '<g class="mi-aparelho"><g transform="translate(15.4 16.8) scale(.88) rotate(-8) translate(-16 -16)"><clipPath id="mi-r2"><path d="M8 2.5h16a2.5 2.5 0 012.5 2.5v22a2.5 2.5 0 01-2.5 2.5H8A2.5 2.5 0 015.5 27V5A2.5 2.5 0 018 2.5z"/></clipPath><g clip-path="url(#mi-r2)"><path d="M8 2.5h16a2.5 2.5 0 012.5 2.5v22a2.5 2.5 0 01-2.5 2.5H8A2.5 2.5 0 015.5 27V5A2.5 2.5 0 018 2.5z" fill="#f0404f"/><path d="M32 0v32H8C20 30 23 18 23 0z" fill="#8a1f3c" opacity=".22"/><path d="M8.4 25v-7" fill="none" stroke="#fff" stroke-width="2"/></g><g fill="none" stroke="#12131c" stroke-width="1.4"><path d="M5.5 13.5h21"/></g><path d="M8 2.5h16a2.5 2.5 0 012.5 2.5v22a2.5 2.5 0 01-2.5 2.5H8A2.5 2.5 0 015.5 27V5A2.5 2.5 0 018 2.5z" fill="none" stroke="#12131c" stroke-width="2.3"/><circle cx="11" cy="8" r="3.1" fill="#6fd0ff" stroke="#12131c" stroke-width="1.6"/><circle cx="10" cy="7" r="1.1" fill="#fff" /><circle cx="11" cy="8" r="2.3" fill="#fff" class="mi-luz"/><circle cx="18.4" cy="6.6" r="1.3" fill="#ffd84a" /><circle cx="22.4" cy="6.6" r="1.3" fill="#5fe08a" /><rect x="11" y="17" width="12" height="8.4" rx="1" fill="#fff" stroke="#12131c" stroke-width="1.5"/><path d="M13 23l4.6-4.4" stroke="#9fdcff" stroke-width="1.8"/><path class="mi-est" d="M26.6 22.8Q26.6 27 30.8 27Q26.6 27 26.6 31.2Q26.6 27 22.40 27Q26.6 27 26.6 22.8z" fill="#ffe066" stroke="#12131c" stroke-width="1.1"/></g></g>' },
  { id: 'demanda', nome: 'Demanda', partes: [['demanda', 'Dashboard'], ['financeiro', 'Financeiro']],
    icone: '<g class="mi-lupa"><g transform="translate(15.4 16.8) scale(.88) translate(-16 -16)"><path d="M21.6 21.6l6.6 6.6" stroke="#12131c" stroke-width="7.4"/><path d="M22.4 22.4l5.8 5.8" stroke="#ffc62e" stroke-width="3.2"/><clipPath id="mi-r3"><path d="M13.5 2.5a11 11 0 1 0 .01 0z"/></clipPath><g clip-path="url(#mi-r3)"><path d="M13.5 2.5a11 11 0 1 0 .01 0z" fill="#bfe9ff"/><path d="M26 4v22H8C18 25 22 16 19 3z" fill="#8a1f3c" opacity=".22"/><path d="M6.6 10.4A8 8 0 0110.4 6.6" fill="none" stroke="#fff" stroke-width="2.2"/></g><g fill="none" stroke="#12131c" stroke-width="1.4"></g><path d="M13.5 2.5a11 11 0 1 0 .01 0z" fill="none" stroke="#12131c" stroke-width="2.3"/><path d="M13.4 19.6a6 6 0 005.4-4.2" fill="none" stroke="#fff" stroke-width="2"/><path class="mi-est" d="M27 2.59Q27 7 31.4 7Q27 7 27 11.4Q27 7 22.6 7Q27 7 27 2.59z" fill="#ffe066" stroke="#12131c" stroke-width="1.1"/></g></g>' },
  { id: 'sorteios', nome: 'Sorteios', partes: [], pagina: 'sorteios/',
    icone: '<g class="mi-bilhete"><g transform="translate(15.4 16.8) scale(.98) rotate(-14) translate(-16 -16)"><clipPath id="mi-r4"><path d="M4.5 9h23v4.4a2.7 2.7 0 0 0 0 5.2V23h-23v-4.4a2.7 2.7 0 0 0 0-5.2z"/></clipPath><g clip-path="url(#mi-r4)"><path d="M4.5 9h23v4.4a2.7 2.7 0 0 0 0 5.2V23h-23v-4.4a2.7 2.7 0 0 0 0-5.2z" fill="#a56bf0"/><path d="M20.5 0H32v32H20.500z" fill="#fff"/><path d="M32 0v32H12C24 28 28 18 28 0z" fill="#8a1f3c" opacity=".22"/><path d="M7.600 11.900h5" fill="none" stroke="#fff" stroke-width="2"/></g><path d="M20.5 9.500v13" fill="none" stroke="#12131c" stroke-width="1.4" stroke-dasharray="1.500 2.600"/><path d="M4.5 9h23v4.4a2.7 2.7 0 0 0 0 5.2V23h-23v-4.4a2.7 2.7 0 0 0 0-5.2z" fill="none" stroke="#12131c" stroke-width="2.3"/><path d="M12.600 12.200l1.200 2.500 2.700.4-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.4z" fill="#ffe066" stroke="#12131c" stroke-width="1.2"/><path class="mi-est" d="M27.500 2.600Q27.500 7 31.900 7Q27.500 7 27.500 11.400Q27.500 7 23.100 7Q27.500 7 27.500 2.600z" fill="#ffe066" stroke="#12131c" stroke-width="1.1"/></g></g>' },
];
const endereco = (s, parte) => s.pagina ? RAIZ + s.pagina : `${RAIZ}#${parte}`;
let botoes = [], partes = [];
/* "abrir" recebe o endereço da parte. Sem ele, cada botão é um link comum, como na página dos fichários. */
function monta(caixa, faixa, abrir) {
  const liga = (a, parte) => { if (abrir) a.onclick = ev => { if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); abrir(parte); }; return a; };
  botoes = SECOES.map(s => {
    const desenho = el('span', { className: 'mi' }); desenho.innerHTML = `<svg viewBox="0 0 32 32" stroke-linejoin="round" stroke-linecap="round">${s.icone}</svg>`;
    const a = el('a', { className: `secao s-${s.id}`, href: endereco(s, s.partes[0]?.[0]), ariaLabel: s.nome }, desenho, el('span', { className: 'm-nome', textContent: s.nome }), el('span', { className: 'm-curto', textContent: s.curto || s.nome }));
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
