(() => {
  'use strict';
  const t = (key, fallback = '') => chrome.i18n?.getMessage(key) || fallback;
  const browserLanguage = String(chrome.i18n?.getUILanguage?.() || 'en').toLowerCase();
  document.documentElement.lang = browserLanguage.startsWith('pt') ? 'pt-BR' : browserLanguage.startsWith('es') ? 'es' : 'en';
  document.title = t('microphonePageTitle', 'UltraX — Microphone permission');
  const set = (id, key, fallback) => {
    const node = document.getElementById(id);
    if (node) node.textContent = t(key, fallback);
  };
  set('microphone-eyebrow', 'microphoneEyebrow', 'SECURE AUTHORIZATION');
  set('microphone-title', 'microphoneTitle', 'Allow microphone');
  set('permission-description', 'microphoneDescription', 'UltraX uses the microphone only during dictation to convert your voice into text.');
  set('permission-status', 'microphoneInstruction', 'Click below and choose Allow in the Chrome prompt.');
  set('allow-microphone', 'microphoneAllow', 'Allow microphone');
  set('microphone-privacy', 'microphonePrivacy', 'Audio is not stored by the extension.');
})();
