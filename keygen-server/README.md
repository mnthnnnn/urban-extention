# UltraX Pro Keygen & License Management Server

A complete, standalone Key Generator Server & Apple/iOS-themed Web Dashboard for UltraX Pro.

## 🚀 Quick Start

1. Open a terminal in this folder:
   ```bash
   cd keygen-server
   ```
2. Start the server:
   ```bash
   node server.js
   ```
3. Open the Web Dashboard in your browser:
   👉 **http://localhost:3000**

---

## 🌟 Key Features

- **iOS / Apple Cupertino Dashboard**:
  - Frosted glass cards (`backdrop-filter: blur(25px)`).
  - Apple San Francisco typography and color palette.
  - Live metric widgets (Total Keys, Active, Paused, Expired, Created Today).
  - Real-time search by key code, customer name, note, or device ID.
  - Filter tabs: `All Keys`, `Active`, `Paused`, `Expired`.
  - 1-Click copy to clipboard.
  - CSV Export.

- **Full Key Management Controls**:
  - **Generate Keys**: Single or bulk generation with preset duration chips (1d, 7d, 15d, 30d, 90d, 1y, Lifetime, or Custom Days), plans (`pro`, `ultra`, `reseller`, `vip`), custom prefix, and client notes.
  - **Pause / Resume**: Instantly toggle key status between Active and Paused. (Paused keys are immediately locked in the extension).
  - **± Days Adjustment**: Add or subtract validity days (+1d, +7d, +30d, -1d, -7d, -30d, or custom input).
  - **Reset Device**: 1-click unbind devices so keys can be activated on new browsers/computers.
  - **Delete / Revoke**: Permanently delete or revoke keys.

---

## 🔌 API Endpoints for Extension

- `POST http://localhost:3000/api/validate-key` (Extension key validation & heartbeat)
- `POST http://localhost:3000/functions/v1/validate-key` (Supabase-compatible route)
- `GET http://localhost:3000/api/stats` (Server statistics)
- `GET http://localhost:3000/api/keys` (Key list with search and filters)
- `POST http://localhost:3000/api/keys/generate` (Generate keys)
- `POST http://localhost:3000/api/keys/pause` (Pause key)
- `POST http://localhost:3000/api/keys/resume` (Resume key)
- `POST http://localhost:3000/api/keys/adjust-days` (Adjust expiry days)
- `POST http://localhost:3000/api/keys/reset-device` (Reset device bind)
- `POST http://localhost:3000/api/keys/delete` (Delete key)

---

## 💾 Persistence

All generated keys, activation timestamps, device bindings, and expiration dates are stored persistently in `keygen-server/data/keys.json`.
