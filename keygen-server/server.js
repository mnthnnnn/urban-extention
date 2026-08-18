const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DATA_DIR, "keys.json");
const PUBLIC_DIR = path.join(__dirname, "public");

// Ensure data directory and DB file exist
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Database helper functions
function loadDatabase() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (!parsed.config) {
        parsed.config = {
          maintenanceMode: false,
          maintenanceMessage: "UltraX Pro is undergoing server maintenance. Please check back shortly.",
          broadcastActive: false,
          broadcastMessage: "⚡ UltraX Pro: High-speed AI & Full Code Exporter enabled!",
          broadcastType: "info",
          features: {
            allowDownload: true,
            allowMask: true,
            allowUltraAi: true,
          }
        };
      }
      return parsed;
    }
  } catch (err) {
    console.error("[DB Error] Failed to read database, creating new one:", err);
  }
  return { 
    keys: [], 
    config: {
      maintenanceMode: false,
      maintenanceMessage: "UltraX Pro is undergoing server maintenance. Please check back shortly.",
      broadcastActive: false,
      broadcastMessage: "⚡ UltraX Pro: High-speed AI & Full Code Exporter enabled!",
      broadcastType: "info",
      features: {
        allowDownload: true,
        allowMask: true,
        allowUltraAi: true,
      }
    },
    auditLogs: [] 
  };
}

function saveDatabase(db) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("[DB Error] Failed to save database:", err);
    return false;
  }
}

// Initial demo keys if DB is empty
(function initSeedKeys() {
  const db = loadDatabase();
  if (!db.keys || db.keys.length === 0) {
    const now = new Date();
    const expiry30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const expiry7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const lifetime = new Date(now.getTime() + 3650 * 24 * 60 * 60 * 1000).toISOString();

    db.keys = [
      {
        id: "key_" + crypto.randomUUID().slice(0, 8),
        keyCode: "UXPRO-VIP-ULTRA-2026",
        note: "Master Admin VIP Key",
        plan: "ultra",
        status: "active", // active | paused | revoked
        createdAt: now.toISOString(),
        activatedAt: now.toISOString(),
        expiresAt: lifetime,
        durationDays: 3650,
        isLifetime: true,
        devices: [],
        maxDevices: 5,
        totalValidations: 0,
        lastUsedAt: null,
      },
      {
        id: "key_" + crypto.randomUUID().slice(0, 8),
        keyCode: "UXPRO-DEMO-30DAYS-TEST",
        note: "Standard 30 Days Test License",
        plan: "pro",
        status: "active",
        createdAt: now.toISOString(),
        activatedAt: null,
        expiresAt: expiry30Days,
        durationDays: 30,
        isLifetime: false,
        devices: [],
        maxDevices: 1,
        totalValidations: 0,
        lastUsedAt: null,
      },
      {
        id: "key_" + crypto.randomUUID().slice(0, 8),
        keyCode: "UXPRO-WEEK-TRIAL-PASS",
        note: "7 Days Trial License",
        plan: "pro",
        status: "active",
        createdAt: now.toISOString(),
        activatedAt: null,
        expiresAt: expiry7Days,
        durationDays: 7,
        isLifetime: false,
        devices: [],
        maxDevices: 1,
        totalValidations: 0,
        lastUsedAt: null,
      },
    ];
    saveDatabase(db);
    console.log("[DB] Seeded initial sample keys.");
  }
})();

