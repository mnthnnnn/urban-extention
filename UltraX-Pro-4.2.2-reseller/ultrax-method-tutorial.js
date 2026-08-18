(function () {
  'use strict';
  const overlay = document.getElementById('ultrax-method-tutorial');
  const openButton = document.getElementById('nav-method-tutorial');
  const closeButton = document.getElementById('ultrax-tutorial-close');
  const understoodButton = document.getElementById('ultrax-tutorial-understood');
  if (!overlay || !openButton) return;

  function openTutorial() {
    overlay.hidden = false;
    document.body.classList.add('ultrax-tutorial-open');
    closeButton?.focus();
  }
  function closeTutorial() {
    overlay.hidden = true;
    document.body.classList.remove('ultrax-tutorial-open');
    openButton.focus();
  }

  openButton.addEventListener('click', openTutorial);
  closeButton?.addEventListener('click', closeTutorial);
  understoodButton?.addEventListener('click', function () {
    window.setSelectedMethod?.('visual_edit');
    closeTutorial();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeTutorial();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !overlay.hidden) closeTutorial();
  });
})();
