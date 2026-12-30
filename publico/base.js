/* Base da área pública: menu, conta (entrar, criar, trocar senha, apagar) e sessão.
   Cada parte pública é uma pasta com a sua página: fichario/ e noticias/ usam esta base. A home do cliente, inicio/, tem visual próprio. Para criar outra,
   copie fichario/index.html, escreva o script dela e acrescente uma linha em SECOES. */
window.Publico = (() => {
'use strict';
const { $, el, texto, tira, conexao, validaConexao, aoEnviar, recado } = window.Comum;
const SECOES = [['inicio', 'Início'], ['fichario', 'Fichários']];
/* Endereço da raiz do site, para os links funcionarem em qualquer pasta. */
const RAIZ = new URL('../', document.currentScript.src).href;
/* Com o cadastro fechado, a tela só oferece entrar. Quem impede contas novas de verdade é o Supabase. */
const CADASTRO = window.ESTOQUE_CONFIG?.cadastro === true, FECHADO = 'O cadastro de visitantes ainda não está aberto. Volte em breve.';
/* A mesma página serve a dois lados. Sem nada no endereço, é a do cliente, e não mostra nenhum caminho para a gestão, nem para o dono.
   A gestão abre com ?gestao, e o menu dela só aparece se o banco confirmar que a conta é de dono. Isto é só navegação: quem protege os dados é o Supabase. */
let naGestao = new URLSearchParams(location.search).has('gestao');
let sb = null, aberto = null;

/* Mensagens para quem visita: sem falar de Supabase nem de configuração. */
function explica(e) {
  const m = e?.message || String(e), c = e?.code;
  if (['PGRST205', 'PGRST202', '42P01'].includes(c)) return 'Esta parte do site ainda está sendo preparada. Tente mais tarde.';
  if (c === '42501') return 'Você não tem permissão para fazer isso.';
  if (/invalid login credentials/i.test(m)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(m)) return 'Falta confirmar o seu e-mail. Abra o link que enviamos para você.';
  if (/signups? (is|are)? ?(not allowed|disabled)|signup_disabled/i.test(m + c)) return 'O cadastro ainda não está aberto. Volte em breve.';
  if (/already registered|already been registered/i.test(m)) return 'Este e-mail já tem conta. Toque em Entrar.';
  if (/weak_password|password should/i.test(m + c)) return 'A senha é fraca. Use pelo menos 8 caracteres, com letras e números.';
  if (/different from the old/i.test(m)) return 'A senha nova precisa ser diferente da atual.';
  if (/rate limit|too many|security purposes/i.test(m)) return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  if (/not authorized|sending .*email/i.test(m)) return 'Não conseguimos enviar o e-mail agora. Tente mais tarde.';
  if (/jwt|refresh token|session/i.test(m)) return 'Seu acesso venceu. Saia e entre de novo.';
  if (/failed to fetch|networkerror|load failed|fetch failed/i.test(m)) return 'Sem conexão. Confira a internet e tente de novo.';
  return m;
}

/* ---------- Telas de conta ---------- */
const campo = (rotulo, props) => el('label', {}, rotulo, el('input', { required: true, ...props }));
const EMAIL = { name: 'email', type: 'email', autocomplete: 'username' }, SENHA = { name: 'senha', type: 'password', autocomplete: 'current-password' }, NOVA = { name: 'senha', type: 'password', autocomplete: 'new-password', minLength: 8 };
const FORMAS = {
  entrar: { titulo: 'Entrar', botao: 'Entrar', campos: () => [campo('E-mail', EMAIL), campo('Senha', SENHA)], outras: [['criar', 'Criar conta'], ['esqueci', 'Esqueci a senha']],
    async envia(f) { tira(await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value })); } },
  criar: { titulo: 'Criar conta', botao: 'Criar conta', campos: () => [campo('E-mail', EMAIL), campo('Senha, com 8 caracteres ou mais', NOVA)], outras: [['entrar', 'Já tenho conta']],
    nota: 'Guardamos o seu e-mail e os seus fichários, só para você entrar e encontrá-los de novo. Ninguém mais que usa o site vê os seus fichários. A loja soma as cartas marcadas como Procuro, sem mostrar de quem são, para saber o que trazer. Você pode apagar a conta e tudo o que há nela quando quiser, em Minha conta.',
    async envia(f) {
      const email = f.email.value.trim(), d = tira(await sb.auth.signUp({ email, password: f.senha.value, options: { emailRedirectTo: location.origin + location.pathname } }));
      if (!d.session) conta('entrar', `Enviamos um link para ${email}. Abra o e-mail e toque no link para confirmar a conta. Se você já tinha conta, entre com a sua senha.`);
    } },
  esqueci: { titulo: 'Esqueci a senha', botao: 'Enviar link', campos: () => [campo('E-mail', EMAIL)], outras: [['entrar', 'Voltar']],
    async envia(f) { const email = f.email.value.trim(); tira(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); conta('entrar', `Se ${email} tiver conta, o link para trocar a senha chega em alguns minutos.`); } },
  nova: { titulo: 'Escolher uma senha nova', botao: 'Salvar senha', campos: () => [campo('Senha nova, com 8 caracteres ou mais', NOVA)], outras: [],
    async envia(f) { tira(await sb.auth.updateUser({ password: f.senha.value })); recado('Senha trocada.'); trocando = false; await mostra((await sb.auth.getSession()).data.session); } },
};
let trocando = false;
function conta(qual, aviso) {
  const f = FORMAS[qual], outras = f.outras.filter(([v]) => CADASTRO || v !== 'criar'), nota = f.nota ?? (qual === 'entrar' && !CADASTRO ? FECHADO : ''), form = el('form', { className: 'cartao f-painel' }, el('h2', { textContent: f.titulo }), aviso ? el('p', { className: 'informe', textContent: aviso, role: 'status' }) : null, ...f.campos(),
    nota ? el('p', { className: 'suave', textContent: nota }) : null, el('button', { className: 'forte', textContent: f.botao }), el('p', { className: 'aviso', role: 'alert' }),
    outras.length ? el('p', { className: 'outras' }, ...outras.map(([v, t]) => el('button', { type: 'button', className: 'link', textContent: t, onclick: () => conta(v) }))) : null);
  aoEnviar(form, f.envia, explica); $('t-conta').replaceChildren($('apresenta'), form); telas(false);
}
function telas(dentro) { $('t-conta').hidden = dentro; $('t-parte').hidden = !dentro; $('minha-conta').hidden = !dentro; }
function aviso(titulo, t, tentar) {
  $('t-conta').replaceChildren(el('div', { className: 'cartao f-painel' }, el('h2', { textContent: titulo }), el('p', { textContent: t }), tentar ? el('button', { className: 'forte', textContent: 'Tentar de novo', onclick: tentar }) : null)); telas(false);
}

