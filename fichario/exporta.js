/* Compartilhar o fichário: texto para o WhatsApp, imagens das cartas, PDF e planilha.
   Só sai o que está nos bolsos. Custo, estoque, e-mail e código da conta nunca passam por aqui. */
window.Exporta = (() => {
'use strict';
const { $, el, inteiro, plural, recado, reais, lePrecos, precoLido, doTcgdex, noTamanho, noScrydex, guarda } = window.Comum;
const PARTES = [['tenho', 'Tenho', '#2d7ba2'], ['procuro', 'Procuro', '#cb4562']], POR_IMAGEM = 20;
/* Endereço grande demais não abre o WhatsApp. Acima disso, o texto é copiado. */
const MAX_LINK = 6000;
let dados = null, ver = 'tudo', comValor = false, vez = 0, prontas = {}, folhas = new Set();

/* Cartas iguais, na mesma situação, viram uma linha com a quantidade. Ordem: coleção e número. */
function junta(cartas, situacao) {
  const m = new Map();
  for (const c of cartas) if (c.situacao === situacao) { const k = `${c.carta_id} ${c.idioma ?? ''}`; if (m.has(k)) m.get(k).quantas++; else m.set(k, { ...c, quantas: 1 }); }
  const t = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), 'pt-BR', { numeric: true });
  return [...m.values()].sort((a, b) => t(a.colecao, b.colecao) || t(a.id_impresso, b.id_impresso) || t(a.nome, b.nome));
}
/* "folhas" guarda as folhas escolhidas, contadas a partir de 1. Vazio quer dizer todas. */
const folhaDe = c => Math.floor(c.bolso / dados.cabe) + 1, escolhidas = () => folhas.size ? dados.cartas.filter(c => folhas.has(folhaDe(c))) : dados.cartas;
const partes = () => PARTES.filter(([s]) => ver === 'tudo' || ver === s).map(([s, nome, cor]) => ({ s, nome, cor, l: junta(escolhidas(), s) })).filter(p => p.l.length);
const total = l => l.reduce((n, c) => n + c.quantas, 0);
const valor = c => comValor && precoLido(c.carta_id) != null ? reais(precoLido(c.carta_id)) : '';
/* Asterisco, sublinhado, til e crase mudam a letra no WhatsApp. */
const limpo = t => String(t ?? '').replace(/[*_~`]/g, ' ').replace(/\s+/g, ' ').trim();
function texto() {
  const linhas = [`*${limpo(dados.nome) || 'Meu fichário'}*`, 'Cartas Pokémon para troca'];
  for (const p of partes()) {
    linhas.push('', `${p.s === 'tenho' ? '🔵' : '🔴'} *${p.nome.toUpperCase()}* (${inteiro(total(p.l))})`); let col = null;
    for (const c of p.l) {
      if (c.colecao !== col) { col = c.colecao; if (col) linhas.push(`_${limpo(col)}_`); }
      linhas.push('• ' + [(c.quantas > 1 ? `${c.quantas}x ` : '') + limpo(c.nome), limpo(c.id_impresso), c.idioma && c.idioma !== 'PT' ? limpo(c.idioma) : '', valor(c)].filter(Boolean).join(' · '));
    }
  }
  if (comValor) linhas.push('', 'Preços de fora do Brasil, em reais. São só uma referência.');
  return linhas.join('\n');
}
function mostra() {
  prontas = {}; vez++; for (const t of Object.values(TIPOS)) { $(t.b).textContent = t.nome; $(t.b).disabled = false; } $('de-msg').textContent = '';
  const l = escolhidas(); if (ver !== 'tudo' && !l.some(c => c.situacao === ver)) ver = 'tudo';
  for (const b of $('de-folhas').children) b.setAttribute('aria-pressed', b.dataset.f ? folhas.has(Number(b.dataset.f)) : !folhas.size);
  for (const b of $('de-ver').children) { const n = b.dataset.v === 'tudo' ? l.length : l.filter(c => c.situacao === b.dataset.v).length; b.setAttribute('aria-pressed', b.dataset.v === ver); b.querySelector('i').textContent = inteiro(n); b.disabled = !n; }
  $('de-texto').value = texto();
}
/* Os preços chegam depois. O texto só é refeito se a pessoa não mexeu nele. */
async function precos() {
  const antes = $('de-texto').value, v = vez; $('de-msg').textContent = 'Buscando os preços…';
  try { const falhas = await lePrecos([...new Set(escolhidas().map(c => c.carta_id))], () => {}, () => v !== vez); if (v !== vez) return; $('de-msg').textContent = falhas ? 'Alguns preços não carregaram agora.' : ''; if ($('de-texto').value === antes) $('de-texto').value = texto(); }
  catch { if (v === vez) $('de-msg').textContent = 'Não consegui carregar os preços agora.'; }
}
/* Só entram folhas com cartas. O primeiro toque em um número deixa só aquela folha, e os seguintes somam ou tiram. */
function pintaFolhas() {
  const com = [...new Set(dados.cartas.map(folhaDe))].sort((a, b) => a - b), muda = () => { mostra(); if (comValor) precos(); };
  const todas = el('button', { type: 'button', textContent: 'Todas', onclick: () => { folhas.clear(); muda(); } });
  $('de-folhas').replaceChildren(todas, ...com.map(f => { const b = el('button', { type: 'button', textContent: f, ariaLabel: `Folha ${f}`, onclick: () => { if (!folhas.delete(f)) folhas.add(f); if (folhas.size === com.length) folhas.clear(); muda(); } }); b.dataset.f = f; return b; }));
  $('de-parte').hidden = com.length < 2;
}
function abre(fichario, cartas) {
  dados = { nome: fichario.nome, cartas, cabe: fichario.colunas * fichario.linhas }; ver = 'tudo'; folhas.clear(); pintaFolhas(); comValor = guarda.ler('exporta.preco') === true; $('de-preco').checked = comValor;
  mostra(); $('d-exporta').showModal(); if (comValor) precos();
}
for (const b of $('de-ver').children) b.onclick = () => { ver = b.dataset.v; mostra(); if (comValor) precos(); };
$('de-preco').onchange = () => { comValor = $('de-preco').checked; guarda.por('exporta.preco', comValor); mostra(); if (comValor) precos(); };
$('d-exporta').addEventListener('close', () => { vez++; prontas = {}; });

async function copia() {
  const t = $('de-texto');
  try { await navigator.clipboard.writeText(t.value); return true; }
  catch { t.focus(); t.select(); return document.execCommand('copy'); }
}
$('de-copiar').onclick = async () => recado(await copia() ? 'Texto copiado. Agora é só colar no grupo.' : 'Não consegui copiar. Selecione o texto e copie.');
$('de-zap').onclick = async () => {
  const u = 'https://wa.me/?text=' + encodeURIComponent($('de-texto').value);
  if (u.length <= MAX_LINK) { window.open(u, '_blank', 'noopener'); return; }
  recado(await copia() ? 'A lista é longa, então copiei o texto. Abra o WhatsApp e cole no grupo.' : 'A lista é longa. Selecione o texto, copie e cole no WhatsApp.');
};

const baixa = (blob, nome) => { const u = URL.createObjectURL(blob); el('a', { href: u, download: nome }).click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); };
const arquivo = () => (dados.nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'fichario');
$('de-planilha').onclick = () => {
  /* Texto que começa com =, +, - ou @ ganha apóstrofo, para o Excel não tratar como fórmula. */
  const c = v => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '').replace(/^(?=[=+\-@\t\r])/, "'"); return `"${s.replace(/"/g, '""')}"`; };
  const linhas = [['Situação', 'Quantidade', 'Carta', 'ID da carta', 'Coleção', 'Idioma', ...comValor ? ['Referência estrangeira (R$)'] : []],
    ...partes().flatMap(p => p.l.map(x => [p.nome, x.quantas, x.nome, x.id_impresso, x.colecao, x.idioma, ...comValor ? [precoLido(x.carta_id)] : []]))];
  baixa(new Blob(['\ufeff' + linhas.map(l => l.map(c).join(';')).join('\r\n') + '\r\n'], { type: 'text/csv' }), `${arquivo()}.csv`);
};

