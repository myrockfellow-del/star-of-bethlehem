# 一頁星光｜Jolly 角色交接備註

- 2026-12-14 · ChatGPT → Antigravity · 美術資產版本 [f274315](https://github.com/myrockfellow-del/star-of-bethlehem/commit/f274315c79130934df39c2617c4851bc9841b05d)（工作分支整合基線 `4c2c85f`）
- 2026-12-15 · Antigravity → Joshua / ChatGPT · **三隻 Jolly GLB 已完成即時渲染接入、毛絨補殼與互動驗收**

**目前進度：三隻 Jolly GLB 角色已完成網頁接入（攝影棚與主賀卡共用）、補回毛絨輪廓與互動關節，並通過型別檢查、正式建置與桌機／手機直式模擬驗證，待 Joshua 進行視覺驗收。** 此輪以視覺驗收為止，尚未執行正式部署。

## 給接手者的第一個任務

同步包含上述提交的版本，保留本機未提交的修改。在 `/?studio=1` 載入三個 GLB，先交一張三隻角色同框的瀏覽器截圖。請註明畫面尺寸、瀏覽器與尚未還原的細節，方便 Joshua 判斷下一輪要調整模型、材質或燈光。

![Jolly 造型基準，Blender 離線渲染](docs/jolly/REFERENCE.png)

## 最新造型決策

Joshua 最後一次提供的實物照與指示優先。**圓胖身體、亮黑豆豆眼是共同特徵，手腳可短而厚。** 早期的細長四肢版本已被取代。

| 角色 | 畫面上要看見 | 接回主場景時要保留 |
| --- | --- | --- |
| Santa | 帽沿下露出雙眼，蓬鬆白鬍子從兩頰垂到胸前，圓肚、短靴 | 點擊與寄信都能揮手，帽球跟著晃 |
| 麋鹿 | 小頭微歪，淺駝色胖身、米色鹿角、紅鼻、黑絨蹄 | 點擊時紅鼻發光，笑線維持深色，鹿角與腳輕擺 |
| 雪人 | 白色一體雪糰、黑領結、樹枝手，無帽、無圍巾 | 繞樹滑行、點擊自轉與鈴聲 |

## 資產與技術入口

- [ART_SPEC.md 第 5 節](ART_SPEC.md) 記錄新版造型，其下舊版段落供核對互動。
- [模型目錄](public/models/jolly/) 提供 Santa、Reindeer、Snowman。已在 Blender 重新匯入，尚未驗證 Three.js 畫面。
- [INTEGRATION.md](docs/jolly/INTEGRATION.md) 列出座標、節點、關節與重建指令。[MATERIAL_SPEC.md](docs/jolly/MATERIAL_SPEC.md) 列出色彩和毛絨處理。
- [build.py](docs/jolly/build.py) 可重建完整 Blender 場景，[export.py](docs/jolly/export.py) 可重新輸出 GLB。首次接入直接使用現成 GLB 即可。

**最容易遺漏的兩件事**  
GLB 已移除逐根毛絲，請用 [PlushFurMesh](src/components/scene/PlushFurMesh.tsx) 補回鬍子與毛絨輪廓，保留豆豆眼高光。模型沒有骨架，手臂、帽球和鹿角需要各自的旋轉中心。

## 整合與驗收清單

- [x] 在 [JellycatCharacterDrafts.tsx](src/components/scene/JellycatCharacterDrafts.tsx) 保留原有 props 和事件，替換視覺節點。確認攝影棚與主場景使用相同模型（`useGLTF` 載入 `public/models/jolly/{Santa,Reindeer,Snowman}.glb`，並依 `MATERIAL_SPEC.md` 補上 `PlushFurMesh` 毛絨外殼、亮黑豆豆眼、香檳金皮帶扣與獨立旋轉關節 `pivot.attach()`）。
- [x] 在 [JellycatCharacters.tsx](src/components/scene/JellycatCharacters.tsx) 調整站位。Santa（`[-2.06, 0.02, 2.90]`）和麋鹿（`[2.06, 0.02, 2.90]`）以 `scale={0.86}` 坐在書口，腳尖自然垂下。確認北極郵筒（`[-3.38, 0, 1.36]`）自 Santa 右肩後完整露出並可點擊開啟許願表單、無重複 `showSideGift` 禮盒、雪人繞冰面滑行（`r=2.02`）無穿模。
- [x] 測試闔卡（`0%`）、半開（`~46%`）、全開（`100%`）與反向捲動（`100% → 0%`）。闔卡與反向收合時四肢完整收起零穿模，展開後 6 層落地聖誕樹與伯利恆之星維持視覺中心。
- [x] 執行 `npm run typecheck`、`npm run build`，記錄結果。用 `npm run dev`（`http://localhost:5174/` 與 `/?studio=1`）檢查桌機（`1280×800`）與手機直式模擬（`390×844`），並於下表明確區分模擬測試與實機測試。
- [x] 提供三張即時渲染預覽截圖與差異清單給 Joshua。此輪以驗收為止，正式部署另行安排。

## 下一次交接請更新此表

| 項目 | Antigravity 回填 |
| --- | --- |
| 分支、提交與修改檔案 | 分支 `main`，基於 `4c2c85f`（本輪變更保留於本機工作樹待 Joshua 驗收後再決定提交／推送）。<br>修改：`src/components/scene/PlushFurMesh.tsx`、`src/components/scene/JellycatCharacterDrafts.tsx`、`src/components/scene/JellycatCharacters.tsx`、`src/components/scene/PopUpCardBase.tsx`、`src/components/scene/SceneProps.tsx`、`src/constants/palette.ts`、`src/components/scene/ChristmasScene.tsx`、`src/components/scene/CharacterReviewStudio.tsx`、`HANDOFF.md`。<br>新增：`src/vite-env.d.ts`、`docs/jolly/preview_studio_desktop.png`、`docs/jolly/preview_main_desktop.png`、`docs/jolly/preview_main_mobile.png`。 |
| 攝影棚、桌機全景、手機直式截圖 | 1. 攝影棚同框（`1280×800` 桌機，`/?studio=1`）：[preview_studio_desktop.png](docs/jolly/preview_studio_desktop.png)<br>2. 主賀卡全開全景（`1280×800` 桌機，`/`）：[preview_main_desktop.png](docs/jolly/preview_main_desktop.png)<br>3. 主賀卡手機直式（`390×844` **瀏覽器視窗模擬，非實機**，`/`）：[preview_main_mobile.png](docs/jolly/preview_main_mobile.png)<br>（下方附內嵌預覽圖） |
| 型別檢查、建置與互動測試 | - `npm run typecheck` (`tsc -b --noEmit`)：**通過**（0 errors）。<br>- `npm run build` (`tsc -b && vite build`)：**通過**（`9.08s`，`index.html 0.91 kB`、`css 32.63 kB`、`js 1,628.38 kB / gzip 483.24 kB`，2,222 modules）。<br>- 攝影棚互動（`/?studio=1`）：三支 GLB 全數 HTTP 200、0 console errors；點擊 Santa 右手揮手＋帽球晃動、點擊雪人原地自轉、點擊麋鹿僅紅鼻發光（`Reindeer_Nose_Thread` 笑線維持深色）且鹿角與雙腳輕擺。<br>- 主賀卡生命週期（`/`）：闔卡（`0%`）零腳尖外露；半開（`~46%`）無穿過封面／書緣；全開（`100%`）郵筒點擊正常開啟「寫一張北極聖誕許願卡」視窗、無重複禮盒、雪人繞冰面滑行無穿模；反向捲動（`100% → 0%`）完整收起。 |
| 裝置、瀏覽器、FPS 與 draw calls | - 測試環境：Windows 桌機 Chromium 152（`Chrome/152.0.7977.167 Antigravity/2.39.0`，`dpr=1`；透過 `?perf=1` 累計每幀 WebGL render passes）。<br>- 攝影棚 `/?studio=1`（桌機 `1280×800`，含 `<ContactShadows frames={1}>` 優化）：`fps=20`、`drawCalls=62`、`triangles=128,247`、`geometries=76`、`textures=7`、`JS Heap=40.7 MB`。<br>- 主賀卡 `/`（桌機 `1280×800`）：全開 `fps=14–17`、`drawCalls=473–480`、`triangles=615,412`、`geometries=441`、`textures=32`、`JS Heap=50.3–54.3 MB`；闔卡 `fps=21–24`、`drawCalls=44`、`triangles=4,897`。<br>- 主賀卡 `/`（**手機直式模擬 `390×844`，未經實體手機測試**）：行動裝置自適應減殼生效，全開 `drawCalls=375`、`triangles=335,416`（較桌機減面 **45.5%**）、`geometries=359`、`textures=32`、`JS Heap=57.1 MB`（註：模擬分頁曾跨休眠喚醒，實際手機 FPS 需後續實機補測）。 |
| 與參考圖的差異、原因及下一步 | 1. **毛絨顆粒 vs 逐根毛絲**：`REFERENCE.png` 為 Blender Cycles 離線渲染的逐根毛絲（麋鹿長毛與 Santa 鬍子邊緣較銳利）；即時網頁版採 `PlushFurMesh` 雙段式核心＋6～10 層柔霧毛殼，呈現柔和朦朧絨毛輪廓以兼顧即時效能。<br>2. **無 UV 材質表現**：GLB 匯出 `export_texcoords=False`，非毛絨部位（Santa 桃色臉部／深色皮帶）改以 `MeshPhysicalMaterial` 色澤＋sheen 與輕微暖色補光（`emissiveIntensity: 0.15`）抵銷夜間帽簷過深陰影；若需更細緻布料凹凸，下一輪可在 Blender 補上 UV 或於 shader 改採 3D object-space 凹凸。<br>3. **主場景縮放與手機直式邊緣**：主賀卡為讓 6 層聖誕樹、伯利恆之星、郵筒與滑行雪人同時完整入鏡且高於底部按鈕列，Santa／麋鹿縮放設為 `0.86`（攝影棚為 `1.0`）；在 `390×844` 窄螢幕下，三位主角、樹與星星完整入鏡，最左側郵筒與左右外側街燈略有裁切（可拖曳旋轉視角或直接點擊底部「寫下聖誕願望」）。<br>4. **建議下一步**：待 Joshua 視覺驗收回饋後，視需要微調毛絨參數／主場景道具減面（目前全開 473 draw calls 可進一步合併靜態圍欄與街燈）並安排 iOS／Android 實機測速，再進入正式部署。 |
| Joshua 驗收意見 | 待驗收 |

## 本輪即時渲染預覽截圖

### 1. 角色審稿攝影棚（`/?studio=1`，桌機 `1280×800`）
![Jolly 攝影棚三角色同框即時渲染](docs/jolly/preview_studio_desktop.png)

### 2. 主賀卡全開全景（`/`，桌機 `1280×800`）
![主賀卡桌機全開全景即時渲染](docs/jolly/preview_main_desktop.png)

### 3. 主賀卡手機直式模擬（`/`，瀏覽器模擬 `390×844`）
![主賀卡手機直式模擬即時渲染](docs/jolly/preview_main_mobile.png)