/* ---------- Minha conta ---------- */
async function minhaConta() {
  const d = $('d-conta'), { data } = await sb.auth.getSession(), dono = (await sb.rpc('app_sou_dono')).data === true; let certeza = false;
  const erro = el('p', { className: 'aviso', role: 'alert' });
  const apagar = el('button', { type: 'button', textContent: 'Apagar minha conta', onclick: async () => {
    if (!certeza) { certeza = true; apagar.textContent = 'Apagar conta e fichários para sempre'; apagar.classList.add('forte'); return; }
    apagar.disabled = true;
    try { tira(await sb.rpc('app_apagar_conta')); d.close(); await sb.auth.signOut({ scope: 'local' }); conta(CADASTRO ? 'criar' : 'entrar', 'Sua conta e os seus fichários foram apagados.'); } catch (e) { erro.textContent = explica(e); } finally { apagar.disabled = false; }
  } });
  d.replaceChildren(el('div', { className: 'barra' }, el('h2', { textContent: 'Minha conta' }), el('button', { className: 'ciano', textContent: 'Fechar', onclick: () => d.close() })),
    el('p', { textContent: data.session?.user.email ?? '' }),
    el('div', { className: 'botoes' }, el('button', { className: 'ciano', textContent: 'Sair', onclick: async () => { d.close(); await sb.auth.signOut({ scope: 'local' }); } }),
      dono ? (naGestao ? el('a', { href: RAIZ, textContent: 'Ir para a gestão da loja' }) : null) : apagar), erro);
  d.showModal();
}

/* ---------- Sessão ---------- */
let parte = null, usuario = null;
/* O ícone do topo volta à página inicial: a gestão, para o dono que veio de lá, e a home do cliente, para todos os outros casos. */
/* O dono que veio da gestão também vê aqui o menu das quatro seções. */
function inicio(dono) {
  dono &&= naGestao;
  $('inicio').href = dono ? RAIZ : `${RAIZ}inicio/`; if (!$('menu')) return;
  $('nav').hidden = dono; $('menu').hidden = !dono; if (dono) window.Menu.monta($('menu'))('ficharios');
}
async function mostra(sessao) {
  if (trocando) return conta('nova');
  if (!sessao) { usuario = null; inicio(false); parte.fechar(); return conta('entrar'); }
  if (usuario === sessao.user.id) return;
  usuario = sessao.user.id; telas(true); inicio(false);
  if (naGestao) sb.rpc('app_sou_dono').then(({ data }) => { if (usuario === sessao.user.id) inicio(data === true); }, () => {});
  try { await parte.abrir(); } catch (e) { usuario = null; aviso('Não foi possível abrir', explica(e), () => mostra(sessao)); }
}
/* "p" é a parte do site: { id, abrir, fechar }. "gestao: true" marca uma página que é só do dono. */
function iniciar(p) {
  parte = p; naGestao ||= p.gestao === true;
  $('nav').replaceChildren(...SECOES.map(([id, nome]) => { const a = el('a', { href: `${RAIZ}${id}/`, textContent: nome }); if (id === p.id) a.setAttribute('aria-current', 'page'); return a; }));
  $('minha-conta').onclick = minhaConta;
  let c = conexao(); const volta = new URLSearchParams(location.hash.slice(1)), falha = volta.get('error_description');
  if (!c) return aviso('Em breve', 'O site está sendo preparado. Volte em alguns dias.');
  try { c = validaConexao(c.url, c.chave); sb = window.supabase.createClient(c.url, c.chave); } catch { return aviso('Em breve', 'O site está sendo preparado. Volte em alguns dias.'); }
  aberto = sb;
  if (falha) history.replaceState(null, '', location.pathname + location.search);
  /* O setTimeout evita chamar o Supabase de dentro do aviso dele, o que trava a sessão. */
  sb.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') trocando = true; if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return;
    setTimeout(async () => { await mostra(s); if (ev === 'INITIAL_SESSION' && falha && !s) conta('entrar', 'Este link venceu ou já foi usado. Se a conta já foi confirmada, é só entrar.'); }, 0); });
}
return { iniciar, recado, explica, banco: () => aberto };
})();