/* ---------- Imagens ---------- */
/* O ?troca evita reaproveitar a cópia que o navegador guardou sem licença para desenhar. */
const carrega = u => new Promise(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; const t = setTimeout(() => ok(null), 12000); i.onload = () => { clearTimeout(t); ok(i); }; i.onerror = () => { clearTimeout(t); ok(null); }; i.src = u + (u.includes('?') ? '&' : '?') + 'troca'; });
async function figura(c) {
  for (const f of [...doTcgdex(c.carta_id, c.idioma, 'high'), () => noTamanho(noScrydex(c.carta_id), 'high')]) { try { const u = await f(); const i = u && await carrega(u); if (i) return i; } catch { /* tenta a próxima fonte */ } }
  return null;
}
const corta = (g, t, max) => { t = String(t ?? ''); if (g.measureText(t).width <= max) return t; while (t && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const forma = (g, ...p) => { g.beginPath(); p.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const letra = (n, peso = 700) => `${peso} ${n}px Oxanium, Figtree, sans-serif`;
/* A do PDF tem cinco colunas, para caber em uma folha A4, e mais pontos, para imprimir bem. */
async function pagina(p, l, n, de, emPdf) {
  const COLUNAS = emPdf ? 5 : 4, E = emPdf ? 1.6 : 1, L = 1080, M = 36, V = 16, lc = (L - 2 * M - V * (COLUNAS - 1)) / COLUNAS, ac = lc * 1.396, topo = 168, alto = ac + (comValor ? 92 : 66), A = Math.ceil(topo + Math.ceil(l.length / COLUNAS) * (alto + V) + 56);
  const t = el('canvas', { width: L * E, height: Math.round(A * E) }), g = t.getContext('2d'), figuras = await Promise.all(l.map(figura));
  g.scale(E, E); g.fillStyle = '#f9fcfe'; g.fillRect(0, 0, L, A);
  for (const [cor, ...q] of [['#fce7ec', [0, 0], [430, 0], [0, 520]], ['#dff2fa', [L, 0], [L, 620], [560, 0]], ['#fdf0f3', [0, A], [0, A - 480], [520, A]], ['#e8f6fc', [L, A], [L - 520, A], [L, A - 420]]]) { g.fillStyle = cor; forma(g, ...q); }
  g.textBaseline = 'middle'; g.fillStyle = '#1e293b'; g.font = letra(44, 800); g.fillText(corta(g, dados.nome, L - 2 * M), M, 58);
  const rotulo = `${p.nome} (${inteiro(total(p.l))})`; g.font = letra(30); const lr = g.measureText(rotulo).width + 56; g.fillStyle = p.cor; forma(g, [M, 94], [M + lr, 94], [M + lr - 18, 144], [M, 144]); g.fillStyle = '#fff'; g.fillText(rotulo, M + 18, 121);
  if (de > 1) { g.fillStyle = '#475569'; g.font = letra(24, 600); g.textAlign = 'right'; g.fillText(`${n} de ${de}`, L - M, 121); g.textAlign = 'left'; }
  l.forEach((c, k) => {
    const x = M + (k % COLUNAS) * (lc + V), y = topo + Math.floor(k / COLUNAS) * (alto + V);
    g.save(); g.beginPath(); g.roundRect(x, y, lc, ac, 12); g.clip();
    if (figuras[k]) g.drawImage(figuras[k], x, y, lc, ac);
    else { g.fillStyle = '#d3edf8'; g.fillRect(x, y, lc, ac); g.fillStyle = '#0f4a68'; g.font = letra(22); g.textAlign = 'center'; g.fillText(corta(g, c.nome, lc - 20), x + lc / 2, y + ac / 2 - 16); g.font = letra(18, 600); g.fillText('Sem imagem', x + lc / 2, y + ac / 2 + 16); }
    g.restore(); g.textAlign = 'left';
    if (c.quantas > 1) { g.fillStyle = p.cor; forma(g, [x + lc - 76, y], [x + lc, y], [x + lc, y + 44], [x + lc - 60, y + 44]); g.fillStyle = '#fff'; g.font = letra(26); g.textAlign = 'center'; g.fillText(`${c.quantas}×`, x + lc - 33, y + 23); g.textAlign = 'left'; }
    g.fillStyle = '#1e293b'; g.font = letra(23); g.fillText(corta(g, c.nome, lc), x, y + ac + 22);
    g.fillStyle = '#475569'; g.font = letra(19, 600); g.fillText(corta(g, [c.id_impresso || c.colecao, c.idioma && c.idioma !== 'PT' ? c.idioma : ''].filter(Boolean).join(' · '), lc), x, y + ac + 48);
    if (valor(c)) { g.fillStyle = '#7d5a00'; g.font = letra(21); g.fillText(valor(c), x, y + ac + 75); }
  });
  g.fillStyle = '#475569'; g.font = letra(20, 600); g.fillText('Dieiqui TCG', M, A - 30);
  if (comValor) { g.textAlign = 'right'; g.fillText('Preços de fora do Brasil, em reais. Só referência.', L - M, A - 30); }
  return new Promise((ok, erro) => t.toBlob(b => b ? ok({ arquivo: new File([b], `${arquivo()}-${p.s}${de > 1 ? '-' + n : ''}.jpg`, { type: 'image/jpeg' }), largura: t.width, altura: t.height }) : erro(new Error('imagem')), 'image/jpeg', .88));
}
/* PDF montado aqui mesmo, sem programa de fora: cada página A4 leva uma imagem JPEG. */
async function pdf(imagens) {
  const partesPdf = [], onde = [], t = new TextEncoder(); let n = 0;
  const poe = x => { const b = typeof x === 'string' ? t.encode(x) : x; partesPdf.push(b); n += b.length; }, objeto = (k, ...x) => { onde[k] = n; poe(`${k} 0 obj\n`); x.forEach(poe); poe('\nendobj\n'); };
  poe('%PDF-1.4\n'); poe(new Uint8Array([37, 226, 227, 207, 211, 10]));
  objeto(1, '<</Type/Catalog/Pages 2 0 R>>'); objeto(2, `<</Type/Pages/Count ${imagens.length}/Kids[${imagens.map((_, k) => `${3 + k * 3} 0 R`).join(' ')}]>>`);
  for (const [k, { arquivo: f, largura, altura }] of imagens.entries()) {
    const a = 3 + k * 3, e = Math.min(595 / largura, 842 / altura), w = (largura * e).toFixed(2), h = (altura * e).toFixed(2), desenho = `q ${w} 0 0 ${h} ${((595 - w) / 2).toFixed(2)} ${(842 - h).toFixed(2)} cm /I Do Q`, dadosImg = new Uint8Array(await f.arrayBuffer());
    objeto(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>`);
    objeto(a + 1, `<</Type/XObject/Subtype/Image/Width ${largura}/Height ${altura}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${dadosImg.length}>>\nstream\n`, dadosImg, '\nendstream');
    objeto(a + 2, `<</Length ${desenho.length}>>\nstream\n${desenho}\nendstream`);
  }
  const x = n; poe(`xref\n0 ${onde.length}\n0000000000 65535 f \n${onde.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${onde.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return new File(partesPdf, `${arquivo()}.pdf`, { type: 'application/pdf' });
}
/* No celular abre a janela de compartilhar do aparelho, com o WhatsApp entre as opções. No computador, baixa os arquivos. */
const TIPOS = { jpg: { b: 'de-imagens', nome: 'Imagens JPG', um: 'imagem', muitos: 'imagens', a: true }, pdf: { b: 'de-pdf', nome: 'PDF', um: 'PDF', muitos: 'PDFs' } }, noDedo = matchMedia('(pointer:coarse)');
async function entrega(tipo) {
  const l = prontas[tipo], t = TIPOS[tipo], fim = t.a ? (l.length > 1 ? 'as' : 'a') : 'o', quantos = plural(l.length, t.um, t.muitos);
  if (noDedo.matches && navigator.canShare?.({ files: l })) {
    try { await navigator.share({ files: l }); return; }
    catch (e) {
      if (e.name === 'AbortError') return;
      if (e.name === 'NotAllowedError') { $(t.b).textContent = `Enviar ${l.length > 1 ? t.muitos : t.um}`; $('de-msg').textContent = `Pronto: ${quantos}. Toque em ${$(t.b).textContent}.`; return; }
    }
  }
  for (const f of l) { baixa(f, f.name); await new Promise(r => setTimeout(r, 250)); }
  $('de-msg').textContent = `${quantos} baixad${fim}. Agora é só enviar para o grupo.`;
}
async function cria(tipo) {
  if (prontas[tipo]) return entrega(tipo);
  const v = vez, emPdf = tipo === 'pdf', f = [], folhas = partes().flatMap(p => Array.from({ length: Math.ceil(p.l.length / POR_IMAGEM) }, (_, k) => [p, p.l.slice(k * POR_IMAGEM, (k + 1) * POR_IMAGEM), k + 1, Math.ceil(p.l.length / POR_IMAGEM), emPdf]));
  const trava = s => { for (const t of Object.values(TIPOS)) $(t.b).disabled = s; }; trava(true);
  try {
    if (comValor) await lePrecos([...new Set(escolhidas().map(c => c.carta_id))], () => {}, () => v !== vez).catch(() => {});
    await Promise.all([document.fonts.load(letra(20)), document.fonts.load(letra(20, 800))]).catch(() => {});
    for (const q of folhas) { if (v !== vez) return; $('de-msg').textContent = `Criando ${emPdf ? 'página' : 'imagem'} ${f.length + 1} de ${folhas.length}…`; f.push(await pagina(...q)); }
    const l = emPdf ? [await pdf(f)] : f.map(x => x.arquivo); if (v !== vez) return;
    prontas[tipo] = l; $('de-msg').textContent = ''; trava(false); await entrega(tipo);
  } catch { if (v === vez) $('de-msg').textContent = `Não consegui criar ${emPdf ? 'o PDF' : 'as imagens'} agora. Tente de novo.`; }
  finally { if (v === vez) trava(false); }
}
for (const tipo of Object.keys(TIPOS)) $(TIPOS[tipo].b).onclick = () => cria(tipo);
return { abre };
})();
