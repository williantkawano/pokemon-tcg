/* Porta da loja: quem entra segue para a home do cliente. Com ?conta no endereço, abre Minha conta antes. */
(() => {
'use strict';
const { banco, minhaConta, iniciar, RAIZ } = window.Publico, janela = document.getElementById('d-conta');
function segue() {
  let volta = ''; try { volta = sessionStorage.getItem('estoque.volta') ?? ''; sessionStorage.removeItem('estoque.volta'); } catch { /* sem memória: vai ao início */ }
  location.replace(`${RAIZ}inicio/${/^#(cards|selados|sorteios)$/.test(volta) ? volta : ''}`);
}
/* Fechar a janela volta à loja. Depois de Sair não há mais sessão, e a tela de entrar fica. */
janela.addEventListener('close', async () => { if ((await banco().auth.getSession()).data.session) segue(); });
iniciar({ id: 'entrar',
  async abrir() { if (new URLSearchParams(location.search).has('conta')) await minhaConta(); else segue(); },
  fechar() { history.replaceState(null, '', location.pathname); } });
})();
