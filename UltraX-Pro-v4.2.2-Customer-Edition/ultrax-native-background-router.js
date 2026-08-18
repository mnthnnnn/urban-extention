(() => {
  "use strict";
  if (globalThis.__ultraxNativeBackgroundRouter) return;
  globalThis.__ultraxNativeBackgroundRouter = true;

  const base = "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1";
  const routeCode = (value) => ({ m0: "0", visual_edit: "0", m1: "0", seo_fix: "0", m2: "2", fix_error: "2" }[value] || "0");
  const getStorage = () => new Promise((resolve) => chrome.storage.local.get(null, (value) => resolve(value || {})));
  const setStorage = (value) => new Promise((resolve) => chrome.storage.local.set(value, resolve));
  const backgroundMessages = {
    pt: { secureSessionFailed: 'Falha ao iniciar sessão segura.', emptyMessage: 'Mensagem vazia.' },
    en: { secureSessionFailed: 'Could not start a secure session.', emptyMessage: 'Empty message.' },
    es: { secureSessionFailed: 'No se pudo iniciar una sesión segura.', emptyMessage: 'Mensaje vacío.' },
  };
  const normalizeLocale = (value) => String(value || '').toLowerCase().startsWith('pt') ? 'pt' : String(value || '').toLowerCase().startsWith('es') ? 'es' : 'en';
  const tr = (key, fallback, locale) => backgroundMessages[normalizeLocale(locale || chrome.i18n?.getUILanguage?.())]?.[key] || chrome.i18n?.getMessage(key) || fallback;
  const first = (...values) => values.map((value) => String(value || "").trim()).find(Boolean) || "";
  const projectFromUrl = (value) => {
    const match = String(value || "").match(/\/projects\/([0-9a-f-]{36})/i);
    return match?.[1] || "";
  };

  async function recoverDirectContext() {
    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs.find((item) => /https:\/\/([^.]+\.)?lovable\.dev\//i.test(item.url || ""));
    if (!tab?.id) return {};
    const execution = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      func: () => {
        const projectId = location.href.match(/\/projects\/([0-9a-f-]{36})/i)?.[1] || "";
        const candidates = [];
        const collect = (storage) => {
          try {
            for (let index = 0; index < storage.length; index += 1) {
              const value = String(storage.getItem(storage.key(index)) || "");
              const matches = value.match(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g) || [];
              candidates.push(...matches);
            }
          } catch (_) {}
        };
        collect(localStorage);
        collect(sessionStorage);
        const decode = (token) => {
          try {
            const value = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
            return JSON.parse(atob(value.padEnd(value.length + (4 - value.length % 4) % 4, "=")));
          } catch (_) { return {}; }
        };
        const unique = [...new Set(candidates)];
        const token = unique.sort((left, right) => {
          const a = decode(left), b = decode(right);
          const score = (payload) => (payload.access_type === "project" ? 4 : 0) + (payload.project_id === projectId ? 3 : 0) + (payload.exp ? 1 : 0);
          return score(b) - score(a);
        })[0] || "";
        return { token, projectId };
      },
    });
    return execution?.[0]?.result || {};
  }

  async function ensureSession(stored, params, context, headers) {
    const session = first(stored.ultrax_session_id);
    const expiry = Date.parse(stored.ultrax_session_expires_at || "");
    if (session && Number.isFinite(expiry) && expiry > Date.now() + 60000) return session;

    const bind = await fetch(`${base}/ultrax-session-bind`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        licenseKey: first(stored.license_key, stored.license_id),
        deviceId: first(stored.device_id),
        current_project_id: first(params.project_id, params.projectId, context.project_id, stored.current_project_id),
        current_workspace_id: first(stored.current_workspace_id),
        captured_lovable_token: first(stored.captured_lovable_token, stored.captured_lovable_token_v2),
        captured_auth_token: first(stored.captured_auth_token),
        captured_browser_session_id: first(stored.captured_browser_session_id),
        captured_client_git_sha: first(stored.captured_client_git_sha),
        current_lovable_url: first(stored.current_lovable_url),
      }),
    });
    const data = await bind.json().catch(() => ({}));
    if (!bind.ok || !data?.ultraxSessionId) throw new Error(data?.error || data?.message || tr('secureSessionFailed', 'Could not start a secure session.', stored.ultrax_ui_locale));
    await setStorage({ ultrax_session_id: String(data.ultraxSessionId), ultrax_session_expires_at: String(data.expiresAt || "") });
    return String(data.ultraxSessionId);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "ULTRAX_EDGE_ACTION" || message?.action !== "send_message") return false;
    message.type = "ULTRAX_NATIVE_ROUTED";
    message.action = "ULTRAX_NATIVE_ROUTED";

    (async () => {
      const stored = await getStorage();
      const params = message.params && typeof message.params === "object" ? message.params : {};
      const context = message.context && typeof message.context === "object" ? message.context : {};
      const text = first(params.message, params.user_prompt);
      const license = first(stored.license_key, stored.license_id);
      const device = first(stored.device_id);
      if (!text && !params.file_refs?.length && !params.files_inline?.length) throw new Error(tr('emptyMessage', 'Empty message.', stored.ultrax_ui_locale));
      const headers = {
        "Content-Type": "application/json",
        "x-extension-id": chrome.runtime.id,
        "x-extension-version": chrome.runtime.getManifest().version,
        ...(license ? { "x-ultrax-license-key": license } : {}),
        ...(device ? { "x-ultrax-device-id": device } : {}),
      };
      // O método anexado ao envio é a fonte principal. O storage fica como
      // fallback para mensagens antigas, evitando que uma seleção anterior de
      // Global desvie um envio atual do UltraX Mode.
      const selectedRoute = routeCode(
        params.selectedMethod ||
        params.selected_method ||
        params.method ||
        message.selectedMethod ||
        message.selected_method ||
        message.method ||
        stored.ultrax_selected_method
      );
      if (selectedRoute === "0") {
        const recovered = await recoverDirectContext();
        const directBody = {
          ...params,
          message: text,
          token: first(params.token, params.token_lovable, params.lovableToken, stored.captured_lovable_token, stored.captured_lovable_token_v2, stored.captured_auth_token, recovered.token),
          projectId: first(params.projectId, params.project_id, context.project_id, stored.current_project_id, projectFromUrl(stored.current_lovable_url), recovered.projectId),
          licenseKey: license,
          license_key: license,
          deviceId: device,
          device_id: device,
          current_page: first(params.current_page, stored.current_lovable_url),
        };
        const response = await fetch(`${base}/v3-visual-edit`, { method: "POST", headers, body: JSON.stringify(directBody) });
        const data = await response.json().catch(() => ({}));
        const confirmed = response.ok && data?.ok !== false && data?.success !== false;
        if (!confirmed) throw new Error(data?.error || data?.message || `Falha HTTP ${response.status}.`);
        return { ok: true, success: true, status: data?.status || response.status, response: data, data };
      }
      const sessionId = await ensureSession(stored, params, context, headers);
      const envelope = {
        session_id: sessionId,
        request_id: `uxr_${crypto.randomUUID().replaceAll("-", "")}`,
        route: selectedRoute,
        params: {
          message: text,
          file_refs: Array.isArray(params.file_refs) ? params.file_refs : [],
          files_inline: Array.isArray(params.files_inline) ? params.files_inline : [],
          files: Array.isArray(params.files) ? params.files : [],
          attachedFiles: Array.isArray(params.attachedFiles) ? params.attachedFiles : [],
        },
      };
      const response = await fetch(`${base}/ultrax-tier`, { method: "POST", headers, body: JSON.stringify(envelope) });
      const data = await response.json().catch(() => ({}));
      const confirmed = response.ok && data?.ok !== false && data?.success !== false && data?.sucesso !== false;
      if (!confirmed) {
        if (response.status === 401 && /sess/i.test(String(data?.error || data?.message || ""))) {
          await setStorage({ ultrax_session_id: "", ultrax_session_expires_at: "" });
        }
        throw new Error(data?.error || data?.message || `Falha HTTP ${response.status}.`);
      }
      return { ok: true, success: true, status: data?.status || response.status, response: data, data };
    })().then(sendResponse).catch((error) => sendResponse({ ok: false, success: false, error: error?.message || String(error) }));
    return true;
  });
})();
