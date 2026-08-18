(() => {
  "use strict";
  if (globalThis.__ultraxWatermarkSelectedMethodFix) return;
  globalThis.__ultraxWatermarkSelectedMethodFix = true;

  const STORAGE_KEY = "ultrax_selected_method";
  const normalize = (value) => ({
    m0: "visual_edit",
    m1: "visual_edit",
    m2: "fix_error",
    seo_fix: "visual_edit",
  }[value] || (["visual_edit", "fix_error"].includes(value) ? value : "visual_edit"));

  let selectedMethod = "visual_edit";
  chrome.storage.local.get(STORAGE_KEY, (result) => {
    selectedMethod = normalize(result?.[STORAGE_KEY]);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      selectedMethod = normalize(changes[STORAGE_KEY].newValue);
    }
  });

  const originalSend = chrome.runtime.sendMessage.bind(chrome.runtime);
  const isWatermark = (message) => {
    try {
      return /watermark|marca d.?[aá]gua|remover marca/i.test(JSON.stringify(message || {}));
    } catch {
      return false;
    }
  };

  chrome.runtime.sendMessage = (...args) => {
    const index = typeof args[0] === "string" ? 1 : 0;
    const message = args[index];
    if (message && typeof message === "object" && isWatermark(message)) {
      const payload = message.payload && typeof message.payload === "object" ? message.payload : {};
      args[index] = {
        ...message,
        selectedMethod,
        selected_method: selectedMethod,
        method: selectedMethod,
        payload: {
          ...payload,
          selectedMethod,
          selected_method: selectedMethod,
          method: selectedMethod,
        },
      };
    }
    return originalSend(...args);
  };
})();
