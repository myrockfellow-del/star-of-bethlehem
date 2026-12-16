# Cloudflare Workers + D1 部署與維運指南

本專案採 **Cloudflare Workers + Static Assets + D1 共享 SQLite 資料庫** 部署，保留本機 `server/tree.mjs` 開發與測試能力，零視覺改動。

## 1. 首次建立遠端 D1 資料庫與部署（只需做一次）

```bash
# 1) 登入 Cloudflare 帳號（會開啟瀏覽器完成 OAuth 授權）
npx wrangler login

# 2) 建立遠端 D1 共享資料庫（記下輸出的 database_id）
npx wrangler d1 create star-of-bethlehem-wishes

# 3) 將 database_id 填入 wrangler.jsonc 的 d1_databases[0].database_id

# 4) 套用遠端資料庫 schema（wishes, wish_reports, rate_limits）
npm run cf:migrate:remote

# 5) 設定管理員刪除密鑰（請輸入一組高強度隨機字串）
npx wrangler secret put ADMIN_TOKEN

# 6) 建置並部署至 *.workers.dev（自動具備 HTTPS 與全球 Edge Brotli）
npm run cf:deploy
```

## 2. 日常更新部署

修改程式後，只需執行：

```bash
npm run cf:deploy
```

## 3. 上線前清空測試願望

實機驗收完成後，可用以下指令清空遠端 D1 的測試資料：

```bash
npx wrangler d1 execute star-of-bethlehem-wishes --remote --command "DELETE FROM wishes; DELETE FROM wish_reports; DELETE FROM rate_limits;"
```

## 4. 公開後管理與檢舉維運

- **健康檢查**：`GET https://<your-domain>/healthz`
- **查看目前公開願望**：`GET https://<your-domain>/api/wishes`
- **查看訪客檢舉紀錄**：
  ```bash
  curl -H "Authorization: Bearer <ADMIN_TOKEN>" https://<your-domain>/api/admin/reports
  ```
- **刪除不當願望**（其他連線裝置會在 7 秒內自動同步移除）：
  ```bash
  curl -X DELETE -H "Authorization: Bearer <ADMIN_TOKEN>" https://<your-domain>/api/wishes/<WISH_ID>
  ```
- **Cloudflare Pro 建議追加防護（Dashboard）**：綁定自訂網域後，於 Cloudflare Dashboard → Security → WAF 開啟 Bot Fight Mode，並可針對 `POST /api/wishes` 額外加上邊緣限流規則。
