(function ultraXProductionConfig() {
  "use strict";

  const projectRef = "hzlajptzsscmzjblodgb";
  const supabaseUrl = `https://${projectRef}.supabase.co`;
  const functionBaseUrl = `${supabaseUrl}/functions/v1`;
  const anonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJIUzI1NiIsInJlZiI6Imh6bGFqcHR6c3NjbXpqYmxvZGdiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYwNjkwMzYsImV4cCI6MjEwMTY0NTAzNn0.Ofy5NoT_s-rXSOea1EITikiH8-iWjkHan0ky_7UeNTQ";

  // CLOUD / LOCAL KEYGEN SERVER URL
  // Replace with your Render/Vercel URL when deployed (e.g. "https://urban-extention.onrender.com")
  const KEYGEN_SERVER_URL = globalThis.__ULTRAX_CUSTOM_SERVER_URL || "http://localhost:3000";
  globalThis.__ULTRAX_KEYGEN_SERVER_URL = KEYGEN_SERVER_URL;

  globalThis.__ULTRAX_SUPABASE_PROJECT_REF = projectRef;
  globalThis.__ULTRAX_SUPABASE_URL = supabaseUrl;
  globalThis.__ULTRAX_FUNCTION_BASE_URL = functionBaseUrl;
  globalThis.__ULTRAX_SUPABASE_ANON_KEY = anonKey;
  globalThis.__SUPABASE_ANON_KEY = anonKey;
  globalThis.__ULTRAX_ENDPOINTS = Object.freeze({
    validateKey: `${KEYGEN_SERVER_URL}/api/validate-key`,
    licenseCheck: `${KEYGEN_SERVER_URL}/api/validate-key`,
    sessionBind: `${functionBaseUrl}/ultrax-session-bind`,
    tier: `${functionBaseUrl}/v3`,
    upload: `${functionBaseUrl}/ultrax-upload`,
    createProject: `${functionBaseUrl}/ultrax-create-project`,
    publishProject: `${functionBaseUrl}/ultrax-publish-project`,
    downloadProject: `${functionBaseUrl}/ultrax-download-project`,
    resetProject: `${functionBaseUrl}/ultrax-reset-project`,
  });
  globalThis.__ULTRAX_AI_PROMPT_URL = `${functionBaseUrl}/v3`;
  globalThis.__ULTRAX_AI_PROMPT_SUPABASE_ANON_KEY = anonKey;
})();
