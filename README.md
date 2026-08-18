# 🚀 UltraX Pro - Keygen Server & Extension Distribution

Modern Apple/iOS-themed Standalone License Key Generator, Management Web Dashboard, and Lovable Unlimited AI Extension.

---

## 📁 Repository Structure

- **`keygen-server/`**: Standalone Node.js server with REST API, real-time license management, device binding, and Apple/iOS Glassmorphism Web Dashboard (`http://localhost:3000` or deployed URL).
- **`UltraX-Pro-4.2.2-reseller/`**: Master Chrome extension source code with real-time heartbeat sync, 4 AI Modes (Turbo, Deep Think, Bug Fix & Refactor, Creative UI), 4-tier expiry alert modals, and multi-tier source code project downloader.
- **`UltraX-Pro-v4.2.2-Customer-Edition/`**: Clean buyer-ready extension folder containing ONLY the extension client and `INSTALLATION_GUIDE.txt` (no server files or database).
- **`UltraX-Pro-v4.2.2-Customer-Edition.zip`**: 1-click distributable archive ready to send to buyers.

---

## 🌐 Deploying Keygen Server to the Cloud

### Option 1: Deploy to Render (Recommended - 100% Free & Persistent)
1. Go to [dashboard.render.com](https://dashboard.render.com).
2. Click **New +** ➔ **Web Service**.
3. Connect your GitHub repository: `https://github.com/mnthnnnn/urban-extention.git`.
4. Configure settings:
   - **Runtime**: `Node`
   - **Build Command**: *(leave empty)*
   - **Start Command**: `node keygen-server/server.js` (or `npm start`)
5. Click **Create Web Service**.
6. Once deployed, Render will provide your public URL:
   `https://urban-extention.onrender.com`

---

### Option 2: Deploy to Vercel
1. Go to [vercel.com/dashboard](https://vercel.com/dashboard).
2. Click **Add New...** ➔ **Project**.
3. Import your GitHub repository: `urban-extention`.
4. Vercel will automatically detect `vercel.json` and deploy `keygen-server/server.js`.
5. Your public URL will be ready:
   `https://urban-extention.vercel.app`

---

## 🔌 Connecting the Extension to Your Deployed Server

Once your server is live on Render or Vercel:

1. Open `UltraX-Pro-4.2.2-reseller/ultrax-config.js`.
2. Update the `KEYGEN_SERVER_URL` on line 10 with your live cloud URL:
   ```javascript
   const KEYGEN_SERVER_URL = "https://urban-extention.onrender.com";
   ```
3. Load or reload the extension in `chrome://extensions`.

---

## 🛠️ Local Development

To run the Keygen server locally:
```bash
npm start
```
or double-click **`START_KEYGEN_SERVER.bat`**.

Open your browser at:
`http://localhost:3000`
"# urban-extention" 
