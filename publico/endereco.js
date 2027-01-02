/* Endereço de entrega do cliente: formulário com busca pelo CEP. Usado em entrar/ e em Minha conta.
   Quem garante que cada um só vê o próprio endereço é o Supabase, em supabase/11-enderecos.sql. */
window.Endereco = (() => {
'use strict';
const { el, tira, aoEnviar } = window.Comum;
const UFS = ['AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'];
const numeros = v => v.replace(/\D/g, '').slice(0, 8), comTraco = v => { const n = numeros(v); return n.length > 5 ? `${n.slice(0, 5)}-${n.slice(5)}` : n; };
/* ViaCEP, gratuito e sem chave. Recebe só o CEP, sem nome nem conta. */
async function buscaCep(cep) {
  const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('sem resposta');
  const d = await r.json(); return d.erro ? null : { rua: d.logradouro, bairro: d.bairro, cidade: d.localidade, uf: d.uf };
}
const le = async sb => tira(await sb.rpc('meu_endereco'));
const resumo = e => `${e.nome}\n${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ''}\n${e.bairro}, ${e.cidade}, ${e.uf}\nCEP ${comTraco(e.cep)}`;
/* "atual" preenche o formulário; "pronto" roda depois de guardar; "outros" são botões a mais. */
function formulario(sb, { atual, pronto, explica, outros = [], classe = '' }) {
  const campo = (rotulo, name, props = {}, c = '') => el('label', { className: c }, rotulo, el('input', { name, required: true, value: atual?.[name] ?? '', ...props }));
  const uf = el('select', { name: 'uf', required: true, autocomplete: 'shipping address-level1' }, el('option', { value: '', textContent: '' }), ...UFS.map(u => el('option', { value: u, textContent: u }))); uf.value = atual?.uf ?? '';
  const dica = el('p', { className: 'suave dica-cep', role: 'status' }), semNumero = el('input', { type: 'checkbox', checked: atual?.numero === 'S/N' });
  const form = el('form', { className: `endereco ${classe}${atual ? '' : ' so-cep'}` },
    campo('Nome de quem recebe', 'nome', { maxLength: 80, minLength: 3, autocomplete: 'shipping name' }, 'largo'),
    campo('CEP', 'cep', { value: comTraco(atual?.cep ?? ''), inputMode: 'numeric', maxLength: 9, pattern: '\\d{5}-?\\d{3}', title: 'Oito números, como 01001-000', placeholder: '00000-000', autocomplete: 'shipping postal-code' }), dica,
    el('p', { className: 'largo suave fim-cep' }, el('a', { href: 'https://buscacepinter.correios.com.br/app/endereco/index.php', target: '_blank', rel: 'noopener noreferrer', textContent: 'Não sei o meu CEP' })),
    campo('Rua', 'rua', { maxLength: 120, autocomplete: 'shipping address-line1' }, 'largo'),
    campo('Número', 'numero', { maxLength: 15, autocomplete: 'off' }), el('label', { className: 'sem-numero' }, semNumero, el('span', { textContent: 'Sem número' })),
    campo('Complemento (se houver)', 'complemento', { required: false, maxLength: 60, autocomplete: 'shipping address-line2', placeholder: 'Apto 12, bloco B, perto da padaria' }, 'largo'),
    campo('Bairro', 'bairro', { maxLength: 80, autocomplete: 'shipping address-level3' }, 'largo'),
    campo('Cidade', 'cidade', { maxLength: 80, autocomplete: 'shipping address-level2' }), el('label', {}, 'Estado', uf),
    el('p', { className: 'aviso largo', role: 'alert' }), el('div', { className: 'botoes largo' }, el('button', { className: 'forte', type: 'submit', textContent: 'Guardar endereço' }), ...outros));
  const f = form.elements; let ultimo = numeros(f.cep.value), achado = true, insistiu = '', veioDoCep = !!atual;
  /* Cidade e estado que vieram do CEP ficam travados, para nunca discordarem dele. */
  const trava = sim => { f.cidade.readOnly = sim; uf.disabled = sim; };
  const ajustaNumero = () => { f.numero.readOnly = semNumero.checked; if (semNumero.checked) f.numero.value = 'S/N'; else if (f.numero.value === 'S/N') f.numero.value = ''; };
  semNumero.onchange = () => { ajustaNumero(); if (!semNumero.checked) f.numero.focus(); }; ajustaNumero();
  f.cep.oninput = async () => {
    f.cep.value = comTraco(f.cep.value); const cep = numeros(f.cep.value);
    if (cep === ultimo) return; ultimo = cep; achado = true; trava(false); dica.textContent = ''; if (cep.length < 8) return;
    if (veioDoCep) { for (const k of ['rua', 'bairro', 'cidade', 'uf']) f[k].value = ''; veioDoCep = false; } /* o endereço do CEP anterior não serve mais */
    dica.textContent = 'Procurando o CEP…';
    let d; const abre = () => form.classList.remove('so-cep'); /* o resto do formulário só aparece depois do CEP */
    try { d = await buscaCep(cep); } catch { abre(); if (ultimo === cep) dica.textContent = 'Não deu para buscar o CEP agora. Preencha o endereço abaixo.'; return; }
    if (ultimo !== cep) return;
    abre();
    if (!d) { achado = false; dica.textContent = 'Não achamos este CEP. Confira os números ou preencha o endereço abaixo.'; return; }
    /* Troca tudo, para não misturar a rua de um CEP com a cidade de outro. CEP de cidade inteira vem sem rua. */
    for (const k of ['rua', 'bairro', 'cidade', 'uf']) f[k].value = d[k] ?? ''; veioDoCep = true;
    trava(!!(d.cidade && d.uf)); semNumero.checked = false; f.numero.value = f.complemento.value = ''; ajustaNumero(); dica.textContent = d.rua ? 'Endereço preenchido. Falta o número.' : 'Este CEP vale para a cidade toda. Preencha a rua e o bairro.'; (d.rua ? f.numero : f.rua).focus();
  };
  aoEnviar(form, async x => {
    if (!achado && insistiu !== ultimo) { insistiu = ultimo; throw new Error('Este CEP não foi encontrado, e um CEP errado atrasa a entrega. Confira os números. Se estiver certo, toque de novo em Guardar endereço.'); }
    const dados = Object.fromEntries(['nome', 'cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].map(k => [k, x[k].value.trim()])); dados.cep = numeros(dados.cep);
    tira(await sb.rpc('salvar_meu_endereco', { dados })); await pronto();
  }, explica);
  return form;
}
return { le, resumo, formulario };
})();
