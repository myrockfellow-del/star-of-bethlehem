# 一頁星光｜Jolly 角色交接備註

2026-12-14 · ChatGPT → Antigravity · 美術資產版本 [f274315](https://github.com/myrockfellow-del/star-of-bethlehem/commit/f274315c79130934df39c2617c4851bc9841b05d)

**目前進度：模型已交付，網頁尚未接入。** 下一步請在 Antigravity 開啟既有專案，先完成三隻角色的即時渲染預覽，再接回賀卡互動。Joshua 負責視覺驗收。

## 聖誕許願樹｜七彩樹與滿版積雪

**新增於 2026-12-14，網頁尚未套用。** 角色仍依下方 Jolly 規格整合。場景與封面請用 [winter.patch](docs/jolly/winter.patch)，基準為 `4c2c85f`。保留現有角色整合與互動，先用 Git 檢查工作區，若有衝突請按檔案合併，避免覆蓋本機工作。

[封面參考圖](docs/jolly/Cover.jpg) · [展開全景](docs/jolly/Wishing-Tree.jpg) · [封面色圖](public/jolly/wishing-tree.png) · [燙金遮罩](public/jolly/foil.png)

**依本機進度擇一套用**。已套用上一版 89a7cd5 內的 winter.patch 時，只需將下方兩行 git 指令中的 winter.patch 換成 [edge.patch](docs/jolly/edge.patch)。尚未套用時，直接使用下方完整補丁。兩份不要重複執行。

```sh
git apply --check docs/jolly/winter.patch
git apply docs/jolly/winter.patch
npm run typecheck
npm run build
npm run dev
```

### 場景驗收

- [ ] 封面維持酒紅與金框，中央換成深綠樹冠與洛克斐勒中心風格的繽紛燈海，金星與標題保持金色。色圖與[彩燈自發光圖](public/jolly/shine.png)使用 sRGB，金箔遮罩使用線性資料。手機直式確認框線完整及中文朝向正確。
- [ ] 開卡時暖主光照亮兩隻玩偶，後側冷光勾出樹冠。雪地分得出迎光面和陰影，白鬍子、雪人與紙框仍有紋理。以 Blender 圖作美術對照，依 WebGL 實機調光。
- [ ] 展開後以連續的厚雪包覆底板四角、前緣與兩側。正面、俯視與斜側視角都不應露出底板紙面、金邊或紅色書口。冰場和直立拱窗保留。測試反向捲動、冰場邊緣和前緣短靴。540 顆雪粒以後景為主，避免遮住豆豆眼和表單。
- [ ] 卡片全開約 2.2 秒後，伯利恆之星用 1.08 秒躍起並旋轉一圈，落回原位後隨機等待 4.5–8.5 秒。許願慶祝時延後新動作。系統要求減少動態時停用自動旋跳。
- [ ] 回傳桌機和手機的封面、全景與至少 13 秒實機錄影，確認星芒不撞雲、畫面沒有過曝或穿模。

**檢查範圍**　補丁已在上述基準檔案上試套，並完成 TSX 語法解析。型別、完整建置及實機渲染由 Antigravity 接續。預覽圖為 Blender 渲染，離線動畫的兩次旋跳為固定時間點。

## 角色整合的第一個任務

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

- [ ] 在 [JellycatCharacterDrafts.tsx](src/components/scene/JellycatCharacterDrafts.tsx) 保留原有 props 和事件，替換視覺節點。確認攝影棚與主場景使用相同模型。
- [ ] 在 [JellycatCharacters.tsx](src/components/scene/JellycatCharacters.tsx) 調整站位。Santa 和麋鹿坐在書口，腳尖自然垂下。檢查郵筒是否能點擊、禮盒有無重複、雪人繞行一圈有無穿模。
- [ ] 測試闔卡、半開、全開與反向捲動。闔卡時四肢完整收起，展開後樹與伯利恆之星仍為主視覺。
- [ ] 執行 `npm run typecheck`、`npm run build`，記錄結果。用 `npm run dev` 檢查桌機與手機直式，區分實機與模擬測試。
- [ ] 提供預覽與差異清單給 Joshua。此輪以驗收為止，正式部署另行安排。

## 下一次交接請更新此表

| 項目 | Antigravity 回填 |
| --- | --- |
| 分支、提交與修改檔案 | 待填 |
| 攝影棚、桌機全景、手機直式截圖 | 待填 |
| 型別檢查、建置與互動測試 | 待測 |
| 裝置、瀏覽器、FPS 與 draw calls | 待測 |
| 與參考圖的差異、原因及下一步 | 待填 |
| Joshua 驗收意見 | 待驗收 |
