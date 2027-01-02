/* Entrar e criar conta. O endereço diz o motivo, com ?para=comprar ou ?para=sorteios, e a pessoa volta para lá.
   Com ?conta, abre Minha conta. Para um motivo novo, acrescente uma linha em MOTIVOS. */
(() => {
'use strict';
const { banco, minhaConta, iniciar, explica, RAIZ } = window.Publico, { el, guarda } = window.Comum, $ = id => document.getElementById(id), janela = $('d-conta');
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
/* Uma vez por conta e por aparelho, quem ainda não tem endereço recebe a oferta de cadastrar. Dá para pular: ver, participar e montar fichário não precisam dele.
   Qualquer falha aqui deixa a pessoa seguir. */
async function oferece() {
  let id; try { id = (await banco().auth.getSession()).data.session?.user.id; if (!id || guarda.ler('endereco.visto') === id || await window.Endereco.le(banco())) return segue(); } catch { return segue(); }
  const vai = () => { guarda.por('endereco.visto', id); segue(); };
  $('t-endereco').replaceChildren(el('h2', { textContent: 'Onde entregamos as suas cartas?' }), el('p', { className: 'suave', textContent: 'Guarde o endereço agora e compre mais rápido depois. Só a loja usa, para calcular o frete e enviar os pedidos.' }),
    window.Endereco.formulario(banco(), { explica, pronto: vai, outros: [el('button', { type: 'button', className: 'ciano', textContent: 'Agora não', onclick: vai })] }));
  $('t-endereco').hidden = false; $('t-endereco').querySelector('input').focus();
}
/* Fechar a janela volta à loja. Depois de Sair não há mais sessão, e a tela de entrar fica. */
janela.addEventListener('close', async () => { if ((await banco().auth.getSession()).data.session) segue(); });
iniciar({ id: 'entrar',
  async abrir() { if (new URLSearchParams(location.search).has('conta')) await minhaConta(); else await oferece(); },
  fechar() { $('t-endereco').hidden = true; $('t-endereco').replaceChildren(); history.replaceState(null, '', location.pathname); } });
})();
