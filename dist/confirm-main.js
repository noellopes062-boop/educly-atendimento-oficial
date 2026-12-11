// Roda no mundo da página (MAIN). Aprova o confirm() do "Enviar link de cancelamento" só quando a extensão
// acabou de apertar o botão (marca data-educly-autoconfirm). Qualquer outro confirm() segue para a pessoa.
(() => {
  const root = document.documentElement;
  const original = window.confirm.bind(window);
  window.confirm = function (message) {
    if (root.dataset.educlyAutoconfirm === '1' && /cancel|link/i.test(String(message ?? ''))) {
      delete root.dataset.educlyAutoconfirm;
      root.dataset.educlyConfirmed = String(Date.now());
      return true;
    }
    return original(message);
  };
})();
