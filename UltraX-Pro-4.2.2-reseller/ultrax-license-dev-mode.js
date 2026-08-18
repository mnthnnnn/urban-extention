/**
 * UltraX Pro • Real-time License Engine & Keygen Sync
 * Connects extension authentication directly with our Keygen Server.
 * Service Worker & Extension Window Safe.
 */
(function ultraXLicenseEngine() {
  "use strict";

  const DEFAULT_KEYGEN_SERVER = (typeof globalThis !== "undefined" && (globalThis.__ULTRAX_KEYGEN_SERVER_URL || globalThis.__ULTRAX_CUSTOM_SERVER_URL)) || "https://urban-extention.onrender.com";
  const KEYGEN_ENDPOINT = `${DEFAULT_KEYGEN_SERVER}/api/validate-key`;

  // Capture original native fetch before any patching to prevent recursion
  const nativeFetch = globalThis.fetch ? globalThis.fetch.bind(globalThis) : null;

  const storageGet = (keys) =>
    new Promise((resolve) => {
      try {
        if (chrome.storage?.local?.get) {
          chrome.storage.local.get(keys, (val) => resolve(val || {}));
        } else {
          resolve({});
        }
      } catch (e) {
        resolve({});
      }
    });

  const storageSet = (val) =>
    new Promise((resolve) => {
      try {
        if (chrome.storage?.local?.set) {
          chrome.storage.local.set(val, resolve);
        } else {
          resolve();
        }
      } catch (e) {
        resolve();
      }
    });

  const storageRemove = (keys) =>
    new Promise((resolve) => {
      try {
        if (chrome.storage?.local?.remove) {
          chrome.storage.local.remove(keys, resolve);
        } else {
          resolve();
        }
      } catch (e) {
        resolve();
      }
    });

  async function getOrCreateDeviceId() {
    const stored = await storageGet(["device_id"]);
    if (stored.device_id) return stored.device_id;
    const newId =
      "ux_dev_" +
      (globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID().slice(0, 12)
        : Math.random().toString(36).slice(2, 12));
    await storageSet({ device_id: newId });
    return newId;
  }

  // Real validation against Keygen server API (uses nativeFetch)
  async function performServerValidation(keyCode, source = "panel") {
    const key = String(keyCode || "").trim();
    if (!key) {
      return { ok: false, valid: false, error: "Please enter a license key." };
    }

    const deviceId = await getOrCreateDeviceId();

    try {
      const response = await (nativeFetch || fetch)(KEYGEN_ENDPOINT, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key_code: key,
          key: key,
          license_key: key,
          device_id: deviceId,
          deviceId: deviceId,
          source: source,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok && (data.valid === true || data.success === true || data.sucesso === true)) {
        const licenseInfo = {
          key: data.key_code || data.key || key,
          key_code: data.key_code || data.key || key,
          status: "active",
          valid: true,
          success: true,
          sucesso: true,
          owner_type: data.owner_type || "reseller",
          plan_slug: data.plan_slug || data.plan_code || "pro",
          plan_code: data.plan_slug || data.plan_code || "pro",
          activatedAt: data.activated_at || data.activatedAt || new Date().toISOString(),
          activated_at: data.activated_at || data.activatedAt || new Date().toISOString(),
          validUntil: data.expires_at || data.validUntil || "",
          expires_at: data.expires_at || data.validUntil || "",
          durationMinutes: data.duration_minutes || null,
          duration_minutes: data.duration_minutes || null,
          remaining_seconds: data.remaining_seconds || null,
          remaining_days: data.remaining_days || null,
          is_lifetime: !!data.is_lifetime,
          device_id: deviceId,
          note: data.note || "",
        };

        await storageSet({
          license_key: licenseInfo.key,
          key_code: licenseInfo.key,
          license_info: licenseInfo,
          expires_at: licenseInfo.expires_at,
          plan_slug: licenseInfo.plan_slug,
          owner_type: licenseInfo.owner_type,
          activated_at: licenseInfo.activated_at,
          ultrax_license_last_invalid_reason: "",
        });

        return {
          ok: true,
          valid: true,
          success: true,
          sucesso: true,
          info: licenseInfo,
          ...licenseInfo,
        };
      } else {
        const errorReason = data.error || data.message || "Invalid or inactive license key.";
        return {
          ok: false,
          valid: false,
          success: false,
          sucesso: false,
          status: data.status || "invalid",
          error: errorReason,
          message: errorReason,
        };
      }
    } catch (netErr) {
      console.warn("[UltraX License] Keygen server offline or network issue:", netErr);

      const stored = await storageGet(["license_key", "license_info", "expires_at"]);
      if (stored.license_key && stored.license_info) {
        const expTime = Date.parse(stored.expires_at || "");
        if (isNaN(expTime) || expTime > Date.now()) {
          return {
            ok: true,
            valid: true,
            success: true,
            sucesso: true,
            info: stored.license_info,
            ...stored.license_info,
          };
        }
      }

      return {
        ok: false,
        valid: false,
        error: "Unable to connect to License Server (http://localhost:3000). Please ensure Keygen server is running.",
      };
    }
  }

  // Intercept fetch calls to validate-key without self-recursion
  if (globalThis.fetch && !globalThis.__ULTRAX_DEV_FETCH_PATCHED__) {
    globalThis.__ULTRAX_DEV_FETCH_PATCHED__ = true;
    const originalFetch = globalThis.fetch.bind(globalThis);

    globalThis.fetch = async function ultraXInterceptedFetch(input, init) {
      const url = typeof input === "string" ? input : String(input?.url || "");

      // Only intercept Supabase validate-key, do not intercept localhost:3000
      if (/\/functions\/v1\/validate-key(?:[/?#]|$)/i.test(url) && !url.includes("localhost:3000")) {
        let body = {};
        try {
          if (typeof init?.body === "string") body = JSON.parse(init.body);
        } catch (_) {}

        const key = body.key_code || body.key || body.license_key || "";
        const result = await performServerValidation(key, "fetch_interceptor");

        return new Response(JSON.stringify(result), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }

      return originalFetch(input, init);
    };
  }

  // Intercept runtime sendMessage for ULTRAX_VALIDATE_PANEL_LICENSE
  if (chrome.runtime?.sendMessage && !globalThis.__ULTRAX_DEV_MESSAGE_PATCHED__) {
    globalThis.__ULTRAX_DEV_MESSAGE_PATCHED__ = true;
    const originalSendMessage = chrome.runtime.sendMessage.bind(chrome.runtime);

    chrome.runtime.sendMessage = function ultraXCustomSendMessage(message, ...rest) {
      if (message?.type === "ULTRAX_VALIDATE_PANEL_LICENSE") {
        const key = message.key || "";
        const callback = rest.find((arg) => typeof arg === "function");

        return performServerValidation(key, "message_interceptor").then((result) => {
          if (callback) {
            try {
              callback(result);
            } catch (_) {}
          }
          return result;
        });
      }

      return originalSendMessage(message, ...rest);
    };
  }

  // -------------------------------------------------------------
  // Instant Reflection & Heartbeat Sync Engine
  // Checks active license status every 10s and updates UI immediately
  // -------------------------------------------------------------
  async function syncLicenseHeartbeat() {
    const stored = await storageGet(["license_key", "device_id"]);
    const currentKey = stored.license_key;
    if (!currentKey) return;

    try {
      const res = await (nativeFetch || fetch)(KEYGEN_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key_code: currentKey,
          key: currentKey,
          device_id: stored.device_id || "",
          source: "heartbeat",
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (data.valid === true || data.status === "active") {
        await storageSet({
          expires_at: data.expires_at,
          remaining_seconds: data.remaining_seconds,
          remaining_days: data.remaining_days,
        });

        if (typeof document !== "undefined") {
          const accessBadge = document.getElementById("access-badge");
          if (accessBadge && data.remaining_days !== undefined) {
            const daysText = data.is_lifetime ? "Lifetime" : `${data.remaining_days}d`;
            accessBadge.textContent = `● ${data.plan_slug ? data.plan_slug.toUpperCase() : "PRO"} (${daysText})`;
          }

          // --- SMART LICENSE EXPIRY ENGINE (5h, 2h, 30m, 5m Warnings) ---
          if (data.remaining_seconds !== undefined && data.remaining_seconds !== null && !data.is_lifetime) {
            currentRemainingSeconds = Math.max(0, Math.floor(Number(data.remaining_seconds)));
            currentActiveKey = data.key_code || currentKey;
            if (data.support_whatsapp) supportWhatsappNumber = data.support_whatsapp;

            const seconds = currentRemainingSeconds;

            if (seconds <= 18000 && seconds > 0) {
              // Find matching threshold tier (5m, 30m, 2h, 5h)
              const matchedThreshold = EXPIRY_THRESHOLDS.find((t) => seconds <= t.maxSeconds);

              if (matchedThreshold) {
                // Update header badge with glowing warning
                if (accessBadge) {
                  const timeStr = seconds < 3600 ? `${Math.ceil(seconds / 60)}m` : `${(seconds / 3600).toFixed(1)}h`;
                  accessBadge.textContent = `${matchedThreshold.icon} ${timeStr} RESTANTES`;
                  accessBadge.className = matchedThreshold.critical ? "access-badge expiry-critical" : "access-badge expiry-warning";
                  accessBadge.title = "Clique para ver detalhes e renovar sua licença";
                }

                // Check anti-spam: only show popup once per threshold per session unless user manually clicks
                const sessionDismissKey = `ultrax_dismissed_tier_${matchedThreshold.id}`;
                const alreadyShown = sessionStorage.getItem(sessionDismissKey);

                if (!alreadyShown) {
                  sessionStorage.setItem(sessionDismissKey, "1");
                  showExpiryModal(matchedThreshold, seconds, currentActiveKey);
                }
              }
            } else if (accessBadge) {
              accessBadge.className = "access-badge";
            }
          }

          // Handle Broadcast Announcement Banner
          const bannerEl = document.getElementById("admin-broadcast-banner");
          if (bannerEl) {
            if (data.broadcast && data.broadcast.active && data.broadcast.message) {
              const bg = data.broadcast.type === "warning" ? "rgba(245,158,11,0.15)" : "rgba(59,130,246,0.15)";
              const color = data.broadcast.type === "warning" ? "#fbbf24" : "#93c5fd";
              const border = data.broadcast.type === "warning" ? "rgba(245,158,11,0.3)" : "rgba(59,130,246,0.3)";
              
              bannerEl.style.display = "flex";
              bannerEl.style.alignItems = "center";
              bannerEl.style.justifyContent = "space-between";
              bannerEl.style.margin = "10px 14px";
              bannerEl.style.padding = "9px 13px";
              bannerEl.style.borderRadius = "10px";
              bannerEl.style.background = bg;
              bannerEl.style.border = `1px solid ${border}`;
              bannerEl.style.color = color;
              bannerEl.style.fontSize = "11.5px";
              bannerEl.style.fontWeight = "600";
              bannerEl.innerHTML = `
                <div style="display:flex;align-items:center;gap:7px;">
                  <span>📢</span>
                  <span>${data.broadcast.message}</span>
                </div>
                <button id="close-broadcast-btn" style="background:none;border:none;color:inherit;font-size:14px;cursor:pointer;padding:0 4px;">×</button>
              `;
              document.getElementById("close-broadcast-btn")?.addEventListener("click", () => {
                bannerEl.style.display = "none";
              });
            } else {
              bannerEl.style.display = "none";
            }
          }
        }
      } else if (data.status === "paused" || data.status === "expired" || data.status === "revoked" || data.status === "maintenance" || data.valid === false) {
        console.warn(`[UltraX License] Key status changed on server: ${data.status}. Blocking extension immediately.`);
        
        await storageRemove([
          "license_key",
          "license_info",
          "key_code",
          "expires_at",
          "plan_slug",
          "owner_type",
          "activated_at",
        ]);

        await storageSet({
          ultrax_license_last_invalid_reason: data.message || `License ${data.status} by administrator.`,
        });

        if (typeof document !== "undefined") {
          const screenMain = document.getElementById("screen-main");
          const screenLicense = document.getElementById("screen-license");
          const licenseStatus = document.getElementById("license-status");

          if (screenMain && screenLicense) {
            screenMain.style.display = "none";
            screenLicense.style.display = "flex";
            if (licenseStatus) {
              licenseStatus.textContent = data.message || `License ${data.status} by administrator.`;
              licenseStatus.className = "license-status error";
              licenseStatus.style.display = "block";
            }
          }
        }
      }
    } catch (e) {
      // Server temporarily unreachable in background
    }
  }

  // -------------------------------------------------------------
  // Expiry Threshold Warning & Modal Manager
  // Triggers at 5h, 2h, 30m, and 5m with live countdown & 1-click WhatsApp
  // -------------------------------------------------------------
  let activeExpiryCountdownInterval = null;
  let currentRemainingSeconds = null;
  let currentActiveKey = "";
  let supportWhatsappNumber = "";

  const EXPIRY_THRESHOLDS = [
    {
      id: "5m",
      maxSeconds: 300, // <= 5 minutes
      icon: "🔥",
      tag: "CONTAGEM REGRESSIVA FINAL (5 MIN)",
      tagClass: "critical",
      title: "ALERTA FINAL: ÚLTIMOS 5 MINUTOS!",
      desc: "Sua licença irá expirar em menos de 5 minutos! Renove agora para evitar a perda da sua sessão ativa no Lovable.",
      critical: true
    },
    {
      id: "30m",
      maxSeconds: 1800, // <= 30 minutes
      icon: "🚨",
      tag: "URGENTE • 30 MINUTOS RESTANTES",
      tagClass: "critical",
      title: "Urgente: Menos de 30 minutos restantes!",
      desc: "Faltam menos de 30 minutos para o término da sua licença. Para evitar interrupções no seu projeto Lovable, contate seu revendedor agora.",
      critical: true
    },
    {
      id: "2h",
      maxSeconds: 7200, // <= 2 hours
      icon: "⚠️",
      tag: "AVISO DE EXPIRAÇÃO • 2 HORAS",
      tagClass: "warning",
      title: "Atenção: Apenas 2 horas restantes!",
      desc: "Sua sessão do UltraX Pro está quase terminando. Solicite a extensão dos seus dias com o administrador para continuar criando.",
      critical: false
    },
    {
      id: "5h",
      maxSeconds: 18000, // <= 5 hours
      icon: "⏳",
      tag: "AVISO DE RENOVAÇÃO • 5 HORAS",
      tagClass: "warning",
      title: "Sua licença expira em 5 horas",
      desc: "Seu acesso ao UltraX Pro terminará em aproximadamente 5 horas. Entre em contato com seu revendedor para estender seu plano sem interrupções.",
      critical: false
    }
  ];

  function formatTimeHMS(totalSeconds) {
    if (totalSeconds <= 0) return "00:00:00";
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function showExpiryModal(thresholdConfig, secondsRemaining, keyCode) {
    if (typeof document === "undefined") return;
    const modalEl = document.getElementById("ultrax-expiry-modal");
    if (!modalEl) return;

    const iconEl = document.getElementById("expiry-modal-icon");
    const ringEl = document.getElementById("expiry-glow-ring");
    const tagEl = document.getElementById("expiry-urgency-tag");
    const titleEl = document.getElementById("expiry-modal-title");
    const descEl = document.getElementById("expiry-modal-desc");
    const timerEl = document.getElementById("expiry-countdown-val");
    const keyEl = document.getElementById("expiry-key-display");

    if (iconEl) iconEl.textContent = thresholdConfig.icon;
    if (ringEl) {
      ringEl.className = thresholdConfig.critical ? "expiry-glow-ring critical" : "expiry-glow-ring";
    }
    if (tagEl) {
      tagEl.textContent = thresholdConfig.tag;
      tagEl.style.color = thresholdConfig.critical ? "#f87171" : "#fbbf24";
      tagEl.style.background = thresholdConfig.critical ? "rgba(239,68,68,0.18)" : "rgba(245,158,11,0.16)";
      tagEl.style.borderColor = thresholdConfig.critical ? "rgba(239,68,68,0.4)" : "rgba(245,158,11,0.3)";
    }
    if (titleEl) titleEl.textContent = thresholdConfig.title;
    if (descEl) descEl.textContent = thresholdConfig.desc;
    if (keyEl) keyEl.textContent = keyCode || currentActiveKey || "UXPRO-ACTIVE-KEY";
    if (timerEl) {
      timerEl.textContent = formatTimeHMS(secondsRemaining);
      timerEl.className = thresholdConfig.critical ? "countdown-timer critical" : "countdown-timer";
    }

    modalEl.style.display = "flex";

    // Start 1-second live countdown ticker
    if (activeExpiryCountdownInterval) clearInterval(activeExpiryCountdownInterval);
    activeExpiryCountdownInterval = setInterval(() => {
      if (currentRemainingSeconds !== null && currentRemainingSeconds > 0) {
        currentRemainingSeconds--;
        if (timerEl) timerEl.textContent = formatTimeHMS(currentRemainingSeconds);
      }
    }, 1000);
  }

  function closeExpiryModal() {
    if (typeof document === "undefined") return;
    const modalEl = document.getElementById("ultrax-expiry-modal");
    if (modalEl) modalEl.style.display = "none";
    if (activeExpiryCountdownInterval) {
      clearInterval(activeExpiryCountdownInterval);
      activeExpiryCountdownInterval = null;
    }
  }

  function setupExpiryModalHandlers() {
    if (typeof document === "undefined") return;

    // Close button & Remind later
    document.getElementById("btn-expiry-close-icon")?.addEventListener("click", () => {
      closeExpiryModal();
    });
    document.getElementById("btn-expiry-dismiss")?.addEventListener("click", () => {
      closeExpiryModal();
    });

    // Copy License Key button
    document.getElementById("btn-copy-expiry-key")?.addEventListener("click", () => {
      const key = currentActiveKey || document.getElementById("expiry-key-display")?.textContent || "";
      if (key && navigator.clipboard) {
        navigator.clipboard.writeText(key).then(() => {
          const btn = document.getElementById("btn-copy-expiry-key");
          if (btn) {
            btn.textContent = "✓ Copiado!";
            setTimeout(() => { btn.textContent = "📋 Copiar"; }, 2000);
          }
        });
      }
    });

    // WhatsApp Contact Support Button
    document.getElementById("btn-expiry-whatsapp")?.addEventListener("click", () => {
      const key = currentActiveKey || document.getElementById("expiry-key-display")?.textContent || "";
      const timeLeft = formatTimeHMS(currentRemainingSeconds || 0);
      const text = `Olá! Minha licença UltraX Pro (${key}) está expirando em ${timeLeft}. Gostaria de renovar/estender meu plano para continuar utilizando o Lovable.`;
      
      const cleanPhone = (supportWhatsappNumber || "").replace(/\D/g, "");
      const waUrl = cleanPhone 
        ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
        : `https://wa.me/?text=${encodeURIComponent(text)}`;
      
      window.open(waUrl, "_blank");
    });

    // Access Badge click to re-open expiry modal
    document.getElementById("access-badge")?.addEventListener("click", () => {
      if (currentRemainingSeconds !== null && currentRemainingSeconds <= 18000) {
        const matchingTier = EXPIRY_THRESHOLDS.find((t) => currentRemainingSeconds <= t.maxSeconds) || EXPIRY_THRESHOLDS[EXPIRY_THRESHOLDS.length - 1];
        showExpiryModal(matchingTier, currentRemainingSeconds, currentActiveKey);
      }
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setupExpiryModalHandlers);
    } else {
      setupExpiryModalHandlers();
    }
  }

  // Start heartbeat interval (runs every 10 seconds)
  setInterval(syncLicenseHeartbeat, 10000);

  // Sync on window focus if running in browser window
  if (typeof window !== "undefined" && window.addEventListener) {
    window.addEventListener("focus", () => {
      syncLicenseHeartbeat();
    });
  }
})();
