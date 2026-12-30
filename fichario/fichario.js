/* Fichários personalizados. Cada pessoa vê só os seus: quem garante isso são as regras do banco, em supabase/6-ficharios.sql.
   Um bolso é um número contado desde o começo do fichário: em folhas 3×3, a folha 2 começa no bolso 9. */
(() => {
'use strict';
const { $, el, numeros, inteiro, plural, tira, aoEnviar, soltaRecado, guarda, opcoes, tcgdex, colecaoDaCarta, noScrydex, noTamanho, quadro, doCatalogo, doTcgdex, listaColecoes, listaArtistas, opcaoColecao, achaCartas, ordenaCartas, lePrecos, precoLido, reais, idImpresso, explicaCatalogo } = window.Comum;
const { recado, explica, banco } = window.Publico;
const CORES = [['coral', 'Coral'], ['ciano', 'Azul'], ['ouro', 'Dourado'], ['verde', 'Verde'], ['roxo', 'Roxo'], ['grafite', 'Grafite']];
const MAX_FOLHAS = 40, SITUACAO = { tenho: 'Tenho', procuro: 'Procuro' };
let fichario = null, cartas = new Map(), folha = 0, movendo = null, alvo = null, vez = 0, sel = null;
const cabe = () => fichario.colunas * fichario.linhas;
/* Em tela larga o fichário abre como um de verdade: a capa à esquerda e a folha 1 à direita, depois 2 e 3, 4 e 5.
   Em tela estreita aparece uma folha por vez, sem a capa. "folha" é a primeira folha à vista, contada a partir de zero. */
const larga = matchMedia('(min-width:1000px)');
const aVista = f => !larga.matches || f === 0 ? [f] : [f, f + 1].filter(p => p < fichario.paginas);
const ondeFica = b => `folha ${Math.floor(b / cabe()) + 1}, bolso ${b % cabe() + 1}`;
const tenta = async f => { try { return await f(); } catch (e) { recado(explica(e)); } };

const fontesDe = (c, tamanho) => [...doTcgdex(c.carta_id, c.idioma, tamanho), () => noTamanho(noScrydex(c.carta_id), tamanho)];
const imagem = (c, tamanho = 'low') => quadro(c.nome + (c.id_impresso ? `\n${c.id_impresso}` : ''), fontesDe(c, tamanho));

/* ---------- Segurar para ver a carta grande ---------- */
/* "grandes" liga cada botão de carta à função que diz o que mostrar. A carta grande fica aberta até tocar em Fechar ou fora dela.
   Com mouse, vale na busca. Na folha não, porque lá segurar e puxar muda a carta de lugar. */
const SEGURAR = 380, grandes = new WeakMap();
function lupa(botao, dados) { grandes.set(botao, dados); return botao; }
let toque = null, soltou = 0;
function abreLupa(b) {
  const pequena = b.querySelector('.img img.ok'), { fontes, nome, info } = grandes.get(b)(), q = quadro(nome, fontes);
  /* A imagem pequena, que já está na tela, aparece enquanto a grande carrega. */
  if (pequena) { q.classList.add('com-base'); q.prepend(el('img', { className: 'base', src: pequena.src, alt: '' })); }
  $('dl-img').replaceChildren(q); $('dl-nome').textContent = nome; $('dl-info').textContent = info; toque.aberta = true; b.classList.remove('erguida'); $('d-lupa').showModal();
}
/* Na folha, com o dedo: segurar levanta a carta. Se o dedo andar, ela é arrastada; se ficar parado, abre a carta grande. */
const PARADO = 400, BORDA = 22, VIRAR = 650;
function ergue(b) {
  toque.erguida = true; b.classList.add('erguida'); navigator.vibrate?.(15);
  /* Assim o movimento continua chegando mesmo quando a folha vira e o bolso de origem sai da tela. */
  try { $('folhas').setPointerCapture(toque.id); } catch { /* o dedo já saiu */ }
  toque.espera = setTimeout(() => { if (b.isConnected) abreLupa(b); }, PARADO);
}
function comecaArrasto(b) {
  clearTimeout(toque.espera); if (toque.aberta) { toque.aberta = false; $('d-lupa').close(); }
  const f = b.querySelector('.img').cloneNode(true), l = b.getBoundingClientRect().width; f.id = 'voando'; f.style.width = l + 'px'; document.body.append(f);
  toque.voando = f; b.classList.add('saindo'); toque.relogio = setInterval(cuidaDaBorda, 16);
}
function levaArrasto(x, y) {
  toque.ax = x; toque.ay = y; toque.voando.style.left = x + 'px'; toque.voando.style.top = y + 'px';
  const alvoNovo = document.elementFromPoint(x, y)?.closest('.furo'); for (const f of $('folhas').querySelectorAll('.sobre')) if (f !== alvoNovo) f.classList.remove('sobre'); alvoNovo?.classList.add('sobre'); toque.alvo = alvoNovo ?? null;
}
/* Parar na beirada da tela, ou em cima de uma seta, vira a folha. Perto do alto ou do fim da tela, a página rola. */
function cuidaDaBorda() {
  const { ax: x, ay: y } = toque; if (x == null) return;
  const seta = document.elementFromPoint(x, y)?.closest('.seta'), lado = seta ? (seta.id === 'v-antes' ? -1 : 1) : x < BORDA ? -1 : x > innerWidth - BORDA ? 1 : 0;
  if (lado !== toque.lado) { toque.lado = lado; toque.desde = Date.now(); }
  else if (lado && Date.now() - toque.desde > VIRAR) { toque.desde = Date.now(); if (!$(lado < 0 ? 'v-antes' : 'v-depois').disabled) { vira(lado); levaArrasto(x, y); } }
  if (y < 56) scrollBy(0, -7); else if (y > innerHeight - 56) scrollBy(0, 7);
}
function largaToque(ev) {
  const t = toque; if (!t) return; clearTimeout(t.espera); clearInterval(t.relogio); toque = null; t.b.classList.remove('erguida');
  const solto = ev?.type === 'pointerup';
  if (t.voando) {
    soltou = Date.now(); t.voando.remove(); for (const f of $('folhas').querySelectorAll('.sobre,.saindo')) f.classList.remove('sobre', 'saindo');
    if (solto && t.alvo?.isConnected && fichario) move(t.de, Number(t.alvo.dataset.bolso));
  } else if (t.aberta) soltou = Date.now();
  else if (t.erguida && solto && t.b.isConnected) { soltou = Date.now(); toque = t; abreLupa(t.b); toque = null; }
}
document.addEventListener('pointerdown', ev => {
  largaToque(); const b = ev.target.closest?.('button'), furo = b?.classList.contains('furo'); if (!grandes.has(b) || ev.button || !ev.isPrimary || movendo != null || ev.pointerType === 'mouse' && furo) return;
  const arrastavel = furo && !sel; if (furo) b.draggable = false;
  toque = { b, x: ev.clientX, y: ev.clientY, id: ev.pointerId, aberta: false, tipo: ev.pointerType, de: Number(b.dataset.bolso), arrastavel, espera: setTimeout(() => { if (!b.isConnected) return; if (arrastavel) ergue(b); else abreLupa(b); }, arrastavel ? 280 : SEGURAR) };
  if (arrastavel) b.addEventListener('touchmove', e => { if (toque?.b === b && toque.erguida) e.preventDefault(); }, { passive: false });
});
document.addEventListener('pointermove', ev => {
  if (!toque || ev.pointerId !== toque.id) return; const d = Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y);
  if (toque.voando) return levaArrasto(ev.clientX, ev.clientY);
  if (toque.erguida) { if (d > (toque.aberta ? 24 : 8)) { comecaArrasto(toque.b); levaArrasto(ev.clientX, ev.clientY); } }
  else if (!toque.aberta && d > 10) largaToque();
});
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, largaToque);
/* Enquanto o dedo segura, a página não rola e o menu do navegador não abre. Soltar não conta como toque. */
document.addEventListener('touchmove', ev => { if (toque?.aberta) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', ev => { if (toque && toque.tipo !== 'mouse') ev.preventDefault(); });
document.addEventListener('dragstart', ev => { if (toque && toque.tipo !== 'mouse') { ev.preventDefault(); ev.stopPropagation(); } else largaToque(); }, true);
document.addEventListener('click', ev => { if (Date.now() - soltou < 350 && ev.detail) { ev.preventDefault(); ev.stopPropagation(); } }, true);
$('d-lupa').onclick = ev => { if (!ev.target.closest('.img,.legenda')) $('d-lupa').close(); };

/* ---------- Meus fichários ---------- */
async function abreLista() {
  const v = ++vez; fichario = null; movendo = null; sel = null; $('fichario').hidden = true; $('lista-ficharios').hidden = false;
  const l = tira(await banco().from('ficharios_resumo').select('*').order('criado_em')); if (v !== vez) return;
  $('capas').replaceChildren(...l.map(capa), ...l.length ? [] : [el('li', { className: 'nenhum' }, el('p', { textContent: 'Você ainda não tem fichários. Crie o primeiro e escolha o tamanho da folha.' }))]);
}
function capa(f) {
  const por = new Map(f.capa.map(c => [c.bolso, c])), n = f.colunas * f.linhas;
  const b = el('button', { className: 'capa', onclick: () => { location.hash = f.id; } },
    el('span', { className: `miolo c${f.colunas}` }, ...Array.from({ length: n }, (_, k) => por.has(k) ? imagem(por.get(k)) : el('span', { className: 'vago' }))),
    el('span', { className: 'texto' }, el('b', { textContent: f.nome }), el('small', { textContent: `${f.colunas}×${f.linhas} · ${plural(f.paginas, 'folha', 'folhas')}` }),
      el('small', { textContent: f.tenho + f.procuro ? `Tenho ${inteiro(f.tenho)} · Procuro ${inteiro(f.procuro)}` : 'Vazio' })));
  b.dataset.cor = f.cor; return el('li', {}, b);
}

/* ---------- Fichário aberto ---------- */
async function abreFichario(id) {
  const v = ++vez, [f, c] = await Promise.all([banco().from('ficharios').select('id,nome,colunas,linhas,cor,paginas').eq('id', id).maybeSingle(), banco().from('fichario_cartas').select('*').eq('fichario_id', id).order('bolso').limit(1000)]);
  const dados = tira(f), l = tira(c); if (v !== vez) return;
  if (!dados) { recado('Este fichário não existe ou não é seu.'); history.replaceState(null, '', location.pathname + location.search); return abreLista(); }
  if (fichario?.id !== id) { folha = 0; movendo = null; sel = null; }
  fichario = dados; cartas = new Map(l.map(x => [x.bolso, x]));
  $('lista-ficharios').hidden = true; $('fichario').hidden = false; desenha();
}
function desenha() {
  const total = fichario.paginas; folha = Math.min(Math.max(0, folha), total - 1); if (larga.matches && folha && folha % 2 === 0) folha--;
  const mostra = aVista(folha), tenho = [...cartas.values()].filter(c => c.situacao === 'tenho').length;
  $('f-nome').textContent = fichario.nome; $('f-totais').textContent = `${fichario.colunas}×${fichario.linhas} · Tenho ${inteiro(tenho)} · Procuro ${inteiro(cartas.size - tenho)}`;
  $('movendo').hidden = movendo == null; if (movendo != null) $('movendo').firstElementChild.textContent = `Toque no bolso para onde vai ${cartas.get(movendo).nome}. Se ele já tiver uma carta, as duas trocam de lugar. `;
  $('folhas').dataset.cor = fichario.cor; $('folhas').classList.toggle('movendo', movendo != null);
  const formato = `f${fichario.colunas}x${fichario.linhas}`, papelao = (...dentro) => el('div', { className: `papelao ${formato}` }, ...dentro);
  const frente = () => papelao(el('div', {}, el('b', { textContent: fichario.nome }), el('small', { textContent: `${fichario.colunas}×${fichario.linhas} · ${plural(total, 'folha', 'folhas')}` })));
  $('folhas').replaceChildren(...larga.matches && !folha ? [frente()] : [], ...mostra.map(p => el('ul', { className: `plastico c${fichario.colunas} ${formato}${larga.matches && p % 2 ? ' esquerda' : ''}`, ariaLabel: `Folha ${p + 1}` }, ...Array.from({ length: cabe() }, (_, k) => bolso(p * cabe() + k)))), ...larga.matches && folha && mostra.length === 1 ? [papelao()] : []);
  precosAVista(); pintaSelecao();
  $('v-onde').textContent = `${mostra.length > 1 ? 'Folhas' : 'Folha'} ${mostra.map(p => p + 1).join(' e ')} de ${total}`;
  numeros($('v-numeros'), total, mostra.map(p => p + 1), p => { folha = p - 1; desenha(); }, 'Folha');
  $('f-exportar').disabled = !cartas.size;
  $('v-antes').disabled = !folha; $('v-depois').disabled = mostra.at(-1) >= total - 1;
  $('mais-folha').disabled = total >= MAX_FOLHAS; $('menos-folha').disabled = total === 1 || Math.max(-1, ...cartas.keys()) >= (total - 1) * cabe();
}
/* Preços das cartas à vista. Chegam depois da folha e entram sem redesenhar. Carta sem preço no catálogo fica sem etiqueta. */
let vezPrecos = 0;
function pintaPrecos() {
  for (const p of $('folhas').querySelectorAll('.preco')) { const v = precoLido(p.dataset.carta); p.textContent = v == null ? '' : reais(v); p.hidden = v == null; }
}
async function precosAVista() {
  const v = ++vezPrecos, ids = [...$('folhas').querySelectorAll('.preco')].map(p => p.dataset.carta); pintaPrecos(); $('f-precos').hidden = !ids.length; $('f-precos').textContent = NOTA_PRECO; if (!ids.length) return;
  try { const falhas = await lePrecos(ids, pintaPrecos, () => v !== vezPrecos); if (v === vezPrecos && falhas) $('f-precos').textContent = `${NOTA_PRECO} Alguns não carregaram agora.`; }
  catch { if (v === vezPrecos) $('f-precos').textContent = 'Não consegui carregar os preços agora.'; }
}
const NOTA_PRECO = 'Preços de fora do Brasil, convertidos em reais. São só uma referência.';
const comPreco = (id, ...partes) => [...partes, precoLido(id) != null && reais(precoLido(id))].filter(Boolean).join(' · ');
function bolso(b) {
  const c = cartas.get(b), bt = el('button', { className: 'furo' + (c ? ' ' + c.situacao : '') + (b === movendo ? ' saindo' : ''), onclick: () => sel ? c && marcaCarta(b) : movendo != null ? move(movendo, b) : c ? abreCarta(b) : abreBusca(b) });
  bt.dataset.bolso = b; bt.setAttribute('aria-label', c ? `${c.nome}, ${SITUACAO[c.situacao]}, ${ondeFica(b)}` : `Bolso vazio, ${ondeFica(b)}. Colocar carta`);
  if (c) { lupa(bt, () => ({ nome: c.nome, info: comPreco(c.carta_id, c.id_impresso, c.colecao), fontes: fontesDe(c, 'high') })); const preco = el('span', { className: 'preco', hidden: true }); preco.dataset.carta = c.carta_id;
    bt.append(imagem(c, 'high'), el('span', { className: 'rotulos' }, el('span', { className: 'marca-carta', textContent: SITUACAO[c.situacao] }), preco)); bt.title = [c.nome, c.id_impresso, c.colecao].filter(Boolean).join(', '); bt.draggable = !sel; bt.ondragstart = ev => { ev.dataTransfer.setData('text/plain', String(b)); ev.dataTransfer.effectAllowed = 'move'; arrastando = b; }; bt.ondragend = () => { arrastando = null; }; }
  else bt.append(el('span', { className: 'mais', textContent: '+' }));
  bt.ondragover = ev => { if (arrastando != null) { ev.preventDefault(); bt.classList.add('sobre'); } }; bt.ondragleave = () => bt.classList.remove('sobre');
  bt.ondrop = ev => { ev.preventDefault(); bt.classList.remove('sobre'); if (arrastando != null) move(arrastando, b); };
  return el('li', {}, bt);
}
let arrastando = null;
const linha = (c, b) => ({ fichario_id: fichario.id, bolso: b, carta_id: c.carta_id, nome: c.nome, id_impresso: c.id_impresso, colecao: c.colecao, idioma: c.idioma, situacao: c.situacao });
/* Grava e só depois muda a tela. Se outro aparelho mexeu antes, relê o fichário. */
async function grava(f) {
  const id = fichario.id;
  try { await f(id); if (fichario?.id === id) desenha(); return true; }
  catch (e) { recado(explica(e)); if (fichario?.id === id) await tenta(() => abreFichario(id)); return false; }
}
async function move(de, para) {
  movendo = null; const a = cartas.get(de), z = cartas.get(para); if (de === para || !a) return desenha();
  await grava(async id => {
    if (z) tira(await banco().from('fichario_cartas').upsert([linha(a, para), linha(z, de)]));
    else if (!tira(await banco().from('fichario_cartas').update({ bolso: para }).eq('fichario_id', id).eq('bolso', de).eq('carta_id', a.carta_id).select('bolso')).length) throw new Error('Este fichário mudou em outro aparelho. Atualizei a tela.');
    cartas.set(para, linha(a, para)); if (z) cartas.set(de, linha(z, de)); else cartas.delete(de);
  });
}

/* ---------- Selecionar várias cartas ---------- */
/* "sel" guarda os bolsos marcados, em qualquer folha, ou null fora da seleção.
   Mouse: puxar uma área a partir de um espaço sem carta, ou Ctrl e clique. Celular: botão Selecionar cartas e um toque em cada uma. */
let laco = null;
const cheios = p => Array.from({ length: cabe() }, (_, k) => p * cabe() + k).filter(b => cartas.has(b));
const naTela = () => [...$('folhas').querySelectorAll('.furo')].map(f => Number(f.dataset.bolso)).filter(b => cartas.has(b));
/* Quantos bolsos livres a folha precisa ter: as marcadas que já estão nela ficam onde estão. */
const vaoPara = p => [...sel].filter(b => Math.floor(b / cabe()) !== p).sort((a, b) => a - b);
function pintaSelecao() {
  if (sel) sel = new Set([...sel].filter(b => cartas.has(b)));
  $('selecao').hidden = !sel; $('folhas').classList.toggle('selecionando', !!sel); $('selecionar').disabled = !!sel || !cartas.size;
  for (const f of $('folhas').querySelectorAll('.furo')) {
    const b = Number(f.dataset.bolso), tem = cartas.has(b); f.classList.toggle('marcada', !!sel?.has(b)); if (tem) f.draggable = !sel;
    if (sel && tem) f.setAttribute('aria-pressed', sel.has(b)); else f.removeAttribute('aria-pressed');
  }
  if (!sel) return;
  const n = sel.size, d = $('s-destino'), antes = d.value, vista = naTela(), novas = Math.ceil(n / cabe());
  $('s-quantas').textContent = n ? plural(n, 'carta marcada', 'cartas marcadas') : 'Toque nas cartas para marcar';
  $('s-folha').disabled = !vista.length; $('s-folha').textContent = vista.length && vista.every(b => sel.has(b)) ? 'Desmarcar folha' : 'Marcar folha';
  d.replaceChildren(el('option', { value: '', textContent: 'Escolha a folha' }), ...Array.from({ length: fichario.paginas }, (_, p) => { const livres = cabe() - cheios(p).length, vao = vaoPara(p).length;
    return el('option', { value: p, textContent: `Folha ${p + 1} (${plural(livres, 'livre', 'livres')})`, disabled: !n || !vao || vao > livres }); }),
    el('option', { value: 'nova', textContent: novas > 1 ? `${novas} folhas novas, no fim` : 'Folha nova, no fim', disabled: !n || fichario.paginas + novas > MAX_FOLHAS }));
  const o = [...d.options].find(x => x.value === antes && !x.disabled); d.value = o ? antes : ''; $('s-mover').disabled = !n || !d.value;
}
function marcaCarta(b) { if (!sel.delete(b)) sel.add(b); pintaSelecao(); }
function selecao(liga) { sel = liga ? sel ?? new Set() : null; if (liga && movendo != null) { movendo = null; desenha(); } else pintaSelecao(); }
$('selecionar').onclick = () => selecao(true); $('s-cancelar').onclick = () => selecao(false); $('s-destino').onchange = pintaSelecao;
$('s-folha').onclick = () => { const l = naTela(), todas = l.every(b => sel.has(b)); for (const b of l) if (todas) sel.delete(b); else sel.add(b); pintaSelecao(); };
$('s-mover').onclick = async () => {
  const nova = $('s-destino').value === 'nova', antes = fichario.paginas, destino = nova ? antes : Number($('s-destino').value), de = nova ? [...sel].sort((a, b) => a - b) : vaoPara(destino); if (!de.length) return;
  const n = de.length, livres = []; for (let b = destino * cabe(); livres.length < n; b++) if (!cartas.has(b)) livres.push(b);
  const novas = de.map((b, k) => linha(cartas.get(b), livres[k])); $('selecao').inert = true;
  try {
    const foi = await grava(async id => {
      const t = () => banco().from('fichario_cartas');
      if (nova) { const paginas = antes + Math.ceil(n / cabe()); tira(await banco().from('ficharios').update({ paginas }).eq('id', id)); fichario.paginas = paginas; }
      /* Primeiro grava nos bolsos novos e só depois esvazia os antigos: se a conexão cair no meio, nenhuma carta se perde. */
      const r = await t().insert(novas); if (r.error?.code === '23505') throw new Error('Este fichário mudou em outro aparelho. Atualizei a tela.'); tira(r);
      const { error } = await t().delete().eq('fichario_id', id).in('bolso', de);
      if (error) { await t().delete().eq('fichario_id', id).in('bolso', livres); throw error; }
      for (const b of de) cartas.delete(b); for (const c of novas) cartas.set(c.bolso, c); sel = null; folha = destino;
    });
    if (foi) recado(`${plural(n, 'carta foi', 'cartas foram')} para a folha ${destino + 1}${nova && n > cabe() ? ' e seguintes' : ''}.`);
  } finally { $('selecao').inert = false; }
};
/* Área puxada com o mouse. */
$('folhas').addEventListener('pointerdown', ev => {
  if (ev.pointerType !== 'mouse' || ev.button || movendo != null || !fichario) return; const f = ev.target.closest('.furo'), c = f && cartas.has(Number(f.dataset.bolso));
  if (c && !sel) { if (ev.ctrlKey || ev.metaKey) { ev.preventDefault(); f.draggable = false; } return; }
  laco = { x: ev.clientX, y: ev.clientY, base: new Set(sel ?? []), caixa: null };
});
document.addEventListener('pointermove', ev => {
  if (!laco) return; const { x, y } = laco; if (!laco.caixa) { if (Math.hypot(ev.clientX - x, ev.clientY - y) < 6) return; laco.caixa = el('div', { id: 'laco' }); document.body.append(laco.caixa); getSelection()?.removeAllRanges(); }
  const e = Math.min(x, ev.clientX), t = Math.min(y, ev.clientY), d = Math.max(x, ev.clientX), b = Math.max(y, ev.clientY); Object.assign(laco.caixa.style, { left: e + 'px', top: t + 'px', width: d - e + 'px', height: b - t + 'px' });
  const dentro = [...$('folhas').querySelectorAll('.furo')].filter(f => { const r = f.getBoundingClientRect(); return cartas.has(Number(f.dataset.bolso)) && r.left < d && r.right > e && r.top < b && r.bottom > t; }).map(f => Number(f.dataset.bolso));
  if (sel || dentro.length) { sel = new Set([...laco.base, ...dentro]); pintaSelecao(); }
});
function largaLaco() { if (laco?.caixa) { laco.caixa.remove(); soltou = Date.now(); } laco = null; }
for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, largaLaco);
$('folhas').addEventListener('click', ev => { const f = ev.target.closest('.furo'); if (!sel && f && (ev.ctrlKey || ev.metaKey) && cartas.has(Number(f.dataset.bolso))) { ev.preventDefault(); ev.stopPropagation(); selecao(true); marcaCarta(Number(f.dataset.bolso)); } }, true);
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sel && !document.querySelector('dialog[open]')) selecao(false); });

