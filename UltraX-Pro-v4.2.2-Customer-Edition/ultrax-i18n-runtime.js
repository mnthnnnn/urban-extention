(function () {
  'use strict';

  const i18n = () => window.UltraXI18n;
  const t = (key, values) => i18n()?.t(key, values) || key;
  let applying = false;

  const UI_EXCLUSIONS = [
    'textarea', 'input', 'option', 'code', 'pre',
    '.chat-message', '.message-bubble', '.chat-bubble', '.user-message', '.assistant-message',
    '[data-message-id]', '[data-ultrax-user-content]', '.ultrax-live-suggestion span'
  ].join(',');

  const SELECTORS = {
    introTagline: '.intro-copy small', skip: '#intro-skip', secureAccess: '.hero-access-chip',
    licenseEyebrow: '.license-eyebrow', welcomeBack: '.license-welcome h2', licenseIntro: '.license-welcome p',
    licenseLabel: 'label[for="license-input"]', activateLicense: '#btn-activate-text', protectedSession: '.secure-text',
    intelligenceSuite: '.card-brand-copy small', lovableUnlimited: '.license-footer span:nth-of-type(2)',
    aiCodingAssistant: '.hero-sub', poweredBy: '.footer-powered', empty: '#chat-empty .empty-text',
    message: '.input-label', mode: '.method-label', placeholder: '#msg-input',
    quickGuide: '.ultrax-tutorial-kicker', tutorialTitle: '#ultrax-tutorial-title',
    premiumFirst: '.ultrax-tutorial-alert strong', premiumIntro: '.ultrax-tutorial-alert span',
    step1Title: '.ultrax-tutorial-steps li:nth-child(1) b', step1: '.ultrax-tutorial-steps li:nth-child(1) span',
    step2Title: '.ultrax-tutorial-steps li:nth-child(2) b', step2: '.ultrax-tutorial-steps li:nth-child(2) span',
    step3Title: '.ultrax-tutorial-steps li:nth-child(3) b', step3: '.ultrax-tutorial-steps li:nth-child(3) span',
    limitTitle: '.ultrax-tutorial-limit strong', visualLimit: '.ultrax-tutorial-limit p:nth-of-type(1)',
    limit1: '.ultrax-tutorial-limit p:nth-of-type(2)', limit2: '.ultrax-tutorial-limit p:nth-of-type(3)',
    emergencyTitle: '.ultrax-tutorial-emergency strong', emergency1: '.ultrax-tutorial-emergency p:nth-of-type(1)',
    emergency2: '.ultrax-tutorial-emergency p:nth-of-type(2)', understood: '#ultrax-tutorial-understood',
    suggestionsTitle: '.sidebar-drawer[data-drawer="suggestions"] h2, .sidebar-drawer.suggestions h2',
    suggestionsDescription: '.sidebar-drawer[data-drawer="suggestions"] .drawer-description, .sidebar-drawer.suggestions .drawer-description'
  };

  const ATTRS = [
    ['#intro-skip', 'aria-label', 'skip'], ['.intro-cinematic-frame', 'aria-label', 'introAria'],
    ['#btn-attach', 'title', 'attachFile'], ['#btn-attach', 'aria-label', 'attachFile'],
    ['#btn-mic', 'title', 'microphone'], ['#btn-mic', 'aria-label', 'microphone'],
    ['#ultrax-tutorial-close', 'aria-label', 'closeTutorial'],
    ['#nav-method-tutorial', 'data-tip', 'tutorialTip'], ['#nav-method-tutorial', 'aria-label', 'tutorialAria'],
    ['#nav-chat', 'data-tip', 'chatTip'], ['#nav-settings', 'data-tip', 'settingsTip'],
    ['#nav-tools', 'data-tip', 'toolsTip'], ['#nav-fav', 'data-tip', 'favoritesTip'],
    ['#nav-send', 'data-tip', 'sendProjectTip'], ['#nav-publish', 'data-tip', 'publishTip'],
    ['#nav-download', 'data-tip', 'downloadTip'], ['#nav-reset', 'data-tip', 'resetTip'],
    ['#nav-suggestions', 'data-tip', 'suggestionsTip'], ['#nav-mask-toggle', 'data-tip', 'maskDisableTip'],
    ['#nav-logout', 'data-tip', 'logoutTip'], ['#nav-whatsapp', 'data-tip', 'whatsappTip']
  ];

  const EXTRA = {
    pt: {
      'Settings': 'Configurações', 'Tools': 'Ferramentas', 'Favorites': 'Favoritos', 'Notes': 'Notas', 'Store': 'Loja',
      'Create project': 'Criar projeto', 'Project name': 'Nome do projeto', 'What would you like to create?': 'O que deseja criar?',
      'Refresh suggestions': 'Atualizar sugestões', 'Close': 'Fechar', 'Cancel': 'Cancelar', 'Save': 'Salvar', 'Delete': 'Excluir',
      'Loading...': 'Carregando...', 'No results found.': 'Nenhum resultado encontrado.'
    },
    en: {
      'Configurações': 'Settings', 'Ferramentas': 'Tools', 'Favoritos': 'Favorites', 'Notas': 'Notes', 'Loja': 'Store',
      'Criar projeto': 'Create project', 'Nome do projeto': 'Project name', 'O que deseja criar?': 'What would you like to create?',
      'Atualizar sugestões': 'Refresh suggestions', 'Fechar': 'Close', 'Cancelar': 'Cancel', 'Salvar': 'Save', 'Excluir': 'Delete',
      'Carregando...': 'Loading...', 'Nenhum resultado encontrado.': 'No results found.'
    },
    es: {
      'Settings': 'Configuración', 'Configurações': 'Configuración', 'Tools': 'Herramientas', 'Ferramentas': 'Herramientas',
      'Favorites': 'Favoritos', 'Notes': 'Notas', 'Store': 'Tienda', 'Loja': 'Tienda',
      'Create project': 'Crear proyecto', 'Criar projeto': 'Crear proyecto', 'Project name': 'Nombre del proyecto', 'Nome do projeto': 'Nombre del proyecto',
      'What would you like to create?': '¿Qué deseas crear?', 'O que deseja criar?': '¿Qué deseas crear?',
      'Refresh suggestions': 'Actualizar sugerencias', 'Atualizar sugestões': 'Actualizar sugerencias',
      'Close': 'Cerrar', 'Fechar': 'Cerrar', 'Cancel': 'Cancelar', 'Save': 'Guardar', 'Salvar': 'Guardar', 'Delete': 'Eliminar', 'Excluir': 'Eliminar',
      'Loading...': 'Cargando...', 'Carregando...': 'Cargando...', 'No results found.': 'No se encontraron resultados.', 'Nenhum resultado encontrado.': 'No se encontraron resultados.'
    }
  };

  function repairMojibake(value) {
    const text = String(value || '');
    if (!/[ÃÂâð]/.test(text)) return text;
    try { return decodeURIComponent(escape(text)); } catch (_) { return text; }
  }

  function buildKnownMap() {
    const api = i18n();
    const map = new Map();
    if (!api?.catalog) return map;
    for (const [language, messages] of Object.entries(api.catalog)) {
      for (const [key, value] of Object.entries(messages)) {
        if (!String(value).includes('{') && String(value).length < 180) map.set(repairMojibake(value).trim(), key);
      }
    }
    return map;
  }

  function setText(selector, key) {
    const value = t(key);
    document.querySelectorAll(selector).forEach((node) => { if (node.textContent !== value) node.textContent = value; });
  }

  function setOptimizeLabel() {
    const button = document.getElementById('btn-ai-optimize');
    if (!button) return;
    const textNode = [...button.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (textNode) {
      if (textNode.nodeValue !== ` ${t('optimize')}`) textNode.nodeValue = ` ${t('optimize')}`;
    } else {
      button.append(document.createTextNode(` ${t('optimize')}`));
    }
  }

  function renderPicker(slot) {
    if (!slot) return;
    let picker = slot.querySelector('.ultrax-language-picker-v2');
    if (!picker) {
      picker = document.createElement('div');
      picker.className = 'ultrax-language-picker-v2';
      picker.setAttribute('role', 'group');
      slot.replaceChildren(picker);
      [['pt', 'PT'], ['en', 'EN'], ['es', 'ES']].forEach(([locale, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.ultraxLang = locale;
        button.textContent = label;
        button.addEventListener('click', () => i18n()?.setLocale(locale, { manual: true }));
        picker.appendChild(button);
      });
    }
    picker.setAttribute('aria-label', t('languageAria'));
    picker.querySelectorAll('[data-ultrax-lang]').forEach((button) => {
      const active = button.dataset.ultraxLang === i18n()?.locale;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
      button.title = i18n()?.catalog?.[button.dataset.ultraxLang]?.languageName || button.textContent;
    });
  }

  function translateExactText(root = document.body) {
    if (!root) return;
    const known = buildKnownMap();
    const extra = EXTRA[i18n()?.locale] || {};
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const parent = node.parentElement;
      if (!parent || parent.closest(UI_EXCLUSIONS)) continue;
      const raw = node.nodeValue || '';
      const lead = raw.match(/^\s*/)?.[0] || '';
      const tail = raw.match(/\s*$/)?.[0] || '';
      const clean = repairMojibake(raw).trim();
      if (!clean || clean.length > 180) continue;
      const key = known.get(clean);
      const translated = key ? t(key) : extra[clean];
      if (translated && translated !== clean) node.nodeValue = `${lead}${translated}${tail}`;
    }
  }

  function translateDynamicPanels() {
    const locale = i18n()?.locale || 'en';
    document.querySelectorAll('.uxcp-title, #ultrax-create-project-title').forEach((node) => { if (node.textContent !== t('createProject')) node.textContent = t('createProject'); });
    document.querySelectorAll('.uxcp-subtitle').forEach((node) => { if (node.textContent !== t('createProjectSubtitle')) node.textContent = t('createProjectSubtitle'); });
    document.querySelectorAll('.uxcp-close, .ux-wa-close').forEach((node) => { node.setAttribute('aria-label', t('close')); });

    const wa = document.getElementById('ux-wa-modal');
    if (wa) {
      const messages = {
        pt: ['Conecta como aparelho adicional', 'Não conectado', 'Conectado e aguardando comandos', 'Gerar código QR', 'Desconectar', 'Como usar'],
        en: ['Connect as a linked device', 'Not connected', 'Connected and waiting for commands', 'Generate QR Code', 'Disconnect', 'How to use'],
        es: ['Conecta como dispositivo vinculado', 'No conectado', 'Conectado y esperando comandos', 'Generar código QR', 'Desconectar', 'Cómo usar']
      }[locale];
      const set = (selector, value) => { const node = wa.querySelector(selector); if (node && node.textContent !== value) node.textContent = value; };
      set('.ux-wa-title small', messages[0]);
      if (!wa.querySelector('#ux-wa-status')?.classList.contains('is-on')) set('#ux-wa-status span:last-child', messages[1]);
      else set('#ux-wa-status span:last-child', messages[2]);
      set('#ux-wa-generate', messages[3]); set('#ux-wa-unlink', messages[4]); set('#ux-wa-tutorial-toggle', `? ${messages[5]}`);
    }
  }

  function apply() {
    if (applying || !i18n()) return;
    applying = true;
    try {
      for (const [key, selector] of Object.entries(SELECTORS)) setText(selector, key);
      for (const [selector, attribute, key] of ATTRS) document.querySelectorAll(selector).forEach((node) => { const value = t(key); if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value); });
      const input = document.getElementById('msg-input'); if (input) input.placeholder = t('placeholder');
      setOptimizeLabel();
      renderPicker(document.getElementById('license-language-slot'));
      renderPicker(document.getElementById('main-language-slot'));
      translateDynamicPanels();
      translateExactText(document.body);
      document.title = 'UltraX';
    } finally { applying = false; }
  }

  const style = document.createElement('style');
  style.id = 'ultrax-i18n-v2-style';
  style.textContent = `.ultrax-language-picker-v2{display:flex;align-items:center;gap:2px;padding:2px;border:1px solid rgba(168,85,247,.32);border-radius:999px;background:rgba(5,2,12,.75)}.ultrax-language-picker-v2 button{min-width:27px;height:22px;padding:0 6px;border:0;border-radius:999px;background:transparent;color:rgba(255,255,255,.58);font:800 9px/1 Inter,sans-serif;cursor:pointer}.ultrax-language-picker-v2 button:hover{color:#fff;background:rgba(168,85,247,.18)}.ultrax-language-picker-v2 button.is-active{color:#fff;background:linear-gradient(135deg,#7c3aed,#a855f7);box-shadow:0 0 12px rgba(168,85,247,.3)}`;
  document.head.appendChild(style);

  window.addEventListener('ultrax:i18n-changed', () => {
    // The WhatsApp panel builds part of its tutorial when it opens. Rebuild it
    // after a manual language change so every paragraph follows the new locale.
    document.getElementById('ux-wa-modal')?.remove();
    apply();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply, { once: true }); else apply();
  new MutationObserver((mutations) => {
    if (applying || !mutations.some((mutation) => mutation.type === 'childList' && mutation.addedNodes.length)) return;
    queueMicrotask(apply);
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
