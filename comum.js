/* Peças usadas pela gestão (app.js) e pela área pública (pasta publico/): utilidades, conexão, catálogo TCGdex e imagens.
   Não tem nada do estoque. Cuidado ao mudar: vale para os dois lados. */
window.Comum = (() => {
'use strict';

/* ---------- Utilidades ---------- */
const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos.filter(f => f != null)); return e; };
const semAcento = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const reais = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const inteiro = v => Number(v).toLocaleString('pt-BR');
const texto = v => String(v ?? '').trim() || null;
const guarda = {
  ler(k) { try { return JSON.parse(localStorage.getItem('estoque.' + k)); } catch { return null; } },
  por(k, v) { try { localStorage.setItem('estoque.' + k, JSON.stringify(v)); } catch { /* sem espaço: segue sem guardar */ } },
};
/* Aceita 1.234,56, 1234,56 e 1234.56. Vazio vira null. */
function dinheiro(v) {
  let s = String(v ?? '').replace(/R\$|\s/g, '');
  if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error('Digite o valor assim: 12,50');
  return Math.round(s * 100) / 100;
}
const mostraValor = v => v == null ? '' : Number(v).toFixed(2).replace('.', ',');
const opcoes = (sel, lista) => sel.replaceChildren(...lista.map(([v, t]) => el('option', { value: v, textContent: t ?? v })));
const plural = (n, um, varios) => `${inteiro(n)} ${n === 1 ? um : varios}`;
/* Resposta do Supabase: devolve os dados ou o erro. */
const tira = r => { if (r.error) throw r.error; return r.data; };

function explica(e) {
  const m = e?.message || String(e);
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(m)) return 'O e-mail deste usuário não foi confirmado. No Supabase, crie o usuário com Auto Confirm User marcado.';
  if (/invalid api key|no api key/i.test(m)) return 'O Supabase recusou a chave pública. Confira se você copiou a chave deste projeto.';
  if (/jwt|refresh token/i.test(m)) return 'Seu login venceu. Saia e entre de novo.';
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(m)) return 'Sem conexão com o Supabase. Confira a internet. Se ela estiver normal, o projeto grátis pode estar pausado: abra o painel do Supabase e reative.';
  return m;
}
/* Envia um formulário uma vez só e mostra o erro nele mesmo. */
function aoEnviar(form, fazer, diz = explica) {
  form.addEventListener('submit', async ev => {
    ev.preventDefault();
    const b = form.querySelector('button:not([type=button])'), aviso = form.querySelector('.aviso');
    if (b.disabled) return;
    b.disabled = true; aviso.textContent = '';
    try { await fazer(form.elements); } catch (e) { aviso.textContent = diz(e); } finally { b.disabled = false; }
  });
}