// Format key generator
function generateRandomKeyCode(prefix = "UXPRO") {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const segment = (len = 4) => {
    let res = "";
    for (let i = 0; i < len; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return res;
  };
  return `${prefix.toUpperCase().trim()}-${segment(4)}-${segment(4)}-${segment(4)}`;
}

// Calculate remaining time
function calculateKeyStatus(key) {
  const now = Date.now();
  const expTime = key.expiresAt ? Date.parse(key.expiresAt) : null;
  const isExpired = expTime && expTime <= now && !key.isLifetime;
  
  let computedStatus = key.status;
  if (key.status !== "paused" && key.status !== "revoked" && isExpired) {
    computedStatus = "expired";
  }

  let remainingSeconds = 0;
  let remainingDays = 0;
  let remainingMinutes = 0;
  let remainingFormatted = "";

  if (key.isLifetime) {
    remainingSeconds = 315360000;
    remainingDays = 3650;
    remainingMinutes = 5256000;
    remainingFormatted = "Lifetime";
  } else if (expTime) {
    const diff = Math.max(0, Math.floor((expTime - now) / 1000));
    remainingSeconds = diff;
    remainingDays = parseFloat((diff / (24 * 3600)).toFixed(2));
    remainingMinutes = Math.ceil(diff / 60);

    if (diff <= 0) {
      remainingFormatted = "Expired";
    } else if (diff < 3600) {
      remainingFormatted = `${remainingMinutes}m left`;
    } else if (diff < 86400) {
      const hours = (diff / 3600).toFixed(1);
      remainingFormatted = `${hours}h left`;
    } else {
      remainingFormatted = `${Math.ceil(remainingDays)}d left`;
    }
  }

  let isOnline = false;
  if (key.lastUsedAt) {
    const lastPing = Date.parse(key.lastUsedAt);
    if (!isNaN(lastPing) && (now - lastPing) < 45000) {
      isOnline = true;
    }
  }

  return {
    ...key,
    computedStatus,
    isExpired,
    isOnline,
    remainingSeconds,
    remainingMinutes,
    remainingDays,
    remainingFormatted,
  };
}

// HTTP request body parser
function parseJsonBody(req) {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 10 * 1024 * 1024) req.destroy();
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

// Send JSON Response
function sendJson(res, statusCode, data) {
  const payload = JSON.stringify(data);
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-ultrax-license-key, x-extension-id, x-extension-version",
  });
  res.end(payload);
}

// MIME types for static files
const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