const vira = n => { folha = n < 0 ? folha - (larga.matches ? 2 : 1) : aVista(folha).at(-1) + 1; desenha(); };
$('v-antes').onclick = () => vira(-1); $('v-depois').onclick = () => vira(1);
larga.addEventListener('change', () => fichario && desenha());
$('m-cancelar').onclick = () => { movendo = null; desenha(); };
$('voltar').onclick = () => { location.hash = ''; };
async function folhas(b, n) {
  b.disabled = true;
  await grava(async id => { tira(await banco().from('ficharios').update({ paginas: n }).eq('id', id)); if (n > fichario.paginas) folha = n - 1; fichario.paginas = n; });
}
$('mais-folha').onclick = () => folhas($('mais-folha'), fichario.paginas + 1);
$('menos-folha').onclick = () => folhas($('menos-folha'), fichario.paginas - 1);

/* ---------- Criar e editar o fichário ---------- */
const ff = $('d-ficha').querySelector('form'); let certeza = false;
$('d-ficha').querySelector('.cores').append(...CORES.map(([v, t]) => { const l = el('label', { title: t }, el('input', { type: 'radio', name: 'cor', value: v, ariaLabel: t }), el('i')); l.dataset.cor = v; return l; }));
let editando = false;
function abreEdicao(edita) {
  editando = edita; const e = ff.elements; ff.reset(); ff.querySelector('.aviso').textContent = '';
  e.cor.value = edita ? fichario.cor : 'coral'; if (edita) { e.nome.value = fichario.nome; e.formato.value = `${fichario.colunas}x${fichario.linhas}`; }
  if (sel) selecao(false); $('df-titulo').textContent = edita ? 'Editar fichário' : 'Novo fichário'; $('df-ok').textContent = edita ? 'Salvar' : 'Criar fichário'; $('df-nota').hidden = !edita;
  certeza = false; $('df-apagar').hidden = !edita; $('df-apagar').textContent = 'Apagar fichário'; $('d-ficha').showModal();
}
aoEnviar(ff, async e => {
  const [colunas, linhas] = e.formato.value.split('x').map(Number), dados = { nome: e.nome.value.trim(), colunas, linhas, cor: e.cor.value };
  if (!dados.nome) throw new Error('Dê um nome ao fichário.');
  if (!editando) { const { id } = tira(await banco().from('ficharios').insert(dados).select('id').single()); $('d-ficha').close(); location.hash = id; return; }
  /* A folha pode ficar menor ou maior: conta de novo quantas são precisas para nenhuma carta sumir. */
  const precisa = Math.ceil((Math.max(-1, ...cartas.keys()) + 1) / (colunas * linhas));
  if (precisa > MAX_FOLHAS) throw new Error(`Neste tamanho, as cartas não cabem em ${MAX_FOLHAS} folhas.`);
  if (colunas * linhas !== cabe()) dados.paginas = Math.max(1, precisa, Math.min(MAX_FOLHAS, Math.ceil(fichario.paginas * cabe() / (colunas * linhas))));
  tira(await banco().from('ficharios').update(dados).eq('id', fichario.id)); Object.assign(fichario, dados); $('d-ficha').close(); desenha();
}, explica);
$('df-apagar').onclick = () => {
  if (!certeza) { certeza = true; $('df-apagar').textContent = `Apagar de vez, com ${plural(cartas.size, 'carta', 'cartas')}`; return; }
  tenta(async () => { tira(await banco().from('ficharios').delete().eq('id', fichario.id)); $('d-ficha').close(); recado('Fichário apagado.'); location.hash = ''; });
};
$('novo').onclick = () => abreEdicao(false); $('f-editar').onclick = () => abreEdicao(true);
$('f-exportar').onclick = () => window.Exporta.abre(fichario, [...cartas.values()].sort((a, b) => a.bolso - b.bolso));

