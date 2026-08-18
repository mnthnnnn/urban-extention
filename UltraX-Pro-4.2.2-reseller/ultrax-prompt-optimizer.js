(() => {
  "use strict";

  const init = () => {
    const button = document.getElementById("btn-ai-optimize");
    const input = document.getElementById("msg-input");
    if (!button || !input || button.dataset.ultraxBound) return;

    button.dataset.ultraxBound = "1";
    const refresh = () => {
      button.disabled = !input.value.trim() || button.dataset.ultraxOptimizing === "1";
    };

    input.addEventListener("input", refresh);
    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();

      const prompt = input.value.trim();
      if (!prompt || button.dataset.ultraxOptimizing === "1") return;

      button.dataset.ultraxOptimizing = "1";
      refresh();
      try {
        const response = await fetch(
          "https://hzlajptzsscmzjblodgb.supabase.co/functions/v1/ultrax-tier",
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: "prompt_optimize", prompt }),
          },
        );
        const data = await response.json().catch(() => ({}));
        const optimized =
          data.optimized_prompt ||
          data.prompt ||
          data.result ||
          data.data?.optimized_prompt ||
          data.data?.prompt;

        if (!response.ok || typeof optimized !== "string" || !optimized.trim()) {
          throw new Error(data.error || window.UltraXI18n?.t('optimizerUnavailable') || "Optimization unavailable.");
        }

        input.value = optimized.trim();
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
      } catch (error) {
        console.warn("[UltraX] Falha ao otimizar prompt:", error);
      } finally {
        delete button.dataset.ultraxOptimizing;
        refresh();
      }
    }, true);

    refresh();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
