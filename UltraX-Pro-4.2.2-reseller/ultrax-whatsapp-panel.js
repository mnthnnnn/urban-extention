(() => {
  "use strict";

  const DEFAULT_SERVER = "https://91-108-126-193.sslip.io";
  const SERVER_KEY = "ultrax_whatsapp_server_url";
  const WORKER_ID_KEY = "ultrax_whatsapp_worker_id";
  const state = { linked: false, busy: false, qrTimer: null, pendingFetch: null };
  const browserLanguage = String(navigator.language || "en").toLowerCase();
  const browserLocale = browserLanguage.startsWith("es") ? "es" : browserLanguage.startsWith("pt") ? "pt" : "en";
  const translations = {
    pt: {
      title: "WhatsApp", subtitle: "Conecte como aparelho adicional", close: "Fechar", offline: "Não conectado",
      online: "Conectado e aguardando comandos", intro: "Conecte seu WhatsApp e envie comandos com segurança pela conversa Você.",
      generate: "Gerar QR Code", disconnect: "Desconectar", disconnected: "WhatsApp desconectado.",
      qrHelp: "Escaneie este QR Code com seu WhatsApp", waiting: "Aguardando leitura…", tutorial: "Como usar",
      tutorialTitle: "Como controlar a UltraX pelo WhatsApp", step1: "Clique em Gerar QR Code.",
      step2: "No celular, abra WhatsApp → Aparelhos conectados → Conectar aparelho.", step3: "Escaneie o QR Code exibido aqui.",
      step4: "No WhatsApp, abra a conversa Você (mensagens para você mesmo).", step5: "Envie um comando começando com /ultrax.",
      example: "/ultrax crie uma página de login moderna", note: "Mensagens normais, contatos e grupos são ignorados.",
      license: "Ative uma licença válida antes de conectar o WhatsApp.", qrError: "Não foi possível gerar o QR Code.",
      processing: "Processando comando do WhatsApp…", sendError: "Não foi possível enviar o comando recebido.",
    },
    en: {
      title: "WhatsApp", subtitle: "Connect as a linked device", close: "Close", offline: "Not connected",
      online: "Connected and waiting for commands", intro: "Connect WhatsApp and send commands securely through your self-chat.",
      generate: "Generate QR Code", disconnect: "Disconnect", disconnected: "WhatsApp disconnected.",
      qrHelp: "Scan this QR Code with WhatsApp", waiting: "Waiting to be scanned…", tutorial: "How to use",
      tutorialTitle: "How to control UltraX through WhatsApp", step1: "Click Generate QR Code.",
      step2: "On your phone, open WhatsApp → Linked devices → Link a device.", step3: "Scan the QR Code shown here.",
      step4: "In WhatsApp, open your self-chat (Message yourself).", step5: "Send a command starting with /ultrax.",
      example: "/ultrax create a modern login page", note: "Regular messages, contacts, and groups are ignored.",
      license: "Activate a valid license before connecting WhatsApp.", qrError: "Could not generate the QR Code.",
      processing: "Processing WhatsApp command…", sendError: "Could not send the received command.",
    },
    es: {
      title: "WhatsApp", subtitle: "Conecta como dispositivo vinculado", close: "Cerrar", offline: "No conectado",
      online: "Conectado y esperando comandos", intro: "Conecta WhatsApp y envía comandos de forma segura desde tu chat personal.",
      generate: "Generar código QR", disconnect: "Desconectar", disconnected: "WhatsApp desconectado.",
      qrHelp: "Escanea este código QR con WhatsApp", waiting: "Esperando lectura…", tutorial: "Cómo usar",
      tutorialTitle: "Cómo controlar UltraX desde WhatsApp", step1: "Haz clic en Generar código QR.",
      step2: "En el móvil, abre WhatsApp → Dispositivos vinculados → Vincular dispositivo.", step3: "Escanea el código QR que aparece aquí.",
      step4: "En WhatsApp, abre tu chat personal (Mensaje para ti).", step5: "Envía un comando que comience con /ultrax.",
      example: "/ultrax crea una página de inicio de sesión moderna", note: "Los mensajes normales, contactos y grupos se ignoran.",
      license: "Activa una licencia válida antes de conectar WhatsApp.", qrError: "No se pudo generar el código QR.",
      processing: "Procesando comando de WhatsApp…", sendError: "No se pudo enviar el comando recibido.",
    },
  };
  const currentLocale = () => {
    const selected = String(window.UltraXI18n?.locale || document.documentElement.lang || browserLocale).toLowerCase();
    return selected.startsWith('pt') ? 'pt' : selected.startsWith('es') ? 'es' : 'en';
  };
  const t = new Proxy({}, {
    get(_target, key) {
      return translations[currentLocale()]?.[key] || translations.en[key] || String(key);
    },
  });
  const get = (keys) => new Promise((resolve) => chrome.storage.local.get(keys, resolve));
  const set = (value) => new Promise((resolve) => chrome.storage.local.set(value, resolve));

  function toast(message, error = false) {
    const host = document.getElementById("toast-container");
    if (!host) return;
    const node = document.createElement("div");
    node.className = `toast ${error ? "error" : "success"}`;
    node.textContent = message;
    host.appendChild(node);
    setTimeout(() => node.remove(), 5200);
  }

  async function credentials() {
    const data = await get(["license_key", "device_id", "current_project_id", WORKER_ID_KEY, SERVER_KEY]);
    if (!data[WORKER_ID_KEY]) {
      data[WORKER_ID_KEY] = crypto.randomUUID();
      await set({ [WORKER_ID_KEY]: data[WORKER_ID_KEY] });
    }
    return data;
  }

  async function api(action, extra = {}) {
    const data = await credentials();
    if (!data.license_key || !data.device_id) throw new Error(t.license);
    const routes = {
      pair_start: "/v1/session/start",
      status: "/v1/session/status",
      unlink: "/v1/session/logout",
      poll: "/v1/commands/poll",
      complete: "/v1/commands/complete",
    };
    const base = String(data[SERVER_KEY] || DEFAULT_SERVER).replace(/\/$/, "");
    const response = await fetch(`${base}${routes[action]}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        license_key: data.license_key,
        device_id: data.device_id,
        worker_id: data[WORKER_ID_KEY],
        locale: currentLocale(),
        ...extra,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) throw new Error(payload.error || window.UltraXI18n?.t('httpErrorStatus', { status: response.status }) || `HTTP ERROR ${response.status}`);
    return payload;
  }

  function modal() {
    let root = document.getElementById("ux-wa-modal");
    if (root) return root;
    root = document.createElement("div");
    root.id = "ux-wa-modal";
    root.className = "ux-wa-backdrop";
    root.hidden = true;
    root.innerHTML = `<section class="ux-wa-card" role="dialog" aria-modal="true" aria-labelledby="ux-wa-title">
      <div class="ux-wa-head"><div class="ux-wa-icon">W</div><div class="ux-wa-title"><strong id="ux-wa-title">${t.title}</strong><small>${t.subtitle}</small></div><button class="ux-wa-close" id="ux-wa-close" aria-label="${t.close}">×</button></div>
      <div class="ux-wa-status" id="ux-wa-status"><span class="ux-wa-dot"></span><span>${t.offline}</span></div>
      <p class="ux-wa-copy">${t.intro}</p>
      <button class="ux-wa-tutorial-toggle" id="ux-wa-tutorial-toggle" type="button">? ${t.tutorial}</button>
      <div class="ux-wa-tutorial" id="ux-wa-tutorial" hidden><strong>${t.tutorialTitle}</strong><ol><li>${t.step1}</li><li>${t.step2}</li><li>${t.step3}</li><li>${t.step4}</li><li>${t.step5}</li></ol><code>${t.example}</code><small>${t.note}</small></div>
      <div class="ux-wa-code-wrap" id="ux-wa-code-wrap" hidden><small>${t.qrHelp}</small><img class="ux-wa-qr" id="ux-wa-qr" alt="${t.qrHelp}"><span class="ux-wa-expiry" id="ux-wa-expiry">${t.waiting}</span></div>
      <div class="ux-wa-actions"><button class="ux-wa-btn" id="ux-wa-generate">${t.generate}</button><button class="ux-wa-btn secondary" id="ux-wa-unlink">${t.disconnect}</button></div>
      <div class="ux-wa-error" id="ux-wa-error" hidden></div>
    </section>`;
    document.body.appendChild(root);
    root.querySelector("#ux-wa-close").addEventListener("click", () => { root.hidden = true; });
    root.addEventListener("click", (event) => { if (event.target === root) root.hidden = true; });
    root.querySelector("#ux-wa-generate").addEventListener("click", generatePairing);
    root.querySelector("#ux-wa-unlink").addEventListener("click", unlink);
    root.querySelector("#ux-wa-tutorial-toggle").addEventListener("click", () => { const tutorial = root.querySelector("#ux-wa-tutorial"); tutorial.hidden = !tutorial.hidden; });
    return root;
  }

  function setLinked(linked, phone = "") {
    state.linked = Boolean(linked);
    const status = modal().querySelector("#ux-wa-status");
    status.classList.toggle("is-on", state.linked);
    status.querySelector("span:last-child").textContent = state.linked ? `${t.online}${phone ? ` · ${phone}` : ""}` : t.offline;
    document.getElementById("nav-whatsapp")?.classList.toggle("ux-wa-linked", state.linked);
  }

  function showError(message = "") {
    const node = modal().querySelector("#ux-wa-error");
    node.hidden = !message;
    node.textContent = message;
  }

  function renderStatus(result) {
    setLinked(result.linked, result.phone || "");
    const wrap = modal().querySelector("#ux-wa-code-wrap");
    const qr = modal().querySelector("#ux-wa-qr");
    if (result.qr) {
      wrap.hidden = false;
      qr.src = result.qr;
    } else if (result.linked) {
      wrap.hidden = true;
      qr.removeAttribute("src");
    }
  }

  async function refreshStatus(silent = true) {
    try { renderStatus(await api("status")); }
    catch (error) { setLinked(false); if (!silent) showError(error.message); }
  }

  async function generatePairing() {
    const button = modal().querySelector("#ux-wa-generate");
    button.disabled = true;
    showError("");
    try {
      renderStatus(await api("pair_start"));
      clearInterval(state.qrTimer);
      state.qrTimer = setInterval(async () => {
        await refreshStatus(true);
        if (state.linked) clearInterval(state.qrTimer);
      }, 2000);
    } catch (error) {
      showError(`${t.qrError} ${error.message}`);
    } finally { button.disabled = false; }
  }

  async function unlink() {
    const button = modal().querySelector("#ux-wa-unlink");
    button.disabled = true;
    showError("");
    try {
      await api("unlink");
      setLinked(false);
      modal().querySelector("#ux-wa-code-wrap").hidden = true;
      toast(t.disconnected);
    } catch (error) { showError(error.message); }
    finally { button.disabled = false; }
  }

  function watchNextRequest(timeoutMs = 90000) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => { state.pendingFetch = null; reject(new Error("send_timeout")); }, timeoutMs);
      state.pendingFetch = (result) => { clearTimeout(timeout); state.pendingFetch = null; resolve(result); };
    });
  }

  const originalFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (...args) => {
    const response = await originalFetch(...args);
    const url = String(args[0]?.url || args[0] || "");
    if (state.pendingFetch && /\/functions\/v1\/(?:v3|ultrax-tier)(?:\?|$)/.test(url)) {
      response.clone().json().catch(() => ({})).then((payload) => state.pendingFetch?.({ response, payload }));
    }
    return response;
  };

  async function executeCommand(command) {
    if (!command?.id || !command.command_text) return;
    const data = await credentials();
    let success = false;
    let error = "";
    try {
      toast(t.processing);
      document.getElementById("nav-chat")?.click();
      const input = document.getElementById("msg-input");
      const send = document.getElementById("btn-send");
      if (!input || !send) throw new Error("chat_unavailable");
      input.value = command.command_text;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 120));
      if (send.disabled) send.disabled = false;
      const request = watchNextRequest();
      send.click();
      const observed = await request;
      success = observed.response.ok && observed.payload?.ok !== false && !observed.payload?.error;
      if (!success) error = observed.payload?.error || `HTTP ${observed.response.status}`;
    } catch (reason) { error = reason?.message || String(reason); }
    try {
      await api("complete", { command_id: command.id, success, error, result: success ? "sent_to_lovable" : "", project_id: data.current_project_id || "" });
    } catch (_) {}
    if (!success) toast(`${t.sendError} ${error}`, true);
  }

  async function poll() {
    if (state.busy || document.getElementById("screen-main")?.style.display === "none") return;
    state.busy = true;
    try {
      const result = await api("poll");
      if (result.linked === false) setLinked(false);
      if (result.command) { setLinked(true); await executeCommand(result.command); }
    } catch (_) {}
    finally { state.busy = false; }
  }

  function init() {
    const nav = document.getElementById("nav-whatsapp");
    if (!nav) return;
    nav.addEventListener("click", async () => { modal().hidden = false; await refreshStatus(false); });
    modal();
    refreshStatus(true);
    setInterval(poll, 12000);
    setInterval(() => refreshStatus(true), 60000);
    setTimeout(poll, 3500);
  }

  window.addEventListener('ultrax:i18n-changed', () => {
    setTimeout(() => {
      const previous = document.getElementById('ux-wa-modal');
      const wasVisible = previous && !previous.hidden;
      previous?.remove();
      const next = modal();
      next.hidden = !wasVisible;
      setLinked(state.linked);
    }, 0);
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
