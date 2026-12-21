# HANDOFF.md — The Christmas Wishing Tree · Star of Bethlehem

## 1. 交接資訊 (Meta)
- **目前階段**：V1 正式版已定案上線（3D 互動立體卡、共享許願樹、親友賀卡寄送與 LINE 分享皆已完成並清空測試資料）
- **交接方向**：Antigravity → Gemini
- **今日日期**：2026-12-21
- **分支 / 最新提交**：`art/wishing-tree`（commit `71a1b09`，工作目錄 `c:\Projects\tree-review`）
- **正式網址**：`https://star-of-bethlehem.star-of-bethlehem.workers.dev/?openExternalBrowser=1`

---

## 2. 本階段已完成進度 (Done)
- **3D 立體卡片與場景定案**：
  - 紅絲絨燙金封面（含平面化微笑伯利恆之星、流暢閃爍彩燈與 3 顆金色漸亮星），點擊順暢展開成 3D 立體聖誕許願樹舞台（支援單指旋轉、雙指縮放、iPhone 直橫旋轉自動復原）。
  - 場內常駐角色與物件：微笑絨毛聖誕樹與 8 芒伯利恆之星、Santa、麋鹿、溜冰雪人、CHARIS（耳機聽歌坐姿）、ELISA（每 10 秒從樹後盲區順向巡禮繞樹）、4 個繞樹跳動禮物盒、3 朵可點擊降雪雲朵、3 盞可開關暖光路燈、卡片內側 4 處小雪堆、以及右側原地可愛互動的紅色絨毛郵筒。
  - 輕柔 Glory 光暈六角雪花與圓雪球（雪花與雪球大小一致，並含前景景深雪層）。
- **核心互動功能**：
  - **音樂盒與互動音效**：原生 Web Audio API 合成 6/8 拍原創音樂盒循環配樂＋點擊角色／雲朵／路燈／搖樹音效，右上角可靜音或重新闔卡。
  - **三個小任務（Holiday Quests）**：點選麋鹿、雪人、CHARIS 集滿三顆星觸發全場慶祝星光與安可音樂。
  - **共享許願樹（Wishes 0/10）**：雲端共享最新 10 筆願望，樹上掛飾採「兩段式點擊」（平時零遮擋，點第 1 下亮名 5 秒、點第 2 下開啟絲絨紅 `WISH CARD`，下方對應 5 款掛飾插圖）。
  - **郵筒「寄送賀卡給朋友」**：絲絨紅／暖羊皮紙雙質感、固定伯利恆之星＋6 句英文聖誕聖經經句＋限字祝福語＋5 款角色隨機切換；支援「Cloudflare D1 互動短連結（一鍵 Share to LINE、動態 Open Graph 封面預覽與收件人拆信儀式）」與「1080×1350 高清 PNG 下載／原生分享」。
- **技術棧與部署現況**：
  - 前端：React 19 + TypeScript + Three.js / React Three Fiber + GSAP + Tailwind CSS v4 + Vite 7（已分包，全站英文 UI）。
  - 後端與資料庫：Cloudflare Workers + Static Assets + Cloudflare D1（亞太區 `star-of-bethlehem-wishes`，含 `wishes`、`friend_cards`、`wish_reports`、`rate_limits` 四表，目前測試資料已清零）。
  - 宣傳素材：LINE `1200×630` 動態 OG 縮圖已上線，FB 4 張實機圖組亦已備齊。

---

## 3. 尚未解決 / 已知限制 (Blockers & Constraints)
- **安全性標頭鎖住麥克風（導入語音前必改）**：`public/_headers` 目前設定 `Permissions-Policy: camera=(), microphone=(), geolocation=()`，實作語音通話時必須放寬為 `microphone=(self)`，否則瀏覽器會直接阻擋 `getUserMedia`。
- **iOS Safari 與通訊軟體內建瀏覽器限制**：
  - iOS Safari 強制要求「使用者明確點擊手勢」才能解鎖 `AudioContext` 並請求麥克風權限；切換 App 或來電後 `AudioContext` 可能進入 `interrupted` 狀態需自動恢復。
  - LINE / IG / FB 內建 WebView 普遍對 WebGL 效能降速且常封鎖麥克風／AudioWorklet，現行已透過 `?openExternalBrowser=1` 強制跳轉原生 Safari／Chrome，並以 `isInAppBrowser()` 自動降載特效，語音功能應在 WebView 環境提供清楚降級或外開引導。