// Main Server Dispatcher
const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const pathname = urlObj.pathname;
  const method = req.method.toUpperCase();

  // Handle CORS preflight
  if (method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, apikey, x-ultrax-license-key, x-extension-id, x-extension-version",
      "Access-Control-Max-Age": "86400",
    });
    return res.end();
  }

  // -------------------------------------------------------------
  // EXTENSION LICENSE VALIDATION ENDPOINT
  // Matches /api/validate-key, /functions/v1/validate-key, /validate-key
  // -------------------------------------------------------------
  if (
    (pathname === "/api/validate-key" ||
      pathname === "/functions/v1/validate-key" ||
      pathname === "/validate-key" ||
      pathname === "/license-check") &&
    method === "POST"
  ) {
    const body = await parseJsonBody(req);
    const keyCandidate = String(
      body.key_code || body.key || body.license_key || req.headers["x-ultrax-license-key"] || ""
    ).trim();
    const deviceId = String(body.device_id || body.deviceId || req.headers["x-ultrax-device-id"] || "device_default").trim();

    if (!keyCandidate) {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "missing_key",
        message: "No license key provided in request.",
        error: "Please enter your UltraX Pro license key.",
      });
    }

    const db = loadDatabase();

    // Check Maintenance Mode
    if (db.config && db.config.maintenanceMode) {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "maintenance",
        message: db.config.maintenanceMessage || "UltraX is currently undergoing system maintenance. Please try again soon.",
        error: db.config.maintenanceMessage || "System maintenance in progress.",
      });
    }

    const keyObj = db.keys.find(
      (k) => k.keyCode.toUpperCase() === keyCandidate.toUpperCase()
    );

    if (!keyObj) {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "invalid",
        message: "License key is invalid or does not exist.",
        error: "Invalid license key. Please check and try again.",
      });
    }

    const calculated = calculateKeyStatus(keyObj);

    // Check if Paused
    if (keyObj.status === "paused") {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "paused",
        message: "This license key has been PAUSED by the administrator.",
        error: "Your license has been paused. Please contact support.",
      });
    }

    // Check if Revoked
    if (keyObj.status === "revoked") {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "revoked",
        message: "This license key has been revoked.",
        error: "License revoked. Please obtain a valid key.",
      });
    }

    // Check if Expired
    if (calculated.isExpired) {
      return sendJson(res, 200, {
        valid: false,
        success: false,
        sucesso: false,
        ok: false,
        status: "expired",
        message: "This license key has expired.",
        error: "Your license expired on " + new Date(keyObj.expiresAt).toLocaleDateString(),
      });
    }

    // Bind Device if not bound
    if (!Array.isArray(keyObj.devices)) keyObj.devices = [];
    if (deviceId && !keyObj.devices.includes(deviceId)) {
      if (keyObj.devices.length >= (keyObj.maxDevices || 1)) {
        // Device limit exceeded
        return sendJson(res, 200, {
          valid: false,
          success: false,
          sucesso: false,
          ok: false,
          status: "device_limit_reached",
          message: `Device limit reached (${keyObj.maxDevices || 1} allowed). Reset device bind from admin panel.`,
          error: "License bound to another device. Reset device binding first.",
        });
      }
      keyObj.devices.push(deviceId);
    }

    // Update activation stats
    if (!keyObj.activatedAt) {
      keyObj.activatedAt = new Date().toISOString();
    }
    keyObj.lastUsedAt = new Date().toISOString();
    keyObj.totalValidations = (keyObj.totalValidations || 0) + 1;
    saveDatabase(db);

    const nowIso = new Date().toISOString();
    const durationMinutes = keyObj.durationDays ? keyObj.durationDays * 24 * 60 : null;

    return sendJson(res, 200, {
      valid: true,
      success: true,
      sucesso: true,
      ok: true,
      status: "active",
      key: keyObj.keyCode,
      key_code: keyObj.keyCode,
      plan_slug: keyObj.plan || "pro",
      plan_code: keyObj.plan || "pro",
      owner_type: "reseller",
      activatedAt: keyObj.activatedAt || nowIso,
      activated_at: keyObj.activatedAt || nowIso,
      validUntil: keyObj.expiresAt,
      expires_at: keyObj.expiresAt,
      validade: keyObj.expiresAt,
      durationMinutes: durationMinutes,
      duration_minutes: durationMinutes,
      remaining_seconds: calculated.remainingSeconds,
      remaining_days: calculated.remainingDays,
      is_lifetime: !!keyObj.isLifetime,
      device_id: deviceId,
      devices: keyObj.devices,
      note: keyObj.note || "",
      broadcast: db.config?.broadcastActive ? {
        active: true,
        message: db.config.broadcastMessage,
        type: db.config.broadcastType || "info"
      } : null,
      features: db.config?.features || {
        allowDownload: true,
        allowMask: true,
        allowUltraAi: true
      },
      support_whatsapp: db.config?.supportWhatsapp || "",
      message: "License activated and verified successfully.",
    });
  }

  // -------------------------------------------------------------
  // REST API FOR ADMIN KEYGEN DASHBOARD
  // -------------------------------------------------------------

  // GET /api/stats
  if (pathname === "/api/stats" && method === "GET") {
    const db = loadDatabase();
    const now = Date.now();
    let total = db.keys.length;
    let active = 0;
    let paused = 0;
    let expired = 0;
    let lifetime = 0;
    let todayCount = 0;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    for (const k of db.keys) {
      const calc = calculateKeyStatus(k);
      if (k.isLifetime) lifetime++;
      if (k.status === "paused") paused++;
      else if (k.status === "revoked") expired++;
      else if (calc.isExpired) expired++;
      else active++;

      if (k.createdAt && Date.parse(k.createdAt) >= startOfToday.getTime()) {
        todayCount++;
      }
    }

    return sendJson(res, 200, {
      ok: true,
      total,
      active,
      paused,
      expired,
      lifetime,
      todayCount,
    });
  }

  // GET /api/keys (List & Search & Filter)
  if (pathname === "/api/keys" && method === "GET") {
    const db = loadDatabase();
    const query = (urlObj.searchParams.get("q") || "").toLowerCase().trim();
    const statusFilter = (urlObj.searchParams.get("status") || "all").toLowerCase().trim();

    let list = db.keys.map(calculateKeyStatus);

    if (query) {
      list = list.filter(
        (k) =>
          k.keyCode.toLowerCase().includes(query) ||
          (k.note && k.note.toLowerCase().includes(query)) ||
          (k.plan && k.plan.toLowerCase().includes(query)) ||
          (k.devices && k.devices.some((d) => d.toLowerCase().includes(query)))
      );
    }

    if (statusFilter !== "all") {
      list = list.filter((k) => k.computedStatus === statusFilter);
    }

    // Sort newest first
    list.sort((a, b) => Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0));

    return sendJson(res, 200, {
      ok: true,
      count: list.length,
      keys: list,
    });
  }

  // POST /api/keys/generate (Create 1 or bulk keys)
  if (pathname === "/api/keys/generate" && method === "POST") {
    const body = await parseJsonBody(req);
    const count = Math.min(100, Math.max(1, parseInt(body.count, 10) || 1));
    const prefix = String(body.prefix || "UXPRO").trim();
    const plan = String(body.plan || "pro").trim();
    const note = String(body.note || "").trim();
    const durationMinutes = parseInt(body.durationMinutes, 10);
    const durationDays = parseInt(body.durationDays, 10);
    const isMinuteTrial = durationMinutes > 0 && (!durationDays || durationDays === 0);
    const isLifetime = !isMinuteTrial && (!!body.isLifetime || durationDays >= 3650 || isNaN(durationDays) || durationDays <= 0);
    const maxDevices = Math.max(1, parseInt(body.maxDevices, 10) || 1);
    const customKeyCode = String(body.customKeyCode || "").trim().toUpperCase();

    const db = loadDatabase();
    const createdKeys = [];
    const now = new Date();

    for (let i = 0; i < count; i++) {
      let keyCode = count === 1 && customKeyCode ? customKeyCode : generateRandomKeyCode(prefix);
      
      // Ensure uniqueness
      while (db.keys.some((k) => k.keyCode === keyCode)) {
        keyCode = generateRandomKeyCode(prefix);
      }

      let expiresAt = null;
      if (isLifetime) {
        expiresAt = new Date(now.getTime() + 3650 * 24 * 60 * 60 * 1000).toISOString();
      } else if (isMinuteTrial) {
        expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000).toISOString();
      } else {
        const days = durationDays > 0 ? durationDays : 30;
        expiresAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
      }

      const newKey = {
        id: "key_" + crypto.randomUUID().slice(0, 8),
        keyCode,
        note: isMinuteTrial ? (note || "30 Min Free Trial") : (count > 1 && note ? `${note} (#${i + 1})` : note),
        plan,
        status: "active",
        createdAt: now.toISOString(),
        activatedAt: null,
        expiresAt,
        durationDays: isLifetime ? 3650 : (isMinuteTrial ? parseFloat((durationMinutes / 1440).toFixed(4)) : durationDays),
        durationMinutes: isMinuteTrial ? durationMinutes : (durationDays ? durationDays * 1440 : null),
        isLifetime: !!isLifetime,
        isTrial: isMinuteTrial,
        devices: [],
        maxDevices,
        totalValidations: 0,
        lastUsedAt: null,
      };

      db.keys.unshift(newKey);
      createdKeys.push(calculateKeyStatus(newKey));
    }

    saveDatabase(db);
    return sendJson(res, 201, {
      ok: true,
      message: `Successfully generated ${createdKeys.length} license key(s).`,
      keys: createdKeys,
    });
  }

  // POST /api/keys/trial (Generate instant 30-min trial key)
  if (pathname === "/api/keys/trial" && method === "POST") {
    const body = await parseJsonBody(req);
    const deviceId = String(body.device_id || body.deviceId || "").trim();
    const db = loadDatabase();
    const now = new Date();
    const durationMinutes = 30;
    const expiresAt = new Date(now.getTime() + durationMinutes * 60 * 1000).toISOString();

    let keyCode = generateRandomKeyCode("TRIAL");
    while (db.keys.some((k) => k.keyCode === keyCode)) {
      keyCode = generateRandomKeyCode("TRIAL");
    }

    const trialKey = {
      id: "key_" + crypto.randomUUID().slice(0, 8),
      keyCode,
      note: "30 Min Free Trial (Instant)",
      plan: "pro",
      status: "active",
      createdAt: now.toISOString(),
      activatedAt: now.toISOString(),
      expiresAt,
      durationDays: 0.02,
      durationMinutes: 30,
      isLifetime: false,
      isTrial: true,
      devices: deviceId ? [deviceId] : [],
      maxDevices: 1,
      totalValidations: 1,
      lastUsedAt: now.toISOString(),
    };

    db.keys.unshift(trialKey);
    saveDatabase(db);

    return sendJson(res, 201, {
      ok: true,
      valid: true,
      success: true,
      status: "active",
      key_code: keyCode,
      key: keyCode,
      expires_at: expiresAt,
      duration_minutes: 30,
      remaining_seconds: 1800,
      remaining_days: 0.02,
      message: "30-Minute trial activated successfully!",
    });
  }

  // POST /api/keys/pause
  if (pathname === "/api/keys/pause" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    keyObj.status = "paused";
    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `License ${keyObj.keyCode} is now PAUSED. Extension access is immediately blocked.`,
      key: calculateKeyStatus(keyObj),
    });
  }

  // POST /api/keys/resume
  if (pathname === "/api/keys/resume" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    keyObj.status = "active";
    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `License ${keyObj.keyCode} has been RESUMED and is now active.`,
      key: calculateKeyStatus(keyObj),
    });
  }

  // POST /api/keys/adjust-days (Increase or decrease days)
  if (pathname === "/api/keys/adjust-days" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const daysDelta = parseInt(body.days, 10);

    if (isNaN(daysDelta)) {
      return sendJson(res, 400, { ok: false, message: "Invalid 'days' value provided." });
    }

    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    // Base current expiry or from now if already expired
    let currentExpTime = keyObj.expiresAt ? Date.parse(keyObj.expiresAt) : Date.now();
    if (isNaN(currentExpTime) || currentExpTime < Date.now()) {
      currentExpTime = Date.now();
    }

    const newExpTime = Math.max(Date.now() + 60 * 1000, currentExpTime + daysDelta * 24 * 60 * 60 * 1000);
    keyObj.expiresAt = new Date(newExpTime).toISOString();
    keyObj.isLifetime = false; // Adjusted explicitly to a finite date

    // If key was expired and days were added, reactivate status
    if (keyObj.status !== "paused" && keyObj.status !== "revoked") {
      keyObj.status = "active";
    }

    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `Updated license duration: ${daysDelta > 0 ? "+" : ""}${daysDelta} days. New expiry: ${new Date(keyObj.expiresAt).toLocaleString()}`,
      key: calculateKeyStatus(keyObj),
    });
  }

  // POST /api/keys/reset-device (Unbind device ID)
  if (pathname === "/api/keys/reset-device" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    keyObj.devices = [];
    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `Device binding for ${keyObj.keyCode} has been RESET. Can now be activated on a new browser/device.`,
      key: calculateKeyStatus(keyObj),
    });
  }

  // POST /api/keys/delete (Delete / Revoke Key)
  if (pathname === "/api/keys/delete" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const initialLen = db.keys.length;
    db.keys = db.keys.filter((k) => k.keyCode.toUpperCase() !== keyCode && k.id !== body.id);

    if (db.keys.length === initialLen) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `License key ${keyCode || body.id} has been deleted.`,
    });
  }

  // POST /api/keys/edit (Update notes / plan / max devices)
  if (pathname === "/api/keys/edit" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    if (body.note !== undefined) keyObj.note = String(body.note).trim();
    if (body.plan) keyObj.plan = String(body.plan).trim();
    if (body.maxDevices) keyObj.maxDevices = Math.max(1, parseInt(body.maxDevices, 10) || 1);
    if (body.isLifetime !== undefined) {
      keyObj.isLifetime = !!body.isLifetime;
      if (keyObj.isLifetime) {
        keyObj.expiresAt = new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString();
      }
    }

    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: "License details updated.",
      key: calculateKeyStatus(keyObj),
    });
  }

  // GET /api/config (Get global configuration & maintenance status)
  if (pathname === "/api/config" && method === "GET") {
    const db = loadDatabase();
    return sendJson(res, 200, {
      ok: true,
      config: db.config,
    });
  }

  // POST /api/config/update (Update global settings, broadcast banner, maintenance mode)
  if (pathname === "/api/config/update" && method === "POST") {
    const body = await parseJsonBody(req);
    const db = loadDatabase();
    if (!db.config) db.config = {};

    if (body.maintenanceMode !== undefined) db.config.maintenanceMode = !!body.maintenanceMode;
    if (body.maintenanceMessage !== undefined) db.config.maintenanceMessage = String(body.maintenanceMessage).trim();
    if (body.broadcastActive !== undefined) db.config.broadcastActive = !!body.broadcastActive;
    if (body.broadcastMessage !== undefined) db.config.broadcastMessage = String(body.broadcastMessage).trim();
    if (body.broadcastType !== undefined) db.config.broadcastType = String(body.broadcastType).trim();
    if (body.features && typeof body.features === "object") {
      db.config.features = {
        ...db.config.features,
        ...body.features,
      };
    }

    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: "Global extension settings updated successfully.",
      config: db.config,
    });
  }

  // POST /api/keys/kick-session (Force remote logout / revoke session)
  if (pathname === "/api/keys/kick-session" && method === "POST") {
    const body = await parseJsonBody(req);
    const keyCode = String(body.key || body.keyCode || "").trim().toUpperCase();
    const db = loadDatabase();
    const keyObj = db.keys.find((k) => k.keyCode.toUpperCase() === keyCode || k.id === body.id);

    if (!keyObj) {
      return sendJson(res, 404, { ok: false, message: "License key not found." });
    }

    keyObj.devices = [];
    keyObj.lastUsedAt = null;
    keyObj.status = "paused"; // Temporarily pause to force immediate extension lock out
    saveDatabase(db);

    return sendJson(res, 200, {
      ok: true,
      message: `Active session for ${keyObj.keyCode} was terminated. Key has been paused.`,
      key: calculateKeyStatus(keyObj),
    });
  }

  // POST /api/keys/bulk-action
  if (pathname === "/api/keys/bulk-action" && method === "POST") {
    const body = await parseJsonBody(req);
    const action = String(body.action || "").toLowerCase().trim();
    const keyCodes = Array.isArray(body.keys) ? body.keys.map(k => String(k).toUpperCase()) : [];

    const db = loadDatabase();
    let affected = 0;

    for (const k of db.keys) {
      if (keyCodes.length === 0 || keyCodes.includes(k.keyCode.toUpperCase())) {
        if (action === "pause") {
          k.status = "paused";
          affected++;
        } else if (action === "resume") {
          k.status = "active";
          affected++;
        } else if (action === "reset-devices") {
          k.devices = [];
          affected++;
        } else if (action === "extend-30d") {
          const curExp = k.expiresAt ? Date.parse(k.expiresAt) : Date.now();
          k.expiresAt = new Date(Math.max(Date.now(), curExp) + 30 * 24 * 60 * 60 * 1000).toISOString();
          k.status = "active";
          affected++;
        }
      }
    }

    saveDatabase(db);
    return sendJson(res, 200, {
      ok: true,
      message: `Bulk action '${action}' applied to ${affected} license(s).`,
      affected,
    });
  }

  // -------------------------------------------------------------
  // STATIC ASSETS SERVING (Admin Panel Web UI)
  // -------------------------------------------------------------
  let filePath = path.join(PUBLIC_DIR, pathname === "/" ? "index.html" : pathname);

  // Security check: stay within PUBLIC_DIR
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA routes
      const fallback = path.join(PUBLIC_DIR, "index.html");
      if (fs.existsSync(fallback)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        return fs.createReadStream(fallback).pipe(res);
      }
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("404 Not Found");
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`\n=================================================`);
  console.log(`🚀 UltraX Pro Keygen & License Server is running!`);
  console.log(`🌐 Dashboard URL: http://localhost:${PORT}`);
  console.log(`🔑 Validation Endpoint: http://localhost:${PORT}/api/validate-key`);
  console.log(`=================================================\n`);
});
