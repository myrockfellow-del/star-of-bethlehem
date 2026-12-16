# 新電腦無縫接軌安裝清單

本專案的所有程式碼、交接紀錄與 Cloudflare 部署設定皆已同步於 GitHub；網站與 D1 共享資料庫運行於 Cloudflare 雲端，換新電腦**不需要**手動搬移 `C:\Projects\` 或 `node_modules/`。

## 換新電腦 5 步驟

1. **安裝 3 個核心軟體**
   - **Node.js（v24+ LTS）**：https://nodejs.org/
   - **GitHub Desktop**：https://desktop.github.com/
   - **Google Antigravity**：安裝並登入你的 Google 帳號
2. **從 GitHub 拉回專案**
   - 打開 **GitHub Desktop** → 登入 GitHub → Clone `myrockfellow-del/star-of-bethlehem` 至本機（例如 `C:\Projects\star-of-bethlehem`）。
3. **還原專案套件（1 行指令）**
   - 在專案資料夾打開終端機執行：
     ```powershell
     npm.cmd ci
     ```
4. **登入 Cloudflare（僅本機管理資料庫／密鑰時需要）**
   - 若已於 Cloudflare 後台綁定 GitHub 自動部署，平常只需在 GitHub Desktop 按 Push 即可自動更新網站。
   - 如需於本機執行 `wrangler` 管理指令，執行一次：
     ```powershell
     npx.cmd wrangler login
     ```
5. **（選配）還原個人 AI 設定與密碼**
   - 若有備份舊電腦的個人規則／CLI 設定，可複製回：
     - `C:\Users\<User>\.gemini\config\`
     - `C:\Users\<User>\.gemini\antigravity-cli\settings.json`
   - 若本機測試需要 `.env` 或管理密鑰 `ADMIN_TOKEN`，從密碼管理器補回即可。
   - 打開 Antigravity 並說：「**請閱讀 `HANDOFF.md` 與 `docs/DEPLOYMENT.md` 接續專案**」，即可無縫接軌。
