(() => {
  if (window.__ULTRAX_SECURITY_BRAND_PATCH_V1__) return;
  window.__ULTRAX_SECURITY_BRAND_PATCH_V1__ = true;

  const BRAND_PATTERNS = [
    /\bLOV\s*3(?:[._]\d+)?(?:\s*NEON\s*NOIR)?\b/gi,
    /\bUltraX - PRO - PRO(?:[._]\d+)?\b/gi,
    /\bVerifica(?:ç|c)[ãa]o de seguran(?:ç|c)a\b/gi,
    /\bSEO scan\b/gi,
    /\bSEO review\b/gi,
  ];
  const REPLACEMENT = "UltraX - PRO";
  const IGNORE_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "TEXTAREA",
    "INPUT",
    "CODE",
    "PRE",
  ]);

  function normalize(value) {
    let result = String(value || "");
    for (const pattern of BRAND_PATTERNS) {
      pattern.lastIndex = 0;
      result = result.replace(pattern, REPLACEMENT);
    }
    return result;
  }

  function replaceTextNode(node) {
    if (!node?.nodeValue || IGNORE_TAGS.has(node.parentElement?.tagName)) return;
    const next = normalize(node.nodeValue);
    if (next !== node.nodeValue) node.nodeValue = next;
  }

  function scan(root = document.body) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      replaceTextNode(root);
      return;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) replaceTextNode(walker.currentNode);
  }

  function start() {
    if (!document.body) return false;
    scan(document.body);
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          replaceTextNode(mutation.target);
          continue;
        }
        for (const node of mutation.addedNodes) scan(node);
      }
    });
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return true;
  }

  if (!start()) {
    addEventListener("DOMContentLoaded", start, { once: true });
  }
})();
