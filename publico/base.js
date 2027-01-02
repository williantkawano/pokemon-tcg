/* Base da área pública: menu, conta (entrar, criar, trocar senha, apagar) e sessão.
   Cada parte pública é uma pasta com a sua página: entrar/, fichario/ e noticias/ usam esta base. A home do cliente, inicio/, tem visual próprio e manda para entrar/ quem precisa de conta. Para criar outra,
   copie fichario/index.html, escreva o script dela e acrescente uma linha em SECOES. */
window.Publico = (() => {
'use strict';
const { $, el, texto, tira, conexao, validaConexao, aoEnviar, recado } = window.Comum;
const SECOES = [['inicio', 'Início'], ['fichario', 'Fichários']];
/* Endereço da raiz do site, para os links funcionarem em qualquer pasta. */
const RAIZ = new URL('../', document.currentScript.src).href;
/* Quem manda no cadastro e nas formas de entrar é o painel do Supabase. A página pergunta a ele e mostra só o que está ligado.
   O X novo (OAuth 2.0) não aparece nessa resposta, por isso ele tem uma chave no config.js. */
const FECHADO = 'O cadastro ainda não está aberto. Volte em breve.';
let cadastro = false, provedores = [];
async function leAjustes(c) {
  try {
    const r = await fetch(`${c.url}/auth/v1/settings`, { headers: { apikey: c.chave }, signal: AbortSignal.timeout(6000) }); if (!r.ok) return;
    const a = await r.json(); cadastro = a.disable_signup === false;
    provedores = Object.keys(PROVEDORES).filter(p => p === 'x' ? window.ESTOQUE_CONFIG?.x === true : a.external?.[p] === true);
  } catch { /* sem resposta: sobra entrar com e-mail e senha */ }
}
/* Marcas das outras contas. Só desenhos fixos daqui viram HTML. */
const PROVEDORES = {
  google: ['Google', '<path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.600-.2-2.300H12v4.500h6.500a5.500 5.500 0 0 1-2.400 3.600v3h3.900c2.200-2.100 3.500-5.100 3.500-8.800z"/><path fill="#34A853" d="M12 24c3.200 0 6-1.100 8-2.900l-3.900-3c-1.100.7-2.500 1.200-4.100 1.200-3.100 0-5.800-2.100-6.700-5H1.300v3.100A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600h-4a12 12 0 0 0 0 10.800z"/><path fill="#EA4335" d="M12 4.800c1.800 0 3.300.6 4.600 1.800L20 3.200A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.800 3.600-4.900 6.700-4.900z"/>'],
  x: ['X', '<path fill="#000" d="M18.200 2.300h3.400l-7.300 8.300L22.900 22h-6.800l-5.300-6.900L4.800 22H1.400l7.800-8.900L1 2.300h6.900l4.800 6.300zM17 20h1.900L7 4.200H5z"/>'],
  discord: ['Discord', '<path fill="#5865F2" d="M20.300 4.400A19.800 19.800 0 0 0 15.400 2.900l-.6 1.300a18.300 18.300 0 0 0-5.500 0L8.600 2.900a19.700 19.700 0 0 0-4.900 1.500C.5 9 -.3 13.600.1 18.100a19.900 19.900 0 0 0 6 3l1.300-2-1.900-.9.500-.4a14.200 14.200 0 0 0 12.100 0l.5.4-1.900.9 1.300 2a19.800 19.800 0 0 0 6-3c.5-5.200-.8-9.700-3.700-13.700zM8 15.300c-1.200 0-2.200-1.100-2.200-2.400S6.800 10.500 8 10.500s2.200 1.100 2.200 2.400-1 2.400-2.200 2.400zm8 0c-1.200 0-2.200-1.100-2.200-2.400s1-2.400 2.200-2.400 2.200 1.100 2.200 2.400-1 2.400-2.200 2.400z"/>'],
  facebook: ['Facebook', '<path fill="#1877F2" d="M24 12a12 12 0 1 0-13.900 11.900v-8.400H7.100V12h3V9.400c0-3 1.800-4.700 4.500-4.700 1.300 0 2.700.2 2.700.2v3h-1.500c-1.500 0-2 .9-2 1.900V12h3.400l-.5 3.500h-2.800v8.400A12 12 0 0 0 24 12z"/>'],
};
function outrasContas() {
  if (!cadastro || naGestao || !provedores.length) return [];
  const erro = el('p', { className: 'aviso', role: 'alert' });
  return [el('div', { className: 'provedores' }, ...provedores.map(p => {
    const [nome, marca] = PROVEDORES[p], t = document.createElement('template'); t.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20">${marca}</svg>`;
    return el('button', { type: 'button', className: 'provedor', onclick: async ev => {
      const b = ev.currentTarget; b.disabled = true; erro.textContent = '';
      try { tira(await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.origin + location.pathname } })); } catch (e) { erro.textContent = explica(e); b.disabled = false; }
    } }, t.content.firstElementChild, `Continuar com ${nome}`); })), erro, el('p', { className: 'ou' }, el('span', { textContent: 'ou use o seu e-mail' }))];
}
const regras = () => el('p', { className: 'suave' }, 'Ao criar a conta ou continuar com outra conta, você aceita os ', el('a', { href: `${RAIZ}privacidade/#termos`, target: '_blank', textContent: 'termos de uso' }), ' e a ', el('a', { href: `${RAIZ}privacidade/`, target: '_blank', textContent: 'política de privacidade' }), '. Menores de 18 anos precisam da autorização de um responsável.');
/* A mesma página serve a dois lados. Sem nada no endereço, é a do cliente, e não mostra nenhum caminho para a gestão, nem para o dono.
   A gestão abre com ?gestao, e o menu dela só aparece se o banco confirmar que a conta é de dono. Isto é só navegação: quem protege os dados é o Supabase. */
