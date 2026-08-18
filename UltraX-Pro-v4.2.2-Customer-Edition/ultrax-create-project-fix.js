(function () {
  "use strict";

  if (globalThis.__ULTRAX_CREATE_PROJECT_FIX_V4__) return;
  globalThis.__ULTRAX_CREATE_PROJECT_FIX_V4__ = true;

  const CREATE_MESSAGE = "ULTRAX_CREATE_PROJECT_REQUEST";
  const PUBLISH_MESSAGE = "ULTRAX_PUBLISH_LOVABLE_PROJECT";
  const PENDING_KEYS = [
    "ultrax_pending_new_project_msg",
    "braza_pending_new_project_msg",
    "app_pending_new_project_msg"
  ];
  const PATCHED = "data-ultrax-create-fixed";
  const PUBLISH_PATCHED = "data-ultrax-publish-fixed";
  const tr = (key, values) => window.UltraXI18n?.t(key, values) || key;
  let sendingPending = false;

  const storageGet = (keys) => new Promise((resolve) => {
    chrome.storage.local.get(keys, (value) => resolve(value || {}));
  });

  const storageSet = (value) => new Promise((resolve, reject) => {
    chrome.storage.local.set(value, () => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve();
    });
  });

  const storageRemove = (keys) => new Promise((resolve) => {
    chrome.storage.local.remove(keys, resolve);
  });

  const sendRuntimeMessage = (message) => new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) reject(new Error(error.message));
      else resolve(response || null);
    });
  });

  const normalizeToken = (value) => {
    if (typeof value !== "string") return "";
    const token = value.trim().replace(/^Bearer\s+/i, "");
    return token.split(".").length === 3 ? token : "";
  };

  const findAuthToken = (storage) => {
    const candidates = [
      storage.captured_auth_token,
      storage.lovable_auth_token,
      storage.app_lovable_token,
      storage.captured_token,
      storage.token,
      storage.captured_lovable_token
    ];
    for (const candidate of candidates) {
      const token = normalizeToken(candidate);
      if (token) return token;
    }
    return "";
  };

  const setStatus = (container, message, kind) => {
    const status = container?.querySelector(".uxcp-status");
    if (status) {
      status.textContent = message;
      status.className = `uxcp-status show ${kind || "info"}`;
      return;
    }
    const toastContainer = document.getElementById("toast-container");
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast ${kind === "error" ? "error" : "success"}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  };

  const setNativeInputValue = (input, value) => {
    const prototype = input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
    if (setter) setter.call(input, value);
    else input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  async function openCreatedProject(projectId, projectUrl) {
    const tabs = await chrome.tabs.query({ url: ["https://lovable.dev/*", "https://*.lovable.dev/*"] });
    const target = tabs.find((tab) => tab.active) || tabs[0];
    if (!target?.id) throw new Error(tr('createTabMissing'));
    await chrome.tabs.update(target.id, {
      url: projectUrl || `https://lovable.dev/projects/${projectId}`,
      active: true
    });
  }

  function returnToExtensionChat(container) {
    const overlay = container?.matches?.("#ultrax-create-project-overlay")
      ? container
      : document.getElementById("ultrax-create-project-overlay");
    const closeButton = overlay?.querySelector(
      ".uxcp-close, [data-action='close'], button[aria-label='Fechar'], button[aria-label='Close']"
    );

    if (closeButton) closeButton.click();
    if (overlay && !overlay.hidden) {
      overlay.hidden = true;
      overlay.style.display = "none";
      overlay.setAttribute("aria-hidden", "true");
    }

    const chatButton = document.getElementById("nav-chat");
    if (chatButton) {
      document.querySelectorAll(".sidebar-nav .nav-btn.active").forEach((button) => {
        if (button !== chatButton) button.classList.remove("active");
      });
      chatButton.click();
      chatButton.classList.add("active");
    }

    document.getElementById("msg-input")?.focus();
  }

  async function sendPendingPrompt(expectedProjectId) {
    if (sendingPending) return;
    sendingPending = true;
    try {
      for (let attempt = 0; attempt < 45; attempt += 1) {
        const stored = await storageGet([
          ...PENDING_KEYS,
          "current_project_id",
          "lovable_project_id",
          "app_project_id",
          "captured_auth_token",
          "captured_lovable_token"
        ]);
        const pending = PENDING_KEYS.map((key) => stored[key]).find((value) => typeof value === "string" && value.trim());
        if (!pending) return;

        const activeProject = String(
          stored.current_project_id || stored.lovable_project_id || stored.app_project_id || ""
        ).trim();
        const input = document.getElementById("promptInput") || document.getElementById("msg-input");
        const sendButton = document.getElementById("btn-send");
        let lovableTabReady = true;
        if (expectedProjectId) {
          const lovableTabs = await chrome.tabs.query({
            url: ["https://lovable.dev/*", "https://*.lovable.dev/*"]
          });
          lovableTabReady = lovableTabs.some((tab) =>
            tab.status === "complete" && String(tab.url || "").includes(`/projects/${expectedProjectId}`)
          );
        }

        if (lovableTabReady && (!expectedProjectId || activeProject === expectedProjectId) && input && sendButton) {
          setNativeInputValue(input, pending.trim());
          await new Promise((resolve) => setTimeout(resolve, 350));
          if (!sendButton.disabled) {
            sendButton.click();
            await storageRemove(PENDING_KEYS);
            return;
          }
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    } finally {
      sendingPending = false;
    }
  }

  async function createProject(button, container) {
    const promptInput = container.querySelector("#uxcp-prompt") ||
      document.getElementById("promptInput") ||
      document.getElementById("msg-input");
    const nameInput = container.querySelector("#uxcp-name");
    const prompt = String(promptInput?.value || "").trim() || ".";
    const projectName = String(nameInput?.value || "").trim() || tr('newProject');
    const originalHtml = button.innerHTML;

    button.disabled = true;
    button.textContent = tr('creatingShort');
    setStatus(container, tr('creatingProject'), "info");

    try {
      const storage = await storageGet(null);
      const token = findAuthToken(storage);
      if (!token) {
        throw new Error(tr('tokenMissing'));
      }

      await storageSet(Object.fromEntries(PENDING_KEYS.map((key) => [key, prompt])));

      const response = await sendRuntimeMessage({
        type: CREATE_MESSAGE,
        token,
        prompt,
        projectName,
        workspaceId: storage.current_workspace_id || "",
        browserSessionId: storage.captured_browser_session_id || "",
        clientGitSha: storage.captured_client_git_sha || ""
      });

      if (!response?.success || !response?.projectId) {
        let message = String(response?.error || tr('createError'));
        if (/out of credits|payment required|402/i.test(message)) {
          message = tr('noCredits');
        } else if (/401|unauthorized|invalid token/i.test(message)) {
          message = tr('sessionExpired');
        } else if (/403|suspicious|blocked/i.test(message)) {
          message = tr('creationBlocked');
        }
        throw new Error(message);
      }

      const projectId = String(response.projectId);
      const projectUrl = response.projectUrl || `https://lovable.dev/projects/${projectId}`;
      await storageSet({
        current_project_id: projectId,
        current_project_name: projectName,
        current_lovable_url: projectUrl,
        lovable_project_id: projectId,
        lovable_session_id: "",
        lovable_ai_message_id: "",
        app_project_id: projectId,
        app_session_id: "",
        app_assistant_message_id: "",
        app_ai_message_id: "",
        [`lovable_messages_${projectId}`]: [],
        [`app_messages_${projectId}`]: []
      });

      if (promptInput) setNativeInputValue(promptInput, "");
      setStatus(container, tr('projectCreatedOpening'), "success");
      returnToExtensionChat(container);
      await openCreatedProject(projectId, projectUrl);
      void sendPendingPrompt(projectId);
    } catch (error) {
      await storageRemove(PENDING_KEYS);
      setStatus(container, error?.message || tr('createError'), "error");
      console.error("[UltraX] Falha ao criar projeto:", error);
    } finally {
      button.disabled = false;
      button.innerHTML = originalHtml;
    }
  }

  function patchCreateButton() {
    const button = document.querySelector(".uxcp-create");
    if (!button || button.hasAttribute(PATCHED)) return;

    const replacement = button.cloneNode(true);
    replacement.setAttribute(PATCHED, "true");
    button.replaceWith(replacement);

    replacement.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      const container = replacement.closest("#ultrax-create-project-overlay") || document;
      void createProject(replacement, container);
    });
  }

  function patchSidebarCreateButton() {
    const button = document.getElementById("newProjectBtn");
    if (!button || button.hasAttribute(PATCHED)) return;

    const replacement = button.cloneNode(true);
    replacement.setAttribute(PATCHED, "true");
    button.replaceWith(replacement);

    replacement.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      void createProject(replacement, document);
    });
  }

  function removeToolsButton() {
    document.getElementById("nav-tools")?.remove();
  }

  function showPanelToast(message, kind) {
    const toastContainer = document.getElementById("toast-container");
    if (!toastContainer) return;
    const toast = document.createElement("div");
    toast.className = `toast ${kind === "error" ? "error" : "success"}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 6000);
  }

  function patchPublishButton() {
    const button = document.getElementById("nav-publish");
    if (!button || button.hasAttribute(PUBLISH_PATCHED)) return;

    const replacement = button.cloneNode(true);
    replacement.setAttribute(PUBLISH_PATCHED, "true");
    button.replaceWith(replacement);

    replacement.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (replacement.disabled) return;
      replacement.disabled = true;
      replacement.classList.add("is-loading");

      try {
        const storage = await storageGet([
          "current_project_id",
          "current_lovable_url",
          "current_project_name"
        ]);
        const response = await sendRuntimeMessage({
          type: PUBLISH_MESSAGE,
          projectId: storage.current_project_id || "",
          currentLovableUrl: storage.current_lovable_url || "",
          projectName: storage.current_project_name || ""
        });

        if (!response?.success && !response?.ok && !response?.sucesso) {
          throw new Error(response?.error || response?.message || tr('publishError'));
        }

        showPanelToast(response?.message || tr('publishStarted'), "success");
      } catch (error) {
        const message = String(error?.message || tr('publishFailed'))
          .replace(/Invalid token/gi, tr('publishSessionExpired'));
        showPanelToast(message, "error");
        console.error("[UltraX] Falha ao publicar:", error);
      } finally {
        replacement.disabled = false;
        replacement.classList.remove("is-loading");
      }
    });
  }

  const DOWNLOAD_PATCHED = "data-ultrax-download-patched";
  function patchDownloadButton() {
    const button = document.getElementById("nav-download");
    if (!button || button.hasAttribute(DOWNLOAD_PATCHED)) return;

    const replacement = button.cloneNode(true);
    replacement.setAttribute(DOWNLOAD_PATCHED, "true");
    button.replaceWith(replacement);

    replacement.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (replacement.disabled) return;
      replacement.disabled = true;
      replacement.classList.add("is-loading");

      try {
        const storage = await storageGet([
          "current_project_id",
          "current_lovable_url",
          "current_project_name",
          "captured_lovable_token",
          "captured_auth_token"
        ]);
        const token = storage.captured_lovable_token || storage.captured_auth_token || "";
        const projectId = storage.current_project_id || "";

        const response = await sendRuntimeMessage({
          type: "ULTRAX_DOWNLOAD_PROJECT",
          token: token,
          projectId: projectId
        });

        if (!response?.success && !response?.ok && !response?.sucesso) {
          throw new Error(response?.error || response?.message || "Botão de download não encontrado na página do Lovable.");
        }

        showPanelToast(response?.message || "Download do projeto iniciado!", "success");
      } catch (error) {
        showPanelToast(error?.message || "Certifique-se de que a aba do projeto Lovable está aberta.", "error");
        console.error("[UltraX] Falha ao baixar projeto:", error);
      } finally {
        replacement.disabled = false;
        replacement.classList.remove("is-loading");
      }
    });
  }

  patchCreateButton();
  patchSidebarCreateButton();
  patchPublishButton();
  patchDownloadButton();
  new MutationObserver(() => {
    patchCreateButton();
    patchSidebarCreateButton();
    patchPublishButton();
    patchDownloadButton();
    removeToolsButton();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true
  });

  if (document.readyState === "complete") removeToolsButton();
  else window.addEventListener("load", removeToolsButton, { once: true });

  void sendPendingPrompt();
})();
