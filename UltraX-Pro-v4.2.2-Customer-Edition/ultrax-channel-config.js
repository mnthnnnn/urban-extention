(function ultraXResellerChannelConfig() {
  "use strict";
  const validateUrl = "http://localhost:3000/api/validate-key";
  globalThis.__ULTRAX_CHANNEL = "reseller";
  globalThis.__ULTRAX_VALIDATE_URL = validateUrl;
  globalThis.__ULTRAX_CHANNEL_CONFIG = Object.freeze({
    CHANNEL: "reseller",
    API_BASE: "http://localhost:3000",
    VALIDATE_URL: validateUrl,
    BRAND: Object.freeze({
      name: "UltraX Revenda",
      supportUrl: "http://localhost:3000",
    }),
  });
})();
