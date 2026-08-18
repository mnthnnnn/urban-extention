(function () {
  "use strict";

  if (globalThis.__ULTRAX_LICENSE_AUDIT_CLIENT__) return;
  globalThis.__ULTRAX_LICENSE_AUDIT_CLIENT__ = true;

  const originalFetch = globalThis.fetch.bind(globalThis);
  const NONCE_KEY = "ultrax_audit_nonce";
  const SEQ_KEY = "ultrax_audit_seq";
  const SESSION_KEY = "ultrax_session_id";
  const SESSION_EXPIRY_KEY = "ultrax_session_expires_at";
  const EDGE_BASE = "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1";

  const storageGet = (keys) => new Promise((resolve) => {
    chrome.storage.local.get(keys, (value) => resolve(value || {}));
  });

  const storageSet = (value) => new Promise((resolve) => {
    chrome.storage.local.set(value, resolve);
  });

  const firstText = (...values) => {
    for (const value of values) {
      const text = String(value || "").trim();
      if (text) return text;
    }
    return "";
  };

  async function ensureOpaqueSession(body, stored, headers) {
    const currentSession = firstText(stored[SESSION_KEY]);
    const expiry = Date.parse(stored[SESSION_EXPIRY_KEY] || "");
    if (currentSession && Number.isFinite(expiry) && expiry > Date.now() + 60000) return currentSession;

    const params = body.params && typeof body.params === "object" ? body.params : {};
    const bindBody = {
      licenseKey: firstText(body.license, body.license_id, stored.license_key),
      deviceId: firstText(body.device_id, stored.device_id),
      current_project_id: firstText(body.project_id, body.projectId, params.project_id, stored.current_project_id),
      current_workspace_id: firstText(stored.current_workspace_id),
      captured_lovable_token: firstText(stored.captured_lovable_token),
      captured_auth_token: firstText(stored.captured_auth_token),
      captured_browser_session_id: firstText(stored.captured_browser_session_id),
      captured_client_git_sha: firstText(stored.captured_client_git_sha),
      current_lovable_url: firstText(stored.current_lovable_url)
    };
    const response = await originalFetch(`${EDGE_BASE}/ultrax-session-bind`, {
      method: "POST",
      headers,
      body: JSON.stringify(bindBody)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload?.ultraxSessionId) {
        throw new Error(payload?.message || payload?.error || globalThis.UltraXI18n?.t('edgeSessionFailed') || "Could not create an Edge session.");
    }
    await storageSet({
      [SESSION_KEY]: String(payload.ultraxSessionId),
      [SESSION_EXPIRY_KEY]: String(payload.expiresAt || "")
    });
    return String(payload.ultraxSessionId);
  }

  function minimalTierEnvelope(body, sessionId) {
    const params = body.params && typeof body.params === "object" ? body.params : {};
    const message = firstText(body.user_prompt, params.user_prompt, params.message, body.message);
    const fileRefs = Array.isArray(params.file_refs) ? params.file_refs : (Array.isArray(body.file_refs) ? body.file_refs : []);
    const filesInline = Array.isArray(params.files_inline) ? params.files_inline : (Array.isArray(body.files_inline) ? body.files_inline : []);
    return {
      action: "send_message",
      session_id: sessionId,
      request_id: `uxr_${crypto.randomUUID().replaceAll("-", "")}`,
      params: {
        message,
        file_refs: fileRefs,
        files_inline: filesInline
      }
    };
  }

  globalThis.fetch = async function ultraxAuditedFetch(input, init = {}) {
    const url = typeof input === "string" ? input : String(input?.url || "");
    const isUltraXEndpoint = /^https:\/\/hzlajptzsscmzjblodgb\.supabase\.co\/functions\/v1\//i.test(url);
    if (!isUltraXEndpoint) {
      return originalFetch(input, init);
    }

    try {
      const stored = await storageGet([
        NONCE_KEY,
        SEQ_KEY,
        "current_project_id",
        "current_workspace_id",
        "current_lovable_url",
        "captured_lovable_token",
        "captured_auth_token",
        "captured_browser_session_id",
        "captured_client_git_sha",
        "device_id",
        "license_key",
        SESSION_KEY,
        SESSION_EXPIRY_KEY
      ]);
      const manifest = chrome.runtime.getManifest();
      const headers = new Headers(init.headers || {});
      headers.set("x-extension-id", chrome.runtime.id || "");
      headers.set("x-extension-name", manifest.name || "UltraX");
      headers.set("x-extension-version", manifest.version || "");

      const isTierSend = /\/functions\/v1\/ultrax-tier(?:[/?#]|$)/i.test(url)
        && String(init?.method || "GET").toUpperCase() === "POST";
      if (isTierSend && typeof init.body === "string") {
        const edgeBody = JSON.parse(init.body || "{}");
        const action = firstText(edgeBody.action, edgeBody.mode, "send_message");
        if (action === "send_message") {
          const sessionId = await ensureOpaqueSession(edgeBody, stored, headers);
          return originalFetch(input, {
            ...init,
            headers,
            body: JSON.stringify(minimalTierEnvelope(edgeBody, sessionId))
          });
        }
      }

      const isLicenseValidation = /\/functions\/v1\/validate-key(?:[/?#]|$)/i.test(url)
        && String(init?.method || "GET").toUpperCase() === "POST";
      if (!isLicenseValidation) {
        return originalFetch(input, { ...init, headers });
      }

      if (stored.license_key) headers.set("x-ultrax-license-key", String(stored.license_key));

      if (stored[NONCE_KEY]) headers.set("x-ultrax-nonce", String(stored[NONCE_KEY]));
      if (stored[SEQ_KEY] != null) headers.set("x-ultrax-seq", String(stored[SEQ_KEY]));

      let body = {};
      if (typeof init.body === "string") body = JSON.parse(init.body || "{}");
      body.nonce = stored[NONCE_KEY] || body.nonce || null;
      body.seq = stored[SEQ_KEY] ?? body.seq ?? null;
      body.project_id = body.project_id || stored.current_project_id || null;
      body.extension_name = manifest.name || "UltraX";
      body.extension_version = manifest.version || "";

      const response = await originalFetch(input, {
        ...init,
        headers,
        body: JSON.stringify(body)
      });

      response.clone().json().then((payload) => {
        const update = {};
        if (payload?.audit_nonce) update[NONCE_KEY] = String(payload.audit_nonce);
        if (Number.isFinite(Number(payload?.audit_seq))) update[SEQ_KEY] = Number(payload.audit_seq);
        if (Object.keys(update).length) return storageSet(update);
      }).catch(() => {});

      return response;
    } catch (error) {
      console.warn("[UltraX audit] Falha ao enriquecer validação; usando fluxo normal.", error);
      return originalFetch(input, init);
    }
  };
})();
