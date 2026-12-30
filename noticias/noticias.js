/* Escrever as notícias da home do cliente. Só quem cuida da loja grava: a regra está no Supabase, em supabase/10-loja.sql. */
(() => {
'use strict';
const { $, el, tira, opcoes, texto, aoEnviar, recado } = window.Comum, { banco, explica } = window.Publico;
const TIPOS = [['lancamento', 'Lançamento'], ['promocao', 'Promoção'], ['evento', 'Evento'], ['aviso', 'Aviso']];
const DESTINOS = [['', 'Sem botão'], ['cards', 'Cards avulsos'], ['selados', 'Produtos selados'], ['fichario', 'Fichário'], ['sorteios', 'Sorteios'], ['link', 'Outro site, como o YouTube']];
const f = $('f-noticia').elements, nome = (l, v) => l.find(x => x[0] === v)?.[1] ?? v;
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), dia = d => d.split('-').reverse().join('/');
let noticias = [], itens = [], atual = null, certeza = false;

const situacao = n => !n.publicada ? 'Rascunho' : n.termina && n.termina < hoje() ? 'Terminou' : n.comeca && n.comeca > hoje() ? `Entra em ${dia(n.comeca)}` : 'No ar';
function pinta() {
  $('lista').replaceChildren(...(noticias.length ? noticias.map(n => { const s = situacao(n); return el('li', {}, el('button', { onclick: () => abre(n) }, el('b', { textContent: n.titulo }), el('small', { textContent: [nome(TIPOS, n.tipo), n.termina && `até ${dia(n.termina)}`].filter(Boolean).join(', ') }), el('span', { className: 'ar' + (s === 'No ar' ? ' sim' : ''), textContent: s }))); })
    : [el('li', { className: 'informe', textContent: 'Nenhuma notícia ainda. Toque em Nova notícia para escrever a primeira.' })]));
}
async function le() {
  const [n, v] = await Promise.all([banco().from('noticias').select('*').order('criado_em', { ascending: false }).order('id', { ascending: false }).then(tira), banco().rpc('loja_vitrine').then(tira)]);
  noticias = n; itens = v.itens; pinta();
}
function ajusta() { $('n-link').hidden = f.destino.value !== 'link'; f.link.required = f.destino.value === 'link'; $('n-botao').hidden = !f.destino.value; }
function abre(n) {
  atual = n; certeza = false; $('f-noticia').reset(); $('f-noticia').querySelector('.aviso').textContent = '';
  const lista = itens.map(i => [i.id, [i.nome, i.id_impresso ?? i.colecao].filter(Boolean).join(', ')]);
  if (n?.item_id && !itens.some(i => i.id === n.item_id)) lista.unshift([n.item_id, 'O item escolhido não está mais à venda']);
  opcoes(f.produto, [['', 'Sem imagem de produto'], ...lista]);
  $('n-titulo-janela').textContent = n ? 'Editar notícia' : 'Nova notícia'; $('n-apagar').hidden = !n; $('n-apagar').textContent = 'Apagar';
  const link = n?.destino?.startsWith('https://');
  f.tipo.value = n?.tipo ?? 'lancamento'; f.titulo.value = n?.titulo ?? ''; f.texto.value = n?.texto ?? ''; f.destino.value = link ? 'link' : n?.destino ?? ''; f.link.value = link ? n.destino : ''; f.botao.value = n?.botao ?? '';
  f.produto.value = n?.item_id ?? ''; f.comeca.value = n?.comeca ?? ''; f.termina.value = n?.termina ?? ''; f.publicada.checked = n?.publicada ?? true;
  ajusta(); $('d-noticia').showModal();
}
opcoes(f.tipo, TIPOS); opcoes(f.destino, DESTINOS); f.destino.onchange = ajusta;
$('nova').onclick = () => abre(null); $('n-fechar').onclick = () => $('d-noticia').close(); $('d-noticia').addEventListener('close', window.Comum.soltaRecado);
aoEnviar($('f-noticia'), async () => {
  const destino = f.destino.value === 'link' ? f.link.value.trim() : f.destino.value || null;
  if (f.destino.value === 'link' && !/^https:\/\/[^\s<>"]+$/.test(destino)) throw new Error('O endereço precisa começar com https://');
  if (!texto(f.titulo.value)) throw new Error('Escreva um título.');
  if (f.comeca.value && f.termina.value && f.termina.value < f.comeca.value) throw new Error('A data final precisa ser depois da inicial.');
  const n = { tipo: f.tipo.value, titulo: f.titulo.value.trim(), texto: texto(f.texto.value), destino, botao: destino ? texto(f.botao.value) : null, item_id: Number(f.produto.value) || null, comeca: f.comeca.value || null, termina: f.termina.value || null, publicada: f.publicada.checked };
  const t = banco().from('noticias'); if (!tira(await (atual ? t.update(n).eq('id', atual.id) : t.insert(n)).select('id')).length) throw new Error('Esta notícia não existe mais. Feche e abra a página de novo.');
  $('d-noticia').close(); recado('Notícia guardada.'); await le();
}, explica);
$('n-apagar').onclick = async () => {
  if (!certeza) { certeza = true; $('n-apagar').textContent = 'Apagar para sempre'; return; }
  $('n-apagar').disabled = true;
  try { tira(await banco().from('noticias').delete().eq('id', atual.id)); $('d-noticia').close(); recado('Notícia apagada.'); await le(); } catch (e) { $('f-noticia').querySelector('.aviso').textContent = explica(e); } finally { $('n-apagar').disabled = false; }
};
window.Publico.iniciar({ id: 'noticias', gestao: true,
  async abrir() { const dono = tira(await banco().rpc('app_sou_dono')) === true; $('so-dono').hidden = dono; $('editor').hidden = !dono; if (dono) await le(); },
  fechar() { noticias = []; itens = []; $('lista').replaceChildren(); $('editor').hidden = true; for (const d of document.querySelectorAll('dialog[open]')) d.close(); } });
})();