/* ---------- Colocar uma carta ---------- */
let situacao = guarda.ler('fichario.situacao') === 'tenho' ? 'tenho' : 'procuro', busca = 0, espera;
const marca = (grupo, s) => { for (const b of $(grupo).children) b.setAttribute('aria-pressed', b.dataset.s === s); };
function miraBolso(b) { alvo = b; $('db-titulo').textContent = `Carta para a ${ondeFica(b)}`; }
function abreBusca(b) {
  miraBolso(b); marca('db-situacao', situacao); $('d-busca').showModal(); $('db-texto').focus(); $('db-texto').select();
  if (!$('db-achados').children.length) procura(); else pintaRepetidas();
  listaColecoes().then(l => { if ($('db-colecao').options.length < 2) opcoes($('db-colecao'), [['', 'Todas'], ...l.map(opcaoColecao)]); }, e => { $('db-msg').textContent = explicaCatalogo(e); });
  /* Sem a lista de sugestões, ainda dá para digitar o nome do artista. */
  listaArtistas().then(l => { if (!$('db-artistas').children.length) $('db-artistas').append(...l.map(value => el('option', { value }))); }, () => {});
}
for (const b of $('db-situacao').children) b.onclick = () => { situacao = b.dataset.s; guarda.por('fichario.situacao', situacao); marca('db-situacao', situacao); };
const limpa = () => { $('db-achados').replaceChildren(); $('db-mais').hidden = true; };
const comCarta = (id, b) => { b.dataset.carta = id; return b; };
async function procura() {
  const v = ++busca, s = $('db-texto').value.trim(), artista = $('db-artista').value.trim(), diz = t => { if (v === busca) $('db-msg').textContent = t; }; limpa();
  if (s || artista || $('db-colecao').value) diz('Procurando…');
  try {
    const { cartas: achadas, falta } = await achaCartas(s, $('db-colecao').value, artista); if (v !== busca) return; if (falta) return diz(falta);
    /* Se o tipo ou o preço não vierem, as cartas aparecem na ordem do catálogo, com o motivo. */
    const ordem = $('db-ordem').value; if (achadas.length && ordem && ordem !== 'nome') diz(ordem === 'tipo' ? 'Lendo os tipos…' : 'Lendo os preços…');
    const { cartas: l, nota } = await ordenaCartas(achadas, ordem, (n, t) => diz(`Lendo os preços… ${n} de ${t}`), () => v !== busca).catch(e => ({ cartas: achadas, nota: `Não consegui ordenar. ${explicaCatalogo(e)}` })); if (v !== busca) return;
    diz(!l.length ? artista ? 'Nenhuma carta encontrada. Confira o nome do artista ou limpe os outros campos.' : 'Nenhuma carta encontrada. Confira o número ou tente outro nome.' : `${plural(l.length, 'carta encontrada', 'cartas encontradas')}. Toque na carta para colocar no bolso. Segure para ver maior.${nota ? ' ' + nota : ''}`);
    const mostra = de => { $('db-achados').append(...l.slice(de, de + 60).map(c => el('li', {}, lupa(comCarta(c.id, el('button', { className: 'bolso', onclick: ev => coloca(c, ev.currentTarget) }, quadro(c.name, doCatalogo(c, 'low')), el('span', { className: 'pe' }, el('b', { textContent: c.name }), el('small', { textContent: c.localId }), el('small', { textContent: c.colecao }), c.extra ? el('strong', { textContent: c.extra }) : null))), () => ({ nome: c.name, info: [c.localId, c.colecao, c.extra].filter(Boolean).join(' · '), fontes: doCatalogo(c, 'high') }))))); $('db-mais').hidden = l.length <= de + 60; $('db-mais').onclick = () => mostra(de + 60); pintaRepetidas(); };
    mostra(0);
  } catch (e) { diz(explicaCatalogo(e)); }
}
/* Ao rolar até o fim, as próximas cartas entram sozinhas. O botão fica para quem usa o teclado. */
if (window.IntersectionObserver) new IntersectionObserver(l => { if (l.some(x => x.isIntersecting) && !$('db-mais').hidden) $('db-mais').click(); }, { root: $('d-busca'), rootMargin: '0px 0px 500px' }).observe($('db-mais'));
$('db-texto').oninput = $('db-artista').oninput = () => { busca++; limpa(); $('db-msg').textContent = 'Procurando…'; clearTimeout(espera); espera = setTimeout(procura, 350); };
$('db-colecao').onchange = $('db-ordem').onchange = procura;
/* Carta repetida: avisa e deixa escolher, porque há quem queira duas iguais. O bolso que vai ser trocado não conta. */
const ondeEsta = (id, menos) => [...cartas.values()].filter(c => c.carta_id === id && c.bolso !== menos).sort((a, b) => a.bolso - b.bolso);
function querRepetir(c, l) {
  const d = $('d-repetida'); $('dr-texto').textContent = `${c.name} já está ${l.length > 1 ? `em ${l.length} bolsos` : `na ${ondeFica(l[0].bolso)}`}, como ${[...new Set(l.map(x => SITUACAO[x.situacao]))].join(' e ')}.`;
  d.returnValue = ''; d.showModal(); return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue === 'sim'), { once: true }));
}
$('dr-sim').onclick = () => $('d-repetida').close('sim');
function pintaRepetidas() { for (const b of $('db-achados').querySelectorAll('.bolso')) b.classList.toggle('repetida', ondeEsta(b.dataset.carta).length > 0); }
async function coloca(c, botao) {
  const b = alvo; if (b == null || $('db-achados').inert) return;
  const ja = ondeEsta(c.id, b); if (ja.length && !await querRepetir(c, ja)) return; $('db-achados').inert = true; botao.classList.add('indo');
  try {
    const s = await tcgdex(`${c.lingua}/sets/${encodeURIComponent(colecaoDaCarta(c.id))}`).catch(() => null);
    const nova = linha({ carta_id: c.id, nome: c.name, id_impresso: idImpresso(c.localId, s), colecao: c.colecao ?? s?.name, idioma: c.lingua === 'pt' ? 'PT' : 'EN', situacao }, b);
    if (!await grava(async () => { tira(await banco().from('fichario_cartas').upsert(nova)); cartas.set(b, nova); })) return; pintaRepetidas();
    /* Segue para o próximo bolso vazio da mesma folha. Folha cheia: fecha. */
    const fim = (Math.floor(b / cabe()) + 1) * cabe(); let k = b + 1; while (k < fim && cartas.has(k)) k++;
    recado(`${nova.nome} entrou na ${ondeFica(b)}.`);
    if (k < fim) miraBolso(k); else $('d-busca').close();
  } finally { $('db-achados').inert = false; botao.classList.remove('indo'); }
}