let naGestao = new URLSearchParams(location.search).has('gestao');
let sb = null, aberto = null, despedida = '';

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

/* Erro que volta no endereço, vindo de um link de e-mail ou de outra conta. */
function explicaVolta(v) {
  const cod = v.get('error_code') ?? '', t = v.get('error_description') ?? '';
  if (/signup_disabled/.test(cod) || /signups? not allowed/i.test(t)) return FECHADO;
  if (/otp_expired/.test(cod) || /expired|invalid.*link/i.test(t)) return 'Este link venceu ou já foi usado. Se a conta já foi confirmada, é só entrar.';
  if (/user email/i.test(t)) return 'Essa conta não informou um e-mail confirmado. Entre de outra forma.';
  if (v.get('error') === 'access_denied') return 'A entrada foi cancelada. Você pode tentar de novo ou escolher outra forma.';
  return 'Não foi possível entrar com essa conta. Tente de novo ou escolha outra forma.';
}

/* ---------- Telas de conta ---------- */
const campo = (rotulo, props) => el('label', {}, rotulo, el('input', { required: true, ...props }));
const EMAIL = { name: 'email', type: 'email', autocomplete: 'username' }, SENHA = { name: 'senha', type: 'password', autocomplete: 'current-password' }, NOVA = { name: 'senha', type: 'password', autocomplete: 'new-password', minLength: 8 };
const FORMAS = {
  entrar: { titulo: 'Entrar', botao: 'Entrar', campos: () => [campo('E-mail', EMAIL), campo('Senha', SENHA)], outras: [['criar', 'Criar conta'], ['esqueci', 'Esqueci a senha']],
    async envia(f) { tira(await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.senha.value })); } },
  criar: { titulo: 'Criar conta', botao: 'Criar conta', campos: () => [campo('E-mail', EMAIL), campo('Senha, com 8 caracteres ou mais', NOVA)], outras: [['entrar', 'Já tenho conta']],
    nota: 'Os seus fichários são só seus. A loja soma as cartas marcadas como Procuro, sem mostrar de quem são, para saber o que trazer. Você pode apagar a conta quando quiser, em Minha conta.',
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
  const f = FORMAS[qual], nova = cadastro && !naGestao, social = qual === 'entrar' || qual === 'criar' ? outrasContas() : [], outras = f.outras.filter(([v]) => nova || v !== 'criar'), nota = f.nota ?? (qual === 'entrar' && !nova && !naGestao ? FECHADO : ''), form = el('form', { className: 'cartao f-painel' }, el('h2', { textContent: f.titulo }), aviso ? el('p', { className: 'informe', textContent: aviso, role: 'status' }) : null, ...social, ...f.campos(),
    nota ? el('p', { className: 'suave', textContent: nota }) : null, qual === 'criar' || social.length ? regras() : null, el('button', { className: 'forte', textContent: f.botao }), el('p', { className: 'aviso', role: 'alert' }),
    outras.length ? el('p', { className: 'outras' }, ...outras.map(([v, t]) => el('button', { type: 'button', className: 'link', textContent: t, onclick: () => conta(v) }))) : null);
  form.querySelector('button.forte').type = 'submit'; aoEnviar(form, f.envia, explica); $('t-conta').replaceChildren($('apresenta'), form); telas(false);
}
function telas(dentro) { $('t-conta').hidden = dentro; $('t-parte').hidden = !dentro; $('minha-conta').hidden = !dentro; }
function aviso(titulo, t, tentar) {
  $('t-conta').replaceChildren(el('div', { className: 'cartao f-painel' }, el('h2', { textContent: titulo }), el('p', { textContent: t }), tentar ? el('button', { className: 'forte', textContent: 'Tentar de novo', onclick: tentar }) : null)); telas(false);
}

