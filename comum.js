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
/* Quadro da imagem: mostra o nome até a imagem carregar, e continua com ele se não houver imagem. "pronto" diz se achou. */
function quadro(legenda, fontes, logo) {
  const q = el('div', { className: 'img' + (logo ? ' logo' : '') }, el('span', { textContent: legenda }));
  q.pronto = (async () => {
    for (const f of fontes) {
      let u; try { u = await f(); } catch { continue; }
      if (!imagemOk(u)) continue;
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async' });
      if (doScrydex(u)) img.crossOrigin = 'anonymous';
      const deu = await new Promise(ok => { img.onload = () => ok(true); img.onerror = () => ok(false); img.src = u; q.append(img); });
      if (deu && !(doScrydex(u) && await ehVerso(img, u))) { img.classList.add('ok'); if (!logo) q.querySelector('span').textContent = ''; return true; }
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
/* Procura por número (63/165, ou 63 com a coleção escolhida), por nome ou por artista. "falta" diz o que ainda precisa ser digitado. */
async function achaCartas(s, col, artista = '') {
  const NUMERO = /^([a-z]{0,4}\d{1,3}[a-z]?)(?:\s*\/\s*[a-z]{0,3}(\d{1,3}))?$/i;
  if (artista) return artista.length < 3 ? { falta: 'Continue digitando o nome do artista.' } : { cartas: await doArtista(artista, s, col, NUMERO.exec(s)) };
  if (!s) return { falta: col ? 'Digite o número ou o nome.' : 'Escolha a coleção e digite o número, ou digite número e total, como 63/165.' };
  const n = NUMERO.exec(s);
  if (!n && s.length < 3) return { falta: 'Continue digitando.' };
  if (n && !n[2] && !col) return { falta: 'Escolha a coleção, ou digite também o total, como 63/165.' };
  const colecoes = await listaColecoes();
  if (n || col) {
    const alvo = col ? colecoes.filter(c => c.id === col) : colecoes.filter(c => c.cardCount?.official === Number(n[2]));
    const sets = await Promise.all(alvo.map(c => tcgdex(`${c.lingua}/sets/${encodeURIComponent(c.id)}`)));
    return { cartas: sets.flatMap((x, k) => (x?.cards ?? []).filter(c => n ? semZeros(c.localId) === semZeros(n[1]) : semAcento(c.name).includes(semAcento(s))).map(c => ({ ...c, colecao: x.name, lingua: alvo[k].lingua }))) };
  }
  const l = await tcgdex(`pt/cards?name=${encodeURIComponent(s)}`), por = new Map(colecoes.map(c => [c.id, c]));
  return { cartas: (l ?? []).filter(c => por.has(colecaoDaCarta(c.id))).map(c => ({ ...c, colecao: por.get(colecaoDaCarta(c.id)).name, lingua: 'pt' })) };
}
/* O código impresso na carta, como MEW 063/165. */
function idImpresso(numero, colecao) {
  const of = colecao?.cardCount?.official;
  return [colecao?.abbreviation?.official, numero + (of && /^\d+$/.test(numero) ? '/' + String(of).padStart(3, '0') : '')].filter(Boolean).join(' ');
}
const explicaCatalogo = e => /fetch|network|load failed/i.test(e.message) ? 'Não consegui abrir o catálogo TCGdex. Confira a internet e tente de novo.' : e.message;

return { $, el, semAcento, reais, inteiro, texto, guarda, dinheiro, mostraValor, opcoes, plural, tira, explica, aoEnviar, recado, soltaRecado, conexao, validaConexao, API, tcgdex, colecaoDaCarta, imagens, colecaoNoScrydex, noScrydex, noTamanho, quadro, doCatalogo, doTcgdex, listaColecoes, listaArtistas, opcaoColecao, achaCartas, idImpresso, explicaCatalogo };
})();
