// Endereço e chave pública do Supabase. Vazios: a gestão pede os dados em cada aparelho e a área pública mostra "Em breve".
// Use somente a chave pública (começa com sb_publishable_). Nunca ponha aqui a chave secreta nem a senha do banco.
window.ESTOQUE_CONFIG = {
  url: 'https://vwmucistdqviqxqunlml.supabase.co',
  chave: 'sb_publishable_p9oU_5P1yxUWi2ko5p1l8w_q5vrgaVN',
  x: false, // true mostra o botão Continuar com X. Mude só depois de ligar X / Twitter (OAuth 2.0) no Supabase. Google, Discord e Facebook aparecem sozinhos.
  contato: '', // e-mail da loja, mostrado na página de privacidade. Use um da loja, não o seu pessoal: este arquivo é público.
  canal: '', // endereço do canal, como https://www.youtube.com/@nome. Vazio: o botão não aparece na home do cliente.
  whatsapp: '', // só números, com 55 e DDD, como 5511999999999. Vazio: o botão não aparece. Este arquivo é público.
};
