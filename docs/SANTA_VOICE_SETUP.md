# Call Out Santa — Cloudflare Worker Secret & Guardrails Guide

## 1. 設定 Gemini API Key（Cloudflare Worker Secret）
切勿將 `GEMINI_API_KEY` 寫入前端程式碼、`.env` 或提交到 Git。請在 Windows PowerShell 執行：

```powershell
cd c:\Projects\tree-review
npx.cmd wrangler secret put GEMINI_API_KEY
```

系統提示 `Enter a secret value:` 時，貼上你從 Google AI Studio 備存的 API Key 並按 Enter 即可加密存進 Cloudflare Worker。

## 2. 調整防爆量閘門與遠端一鍵關閉
所有防爆量上限皆在 `wrangler.jsonc` 的 `vars` 中設定（修改後執行 `npx.cmd wrangler deploy` 即生效）：

- `SANTA_VOICE_ENABLED`: `"true"` 開放通話；過完聖誕節或想暫停語音時改成 `"false"`，訪客點選語音會自動優雅切換為「Santa 忙著餵麋鹿，請改寫祝福卡」，3D 卡片與寫卡功能完全不受影響。
- `SANTA_DAILY_IP_MAX`: `"1"`（同一個 IP 每日限打 1 通，以台灣 UTC+8 午夜重置）。
- `SANTA_DAILY_GLOBAL_MAX`: `"50"`（全站每日總通數硬上限熔斷）。
- `SANTA_CALL_MAX_SEC`: `"60"`（單通上限 60 秒；最後 15 秒引導道別，時間到強制掛斷，且 Google 端 Ephemeral Token 亦同步設為短效強制過期）。
- `SANTA_ALLOWED_ORIGINS`: `"https://star-of-bethlehem.star-of-bethlehem.workers.dev"`（僅放行正式網域請求）。
