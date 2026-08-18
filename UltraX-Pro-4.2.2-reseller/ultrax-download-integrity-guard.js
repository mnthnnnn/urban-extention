(() => {
  "use strict";

  const GUARD_KEY = "__ultraxDownloadIntegrityGuardInstalled";
  if (globalThis[GUARD_KEY]) return;

  const nativeFetch = globalThis.fetch.bind(globalThis);
  const downloadEndpoint = /\/functions\/v1\/ultrax-download-project(?:[/?#]|$)/i;

  const guardedFetch = async (...args) => {
    const response = await nativeFetch(...args);
    const request = args[0];
    const requestUrl = String(
      typeof request === "string" || request instanceof URL
        ? request
        : request?.url || "",
    );

    if (!downloadEndpoint.test(requestUrl) || !response.ok) return response;

    const fileCount = Number(response.headers.get("X-UltraX-File-Count"));
    const contentType = response.headers.get("Content-Type") || "";
    const contentLength = Number(response.headers.get("Content-Length") || 0);
    const valid =
      /application\/(?:zip|octet-stream)/i.test(contentType) &&
      Number.isInteger(fileCount) &&
      fileCount > 0 &&
      (!contentLength || contentLength > 22);

    if (valid) return response;

    return new Response(
      JSON.stringify({
        sucesso: false,
        ok: false,
        error: globalThis.UltraXI18n?.t('downloadIncomplete') || "The server did not return all project files. The download was canceled.",
      }),
      {
        status: 502,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  Object.defineProperty(globalThis, GUARD_KEY, {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false,
  });
  globalThis.fetch = guardedFetch;
})();