/* ---------- Minha conta ---------- */
/* Parte do endereço. Só aparece nas páginas que carregam endereco.js e depois de rodar o supabase/11-enderecos.sql. */
async function parteEndereco(caixa) {
  const E = window.Endereco; if (!E || naGestao) return;
  let e; try { e = await E.le(sb); } catch { return; }
  const botao = (t, onclick, className = 'ciano') => el('button', { type: 'button', className, textContent: t, onclick }), erro = el('p', { className: 'aviso', role: 'alert' }), volta = () => parteEndereco(caixa);
  const muda = () => { caixa.replaceChildren(el('h3', { textContent: 'Endereço de entrega' }), E.formulario(sb, { atual: e, explica, outros: [botao('Cancelar', volta)], pronto: async () => { await volta(); recado('Endereço guardado.'); } })); caixa.querySelector('input').focus(); };
  const apaga = async ev => { const b = ev.currentTarget; b.disabled = true; try { tira(await sb.rpc('apagar_meu_endereco')); await volta(); recado('Endereço apagado.'); } catch (x) { erro.textContent = explica(x); b.disabled = false; } };
  caixa.replaceChildren(el('h3', { textContent: 'Endereço de entrega' }), el('p', { className: e ? 'onde' : 'suave', textContent: e ? E.resumo(e) : 'Ainda não cadastrado. Guarde agora para comprar mais rápido depois.' }),
    el('div', { className: 'botoes' }, botao(e ? 'Mudar endereço' : 'Cadastrar endereço', muda), e ? botao('Apagar endereço', apaga, '') : null), erro);
}
async function minhaConta() {
  const d = $('d-conta'), { data } = await sb.auth.getSession(), dono = (await sb.rpc('app_sou_dono')).data === true; let certeza = false;
  const erro = el('p', { className: 'aviso', role: 'alert' });
  const apagar = el('button', { type: 'button', textContent: 'Apagar minha conta', onclick: async () => {
    if (!certeza) { certeza = true; apagar.textContent = 'Apagar conta, endereço e fichários para sempre'; apagar.classList.add('forte'); return; }
    apagar.disabled = true;
    try { tira(await sb.rpc('app_apagar_conta')); despedida = 'Sua conta, o seu endereço e os seus fichários foram apagados.'; await sb.auth.signOut({ scope: 'local' }); d.close(); } catch (e) { erro.textContent = explica(e); } finally { apagar.disabled = false; }
  } });
  const caixa = el('section', { className: 'parte-endereco' }); parteEndereco(caixa);
  d.replaceChildren(el('div', { className: 'barra' }, el('h2', { textContent: 'Minha conta' }), el('button', { className: 'ciano', textContent: 'Fechar', onclick: () => d.close() })),
    el('p', { textContent: data.session?.user.email ?? '' }), caixa,
    el('div', { className: 'botoes' }, el('button', { className: 'ciano', textContent: 'Sair', onclick: async () => { await sb.auth.signOut({ scope: 'local' }); d.close(); } }),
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
  if (!sessao) { usuario = null; inicio(false); parte.fechar(); conta('entrar', despedida); despedida = ''; return; }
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
  let c = conexao(); const busca = new URLSearchParams(location.search), volta = busca.has('error') ? busca : new URLSearchParams(location.hash.slice(1)), falha = volta.has('error') || volta.has('error_description') ? explicaVolta(volta) : '';
  if (!c) return aviso('Em breve', 'O site está sendo preparado. Volte em alguns dias.');
  try { c = validaConexao(c.url, c.chave); sb = window.supabase.createClient(c.url, c.chave); } catch { return aviso('Em breve', 'O site está sendo preparado. Volte em alguns dias.'); }
  aberto = sb;
  if (falha) history.replaceState(null, '', location.pathname + (busca.has('error') ? '' : location.search));
  const ajustes = leAjustes(c);
  /* O setTimeout evita chamar o Supabase de dentro do aviso dele, o que trava a sessão. */
  sb.auth.onAuthStateChange((ev, s) => { if (ev === 'PASSWORD_RECOVERY') trocando = true; if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return;
    setTimeout(async () => { if (!s) await ajustes; if (ev === 'INITIAL_SESSION' && falha && !s) despedida = falha; await mostra(s); }, 0); });
}
return { iniciar, recado, explica, minhaConta, RAIZ, banco: () => aberto };
})();
