// UltraX Pro • Keygen Admin Panel Client Application
(function () {
  "use strict";

  let currentKeys = [];
  let currentFilter = "all";
  let searchDebounceTimer = null;
  let activeAdjustKey = null;
  let activeEditKey = null;

  // DOM Elements
  const keysTableBody = document.getElementById("keysTableBody");
  const tableEmptyState = document.getElementById("tableEmptyState");
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const statusFilterTabs = document.getElementById("statusFilterTabs");
  const btnRefreshList = document.getElementById("btnRefreshList");
  const btnExportCsv = document.getElementById("btnExportCsv");
  const btnQuickTrial = document.getElementById("btnQuickTrial");
  const btnControlCenter = document.getElementById("btnControlCenter");

  // Stats Elements
  const statTotal = document.getElementById("statTotal");
  const statActive = document.getElementById("statActive");
  const statPaused = document.getElementById("statPaused");
  const statExpired = document.getElementById("statExpired");
  const statToday = document.getElementById("statToday");

  // Generate Modal Elements
  const generateModal = document.getElementById("generateModal");
  const btnOpenGenerateModal = document.getElementById("btnOpenGenerateModal");
  const btnEmptyGenerate = document.getElementById("btnEmptyGenerate");
  const btnCloseGenerateModal = document.getElementById("btnCloseGenerateModal");
  const btnCancelGenerate = document.getElementById("btnCancelGenerate");
  const generateKeyForm = document.getElementById("generateKeyForm");
  const durationPresetGroup = document.getElementById("durationPresetGroup");
  const customDaysInput = document.getElementById("customDaysInput");
  const keyCountInput = document.getElementById("keyCountInput");
  const keyPrefixInput = document.getElementById("keyPrefixInput");
  const planSelect = document.getElementById("planSelect");
  const clientNoteInput = document.getElementById("clientNoteInput");
  const customKeyCodeInput = document.getElementById("customKeyCodeInput");

  // Adjust Days Modal Elements
  const adjustDaysModal = document.getElementById("adjustDaysModal");
  const btnCloseAdjustModal = document.getElementById("btnCloseAdjustModal");
  const btnCancelAdjust = document.getElementById("btnCancelAdjust");
  const adjustKeyTargetCode = document.getElementById("adjustKeyTargetCode");
  const adjustDaysInput = document.getElementById("adjustDaysInput");
  const btnSubmitAdjust = document.getElementById("btnSubmitAdjust");
  const stepperMinus = document.getElementById("stepperMinus");
  const stepperPlus = document.getElementById("stepperPlus");

  // Control Center Modal Elements
  const controlCenterModal = document.getElementById("controlCenterModal");
  const btnCloseControlCenter = document.getElementById("btnCloseControlCenter");
  const btnCancelControlCenter = document.getElementById("btnCancelControlCenter");
  const btnSaveControlCenter = document.getElementById("btnSaveControlCenter");
  const ctrlMaintenanceSwitch = document.getElementById("ctrlMaintenanceSwitch");
  const ctrlMaintenanceMsg = document.getElementById("ctrlMaintenanceMsg");
  const ctrlBroadcastSwitch = document.getElementById("ctrlBroadcastSwitch");
  const ctrlBroadcastMsg = document.getElementById("ctrlBroadcastMsg");
  const featDownload = document.getElementById("featDownload");
  const featMask = document.getElementById("featMask");
  const featUltraAi = document.getElementById("featUltraAi");
  const btnBulkPauseAll = document.getElementById("btnBulkPauseAll");
  const btnBulkResumeAll = document.getElementById("btnBulkResumeAll");
  const btnBulkExtend30d = document.getElementById("btnBulkExtend30d");
  const btnBulkResetDevices = document.getElementById("btnBulkResetDevices");

  // Share Message Modal Elements
  const shareMessageModal = document.getElementById("shareMessageModal");
  const btnCloseShareModal = document.getElementById("btnCloseShareModal");
  const btnCloseShare = document.getElementById("btnCloseShare");
  const btnCopyShareMessage = document.getElementById("btnCopyShareMessage");
  const shareMessageText = document.getElementById("shareMessageText");

  // Edit Key Modal Elements
  const editKeyModal = document.getElementById("editKeyModal");
  const btnCloseEditModal = document.getElementById("btnCloseEditModal");
  const btnCancelEdit = document.getElementById("btnCancelEdit");
  const btnSaveEdit = document.getElementById("btnSaveEdit");
  const editKeyTitle = document.getElementById("editKeyTitle");
  const editKeyNote = document.getElementById("editKeyNote");
  const editKeyPlan = document.getElementById("editKeyPlan");
  const editKeyMaxDevices = document.getElementById("editKeyMaxDevices");
  const btnKickSession = document.getElementById("btnKickSession");

  // Toast Container
  const toastContainer = document.getElementById("toastContainer");

  // -------------------------------------------------------------
  // Toast Notification System
  // -------------------------------------------------------------
  function showToast(message, type = "success", duration = 3500) {
    const toast = document.createElement("div");
    toast.className = `ios-toast ${type}`;
    
    let iconSvg = "";
    if (type === "success") {
      iconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#30d158" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    } else if (type === "error") {
      iconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ff453a" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    } else {
      iconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffd60a" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
    }

    toast.innerHTML = `${iconSvg}<span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(-10px) scale(0.95)";
      toast.style.transition = "all 0.25s ease-out";
      setTimeout(() => toast.remove(), 250);
    }, duration);
  }

  // -------------------------------------------------------------
  // Fetch Stats & Keys
  // -------------------------------------------------------------
  async function fetchStats() {
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      if (data.ok) {
        statTotal.textContent = data.total || 0;
        statActive.textContent = data.active || 0;
        statPaused.textContent = data.paused || 0;
        statExpired.textContent = data.expired || 0;
        statToday.textContent = data.todayCount || 0;
      }
    } catch (e) {
      console.warn("Failed to fetch stats:", e);
    }
  }

  async function fetchKeys() {
    try {
      const q = encodeURIComponent(searchInput.value.trim());
      const res = await fetch(`/api/keys?q=${q}&status=${currentFilter}`);
      const data = await res.json();
      if (data.ok) {
        currentKeys = data.keys || [];
        renderKeysTable(currentKeys);
      }
    } catch (e) {
      console.error("Failed to load keys:", e);
      showToast("Error loading keys from server.", "error");
    }
  }

  // -------------------------------------------------------------
  // Render Keys Table
  // -------------------------------------------------------------
  function renderKeysTable(keys) {
    keysTableBody.innerHTML = "";

    if (!keys || keys.length === 0) {
      tableEmptyState.style.display = "flex";
      return;
    }

    tableEmptyState.style.display = "none";

    keys.forEach((k) => {
      const tr = document.createElement("tr");

      // Status info
      const statusClass = k.computedStatus || k.status || "active";
      const statusLabel = statusClass.charAt(0).toUpperCase() + statusClass.slice(1);

      // Remaining days/time text
      let remainingText = k.remainingFormatted || `${k.remainingDays} days`;
      if (k.isLifetime) {
        remainingText = "Lifetime ∞";
      } else if (k.computedStatus === "expired") {
        remainingText = "Expired";
      } else if (k.isTrial || (k.remainingMinutes && k.remainingMinutes <= 60)) {
        remainingText = `⚡ ${k.remainingFormatted || (k.remainingMinutes + "m left")}`;
      }

      // Expiry formatted
      const expiryFormatted = k.expiresAt
        ? new Date(k.expiresAt).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : "Never";

      // Devices info
      const deviceCount = (k.devices && k.devices.length) || 0;
      const deviceText = deviceCount > 0 ? `${deviceCount} bound` : `0 / ${k.maxDevices || 1}`;

      // Quick action buttons
      const isPaused = k.status === "paused";
      const pauseResumeBtn = isPaused
        ? `<button class="action-btn resume-btn" data-action="resume" data-key="${k.keyCode}" title="Resume license">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
             Resume
           </button>`
        : `<button class="action-btn pause-btn" data-action="pause" data-key="${k.keyCode}" title="Pause license">
             <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>
             Pause
           </button>`;

      const onlineDot = k.isOnline
        ? `<span class="live-pulse" title="Device currently online & active"></span>`
        : `<span class="idle-dot" title="Device idle/offline"></span>`;

      tr.innerHTML = `
        <td>
          <div style="display:flex;align-items:center;">
            ${onlineDot}
            <div class="key-code-badge" data-key="${k.keyCode}" title="Click to copy key code">
              <span>${k.keyCode}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
            </div>
          </div>
        </td>
        <td>
          <span style="font-weight: 500;">${k.note || "<span style='color:var(--ios-text-muted)'>—</span>"}</span>
        </td>
        <td>
          <span class="plan-badge ${k.plan || "pro"}">${(k.plan || "PRO").toUpperCase()}</span>
        </td>
        <td>
          <div class="status-chip ${statusClass}">
            <span class="dot"></span>
            <span>${statusLabel}</span>
          </div>
        </td>
        <td>
          <span style="font-size: 12.5px; color: var(--ios-text-secondary);">${expiryFormatted}</span>
        </td>
        <td>
          <span style="font-weight: 600; color: ${k.computedStatus === "expired" ? "var(--ios-danger)" : "var(--ios-text-primary)"}">
            ${remainingText}
          </span>
        </td>
        <td>
          <span style="font-size: 12px; color: var(--ios-text-secondary);">${deviceText}</span>
        </td>
        <td>
          <div class="table-actions">
            <button class="action-btn" data-action="share" data-key="${k.keyCode}" title="Customer Message Template (WhatsApp/Telegram)">
              💬 Msg
            </button>
            ${pauseResumeBtn}
            <button class="action-btn days-btn" data-action="adjust-days" data-key="${k.keyCode}" title="Add/Remove Days">
              ±Days
            </button>
            <button class="action-btn" data-action="edit" data-key="${k.keyCode}" title="Edit Key Settings">
              ⚙️
            </button>
            <button class="action-btn reset-btn" data-action="reset-device" data-key="${k.keyCode}" title="Reset Device Binding">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6"></path><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
            </button>
            <button class="action-btn delete-btn" data-action="delete" data-key="${k.keyCode}" title="Delete Key">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;

      keysTableBody.appendChild(tr);
    });
  }

  // -------------------------------------------------------------
  // Table Click Handlers (Copy, Actions)
  // -------------------------------------------------------------
  keysTableBody.addEventListener("click", async (e) => {
    // 1-Click Copy Key
    const badge = e.target.closest(".key-code-badge");
    if (badge) {
      const keyText = badge.getAttribute("data-key");
      if (keyText) {
        await navigator.clipboard.writeText(keyText);
        showToast(`Copied ${keyText} to clipboard!`, "success", 2500);
        badge.style.transform = "scale(1.05)";
        setTimeout(() => (badge.style.transform = "scale(1)"), 150);
      }
      return;
    }

    // Action Buttons
    const btn = e.target.closest(".action-btn");
    if (!btn) return;

    const action = btn.getAttribute("data-action");
    const keyCode = btn.getAttribute("data-key");
    const keyObj = currentKeys.find(k => k.keyCode === keyCode);

    if (action === "share") {
      openShareModal(keyObj || { keyCode });
    } else if (action === "edit") {
      openEditModal(keyObj || { keyCode });
    } else if (action === "pause") {
      try {
        const res = await fetch("/api/keys/pause", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: keyCode }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast(`License ${keyCode} PAUSED. Extension access blocked immediately.`, "warning");
          refreshAll();
        } else {
          showToast(data.message || "Failed to pause key.", "error");
        }
      } catch (err) {
        showToast("Server error pausing key.", "error");
      }
    } else if (action === "resume") {
      try {
        const res = await fetch("/api/keys/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: keyCode }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast(`License ${keyCode} RESUMED successfully!`, "success");
          refreshAll();
        } else {
          showToast(data.message || "Failed to resume key.", "error");
        }
      } catch (err) {
        showToast("Server error resuming key.", "error");
      }
    } else if (action === "adjust-days") {
      activeAdjustKey = keyCode;
      adjustKeyTargetCode.textContent = keyCode;
      adjustDaysInput.value = "7";
      adjustDaysModal.style.display = "flex";
    } else if (action === "reset-device") {
      if (confirm(`Reset device binding for key ${keyCode}? This will allow the user to bind on a new computer.`)) {
        try {
          const res = await fetch("/api/keys/reset-device", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: keyCode }),
          });
          const data = await res.json();
          if (data.ok) {
            showToast(`Device binding for ${keyCode} has been reset.`, "success");
            refreshAll();
          }
        } catch (err) {
          showToast("Error resetting device.", "error");
        }
      }
    } else if (action === "delete") {
      if (confirm(`Are you sure you want to permanently delete/revoke license ${keyCode}?`)) {
        try {
          const res = await fetch("/api/keys/delete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key: keyCode }),
          });
          const data = await res.json();
          if (data.ok) {
            showToast(`License ${keyCode} deleted.`, "warning");
            refreshAll();
          }
        } catch (err) {
          showToast("Error deleting key.", "error");
        }
      }
    }
  });

  // -------------------------------------------------------------
  // Quick 30-Min Trial Button in Header
  // -------------------------------------------------------------
  if (btnQuickTrial) {
    btnQuickTrial.addEventListener("click", async () => {
      btnQuickTrial.disabled = true;
      try {
        const res = await fetch("/api/keys/trial", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ note: "30-Min Trial Generated from Dashboard" })
        });
        const data = await res.json();
        if (data.ok && data.key_code) {
          await navigator.clipboard.writeText(data.key_code);
          showToast(`⚡ Generated & Copied 30-Min Trial Key: ${data.key_code}`, "success", 4500);
          refreshAll();
        } else {
          showToast(data.message || "Failed to generate trial key.", "error");
        }
      } catch (err) {
        showToast("Error generating trial key.", "error");
      } finally {
        btnQuickTrial.disabled = false;
      }
    });
  }

  // -------------------------------------------------------------
  // Customer WhatsApp/Telegram Delivery Message Modal
  // -------------------------------------------------------------
  function openShareModal(keyObj) {
    const duration = keyObj.isLifetime ? "Lifetime Unlimited" : (keyObj.remainingFormatted || `${keyObj.durationDays || 30} Days`);
    const plan = (keyObj.plan || "PRO").toUpperCase();
    const msg = 
`🚀 *UltraX Pro - Your License Key* 🚀

🔑 *Key Code:* \`${keyObj.keyCode}\`
⏳ *Duration:* ${duration}
⚡ *Plan:* UltraX ${plan}
📱 *Max Devices:* ${keyObj.maxDevices || 1}

*Activation Instructions:*
1. Open the UltraX Pro extension in Chrome.
2. Paste your Key Code in the activation box.
3. Click "Ativar Licença". Enjoy unlimited features!`;

    shareMessageText.value = msg;
    shareMessageModal.style.display = "flex";
  }

  function closeShareModal() {
    shareMessageModal.style.display = "none";
  }

  btnCloseShareModal.addEventListener("click", closeShareModal);
  btnCloseShare.addEventListener("click", closeShareModal);

  btnCopyShareMessage.addEventListener("click", async () => {
    await navigator.clipboard.writeText(shareMessageText.value);
    showToast("Message copied! Ready to paste on WhatsApp / Telegram.", "success", 3000);
    closeShareModal();
  });

  // -------------------------------------------------------------
  // Key Edit Modal Handling
  // -------------------------------------------------------------
  function openEditModal(keyObj) {
    activeEditKey = keyObj;
    editKeyTitle.textContent = keyObj.keyCode;
    editKeyNote.value = keyObj.note || "";
    editKeyPlan.value = keyObj.plan || "pro";
    editKeyMaxDevices.value = keyObj.maxDevices || 1;
    editKeyModal.style.display = "flex";
  }

  function closeEditModal() {
    editKeyModal.style.display = "none";
    activeEditKey = null;
  }

  btnCloseEditModal.addEventListener("click", closeEditModal);
  btnCancelEdit.addEventListener("click", closeEditModal);

  btnSaveEdit.addEventListener("click", async () => {
    if (!activeEditKey) return;
    try {
      const res = await fetch("/api/keys/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: activeEditKey.keyCode,
          note: editKeyNote.value.trim(),
          plan: editKeyPlan.value,
          maxDevices: parseInt(editKeyMaxDevices.value, 10) || 1,
        })
      });
      const data = await res.json();
      if (data.ok) {
        showToast(`Settings for ${activeEditKey.keyCode} updated.`, "success");
        closeEditModal();
        refreshAll();
      } else {
        showToast(data.message || "Failed to update key.", "error");
      }
    } catch (err) {
      showToast("Server error updating key.", "error");
    }
  });

  btnKickSession.addEventListener("click", async () => {
    if (!activeEditKey) return;
    if (confirm(`Terminate active session for ${activeEditKey.keyCode}? This will kick the connected user back to the login screen.`)) {
      try {
        const res = await fetch("/api/keys/kick-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: activeEditKey.keyCode })
        });
        const data = await res.json();
        if (data.ok) {
          showToast(`Active session terminated for ${activeEditKey.keyCode}. Key paused.`, "warning", 3500);
          closeEditModal();
          refreshAll();
        } else {
          showToast(data.message || "Failed to kick session.", "error");
        }
      } catch (err) {
        showToast("Error kicking session.", "error");
      }
    }
  });

  // -------------------------------------------------------------
  // Extension Control Center Modal Handling
  // -------------------------------------------------------------
  async function openControlCenter() {
    try {
      const res = await fetch("/api/config");
      const data = await res.json();
      if (data.ok && data.config) {
        const cfg = data.config;
        ctrlMaintenanceSwitch.checked = !!cfg.maintenanceMode;
        ctrlMaintenanceMsg.value = cfg.maintenanceMessage || "";
        ctrlBroadcastSwitch.checked = !!cfg.broadcastActive;
        ctrlBroadcastMsg.value = cfg.broadcastMessage || "";
        featDownload.checked = cfg.features?.allowDownload !== false;
        featMask.checked = cfg.features?.allowMask !== false;
        featUltraAi.checked = cfg.features?.allowUltraAi !== false;
      }
    } catch (e) {
      console.warn("Failed to load config:", e);
    }
    controlCenterModal.style.display = "flex";
  }

  function closeControlCenter() {
    controlCenterModal.style.display = "none";
  }

  btnControlCenter.addEventListener("click", openControlCenter);
  btnCloseControlCenter.addEventListener("click", closeControlCenter);
  btnCancelControlCenter.addEventListener("click", closeControlCenter);

  btnSaveControlCenter.addEventListener("click", async () => {
    try {
      const res = await fetch("/api/config/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maintenanceMode: ctrlMaintenanceSwitch.checked,
          maintenanceMessage: ctrlMaintenanceMsg.value.trim(),
          broadcastActive: ctrlBroadcastSwitch.checked,
          broadcastMessage: ctrlBroadcastMsg.value.trim(),
          features: {
            allowDownload: featDownload.checked,
            allowMask: featMask.checked,
            allowUltraAi: featUltraAi.checked,
          }
        })
      });
      const data = await res.json();
      if (data.ok) {
        showToast("Global extension settings saved! Reflects instantly.", "success");
        closeControlCenter();
      } else {
        showToast(data.message || "Failed to update settings.", "error");
      }
    } catch (err) {
      showToast("Server error saving settings.", "error");
    }
  });

  // Bulk Actions
  async function triggerBulkAction(action, confirmPrompt) {
    if (confirm(confirmPrompt)) {
      try {
        const res = await fetch("/api/keys/bulk-action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action })
        });
        const data = await res.json();
        if (data.ok) {
          showToast(data.message || `Bulk ${action} applied!`, "success", 3000);
          refreshAll();
        }
      } catch (err) {
        showToast("Error running bulk action.", "error");
      }
    }
  }

  btnBulkPauseAll.addEventListener("click", () => triggerBulkAction("pause", "Are you sure you want to PAUSE ALL keys? All user extensions will be blocked."));
  btnBulkResumeAll.addEventListener("click", () => triggerBulkAction("resume", "Are you sure you want to RESUME ALL paused keys?"));
  btnBulkExtend30d.addEventListener("click", () => triggerBulkAction("extend-30d", "Add 30 validity days to ALL keys?"));
  btnBulkResetDevices.addEventListener("click", () => triggerBulkAction("reset-devices", "Reset device bindings for ALL keys?"));

  // -------------------------------------------------------------
  // Adjust Days Modal Handling
  // -------------------------------------------------------------
  function closeAdjustModal() {
    adjustDaysModal.style.display = "none";
    activeAdjustKey = null;
  }

  btnCloseAdjustModal.addEventListener("click", closeAdjustModal);
  btnCancelAdjust.addEventListener("click", closeAdjustModal);

  // Quick Preset Adjust Buttons (+1, +7, +30, -1, -7, -30)
  document.querySelectorAll(".quick-adj-btn[data-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = parseInt(btn.getAttribute("data-delta"), 10);
      adjustDaysInput.value = delta;
    });
  });

  stepperMinus.addEventListener("click", () => {
    let val = parseInt(adjustDaysInput.value, 10) || 0;
    adjustDaysInput.value = val - 1;
  });

  stepperPlus.addEventListener("click", () => {
    let val = parseInt(adjustDaysInput.value, 10) || 0;
    adjustDaysInput.value = val + 1;
  });

  btnSubmitAdjust.addEventListener("click", async () => {
    if (!activeAdjustKey) return;
    const daysDelta = parseInt(adjustDaysInput.value, 10);
    if (isNaN(daysDelta) || daysDelta === 0) {
      showToast("Please enter a valid non-zero days adjustment.", "warning");
      return;
    }

    try {
      const res = await fetch("/api/keys/adjust-days", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: activeAdjustKey, days: daysDelta }),
      });
      const data = await res.json();
      if (data.ok) {
        showToast(`Adjusted ${daysDelta > 0 ? "+" : ""}${daysDelta} days for ${activeAdjustKey}!`, "success");
        closeAdjustModal();
        refreshAll();
      } else {
        showToast(data.message || "Failed to adjust days.", "error");
      }
    } catch (err) {
      showToast("Server error adjusting days.", "error");
    }
  });

  // -------------------------------------------------------------
  // Generate Keys Modal Handling
  // -------------------------------------------------------------
  function openGenerateModal() {
    generateModal.style.display = "flex";
    clientNoteInput.focus();
  }

  function closeGenerateModal() {
    generateModal.style.display = "none";
    generateKeyForm.reset();
    customDaysInput.value = "30";
    keyCountInput.value = "1";
    keyPrefixInput.value = "UXPRO";
    setActiveDurationChip("30");
  }

  btnOpenGenerateModal.addEventListener("click", openGenerateModal);
  btnEmptyGenerate.addEventListener("click", openGenerateModal);
  btnCloseGenerateModal.addEventListener("click", closeGenerateModal);
  btnCancelGenerate.addEventListener("click", closeGenerateModal);

  let selectedDurationMinutes = null;

  function setActiveDurationChip(daysVal, minsVal = null) {
    document.querySelectorAll(".chip-btn").forEach((btn) => {
      if (minsVal && btn.getAttribute("data-mins") === String(minsVal)) {
        btn.classList.add("active");
      } else if (!minsVal && daysVal && btn.getAttribute("data-days") === String(daysVal)) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });
  }

  durationPresetGroup.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip-btn");
    if (!chip) return;

    const mins = chip.getAttribute("data-mins");
    const days = chip.getAttribute("data-days");

    if (mins) {
      selectedDurationMinutes = parseInt(mins, 10);
      setActiveDurationChip(null, mins);
      customDaysInput.value = "0";
      customDaysInput.placeholder = "30 Minutes Trial";
      if (!clientNoteInput.value) {
        clientNoteInput.value = "30 Min Free Trial";
      }
    } else {
      selectedDurationMinutes = null;
      setActiveDurationChip(days);
      if (days === "lifetime") {
        customDaysInput.value = "3650";
      } else {
        customDaysInput.value = days;
      }
      customDaysInput.placeholder = "e.g. 30";
    }
  });

  customDaysInput.addEventListener("input", () => {
    selectedDurationMinutes = null;
    setActiveDurationChip(customDaysInput.value);
  });

  // Submit Generate Form
  generateKeyForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const count = parseInt(keyCountInput.value, 10) || 1;
    const prefix = keyPrefixInput.value.trim() || (selectedDurationMinutes ? "TRIAL" : "UXPRO");
    const plan = planSelect.value;
    const note = clientNoteInput.value.trim();
    const durationDays = parseInt(customDaysInput.value, 10) || (selectedDurationMinutes ? 0 : 30);
    const durationMinutes = selectedDurationMinutes || null;
    const isLifetime = !durationMinutes && durationDays >= 3650;
    const customKeyCode = customKeyCodeInput.value.trim();

    const submitBtn = document.getElementById("btnSubmitGenerate");
    submitBtn.disabled = true;

    try {
      const res = await fetch("/api/keys/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count,
          prefix,
          plan,
          note,
          durationDays,
          durationMinutes,
          isLifetime,
          customKeyCode,
        }),
      });

      const data = await res.json();
      if (data.ok) {
        showToast(`Generated ${data.keys.length} license key(s) successfully!`, "success", 4000);
        closeGenerateModal();
        refreshAll();
      } else {
        showToast(data.message || "Failed to generate keys.", "error");
      }
    } catch (err) {
      showToast("Server error generating keys.", "error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  // -------------------------------------------------------------
  // Filter Tabs & Search
  // -------------------------------------------------------------
  statusFilterTabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".ios-segment");
    if (!tab) return;

    document.querySelectorAll(".ios-segment").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    currentFilter = tab.getAttribute("data-filter") || "all";
    fetchKeys();
  });

  searchInput.addEventListener("input", () => {
    clearSearchBtn.style.display = searchInput.value ? "flex" : "none";
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(fetchKeys, 250);
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    clearSearchBtn.style.display = "none";
    fetchKeys();
  });

  btnRefreshList.addEventListener("click", () => {
    refreshAll();
    showToast("Keys refreshed from server.", "success", 1800);
  });

  // -------------------------------------------------------------
  // CSV Export
  // -------------------------------------------------------------
  btnExportCsv.addEventListener("click", () => {
    if (!currentKeys || currentKeys.length === 0) {
      showToast("No keys to export.", "warning");
      return;
    }

    let csv = "License Key,Customer / Note,Plan,Status,Expires At,Remaining Days,Devices Bound\n";
    currentKeys.forEach((k) => {
      const cleanNote = (k.note || "").replace(/"/g, '""');
      const devCount = (k.devices && k.devices.length) || 0;
      csv += `"${k.keyCode}","${cleanNote}","${k.plan}","${k.computedStatus}","${k.expiresAt || "Lifetime"}","${k.remainingDays}","${devCount}"\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ultrax_keys_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV export downloaded.", "success");
  });

  // -------------------------------------------------------------
  // Initial Load & Auto Refresh
  // -------------------------------------------------------------
  function refreshAll() {
    fetchStats();
    fetchKeys();
  }

  refreshAll();

  // Auto refresh every 15 seconds
  setInterval(() => {
    fetchStats();
    fetchKeys();
  }, 15000);

  // Close modals on Escape key
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeGenerateModal();
      closeAdjustModal();
      closeControlCenter();
      closeShareModal();
      closeEditModal();
    }
  });
})();
