(() => {
  'use strict';

  const NAV_ID = 'nav-suggestions';
  const normalize = (value) => String(value || '').replace(/\s+/g, ' ').trim();

  function currentLanguage() {
    const selected = normalize(window.UltraXI18n?.locale).toLowerCase();
    if (selected === 'en' || selected === 'es' || selected === 'pt') return selected;
    const htmlLanguage = normalize(document.documentElement.lang).toLowerCase();
    if (htmlLanguage.startsWith('en')) return 'en';
    if (htmlLanguage.startsWith('es')) return 'es';
    return 'pt';
  }

  function copy() {
    const language = currentLanguage();
    const fallback = {
      pt: { loading: 'Lendo sugestões do Lovable…', empty: 'Nenhuma sugestão visível foi encontrada acima do chat principal.', error: 'Não foi possível ler a página do Lovable. Recarregue a página e tente novamente.', count: (n) => `${n} sugestão${n === 1 ? '' : 'ões'} encontrada${n === 1 ? '' : 's'}`, use: 'Usar' },
      en: { loading: 'Reading Lovable suggestions…', empty: 'No visible suggestion was found above the main chat.', error: 'Could not read the Lovable page. Reload it and try again.', count: (n) => `${n} suggestion${n === 1 ? '' : 's'} found`, use: 'Use' },
      es: { loading: 'Leyendo sugerencias de Lovable…', empty: 'No se encontró ninguna sugerencia visible encima del chat principal.', error: 'No fue posible leer la página de Lovable. Recárgala e inténtalo de nuevo.', count: (n) => `${n} sugerencia${n === 1 ? '' : 's'} encontrada${n === 1 ? '' : 's'}`, use: 'Usar' }
    }[language] || {};
    const tr = (key, values) => window.UltraXI18n?.t(key, values);
    return {
      loading: tr('suggestionsLoading') || fallback.loading,
      empty: tr('suggestionsEmpty') || fallback.empty,
      error: tr('suggestionsError') || fallback.error,
      count: (n) => tr(n === 1 ? 'suggestionsOne' : 'suggestionsMany', { count: n }) || fallback.count(n),
      use: tr('useSuggestion') || fallback.use,
    };
  }

  function getDrawer() {
    const drawers = [...document.querySelectorAll('.sidebar-drawer')];
    return drawers.find((drawer) => /sugest|suggest|sugerenc/i.test(normalize(drawer.textContent))) || drawers.at(-1) || null;
  }

  function state(drawer, message, isError = false, stateKey = 'empty') {
    if (!drawer) return;
    drawer.querySelector('.ultrax-suggestions-results')?.remove();
    const element = document.createElement('div');
    element.className = `ultrax-suggestions-results ultrax-suggestions-state${isError ? ' is-error' : ''}`;
    element.dataset.ultraxSuggestionsState = stateKey;
    element.textContent = message;
    (drawer.querySelector('.sidebar-drawer-content') || drawer).appendChild(element);
  }

  function fillMessage(text) {
    const input = document.getElementById('msg-input');
    if (!input) return;
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set ||
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    if (setter) setter.call(input, text);
    else input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('nav-chat')?.click();
    setTimeout(() => input.focus(), 80);
  }

  function render(drawer, suggestions) {
    if (!drawer) return;
    drawer.querySelector('.ultrax-suggestions-results')?.remove();
    const labels = copy();
    if (!suggestions.length) return state(drawer, labels.empty, false, 'empty');

    const results = document.createElement('div');
    results.className = 'ultrax-suggestions-results';
    const summary = document.createElement('div');
    summary.className = 'ultrax-suggestions-summary';
    summary.textContent = labels.count(suggestions.length);
    const list = document.createElement('div');
    list.className = 'ultrax-live-suggestions-list';
    suggestions.forEach((text) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ultrax-live-suggestion';
      const label = document.createElement('span');
      label.textContent = text;
      const action = document.createElement('strong');
      action.textContent = labels.use;
      button.append(label, action);
      button.addEventListener('click', () => fillMessage(text));
      list.appendChild(button);
    });
    results.append(summary, list);
    (drawer.querySelector('.sidebar-drawer-content') || drawer).appendChild(results);
  }

  async function readSuggestions() {
    const drawer = getDrawer();
    state(drawer, copy().loading, false, 'loading');
    try {
      const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      const tab = tabs.find((item) => /^https:\/\/([^.]+\.)?lovable\.(dev|app)\//i.test(item.url || ''));
      if (!tab?.id) throw new Error('lovable-tab-not-found');
      const injected = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
          const visible = (element) => {
            if (!(element instanceof HTMLElement)) return false;
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return rect.width > 18 && rect.height > 12 && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0;
          };
          const ignored = /^(?:preview|details|publish|share|build|construir|planejar|mostrar mais|ver problemas|revisar seo|revise seu seo|adicionar referência|reutilize trabalho de outros projetos|edição visual|visual edits?|stopped|thinking|building preview|enviar|send|fechar|close|cancelar|cancel)$/i;
          const composerCandidates = [...document.querySelectorAll('textarea,[contenteditable="true"],[role="textbox"]')].filter(visible);
          const composer = composerCandidates.find((element) => /pergunte|mensagem|message|prompt|comando|command|fila/i.test(clean(element.getAttribute('placeholder')) + ' ' + clean(element.getAttribute('aria-label')))) || composerCandidates.at(-1);
          if (!composer) return [];
          const composerRect = composer.getBoundingClientRect();
          const leftBoundary = Math.max(0, composerRect.left - 32);
          const rightBoundary = Math.min(innerWidth, composerRect.right + 32);
          const candidates = [];
          for (const element of document.querySelectorAll('button')) {
            if (!visible(element) || element.closest('#ultrax-floating-panel-icon')) continue;
            const rect = element.getBoundingClientRect();
            const gap = composerRect.top - rect.bottom;
            if (gap < 4 || gap > 125 || rect.right < leftBoundary || rect.left > rightBoundary) continue;
            if (rect.width < 55 || rect.width > 230 || rect.height < 18 || rect.height > 34) continue;
            const text = clean(element.innerText || element.textContent || element.getAttribute('aria-label'));
            if (text.length < 8 || text.length > 64 || ignored.test(text) || /ultrax/i.test(text)) continue;
            if (element.querySelector('textarea,input,[contenteditable="true"]')) continue;
            candidates.push({ text, left: rect.left, row: Math.round((rect.top + rect.height / 2) / 6) * 6, gap });
          }
          const rows = new Map();
          candidates.forEach((item) => {
            const row = rows.get(item.row) || [];
            row.push(item);
            rows.set(item.row, row);
          });
          const selectedRow = [...rows.values()]
            .filter((row) => row.length >= 2)
            .sort((a, b) => Math.min(...a.map((item) => item.gap)) - Math.min(...b.map((item) => item.gap)))[0] || [];
          return [...new Set(selectedRow.sort((a, b) => a.left - b.left).map((item) => item.text))].slice(0, 8);
        }
      });
      render(getDrawer(), Array.isArray(injected?.[0]?.result) ? injected[0].result : []);
    } catch (_) {
      state(getDrawer(), copy().error, true, 'error');
    }
  }

  function bindDrawer() {
    const drawer = getDrawer();
    if (!drawer) return false;
    const refresh = [...drawer.querySelectorAll('button')].find((button) => /atualizar|refresh|actualizar/i.test(normalize(button.textContent)));
    if (refresh && !refresh.dataset.ultraxSuggestionsBound) {
      refresh.dataset.ultraxSuggestionsBound = '1';
      refresh.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        readSuggestions();
      }, true);
    }
    return true;
  }

  function openSuggestions() {
    let attempts = 0;
    const waitForDrawer = setInterval(() => {
      attempts += 1;
      if (bindDrawer()) {
        clearInterval(waitForDrawer);
        readSuggestions();
      } else if (attempts >= 20) clearInterval(waitForDrawer);
    }, 75);
  }

  function init() {
    const nav = document.getElementById(NAV_ID);
    if (!nav || nav.dataset.ultraxSuggestionsV2) return;
    nav.dataset.ultraxSuggestionsV2 = '1';
    nav.addEventListener('click', openSuggestions);
    new MutationObserver(bindDrawer).observe(document.body, { childList: true, subtree: true });
  }

  window.addEventListener('ultrax:i18n-changed', () => {
    const drawer = getDrawer();
    if (!drawer) return;
    const labels = copy();
    const stateNode = drawer.querySelector('.ultrax-suggestions-state');
    if (stateNode) {
      const key = stateNode.dataset.ultraxSuggestionsState || 'empty';
      stateNode.textContent = labels[key] || labels.empty;
    }
    const buttons = [...drawer.querySelectorAll('.ultrax-live-suggestion')];
    const summary = drawer.querySelector('.ultrax-suggestions-summary');
    if (summary && buttons.length) summary.textContent = labels.count(buttons.length);
    buttons.forEach((button) => { const action = button.querySelector('strong'); if (action) action.textContent = labels.use; });
  });

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init, { once: true }) : init();
})();
