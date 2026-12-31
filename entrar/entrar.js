/* Entrar e criar conta. O endereço diz o motivo, com ?para=comprar ou ?para=sorteios, e a pessoa volta para lá.
   Com ?conta, abre Minha conta. Para um motivo novo, acrescente uma linha em MOTIVOS. */
(() => {
'use strict';
const { banco, minhaConta, iniciar, RAIZ } = window.Publico, $ = id => document.getElementById(id), janela = $('d-conta');
const MOTIVOS = {
  comprar: ['#carrinho', 'Entre para finalizar a compra', 'O seu carrinho continua guardado neste aparelho. A conta serve para acompanhar o pedido.'],
  sorteios: ['#sorteios', 'Entre para participar dos sorteios', 'O seu token fica guardado na sua conta grátis.'],
};
const para = new URLSearchParams(location.search).get('para'), motivo = Object.hasOwn(MOTIVOS, para ?? '') ? MOTIVOS[para] : null;
const memoria = { ler() { try { return sessionStorage.getItem('estoque.volta') ?? ''; } catch { return ''; } }, por(v) { try { sessionStorage.setItem('estoque.volta', v); } catch { /* sem memória: volta ao início */ } } };
/* Guardado porque o endereço se perde na ida ao Google e a outras contas. */
if (motivo) { memoria.por(motivo[0]); $('motivo').textContent = motivo[1]; $('motivo-texto').textContent = motivo[2]; }
function segue() {
  const volta = memoria.ler(); memoria.por('');
  location.replace(`${RAIZ}inicio/${/^#(cards|selados|sorteios|carrinho)$/.test(volta) ? volta : ''}`);
}
/* Fechar a janela volta à loja. Depois de Sair não há mais sessão, e a tela de entrar fica. */
janela.addEventListener('close', async () => { if ((await banco().auth.getSession()).data.session) segue(); });
iniciar({ id: 'entrar',
  async abrir() { if (new URLSearchParams(location.search).has('conta')) await minhaConta(); else segue(); },
  fechar() { history.replaceState(null, '', location.pathname); } });
})();