/* ---------- Carta que já está no bolso ---------- */
function abreCarta(b) {
  const c = cartas.get(b); alvo = b; $('dc-nome').textContent = c.nome; $('dc-info').textContent = comPreco(c.carta_id, c.id_impresso, c.colecao, ondeFica(b));
  $('dc-img').replaceChildren(imagem(c, 'high')); marca('dc-situacao', c.situacao); if (!$('d-carta').open) $('d-carta').showModal();
}
for (const bt of $('dc-situacao').children) bt.onclick = async () => {
  const b = alvo, s = bt.dataset.s, c = cartas.get(b); if (c.situacao === s) return;
  if (await grava(async id => { tira(await banco().from('fichario_cartas').update({ situacao: s }).eq('fichario_id', id).eq('bolso', b)); cartas.set(b, { ...c, situacao: s }); })) marca('dc-situacao', s);
};
$('dc-mover').onclick = () => { movendo = alvo; $('d-carta').close(); desenha(); };
$('dc-trocar').onclick = () => { $('d-carta').close(); abreBusca(alvo); };
$('dc-tirar').onclick = async () => { const b = alvo; $('d-carta').close(); await grava(async id => { tira(await banco().from('fichario_cartas').delete().eq('fichario_id', id).eq('bolso', b)); cartas.delete(b); }); };

for (const b of document.querySelectorAll('[data-fecha]')) b.onclick = () => b.closest('dialog').close();
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', soltaRecado);
/* O endereço guarda qual fichário está aberto, então o botão Voltar do celular funciona. */
const segue = () => { const id = location.hash.slice(1); return /^[0-9a-f-]{36}$/.test(id) ? abreFichario(id) : abreLista(); };
let ativo = false;
addEventListener('hashchange', () => { if (ativo) { for (const d of document.querySelectorAll('dialog[open]')) d.close(); tenta(segue); } });
window.Publico.iniciar({ id: 'fichario',
  async abrir() { ativo = true; await segue(); },
  fechar() { ativo = false; vez++; fichario = null; cartas = new Map(); movendo = null; sel = null; $('capas').replaceChildren(); $('folhas').replaceChildren(); for (const d of document.querySelectorAll('dialog[open]')) d.close(); } });
})();