- **既有音樂盒與即時語音的音訊衝突**：卡片展開時 `soundEffects.ts` 會持續播放 Web Audio 音樂盒；語音通話啟動時必須將背景音樂自動壓低（ducking）或暫停，避免手機麥克風收音產生回音與誤觸發打斷（barge-in）。
- **不可動到的核心視覺與架構原則**：
  - **已定稿美術不可更動**：所有 3D 角色造型、材質（毛絨、膚色、瀏海）、動畫路徑、紅絲絨卡片與英文 UI 風格皆已由 Joshua 定案，任何視覺調整須先確認。
  - **效能紅線**：行動端 3D 場景同時渲染高密度彩燈與毛絨；語音通話介面與波形回饋請維持輕量 2D DOM/SVG，不可增加額外 WebGL 後製通道；`frameloop` 在 Modal 開啟時會切為 `demand` 省電，若需邊通話邊讓 3D 角色做反應，須審慎控制觸發頻率。
  - **金鑰安全**：Gemini Live API 金鑰嚴禁寫入前端打包檔，必須透過 Cloudflare Worker（Secrets）換發 Ephemeral Token 或由 Worker 代理 WebSocket。

---

## 4. 下一階段要開展的工作 (Next Action)
- **接手工具**：Gemini
- **明確任務目標**：依據目前場景設計即時語音通話情境，並產出 Google AI Studio 實戰測試單。
- **建議產出重點**：
  1. 定義通話角色人設與語氣（例如：與 **Santa**、**伯利恆之星** 或 **聖誕許願樹守護者** 即時雙向語音聊天／口述願望／聽聖誕祝福故事）。
  2. 規劃 VUI 對話流程、開場白、中英文語系對應、打斷機制（barge-in）、靜音／掛斷與錯誤降級（無麥克風權限或處於 LINE WebView 時的引導）。
  3. 規劃語音事件與現有 3D 場景的輕量互動連動（例如：說話時觸發 `santaWaveSignal`、`celebrateUntilRef` 星光、或語音轉成祝福卡草稿）。
  4. 產出可直接貼進 **Google AI Studio（Live / Stream Realtime）** 驗證的 System Instruction、測試腳本、語音表現驗收指標與實戰測試單。

---

## 5. 關鍵參考檔案 / 掛載點 (Pointers)
- **核心程式與設定檔**：
  - `src/App.tsx`：主狀態機、開闔卡動畫、音訊控制、Modal 與 3D 互動信號中樞。
  - `src/utils/soundEffects.ts`：Web Audio 音樂盒與互動音效引擎（語音通話時的 ducking／靜音整合點）。
  - `src/utils/deviceTier.ts` & `src/main.tsx`：LINE／社群內建瀏覽器偵測與 `?openExternalBrowser=1` 自動外開機制。
  - `src/components/scene/ChristmasScene.tsx` & `src/components/scene/Performance.ts`：3D 場景容器、鏡頭與角色動作演出信號（可接語音觸發角色揮手／慶祝）。
  - `src/components/ui/FriendCardModal.tsx` & `src/components/ui/LittleQuests.tsx`：現有互動卡片與底部輕量浮層 UI 範式。
  - `worker/index.ts` & `wrangler.jsonc`：Cloudflare Workers API 與後端入口（未來放置 Gemini Live Ephemeral Token 簽發或 WebSocket 代理）。
  - `public/_headers`：HTTP 安全標頭（含須調整的 `Permissions-Policy: microphone=()`）。
- **最適合新增「語音通話按鈕」且不破壞畫面的 2 個 UI 掛載點**：
  1. **首選掛載點 — 右上角功能圓鈕列（`src/App.tsx` `<header className="village-head">`）**：
     卡片展開後右側已有「闔上卡片 (`RotateCcw`)」與「靜音 (`Volume2`)」兩顆 44×44 圓鈕；在左側緊鄰新增一顆同風格「語音通話圓鈕（麥克風／通話圖示＋通話中柔金光暈）」，完全不遮擋 3D 聖誕樹與角色，直式／橫式手機皆不擠壓空間。
  2. **次選掛載點 — 底部工具列上方浮動膠囊區（`src/App.tsx` `<div className="village-menu">` 內、`quests.panel` 與 `recipient-reopen` 同區）**：
     位於底部三鍵操作列（`Send a wish card` / `Wishes` / `Shake the tree`）正上方，可放一顆精緻膠囊鈕（例如 `🎙 Talk to Santa`），通話啟動後原地展開精簡的聲波／字幕／掛斷控制條，完全不壓縮手機窄螢幕的底部三鍵寬度。
