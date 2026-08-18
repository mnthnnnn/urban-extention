(function () {
  'use strict';
  const STORAGE_KEY = 'ultrax_selected_method';
  const ACTIONS = { pt: 'Executar', en: 'Run', es: 'Ejecutar' };
  const METHODS = { 
    turbo: 'UltraX Turbo', 
    deep_think: 'Deep Think', 
    debug_refactor: 'Bug Fix & Debug', 
    creative_ui: 'Creative UI',
    visual_edit: 'UltraX Turbo' 
  };
  const VISUAL_EDIT_LABEL = /^(?:edi[cç][aã]o visual|visual edits?|edici[oó]n visual)$/i;
  const VISUAL_EDIT_BRAND = 'UltraX - Mode';
  const VALID_LABELS = new Set(Object.values(ACTIONS).flatMap((action) => Object.values(METHODS).map((method) => `${action} ${method}`)));
  let selectedMethod = 'visual_edit';
  let selectedLocale = 'en';
  let timer = 0;

  const labelFor = (method) => `${ACTIONS[selectedLocale] || ACTIONS.en} ${METHODS[method] || METHODS.visual_edit}`;

  function updateLabels() {
    timer = 0;
    const nextLabel = labelFor(selectedMethod);
    document.querySelectorAll('button,[role="button"],[role="menuitem"],[data-radix-collection-item]').forEach((element) => {
      const current = (element.textContent || '').trim();
      if (VISUAL_EDIT_LABEL.test(current)) {
        const textNodes = Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
        if (textNodes.length === 1) textNodes[0].nodeValue = VISUAL_EDIT_BRAND;
        else if (element.children.length === 0) element.textContent = VISUAL_EDIT_BRAND;
        else {
          const leaf = Array.from(element.querySelectorAll('span,div')).find((node) =>
            node.children.length === 0 && VISUAL_EDIT_LABEL.test((node.textContent || '').trim())
          );
          if (leaf) leaf.textContent = VISUAL_EDIT_BRAND;
        }
        return;
      }
      if (!VALID_LABELS.has(current)) return;
      const textNodes = Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE);
      if (textNodes.length === 1) textNodes[0].nodeValue = nextLabel;
      else if (element.children.length === 0) element.textContent = nextLabel;
    });
  }

  function scheduleUpdate() {
    if (!timer) timer = window.setTimeout(updateLabels, 750);
  }

  function applyMethod(method) {
    selectedMethod = METHODS[method] ? method : 'visual_edit';
    scheduleUpdate();
  }

  chrome.storage.local.get([STORAGE_KEY, LOCALE_KEY], (value) => {
    selectedLocale = ACTIONS[value[LOCALE_KEY]] ? value[LOCALE_KEY] : 'en';
    applyMethod(value[STORAGE_KEY] || 'visual_edit');
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) applyMethod(changes[STORAGE_KEY].newValue);
    if (area === 'local' && changes[LOCALE_KEY]) {
      selectedLocale = ACTIONS[changes[LOCALE_KEY].newValue] ? changes[LOCALE_KEY].newValue : 'en';
      scheduleUpdate();
    }
  });

  new MutationObserver(scheduleUpdate).observe(document.documentElement, {
    childList: true,
    characterData: true,
    subtree: true
  });
})();
