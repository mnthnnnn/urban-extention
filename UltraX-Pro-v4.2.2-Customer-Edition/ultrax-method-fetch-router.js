(() => {
  "use strict";
  if (globalThis.__ultraxMethodFetchRouterInstalled) return;
  globalThis.__ultraxMethodFetchRouterInstalled = true;
  const nativeFetch = globalThis.fetch.bind(globalThis);
  const base = "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1";
  const routeCode = (value) => ({ m0: "0", visual_edit: "0", m1: "0", seo_fix: "0", m2: "2", fix_error: "2" }[value] || "0");
  const getStored = () => new Promise((resolve) => chrome.storage.local.get(null, (value) => resolve(value || {})));
  const setStored = (value) => new Promise((resolve) => chrome.storage.local.set(value, resolve));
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
              candidates.push(...(value.match(/[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g) || []));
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

  function isLegacyMethodUrl(input) {
    try {
      const url = new URL(typeof input === "string" ? input : input.url);
      return url.hostname === "hzlajptzsscmzjblodgb.supabase.co" && /^\/functions\/v1\/v3(?:-|$)/.test(url.pathname);
    } catch (_) { return false; }
  }

  async function ensureSession(stored, body, headers) {
    const active = first(stored.ultrax_session_id);
    const expiry = Date.parse(stored.ultrax_session_expires_at || "");
    if (active && Number.isFinite(expiry) && expiry > Date.now() + 60000) return active;
    const response = await nativeFetch(`${base}/ultrax-session-bind`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        licenseKey: first(stored.license_key, body.license, body.license_key),
        deviceId: first(stored.device_id, body.device_id),
        current_project_id: first(stored.current_project_id, body.project_id, body.projectId, body.projeto_id),
        current_workspace_id: first(stored.current_workspace_id),
        captured_lovable_token: first(stored.captured_lovable_token, body.token, body.token_lovable),
        captured_auth_token: first(stored.captured_auth_token),
        captured_browser_session_id: first(stored.captured_browser_session_id),
        captured_client_git_sha: first(stored.captured_client_git_sha),
        current_lovable_url: first(stored.current_lovable_url),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data?.ultraxSessionId) throw new Error(data?.error || data?.message || globalThis.UltraXI18n?.t('secureSessionFailed') || "Could not start a secure session.");
    await setStored({ ultrax_session_id: String(data.ultraxSessionId), ultrax_session_expires_at: String(data.expiresAt || "") });
    return String(data.ultraxSessionId);
  }

  globalThis.fetch = async function ultraxOpaqueFetch(input, init = {}) {
    if (!isLegacyMethodUrl(input)) return nativeFetch(input, init);
    const stored = await getStored();
    let body = {};
    try { body = typeof init.body === "string" ? JSON.parse(init.body) : {}; } catch (_) {}
    const license = first(stored.license_key, body.license, body.license_key);
    const device = first(stored.device_id, body.device_id);
    const headers = {
      "Content-Type": "application/json",
      "x-extension-id": chrome.runtime.id,
      "x-extension-version": chrome.runtime.getManifest().version,
      ...(license ? { "x-ultrax-license-key": license } : {}),
      ...(device ? { "x-ultrax-device-id": device } : {}),
    };
    const selectedRoute = routeCode(stored.ultrax_selected_method || localStorage.getItem("ultrax_selected_method"));
    if (selectedRoute === "0") {
      const recovered = await recoverDirectContext();
      const directBody = {
        ...body,
        token: first(body.token, body.token_lovable, body.lovableToken, stored.captured_lovable_token, stored.captured_lovable_token_v2, stored.captured_auth_token, recovered.token),
        projectId: first(body.projectId, body.project_id, body.projeto_id, stored.current_project_id, projectFromUrl(stored.current_lovable_url), recovered.projectId),
        licenseKey: license,
        license_key: license,
        deviceId: device,
        device_id: device,
      };
      const response = await nativeFetch(`${base}/v3-visual-edit`, {
        method: "POST",
        headers,
        body: JSON.stringify(directBody),
      });
      window.reportUltraXMethodResult?.({ ok: response.ok, status: response.ok ? `HTTP ${response.status}` : (globalThis.UltraXI18n?.t('httpErrorStatus', { status: response.status }) || `HTTP ERROR ${response.status}`) });
      return response;
    }
    const sessionId = await ensureSession(stored, body, headers);
    const envelope = {
      session_id: sessionId,
      request_id: `uxr_${crypto.randomUUID().replaceAll("-", "")}`,
      route: selectedRoute,
      params: {
        message: first(body.message, body.user_prompt),
        file_refs: Array.isArray(body.file_refs) ? body.file_refs : [],
        files_inline: Array.isArray(body.files_inline) ? body.files_inline : [],
        files: Array.isArray(body.files) ? body.files : [],
        attachedFiles: Array.isArray(body.attachedFiles) ? body.attachedFiles : [],
      },
    };
    const response = await nativeFetch(`${base}/ultrax-tier`, { method: "POST", headers, body: JSON.stringify(envelope) });
    window.reportUltraXMethodResult?.({ ok: response.ok, status: response.ok ? `HTTP ${response.status}` : (globalThis.UltraXI18n?.t('httpErrorStatus', { status: response.status }) || `HTTP ERROR ${response.status}`) });
    return response;
  };
})();