/* ---------- Conexão ---------- */
function conexao() {
  const c = window.ESTOQUE_CONFIG || {};
  return c.url && c.chave ? c : guarda.ler('conexao');
}
function validaConexao(url, chave) {
  const m = /^(https:\/\/[a-z0-9-]+\.supabase\.co)(\/|$)/i.exec(url.trim());
  if (!m) throw new Error('O endereço precisa ser como https://abcdefgh.supabase.co');
  chave = chave.trim();
  let secreta = chave.startsWith('sb_secret_');
  if (chave.startsWith('eyJ')) { try { secreta = JSON.parse(atob(chave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role !== 'anon'; } catch { secreta = true; } }
  else if (!chave.startsWith('sb_publishable_') && !secreta) throw new Error('A chave pública começa com sb_publishable_');
  if (secreta) throw new Error('Esta não é a chave pública. Não use a chave secreta aqui: ela passa por cima das regras de acesso. Copie a que começa com sb_publishable_');
  return { url: m[1].toLowerCase(), chave };
}

/* ---------- Avisos rápidos ---------- */
/* O aviso abre por cima de tudo, como popover, porque as janelas têm os cantos recortados e cortariam o que está dentro delas. */
let tempoRecado;
function poeRecado(onde) {
  const r = $('recado'); onde.append(r); if (!r.showPopover) return;
  r.popover = 'manual'; if (r.matches(':popover-open')) r.hidePopover(); if (r.textContent) r.showPopover();
}
function recado(t) {
  $('recado').textContent = t; poeRecado(document.querySelector('dialog[open]') ?? document.body);
  clearTimeout(tempoRecado); tempoRecado = setTimeout(() => { $('recado').textContent = ''; poeRecado($('recado').parentNode); }, 5000);
}
/* Quando a janela fecha, o aviso continua na página. */
const soltaRecado = () => poeRecado(document.body);

/* ---------- Catálogo TCGdex (nomes, artistas e imagens) ---------- */
const API = 'https://api.tcgdex.net/v2/';
const idas = new Map();
function tcgdex(caminho, deNovo) {
  if (deNovo) idas.delete(caminho);
  if (!idas.has(caminho)) {
    const p = fetch(API + caminho).then(r => { if (r.status === 404) return null; if (!r.ok) throw new Error('O catálogo TCGdex não respondeu. Tente de novo.'); return r.json(); });
    p.catch(() => idas.delete(caminho));
    idas.set(caminho, p);
  }
  return idas.get(caminho);
}
const colecaoDaCarta = id => id.slice(0, id.lastIndexOf('-'));
/* Endereços das imagens de uma coleção, guardados por 7 dias no aparelho. */
const mapas = new Map();
function imagens(lingua, colecao) {
  const k = `${lingua}/${colecao}`;
  if (!mapas.has(k)) {
    const p = (async () => {
      const g = guarda.ler('img.' + k);
      if (g && Date.now() - g.em < 6048e5) return g;
      const s = await tcgdex(`${lingua}/sets/${encodeURIComponent(colecao)}`);
      const m = { em: Date.now(), logo: s?.logo ?? null, cartas: Object.fromEntries((s?.cards ?? []).filter(c => c.image).map(c => [c.id, c.image])) };
      if (s) guarda.por('img.' + k, m);
      return m;
    })();
    p.catch(() => mapas.delete(k));
    mapas.set(k, p);
  }
  return mapas.get(k);
}
const FOTO = /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
/* Segundo catálogo, o Scrydex, usado sempre que o TCGdex está sem a imagem. Ele permite usar o endereço das imagens direto.
   O endereço sai do código da carta: quase todas as coleções seguem uma regra, e as exceções estão nestas listas. */
const SCRYDEX = { 'swsh10.5': 'pgo', 'sv10.5b': 'zsv10pt5', 'sv10.5w': 'rsv10pt5', '30th': 'me55', '30th-c': 'me55c', cel25cc: 'cel25c', fut2020: 'fut20', hgssp: 'hsp', bog: 'bp', lc: 'base6',
  PMCG1: 'base1_ja', PMCG2: 'base2_ja', PMCG3: 'base3_ja', PMCG4: null, PMCG5: 'gym1_ja', PMCG6: 'gym2_ja', web1: 'web1_ja',
  'tk-ex-latia': 'tk1a', 'tk-ex-latio': 'tk1b', 'tk-ex-p': 'tk2a', 'tk-ex-m': 'tk2b', 'tk-dp-m': 'tk3a', 'tk-dp-l': 'tk3b', 'tk-hs-r': 'tk4a', 'tk-hs-g': 'tk4b', 'tk-bw-z': 'tk5a', 'tk-bw-e': 'tk5b',
  'tk-xy-sy': 'tk6a', 'tk-xy-n': 'tk6b', 'tk-xy-w': 'tk7a', 'tk-xy-b': 'tk7b', 'tk-xy-latio': 'tk8a', 'tk-xy-latia': 'tk8b', 'tk-xy-su': 'tk9a', 'tk-xy-p': 'tk9b', 'tk-sm-l': 'tk10a', 'tk-sm-r': 'tk10b' };
/* Estas coleções comemorativas usam lá o número original de cada carta. */
const NUMEROS = { '30th-c': '4 5 11 11g 18 19 25 33 41 43 47 50 57 58 69 85 89 94 99 100 101 106p 106m 106 108 114 123 138 149 203'.split(' '),
  cel25cc: '2_A 4_A 15_A1 73_A 8_A 15_A2 15_A3 24_A 20_A 66_A 9_A 86_A 88_A 93_A 17_A 15_A4 109_A 145_A 107_A 113_A 114_A 54_A 97_A 76_A 60_A'.split(' ') };
function colecaoNoScrydex(c) {
  if (Object.hasOwn(SCRYDEX, c)) return SCRYDEX[c];
  if (/^(P-A|[AB]\d)/.test(c)) return null; /* jogo de celular */
  if (/^20\d\d/.test(c)) return 'mcd' + c.slice(2, 4); /* McDonald's */
  if (/^[A-Z]/.test(c)) return c.toLowerCase().replace('-', '').replace('+', 'p') + '_ja'; /* japonesas */
  if (/^(sm|swsh(?!12))/.test(c)) return c.replace('.', '');
  return c.replace(/^(sv|me)0(?=\d)/, '$1').replace('.', 'pt');
}
function noScrydex(id) {
  const c = colecaoDaCarta(id), n = id.slice(c.length + 1), colecao = colecaoNoScrydex(c), numero = Object.hasOwn(NUMEROS, c) ? NUMEROS[c][n.replace(/\D/g, '') - 1] : n.replace(/^0+(?=\d)/, '');
  return colecao && numero && /^[\w.-]+$/.test(colecao + numero) ? `https://images.scrydex.com/pokemon/${colecao}-${numero}` : null;
}
const doScrydex = u => u.startsWith('https://images.scrydex.com/');
/* O "?c=1" evita reaproveitar uma cópia antiga, que o navegador não deixa conferir. */
const noTamanho = (u, tamanho) => u && `${u}/${doScrydex(u) ? (tamanho === 'high' ? 'large' : 'small') + '?c=1' : tamanho + '.webp'}`;
/* Quando não tem a carta, o Scrydex responde com o verso de uma carta. Aqui comparamos com esse verso, para não mostrar como se fosse a imagem certa. */
const versos = new Map();
function amostra(img) {
  const c = el('canvas', { width: 4, height: 4 }), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, 4, 4); return x.getImageData(0, 0, 4, 4).data;
}
function verso(u) {
  const v = `https://images.scrydex.com/pokemon/naoexiste${/_ja-/.test(u) ? '_ja' : ''}-1/${u.split('/').at(-1)}`;
  if (!versos.has(v)) {
    const p = new Promise((ok, erro) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => { try { ok(amostra(i)); } catch (e) { erro(e); } }; i.onerror = erro; i.src = v; });
    p.catch(() => versos.delete(v)); versos.set(v, p);
  }
  return versos.get(v);
}
async function ehVerso(img, u) {
  try { const [a, b] = [amostra(img), await verso(u)]; return a.every((x, k) => Math.abs(x - b[k]) <= 4); } catch { return false; }
}
const imagemOk = u => typeof u === 'string' && (/^https:\/\/(assets\.tcgdex\.net|images\.scrydex\.com)\//.test(u) || FOTO.test(u));
/* Quadro da imagem: mostra o nome até a imagem carregar, e continua com ele se não houver imagem. "pronto" diz se achou.
   Logo de coleção mantém o nome embaixo: vale para o quadro todo (logo) ou só para uma das fontes (f.logo).
   f.ja carrega na hora, mesmo fora da tela, para quem precisa saber se a imagem existe. */
function quadro(legenda, fontes, logo) {
  const q = el('div', { className: 'img' + (logo ? ' logo' : '') }, el('span', { textContent: legenda }));
  q.pronto = (async () => {
    for (const f of fontes) {
      let u; try { u = await f(); } catch { continue; }
      if (!imagemOk(u)) continue;
      const soLogo = !!(logo || f.logo), img = el('img', { alt: '', loading: f.ja ? 'eager' : 'lazy', decoding: 'async' }); q.classList.toggle('logo', soLogo);
      if (doScrydex(u)) img.crossOrigin = 'anonymous';
      const deu = await new Promise(ok => { img.onload = () => ok(true); img.onerror = () => ok(false); img.src = u; q.append(img); });
      if (deu && !(doScrydex(u) && await ehVerso(img, u))) { img.classList.add('ok'); if (!soLogo) q.querySelector('span').textContent = ''; return true; }
      img.remove();
    }
    q.classList.add('vazio'); return false;
  })();
  return q;
}
/* Imagem de uma carta achada na busca: primeiro o TCGdex, depois o Scrydex. */
const doCatalogo = (c, tamanho) => [() => noTamanho(c.image, tamanho), () => noTamanho(noScrydex(c.id), tamanho)];
/* Endereços possíveis no TCGdex, primeiro no idioma da carta. */
function doTcgdex(id, idioma, tamanho) {
  const c = colecaoDaCarta(id), linguas = idioma === 'PT' ? ['pt', 'en'] : idioma === 'ES' ? ['es', 'en', 'pt'] : idioma === 'JP' ? ['ja', 'en', 'pt'] : ['en', 'pt'];
  return linguas.map(l => async () => noTamanho((await imagens(l, c)).cartas[id], tamanho));
}

/* ---------- Busca de cartas ---------- */
let todasColecoes = null;
async function listaColecoes() {
  if (todasColecoes) return todasColecoes;
  const [pt, en] = await Promise.all([tcgdex('pt/sets'), tcgdex('en/sets')]);
  const m = new Map((en ?? []).map(s => [s.id, { ...s, lingua: 'en' }])); for (const s of pt ?? []) m.set(s.id, { ...s, lingua: 'pt' });
  return todasColecoes = [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'pt'));
}
const opcaoColecao = s => [s.id, `${s.name} (${s.cardCount?.official ?? '?'})`];
const semZeros = n => String(n).toUpperCase().replace(/^([A-Z]*)0+(?=\d)/, '$1');
/* Nomes dos artistas do catálogo. Alguns registros vêm com dois nomes colados, separados por aspas: esses ficam de fora. */
let todosArtistas = null;
async function listaArtistas() {
  return todosArtistas ??= ((await tcgdex('en/illustrators')) ?? []).filter(a => typeof a === 'string' && !/[^\s]".|"$/.test(a.replace(/^"[^"]+" /, ''))).sort((a, b) => a.localeCompare(b, 'pt'));
}
/* Cartas de um artista, em português e, quando a carta só existe em inglês, em inglês. O número, o nome e a coleção reduzem a lista. */
async function doArtista(artista, s, col, n) {
  const q = `cards?illustrator=${encodeURIComponent(artista)}`, [colecoes, pt, en] = await Promise.all([listaColecoes(), tcgdex('pt/' + q), tcgdex('en/' + q)]);
  const por = new Map(colecoes.map(c => [c.id, c])), tem = new Set((pt ?? []).map(c => c.id));
  return [...(pt ?? []).map(c => ({ ...c, lingua: 'pt' })), ...(en ?? []).filter(c => !tem.has(c.id)).map(c => ({ ...c, lingua: 'en' }))].filter(c => {
    const x = por.get(colecaoDaCarta(c.id)); if (!x || col && x.id !== col) return false; c.colecao = x.name;
    return n ? semZeros(c.localId) === semZeros(n[1]) && (!n[2] || col || x.cardCount?.official === Number(n[2])) : semAcento(c.name).includes(semAcento(s));
  });
}
/* Todas as cartas de uma coleção. Em português, o catálogo lista várias coleções sem nenhuma carta ou com cartas faltando: as que faltam vêm do inglês. */
async function cartasDaColecao(c) {
  const le = l => tcgdex(`${l}/sets/${encodeURIComponent(c.id)}`), x = await le(c.lingua), l = (x?.cards ?? []).map(k => ({ ...k, colecao: x.name, lingua: c.lingua }));
  if (c.lingua === 'en') return l;
  const tem = new Set(l.map(k => k.id)), en = ((await le('en').catch(e => { if (l.length) return null; throw e; }))?.cards ?? []).filter(k => !tem.has(k.id)).map(k => ({ ...k, colecao: c.name, lingua: 'en' }));
  return en.length ? [...l, ...en].sort((a, b) => a.localId.localeCompare(b.localId, 'pt', { numeric: true })) : l;
}
/* Procura por número (63/165, ou 63 com a coleção escolhida), por nome ou por artista. Só com a coleção, devolve todas as cartas dela. "falta" diz o que ainda precisa ser digitado. */
async function achaCartas(s, col, artista = '') {
  const NUMERO = /^([a-z]{0,4}\d{1,3}[a-z]?)(?:\s*\/\s*[a-z]{0,3}(\d{1,3}))?$/i;
  if (artista) return artista.length < 3 ? { falta: 'Continue digitando o nome do artista.' } : { cartas: await doArtista(artista, s, col, NUMERO.exec(s)) };
  if (!s && !col) return { falta: 'Escolha a coleção, ou digite número e total, como 63/165.' };
  const n = NUMERO.exec(s);
  if (!n && !col && s.length < 3) return { falta: 'Continue digitando.' };
  if (n && !n[2] && !col) return { falta: 'Escolha a coleção, ou digite também o total, como 63/165.' };
  const colecoes = await listaColecoes();
  if (n || col) {
    const alvo = col ? colecoes.filter(c => c.id === col) : colecoes.filter(c => c.cardCount?.official === Number(n[2]));
    return { cartas: (await Promise.all(alvo.map(cartasDaColecao))).flat().filter(c => n ? semZeros(c.localId) === semZeros(n[1]) : semAcento(c.name).includes(semAcento(s))) };
  }
  const l = await tcgdex(`pt/cards?name=${encodeURIComponent(s)}`), por = new Map(colecoes.map(c => [c.id, c]));
  return { cartas: (l ?? []).filter(c => por.has(colecaoDaCarta(c.id))).map(c => ({ ...c, colecao: por.get(colecaoDaCarta(c.id)).name, lingua: 'pt' })) };
}
/* ---------- Preço de fora e cotação, em reais ---------- */
const DIA = 864e5;
async function buscaCotacoes() {
  const g = guarda.ler('cotacoes');
  if (g && Date.now() - g.lido < DIA / 4) return g;
  const json = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error('cotação'); return r.json(); };
  let c;
  try {
    const [e, d] = (await Promise.all([21619, 1].map(s => json(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s}/dados/ultimos/1?formato=json`)))).map(x => x.at(-1));
    const iso = t => t.split('/').reverse().join('-');
    c = { fonte: 'Banco Central', EUR: { v: Number(e.valor), em: iso(e.data) }, USD: { v: Number(d.valor), em: iso(d.data) } };
  } catch {
    try {
      const f = await json('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=BRL,USD');
      c = { fonte: 'Frankfurter', EUR: { v: f.rates.BRL, em: f.date }, USD: { v: f.rates.BRL / f.rates.USD, em: f.date } };
    } catch { if (g) return g; throw new Error('Não consegui a cotação do euro e do dólar. Tente mais tarde.'); }
  }
  if (!(c.EUR.v > 0 && c.USD.v > 0)) throw new Error('A cotação veio inválida. Tente mais tarde.');
  c.lido = Date.now(); guarda.por('cotacoes', c); return c;
}
/* A rotina diária repete esta regra em supabase/4-precos-diarios.sql. Se mudar aqui, mude lá. */
function precoDeFora(carta, acabamento) {
  const cm = carta?.pricing?.cardmarket ?? {}, tp = carta?.pricing?.tcgplayer ?? {}, v = carta?.variants ?? {};
  /* Quando a carta existe também na versão normal, o preço da brilhante vem nos campos "-holo". */
  const brilho = v.normal && (acabamento === 'Reverse' || acabamento === 'Holo') || acabamento === 'Reverse' && v.holo;
  const eur = brilho ? cm['avg30-holo'] || cm['trend-holo'] : cm.avg30 || cm.trend;
  if (eur > 0) return { moeda: 'EUR', valor: eur };
  const t = acabamento === 'Reverse' ? tp['reverse-holofoil'] : acabamento === 'Holo' ? tp.holofoil : tp.normal ?? (v.normal ? null : tp.holofoil), usd = t?.marketPrice || t?.midPrice;
  return usd > 0 ? { moeda: 'USD', valor: usd } : null;
}
const emReais = (p, c) => Math.round(p.valor * c[p.moeda].v * 100) / 100;

/* ---------- Ordenar cartas achadas ---------- */
/* Os tipos na ordem usada nas coleções. Treinador e Energia vêm no fim. */
const TIPOS = { Grass: 'Planta', Fire: 'Fogo', Water: 'Água', Lightning: 'Elétrico', Psychic: 'Psíquico', Fighting: 'Lutador', Darkness: 'Sombrio', Metal: 'Metal', Fairy: 'Fada', Dragon: 'Dragão', Colorless: 'Incolor', Trainer: 'Treinador', Energy: 'Energia' };
const tipos = new Map(), precos = new Map();
/* A busca do catálogo não traz o tipo. Ele é pedido à parte: por coleção, se forem poucas, ou o catálogo inteiro de uma vez (cerca de 1,4 MB). */
async function leTipos(ids) {
  const colecoes = [...new Set(ids.filter(id => !tipos.has(id)).map(colecaoDaCarta))]; if (!colecoes.length) return;
  const query = colecoes.length <= 6 && colecoes.every(c => /^[\w.-]+$/.test(c)) ? `{${colecoes.map((c, k) => `c${k}:cards(filters:{id:"${c}-"}){id types category}`).join(' ')}}` : '{todas:cards{id types category}}';
  const r = await fetch(API + 'graphql', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  if (!r.ok) throw new Error('O catálogo TCGdex não respondeu. Tente de novo.');
  const { data } = await r.json(); if (!data) throw new Error('O catálogo TCGdex não informou os tipos. Tente de novo.');
  for (const c of Object.values(data).flat()) if (c) tipos.set(c.id, c.types?.[0] ?? c.category);
  for (const id of ids) if (!tipos.has(id)) tipos.set(id, null);
}
/* O preço só vem na ficha de cada carta, uma por uma. Por isso há um limite de cartas por vez. */
const MAX_PRECOS = 800;
async function lePrecos(ids, aoAndar = () => {}, parar = () => false) {
  const fila = [...new Set(ids)].filter(id => !precos.has(id)), total = fila.length; if (!total) return 0;
  const c = await buscaCotacoes(); let feitas = 0, falhas = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let id; !parar() && (id = fila.shift());) {
      try { const p = precoDeFora(await tcgdex(`en/cards/${encodeURIComponent(id)}`)); precos.set(id, p ? emReais(p, c) : null); } catch { falhas++; }
      aoAndar(++feitas, total);
    }
  }));
  if (total && falhas === total) throw new Error('O catálogo TCGdex não informou os preços. Tente de novo.');
  return falhas;
}
/* Preço já lido, em reais. Sem preço no catálogo é null, e ainda não lido é undefined. */
const precoLido = id => precos.get(id);
const porNome = (a, b) => a.name.localeCompare(b.name, 'pt') || a.colecao.localeCompare(b.colecao, 'pt') || a.localId.localeCompare(b.localId, 'pt', { numeric: true });
/* Devolve as cartas em ordem, com "extra" (o tipo ou o preço, para mostrar), e "nota", quando há algo a avisar. */
async function ordenaCartas(l, ordem, aoAndar = () => {}, parar = () => false) {
  const ids = l.map(c => c.id);
  if (ordem === 'nome') return { cartas: [...l].sort(porNome) };
  if (ordem === 'tipo') {
    await leTipos(ids); const nomes = Object.keys(TIPOS), lugar = c => { const k = nomes.indexOf(tipos.get(c.id)); return k < 0 ? nomes.length : k; };
    return { cartas: l.map(c => ({ ...c, extra: TIPOS[tipos.get(c.id)] ?? 'Sem tipo' })).sort((a, b) => lugar(a) - lugar(b) || porNome(a, b)) };
  }
  if (ordem === 'caras' || ordem === 'baratas') {
    if (l.length > MAX_PRECOS) return { cartas: l, nota: `Para ordenar por preço, reduza a busca a até ${MAX_PRECOS} cartas: escolha a coleção ou digite o nome.` };
    const falhas = await lePrecos(ids, aoAndar, parar), s = ordem === 'caras' ? -1 : 1, v = c => precos.get(c.id);
    return { cartas: l.map(c => ({ ...c, extra: v(c) == null ? 'Sem preço' : reais(v(c)) })).sort((a, b) => (v(a) == null) - (v(b) == null) || (v(a) == null ? 0 : s * (v(a) - v(b))) || porNome(a, b)),
      nota: 'Preço de fora do Brasil, convertido em reais.' + (falhas ? ` ${plural(falhas, 'carta ficou', 'cartas ficaram')} sem resposta do catálogo.` : '') };
  }
  return { cartas: l };
}
/* O código impresso na carta, como MEW 063/165. */
function idImpresso(numero, colecao) {
  const of = colecao?.cardCount?.official;
  return [colecao?.abbreviation?.official, numero + (of && /^\d+$/.test(numero) ? '/' + String(of).padStart(3, '0') : '')].filter(Boolean).join(' ');
}
/* Números para ir direto a uma página. Até 12 aparecem todos. Acima disso, os que não cabem ficam em uma listinha, no lugar das reticências. */
function numeros(caixa, total, atuais, ir, nome = 'Página') {
  const tinhaFoco = caixa.contains(document.activeElement), a = atuais[0], z = atuais.at(-1), perto = p => total <= 12 || p === 1 || p === total || p >= a - 2 && p <= z + 2, f = []; let fora = [];
  const lista = () => {
    if (fora.length === 1) f.push(botao(fora[0]));
    else if (fora.length) { const s = el('select', { ariaLabel: `Outras páginas, de ${fora[0]} a ${fora.at(-1)}` }, el('option', { value: '', textContent: '…' }), ...fora.map(p => el('option', { value: p, textContent: p }))); s.onchange = () => ir(Number(s.value)); f.push(s); }
    fora = [];
  };
  const botao = p => { const b = el('button', { type: 'button', textContent: p, ariaLabel: `${nome} ${p}`, onclick: () => ir(p) }); if (atuais.includes(p)) b.setAttribute('aria-current', 'page'); return b; };
  for (let p = 1; p <= total; p++) if (perto(p)) { lista(); f.push(botao(p)); } else fora.push(p);
  caixa.replaceChildren(...f); caixa.hidden = total < 2;
  if (tinhaFoco) caixa.querySelector('[aria-current]')?.focus({ preventScroll: true });
}
const explicaCatalogo = e => /fetch|network|load failed/i.test(e.message) ? 'Não consegui abrir o catálogo TCGdex. Confira a internet e tente de novo.' : e.message;

return { $, el, numeros, semAcento, reais, inteiro, texto, guarda, dinheiro, mostraValor, opcoes, plural, tira, explica, aoEnviar, recado, soltaRecado, conexao, validaConexao, API, tcgdex, colecaoDaCarta, imagens, colecaoNoScrydex, noScrydex, noTamanho, quadro, doCatalogo, doTcgdex, listaColecoes, listaArtistas, opcaoColecao, achaCartas, idImpresso, explicaCatalogo, DIA, buscaCotacoes, precoDeFora, emReais, ordenaCartas, lePrecos, precoLido };
})();
