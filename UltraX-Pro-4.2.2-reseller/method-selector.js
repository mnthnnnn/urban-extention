/**
 * UltraX PRO - Method Selector Module
 * Gerencia a seleção manual de métodos de envio (intent)
 * Armazena a preferência no localStorage e comunica com o background script
 */

(function() {
  'use strict';

  const STORAGE_KEY = 'ultrax_selected_method';
  const QUOTA_STORAGE_KEY = 'ultrax_limited_method_quota';
  const DEFAULT_METHOD = 'visual_edit';
  const tr = (key, values) => window.UltraXI18n?.t(key, values) || key;
  const ENDPOINTS = {
    auto: 'v3', visual_edit: 'v3-visual-edit', fix_error: 'v3-fix-error'
  };

  // Métodos disponíveis com seus nomes amigáveis
  const METHODS = {
    turbo: { label: '⚡ UltraX Turbo', icon: '⚡', color: '#38bdf8' },
    deep_think: { label: '🧠 Deep Think', icon: '🧠', color: '#a855f7' },
    debug_refactor: { label: '🛠️ Bug Fix & Debug', icon: '🛠️', color: '#22c55e' },
    creative_ui: { label: '🎨 Creative UI & Design', icon: '🎨', color: '#ec4899' },
    visual_edit: { label: '⚡ UltraX Turbo', icon: '⚡', color: '#38bdf8' }
  };
  let lastRuntimeResult = null;
  const LEGACY_METHODS = { m0: 'turbo', m1: 'turbo', m2: 'debug_refactor', fix_error: 'debug_refactor', visual_edit: 'turbo', seo_fix: 'turbo' };
  const normalizeMethod = (method) => LEGACY_METHODS[method] || (METHODS[method] ? method : 'turbo');

  /**
   * Inicializa o seletor de método
   */
  function initMethodSelector() {
    const selectElement = document.getElementById('method-select');
    if (!selectElement) {
      console.warn('[MethodSelector] Elemento #method-select não encontrado');
      return;
    }

    // Carrega o método salvo do localStorage
    const storedMethod = normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
    const savedMethod = METHODS[storedMethod] ? storedMethod : DEFAULT_METHOD;
    if (savedMethod !== storedMethod) localStorage.setItem(STORAGE_KEY, savedMethod);
    selectElement.value = savedMethod;

    // Event listener para mudanças no seletor
    selectElement.addEventListener('change', function(e) {
      const selectedMethod = e.target.value;
      saveSelectedMethod(selectedMethod);
      notifyBackgroundOfMethodChange(selectedMethod);
      updateMethodIndicator(selectedMethod);
      updateRuntimeStatus({ state: 'selected', method: selectedMethod });
    });

    // Inicializa o indicador visual
    updateMethodIndicator(savedMethod);
    updateRuntimeStatus({ state: 'selected', method: savedMethod });
    // Mantém o service worker sincronizado mesmo após fechar/reabrir o painel.
    notifyBackgroundOfMethodChange(savedMethod);

    console.log('[MethodSelector] Inicializado com método:', savedMethod);
  }

  /**
   * Salva o método selecionado no localStorage
   */
  function saveSelectedMethod(method) {
    method = normalizeMethod(method);
    try {
      localStorage.setItem(STORAGE_KEY, method);
      // Persiste também no storage do service worker. O compositor nativo do
      // Lovable lê este valor para decidir entre Visual e Global.
      chrome.storage?.local?.set?.({ [STORAGE_KEY]: method });
      console.log('[MethodSelector] Método salvo:', method);
    } catch (err) {
      console.error('[MethodSelector] Erro ao salvar método:', err);
    }
  }

  /**
   * Notifica o background script sobre a mudança de método
   */
  function notifyBackgroundOfMethodChange(method) {
    method = normalizeMethod(method);
    try {
      chrome.runtime.sendMessage(
        { action: 'method_changed', selectedMethod: method },
        (response) => {
          if (chrome.runtime.lastError) {
            console.warn('[MethodSelector] Erro ao notificar background:', chrome.runtime.lastError);
          } else {
            console.log('[MethodSelector] Background notificado:', response);
          }
        }
      );
    } catch (err) {
      console.error('[MethodSelector] Erro ao enviar mensagem:', err);
    }
  }

  /**
   * Atualiza o indicador visual do método selecionado
   */
  function updateMethodIndicator(method) {
    const methodInfo = METHODS[method] || METHODS[DEFAULT_METHOD];
    const selectElement = document.getElementById('method-select');
    
    if (selectElement) {
      // Atualiza o atributo data para estilo dinâmico
      selectElement.setAttribute('data-method', method);
      
      // Atualiza o title para tooltip
      const label = methodInfo.label;
      selectElement.title = tr('sendMode', { label });
    }

    console.log('[MethodSelector] Indicador atualizado para:', method, methodInfo);
  }

  function ensureRuntimeStatus() {
    let status = document.getElementById('ultrax-method-runtime-status');
    if (status) return status;
    const group = document.querySelector('.method-selector-group');
    if (!group) return null;
    status = document.createElement('div');
    status.id = 'ultrax-method-runtime-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    group.appendChild(status);
    return status;
  }

  function renderStatus(status, title, subtitle) {
    status.replaceChildren();
    const dot = document.createElement('span');
    dot.className = 'ultrax-status-dot';
    const copy = document.createElement('span');
    copy.className = 'ultrax-status-copy';
    const main = document.createElement('strong');
    main.textContent = title;
    const sub = document.createElement('small');
    sub.textContent = subtitle;
    copy.append(main, sub);
    status.append(dot, copy);
  }

  function updateRuntimeStatus(result) {
    lastRuntimeResult = { ...result };
    const status = ensureRuntimeStatus();
    if (!status) return;
    const method = result.method || localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD;
    const label = (METHODS[method] || METHODS[DEFAULT_METHOD]).label;
    const endpoint = result.endpoint || ENDPOINTS[method] || ENDPOINTS[DEFAULT_METHOD];
    const isLimited = method === 'fix_error';
    const methodLimit = method === 'visual_edit' ? 100 : 10;
    const quota = result.quota || readStoredQuota(method);
    const blocked = result.code === 'DAILY_METHOD_LIMIT_REACHED' || result.state === 'blocked';
    status.className = `ultrax-method-runtime-status is-${blocked ? 'blocked' : (result.state || 'selected')}`;
    if (blocked) {
      const reset = formatResetTime(result.resets_at || quota?.resets_at);
      renderStatus(status, tr('paused'), tr('limitUsed', { limit: methodLimit, reset }));
      status.title = tr('sharedHelp');
      storeQuota(method, { used: methodLimit, remaining: 0, resets_at: result.resets_at || quota?.resets_at, blocked: true });
      return;
    }
    if (result.state === 'success') {
      if (Number.isFinite(Number(result.remaining))) {
        const used = Number(result.used ?? (methodLimit - Number(result.remaining)));
        const remaining = Number(result.remaining);
        const reset = formatResetTime(result.resets_at);
        storeQuota(method, { used, remaining, resets_at: result.resets_at, blocked: remaining <= 0 });
        renderStatus(status, tr('operational', { label: label.toUpperCase() }), method === 'visual_edit'
          ? tr('availableVisual', { remaining, reset })
          : tr('available', { remaining, reset }));
      } else {
        renderStatus(status, tr('operational', { label: label.toUpperCase() }), method === 'visual_edit' ? tr('unlimited') : tr('confirmed'));
      }
      status.title = tr('serverConfirmed');
    } else if (result.state === 'error') {
      renderStatus(status, tr('failed'), tr('retry', { label }));
      status.title = result.error || tr('serverNoConfirm');
    } else {
      if (method === 'visual_edit' && quota) {
        const reset = formatResetTime(quota.resets_at);
        renderStatus(status, 'ULTRAX MODE', tr('visualRemaining', { remaining: quota.remaining, reset }));
        if (quota.remaining <= 0) status.className = 'ultrax-method-runtime-status is-blocked';
      } else if (method === 'visual_edit') {
        renderStatus(status, 'ULTRAX MODE', tr('visualFull'));
      } else if (isLimited && quota) {
        const reset = formatResetTime(quota.resets_at);
        if (quota.remaining <= 0) {
          renderStatus(status, tr('paused'), tr('used10', { reset }));
        } else {
          renderStatus(status, label.toUpperCase(), tr('available', { remaining: quota.remaining, reset }));
        }
        if (quota.remaining <= 0) status.className = 'ultrax-method-runtime-status is-blocked';
      } else if (isLimited) {
        renderStatus(status, label.toUpperCase(), tr('quotaAvailable'));
      } else {
        renderStatus(status, label.toUpperCase(), tr('selectedReady'));
      }
      status.title = tr('greenConfirm');
    }
  }

  function formatResetTime(value) {
    if (!value) return tr('within24h');
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return tr('within24h');
    return date.toLocaleString(window.UltraXI18n?.locale === 'pt' ? 'pt-BR' : window.UltraXI18n?.locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  function readStoredQuota(method) {
    try {
      const key = method === 'visual_edit' ? `${QUOTA_STORAGE_KEY}_visual` : QUOTA_STORAGE_KEY;
      const quota = JSON.parse(localStorage.getItem(key) || 'null');
      if (!quota) return null;
      if (quota.resets_at && new Date(quota.resets_at).getTime() <= Date.now()) {
        localStorage.removeItem(key);
        return null;
      }
      return quota;
    } catch (_) { return null; }
  }

  function storeQuota(method, quota) {
    try {
      const key = method === 'visual_edit' ? `${QUOTA_STORAGE_KEY}_visual` : QUOTA_STORAGE_KEY;
      localStorage.setItem(key, JSON.stringify(quota));
    } catch (_) {}
  }

  window.reportUltraXMethodResult = function(result) {
    const response = result?.response || {};
    const quotaSource = result?.quota || response;
    updateRuntimeStatus({
      state: result?.code === 'DAILY_METHOD_LIMIT_REACHED' || quotaSource?.code === 'DAILY_METHOD_LIMIT_REACHED'
        ? 'blocked'
        : (result?.ok === false ? 'error' : 'success'),
      method: result?.method || response.selected_method,
      endpoint: result?.endpoint || response.ultrax_endpoint_slug,
      status: result?.status || response.status,
      error: result?.error || quotaSource?.error,
      code: result?.code || quotaSource?.code,
      used: result?.used ?? quotaSource?.used,
      remaining: result?.remaining ?? quotaSource?.remaining,
      resets_at: result?.resets_at || quotaSource?.resets_at,
      quota: quotaSource
    });
  };

  chrome.runtime.onMessage.addListener((message) => {
    if (message?.action === 'ultrax_method_execution_result') window.reportUltraXMethodResult(message.result);
  });
  window.addEventListener('ultrax:i18n-changed', () => {
    const method = normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
    updateMethodIndicator(method);
    updateRuntimeStatus(lastRuntimeResult || { state: 'selected', method });
  });

  /**
   * Retorna o método selecionado atualmente
   */
  window.getSelectedMethod = function() {
    return normalizeMethod(localStorage.getItem(STORAGE_KEY) || DEFAULT_METHOD);
  };

  /**
   * Define o método selecionado programaticamente
   */
  window.setSelectedMethod = function(method) {
    const selectElement = document.getElementById('method-select');
    if (selectElement && METHODS[method]) {
      selectElement.value = method;
      saveSelectedMethod(method);
      updateMethodIndicator(method);
      notifyBackgroundOfMethodChange(method);
      updateRuntimeStatus({ state: 'selected', method });
      return true;
    }
    return false;
  };

  /**
   * Retorna informações sobre um método
   */
  window.getMethodInfo = function(method) {
    return METHODS[method] || null;
  };

  /**
   * Retorna lista de todos os métodos disponíveis
   */
  window.getAvailableMethods = function() {
    return Object.keys(METHODS).map(key => ({
      id: key,
      ...METHODS[key]
    }));
  };

  // Inicializa quando o DOM está pronto
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMethodSelector);
  } else {
    initMethodSelector();
  }

  console.log('[MethodSelector] Módulo carregado');
})();
