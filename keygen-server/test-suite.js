const http = require("http");

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ status: res.statusCode, text: body });
        }
      });
    });
    req.on("error", reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runTests() {
  console.log("--- STARTING ULTRAX KEYGEN COMPREHENSIVE TESTS ---\n");

  // 1. Get Stats
  console.log("[1/8] Testing GET /api/stats...");
  const stats1 = await request({ hostname: "localhost", port: 3000, path: "/api/stats", method: "GET" });
  console.log("Stats:", stats1.data);

  // 2. Generate a 30-Day Key
  console.log("\n[2/8] Testing POST /api/keys/generate (30-day key)...");
  const genRes = await request(
    { hostname: "localhost", port: 3000, path: "/api/keys/generate", method: "POST", headers: { "Content-Type": "application/json" } },
    { count: 1, durationDays: 30, plan: "pro", note: "Automated Test Suite Client" }
  );
  console.log("Generate Result:", genRes.data.message);
  const testKey = genRes.data.keys[0].keyCode;
  console.log("Generated Key Code:", testKey);

  // 3. Validate Key
  console.log("\n[3/8] Testing POST /api/validate-key (should be ACTIVE)...");
  const valRes1 = await request(
    { hostname: "localhost", port: 3000, path: "/api/validate-key", method: "POST", headers: { "Content-Type": "application/json" } },
    { key_code: testKey, device_id: "test_device_001" }
  );
  console.log("Validation 1 Status:", valRes1.data.status, "| Valid:", valRes1.data.valid, "| Remaining Days:", valRes1.data.remaining_days);

  // 4. Pause Key
  console.log("\n[4/8] Testing POST /api/keys/pause...");
  const pauseRes = await request(
    { hostname: "localhost", port: 3000, path: "/api/keys/pause", method: "POST", headers: { "Content-Type": "application/json" } },
    { key: testKey }
  );
  console.log("Pause Result:", pauseRes.data.message);

  // 5. Validate Key when PAUSED (should be PAUSED / false)
  console.log("\n[5/8] Testing POST /api/validate-key when PAUSED (should return valid: false, status: paused)...");
  const valRes2 = await request(
    { hostname: "localhost", port: 3000, path: "/api/validate-key", method: "POST", headers: { "Content-Type": "application/json" } },
    { key_code: testKey, device_id: "test_device_001" }
  );
  console.log("Validation 2 Status:", valRes2.data.status, "| Valid:", valRes2.data.valid, "| Error:", valRes2.data.error);

  // 6. Resume Key
  console.log("\n[6/8] Testing POST /api/keys/resume...");
  const resumeRes = await request(
    { hostname: "localhost", port: 3000, path: "/api/keys/resume", method: "POST", headers: { "Content-Type": "application/json" } },
    { key: testKey }
  );
  console.log("Resume Result:", resumeRes.data.message);

  // 7. Adjust Days (+10 Days)
  console.log("\n[7/8] Testing POST /api/keys/adjust-days (+10 days)...");
  const adjRes = await request(
    { hostname: "localhost", port: 3000, path: "/api/keys/adjust-days", method: "POST", headers: { "Content-Type": "application/json" } },
    { key: testKey, days: 10 }
  );
  console.log("Adjust Days Result:", adjRes.data.message);
  console.log("New Remaining Days:", adjRes.data.key.remainingDays);

  // 8. Reset Device
  console.log("\n[8/8] Testing POST /api/keys/reset-device...");
  const resetRes = await request(
    { hostname: "localhost", port: 3000, path: "/api/keys/reset-device", method: "POST", headers: { "Content-Type": "application/json" } },
    { key: testKey }
  );
  console.log("Reset Device Result:", resetRes.data.message);

  console.log("\n--- ALL KEYGEN TESTS COMPLETED SUCCESSFULLY! ---");
}

runTests().catch(console.error);
