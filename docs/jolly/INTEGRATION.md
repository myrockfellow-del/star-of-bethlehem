# Jolly 交接給 Antigravity

請在既有專案整合 [第 5 節](../../ART_SPEC.md) 的三隻角色。保留原互動、音效、許願流程與開卡時間軸。先在角色攝影棚比對 [Blender 參考圖](REFERENCE.png)，再套回主場景。

## 模型

Vite 從 public 提供靜態檔。以 import.meta.env.BASE_URL 加上下列路徑，透過 useGLTF 載入。每個角色複製 scene，修改材質前也複製材質。模型為 Y 向上、正面朝 +Z、無骨架的靜態網格。

| 檔案 | 三角形 | 主場景起始位置 | Y 旋轉（弧度） |
| --- | ---: | --- | ---: |
| models/jolly/Santa.glb | 8878 | [-1.846, 0, 2.831] | 0.104 |
| models/jolly/Reindeer.glb | 5339 | [1.95, 0, 2.83] | -0.07 |
| models/jolly/Snowman.glb | 2634 | 保留原滑行群組 | 由軌跡控制 |

尺寸從 1 起調。座標由 Blender 轉成 Three.js，僅為構圖起點。兩個坐姿的原點在座面，腳低於零點。勿把整體包圍盒底部對齊地面。測試書口穿插，必要時前移角色。雪人原點在底部。

## 接回既有程式

1. 在 src/components/scene/JellycatCharacterDrafts.tsx 保留公開 props，替換視覺子節點。JellycatCharacters.tsx 管理站位和滑冰。調整場景內禮盒與郵筒的位置，避免重複放置 showSideGift。
2. 網格共用角色原點。旋轉子部件時建立空群組作關節，以 attach 保持世界位置。Santa_ArmR_ 對應角色右手，肩膀約 [-0.52,1.07,0.02]，Santa_Pom_ 對應帽球。保留 waveSignal 與點擊揮手。
3. 麋鹿只讓 Reindeer_Nose_Cashmere 的紅色材質發光，排除 Reindeer_Nose_Thread 微笑線。Reindeer_Antlers_、Reindeer_BootL_、Reindeer_BootR_ 分組微擺。雪人沿用點擊自轉、鈴聲與切線朝向。
4. 依 [材質說明](MATERIAL_SPEC.md) 補上毛絨。開卡前完全隱藏垂腳，確認闔卡、半開、全開與反向捲動無穿模或露腳。測試滑冰半徑 2.08 與兩個角色的最小間距。
5. 執行 npm run build，在 /?studio=1 和主場景檢查桌機與手機直式。交回相同視角截圖與效能量測。尚未完成網頁實測。

## 重建原始場景

在新的空白工作目錄執行下列 Blender 4.3.2 指令，替換腳本路徑。第一步寫入 Jolly.blend，第二步寫入 Jolly0001.png，第三步會覆寫 export.py 所在資料夾內的三個同名 GLB。確認後再複製到 public/models/jolly。

```sh
blender -b --python-exit-code 1 -P /path/to/docs/jolly/build.py
blender -b Jolly.blend -o //Jolly -F PNG -f 1
blender -b Jolly.blend --python-exit-code 1 -P /path/to/docs/jolly/export.py
```

攝影機 Friends 是近景，Open card 是全景。匯出腳本按原始節點名稱選取雪人，若重新命名物件，請同步更新選取清單。