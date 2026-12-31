/* Mostra o e-mail da loja, se ele estiver no config.js. */
(() => {
  const e = window.ESTOQUE_CONFIG?.contato ?? ''; if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return;
  const a = Object.assign(document.createElement('a'), { href: `mailto:${e}`, textContent: e });
  document.getElementById('contato').replaceChildren('Escreva para ', a, '.');
})();
