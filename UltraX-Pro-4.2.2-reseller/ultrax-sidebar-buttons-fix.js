(function () {
  "use strict";

  if (globalThis.__ULTRAX_SIDEBAR_CLEANUP_V4__) return;
  globalThis.__ULTRAX_SIDEBAR_CLEANUP_V4__ = true;

  // panel.js e os módulos especializados já registram as ações corretas.
  // Não clone nem substitua esses botões: cloneNode removeria seus listeners.
  const removeDuplicateCreateButton = () => {
    const legacyButton = document.getElementById("newProjectBtn");
    const workingButton = document.getElementById("nav-create-project");

    if (legacyButton && workingButton) {
      legacyButton.remove();
    }
  };

  removeDuplicateCreateButton();

  const observer = new MutationObserver(() => {
    removeDuplicateCreateButton();
    if (!document.getElementById("newProjectBtn") && document.getElementById("nav-create-project")) {
      observer.disconnect();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  // Evita deixar o observer ativo para sempre caso a interface não seja exibida.
  setTimeout(() => observer.disconnect(), 15000);
})();
