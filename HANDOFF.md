# The Christmas Wishing Tree · 2026-12-15

## 本輪入口

[art/wishing-tree](https://github.com/myrockfellow-del/star-of-bethlehem/tree/art/wishing-tree) 包含實作，main 保留原站。請用獨立工作目錄驗收，保留 Antigravity 原有修改。**不要疊加舊 winter.patch 或 edge.patch**。它們與舊預覽圖僅留作歷史紀錄。後續請合併分支的程式差異。

```sh
git fetch origin
git worktree add --detach ../tree-review origin/art/wishing-tree
cd ../tree-review
npm ci
node --test server/tree.test.mjs
npm run typecheck
npm run build
node server/tree.mjs
```

使用 Node 24，開啟 http://127.0.0.1:8787/ 。開發時另開終端機執行 npm run dev，Vite 會把 /api/wishes 轉給 8787。使用兩個獨立瀏覽器測試同一網址。

## 驗收順序

1. 紅金封面的彩燈分區閃爍。原始圖檔保留舊稿，英文版由封面 shader 隱去中文副標。展開後維持橢圓雪地和紅金書口，檢查背光、飄雪與伯利恆之星。網站文案全英文，訪客可用自己的語言寫願望。
2. Make a wish 或郵筒開啟 TO SANTA，只有 FROM 與 MY WISH 兩個內容欄位。卡片下方須勾選公開告知才可送出。舊瀏覽器的私人願望不自動移轉。
3. 讓 A 送件，B 看見同一顆吊飾並點開原文。平時每 7 秒同步，寫卡、讀卡與掛飾動畫時暫停。伺服器只保留最新十張，第十一張沿用最舊位置。Shake the tree 只搖樹。驗證斷線、空白、連續送件和兩個視窗同時送出。
4. [Sisters.tsx](https://github.com/myrockfellow-del/star-of-bethlehem/blob/art/wishing-tree/src/components/scene/Sisters.tsx) 使用原創即時 3D 節點。CHARIS 黑衣、直劉海與單束金色挑染、紅繩 Hello Kitty 小包、大耳機、坐姿滑手機，點選顯示名字。ELISA 偏分薄劉海與深棕長髮，臉側柔順，只有肩膀附近的髮尾呈現自然大波浪、無袖白裙加雙層半透明薄紗、白鞋及 Gelatoni 斜背包。兩款小包依 Joshua 提供的照片建模。私人照片不進版控。
5. 每次本人送出成功，ELISA 飛來提著對應掛飾。樹將目標轉向正面，她停一下，放手後飛走，祝福卡才開啟。另一段奔跑於同頁成功許願後解鎖，閒置 12–36 秒後隨機從左或右跑過，讀寫卡片或闔卡時取消。旁觀者只收到掛飾。減少動態模式略過這兩段表演。測試上下層及原本背向鏡頭的掛點。
6. 展開卡片後選 Little quests，三題可亂序完成，重複點擊不重複計星。

## 第十版繞樹散步

- 本版以 TreeWalk.ts 的環形路線取代第九版折返路徑。Santa、雪人、麋鹿依序起步，共用一個 26 秒循環，約 20 秒移動。雪人半徑 2.06，另外兩位半徑 2.24。麋鹿起身再走，歸位後坐下，小禮物留在原地。CHARIS 保留坐姿，ELISA 保留許願後的兩組演出。
- JellycatCharacters.tsx 每幀先更新共用計時，關卡重設，開啟讀寫視窗及 ELISA 掛飾時暫停。減少動態模式不繞行。後排路燈、禮物及相應陰影外移。以 0.01 秒為間隔檢查三條路線，角色中心最小間隔約 1.21 個場景單位。此為路徑採樣，仍需實機確認外套、手腳及鹿角。
- Tree-Walk.html 是離線動作驗收版，可暫停或拖動繞樹時間軸。Christmas-Village.html 是完整離線流程。正式站不含時間軸。測試三個任務時留意角色暫時被樹遮住，待角色走回正面即可點選。

## 第九版背景雪、角色走動與三個小任務

- 雲朵不計入任務。麋鹿、雪人和 CHARIS 分別對應備用車燈、沒有腳的滑冰高手、放下手機三題。
- 卡片內麋鹿每 14 秒起身往右側走一段再返回原位，禮物留在地面。Santa 每 13 秒在郵筒附近散步，揮手時停下。雪人沿前緣冰面滑行。系統減少動態開啟時維持原位。

- PomPomSnowSystem.tsx 用單次 Points 繪製 2,400 片細小六角冰晶、670 片大雪及 100 片點雲時的短暫陣雪。大雪下落較快、左右飄幅較大。雪粒不參與點選，系統減少動態開啟時雪景靜止。
- 展開卡片按 Little quests，提示留在底部。點麋鹿、雪人與 CHARIS，各有原本的角色反應和一句英文回應。三顆星全亮後可 Play again。關閉提示恢復原操作，保留當頁進度，重新整理重置。不需登入、計時或許願，也不寫入共用願望。
- LittleQuests.tsx 集中管理英文線索與回應，透過 QuestTap 接收 3D 點擊。保留 ELISA 的許願解鎖條件。測試手機轉動視角、點擊、離開任務、重玩、開卡與關卡。注意低階裝置大雪消耗和細雪可辨性。
- Christmas-Snow.html 為離線示範，未發布。

## 第八版角色動態與互動

- Sisters.tsx 的 CHARIS 平時聽歌滑手機，點選後顯示名字，抬頭側看再回到手機。ELISA 的奔跑是 4.25 秒，左右隨機，增加跟腳移動的陰影、雪粉、裙擺及小包擺動。原站仍須本人成功許願才會解鎖奔跑。
- WishFlightStream.tsx 的掛環先取 hookGrip 手掌世界座標，轉換回卡片局部座標。手臂在 useFrame 優先序 -1 先更新。2.22–2.51 秒轉交樹枝，2.57 秒開始收手，2.97 秒開始離場，4.35 秒交回祝福卡。測試低幀率、左右外側、最高和最低掛點及第十一張替換。
- Performance.ts 提供角色動作計時。Santa 抬手揮動，麋鹿轉頭踢腿並亮鼻尖，雪人起跳轉兩圈。請測試連點、系統減少動態偏好、關卡重開及平板橫直切換。
- Motion-Studio.html 可單獨觸發動作，掛飾按鈕輪流展示十個掛點。Christmas-Motion.html 走完整離線許願流程。兩份僅供驗收，請勿部署。正式分支沒有示範願望或跳過解鎖的按鈕。

## 第七版英文介面與聖誕信紙

- App.tsx 和 index.css 控制開卡、音效、寫信、閱讀與搖樹操作。封面保留原有的彩色閃燈，原副標區域改成三顆金箔星。點封面、Open the card 或捲動皆能展開。手機最右側星光鍵可搖樹。
- Letter.tsx 共用原生 dialog、冬夜木刻風 SVG 和雙線燙金邊框。WishComposerModal.tsx 保留 FROM 和 MY WISH，公開勾選預設關閉。ParchmentReaderModal.tsx 使用純文字與自動語向，保留換行。BlessingModal.tsx 在掛上吊飾後提供經文和複製操作。
- 獨立預覽 Christmas-Post.html 的十份示範資料只存在分頁記憶體，重整即還原。請勿將預覽當成正式網站。分支仍使用 /api/wishes 和既有 SQLite 公開樹，沒有寫入測試願望。
- 實機檢查 iOS Safari / Android Chrome 螢幕鍵盤、關閉後焦點與視角、長願望捲動、剪貼簿拒絕權限時的提示和低幀率動畫。減少動態系統設定會略過飛行。正式部署前使用兩個獨立瀏覽器確認同步。

## 第六版許願吊飾與道具

- palette.ts 的十個掛點以 1、2、3、4 四排沿正面排列。保留 slotIndex 與伺服器順序，既有願望不用遷移。ELISA 和樹共用此座標表。
- Keepsakes.tsx 建立星星、聖誕襪、禮物、薑餅人與糖果杖。每款合併為單一幾何並快取，飛行和靜置共用同一造型。SceneProps.tsx 共用蝴蝶結、冬青與信封。
- 本機已通過型別檢查、建置與 SQLite 公開願望測試。桌面 920 × 621 測試暫停畫面後，點選十個示範吊飾皆對應到正確卡片。預覽的十張卡只供美術檢查，正式站不填入範例資料。
- 實機請確認左右最外側掛點、縮放後點選、低幀率飛行對位及第十一張替換。手機直式先測預設距離，再測雙指放大。正式站保留公開告知和送出流程。

## 第五版場景打光

沿用第四版人物及橢圓雪地。卡片保留紅色書口、金線、冰場和拱窗。這輪調整暖色主光、冷色輪廓光、毛絨受光、路燈與星芒，並分開控制樹燈的燈芯和外暈。兩姊妹的髮型和材質不變。

- WinterLight.tsx 以共用漸淡貼圖製作接觸陰影，冰面彩色反光為單次 instanced draw 的藝術化近似。沒有使用即時鏡面反射。固定角色與道具的陰影依照目前站位設定，調整位置時要同步更新 contacts。滑冰雪人的陰影跟著角色移動。
- 檢查四盞路燈是否能各自開關，關燈後確認光暈及雪地光照一起消失。留意白鬍子、白裙、樹冠深綠與紅金書口的細節。
- ELISA 進場後 1.2 秒，樹開始轉向指定掛點。約 2.14 秒完成轉向，2.45 秒手抵達掛點。檢查第 7、10 個外側位置，特別留意較低幀率時的對位。
- 獨立美術預覽提供 Deliver a wish、Snow run、Shake the tree。它只用示範願望，不連接公開資料庫。正式分支沿用原有許願解鎖流程。手機直式為瀏覽器模擬，實機幀率、觸控、轉場與低階裝置負載仍要驗收。

## 第四版材質驗收

保留第三版兩姊妹的造型。分支內 src/components/scene/Textiles.tsx 提供共用布料貼圖與表面絨毛，Sisters.tsx 和 PlushFurMesh.tsx 共用。五位角色使用同一個 SafetyBeadEye。貼圖由程式生成，額外纖維會隨畫面尺寸和鏡頭距離降低繪製量。服裝、薄紗、頭髮與配件分材質處理。

請以中文交接、全英文網站為準。驗收時對照五人同框及姊妹近照，特別看白鬍子與雪地的層次、ELISA 薄紗透光與跑動時的排序、CHARIS 黑衣羅紋及金色挑染。測試手機的 FPS、記憶體、點擊命中與反覆召喚 ELISA。攝影棚的五人同框為材質比對，角色站位及相對尺寸另為審稿調整。正式卡片保留原有站位與出場條件。日後替換 GLB 請沿用相同材質設定。

## 上線前

目前為驗收分支，未部署。server/tree.mjs 用 Node 內建 SQLite 儲存，預設 wishes.sqlite。正式環境需單一常駐服務和持久磁碟，以 WISH_DB 指向 dist 外的檔案，HOST 和 PORT 控制監聽。純靜態託管或無持久磁碟的函式環境需另接共享資料庫。公開前安排 HTTPS、送件限流、檢舉及管理刪除機制。不要把測試資料庫提交到 Git。

請回傳桌機與手機直式錄影，檢查燈光過曝、遮擋、髮尾與椅背穿模、手與掛繩的位置、幀率及觸控。現有三位角色仍使用原站即時模型，以下 GLB 替換工作獨立進行。

## 角色整合的第一個任務

同步包含上述提交的版本，保留本機未提交的修改。在 `/?studio=1` 載入三個 GLB，先交一張三隻角色同框的瀏覽器截圖。請註明畫面尺寸、瀏覽器與尚未還原的細節，方便 Joshua 判斷下一輪要調整模型、材質或燈光。

![Jolly 造型基準，Blender 離線渲染](docs/jolly/REFERENCE.png)

## 最新造型決策

Joshua 最後一次提供的實物照與指示優先。**圓胖身體、亮黑豆豆眼是共同特徵，手腳可短而厚。** 早期的細長四肢版本已被取代。

| 角色 | 畫面上要看見 | 接回主場景時要保留 |
| --- | --- | --- |
| Santa | 帽沿下露出雙眼，蓬鬆白鬍子從兩頰垂到胸前，圓肚、短靴 | 點擊與寄信都能揮手，帽球跟著晃 |
| 麋鹿 | 小頭微歪，淺駝色胖身、米色鹿角、紅鼻、黑絨蹄 | 點擊時紅鼻發光，笑線維持深色，鹿角與腳輕擺 |
| 雪人 | 白色一體雪糰、黑領結、樹枝手，無帽、無圍巾 | 冰場前緣滑行、點擊自轉與鈴聲 |

## 資產與技術入口

- [ART_SPEC.md 第 5 節](ART_SPEC.md) 記錄新版造型，其下舊版段落供核對互動。
- [模型目錄](public/models/jolly/) 提供 Santa、Reindeer、Snowman。已在 Blender 重新匯入，尚未驗證 Three.js 畫面。
- [INTEGRATION.md](docs/jolly/INTEGRATION.md) 列出座標、節點、關節與重建指令。[MATERIAL_SPEC.md](docs/jolly/MATERIAL_SPEC.md) 列出色彩和毛絨處理。
- [build.py](docs/jolly/build.py) 可重建完整 Blender 場景，[export.py](docs/jolly/export.py) 可重新輸出 GLB。首次接入直接使用現成 GLB 即可。

**最容易遺漏的兩件事**  
GLB 已移除逐根毛絲，請用 [PlushFurMesh](src/components/scene/PlushFurMesh.tsx) 補回鬍子與毛絨輪廓，保留豆豆眼高光。模型沒有骨架，手臂、帽球和鹿角需要各自的旋轉中心。

## 整合與驗收清單

- [ ] 在 [JellycatCharacterDrafts.tsx](src/components/scene/JellycatCharacterDrafts.tsx) 保留原有 props 和事件，替換視覺節點。確認攝影棚與主場景使用相同模型。
- [ ] 在 [JellycatCharacters.tsx](src/components/scene/JellycatCharacters.tsx) 調整站位。驗收 Santa 和麋鹿行走時的鞋底、陰影與道具間距，確認雪人在冰場前緣的點選範圍。
- [ ] 測試闔卡、半開、全開與反向捲動。闔卡時四肢完整收起，展開後樹與伯利恆之星仍為主視覺。
- [ ] 執行 `npm run typecheck`、`npm run build`，記錄結果。用 `npm run dev` 檢查桌機與手機直式，區分實機與模擬測試。
- [ ] 提供預覽與差異清單給 Joshua。此輪以驗收為止，正式部署另行安排。

390 × 844 直式模擬可見完整書口及星頂，但上下留白較多，請用實機確認角色尺寸與吊飾點選範圍。

## 下一次交接請更新此表

| 項目 | Antigravity 回填 |
| --- | --- |
| 分支、提交與修改檔案 | 待填 |
| 攝影棚、桌機全景、手機直式截圖 | 待填 |
| 型別檢查、建置與互動測試 | 待測 |
| 裝置、瀏覽器、FPS 與 draw calls | 待測 |
| 與參考圖的差異、原因及下一步 | 待填 |
| Joshua 驗收意見 | 待驗收 |
