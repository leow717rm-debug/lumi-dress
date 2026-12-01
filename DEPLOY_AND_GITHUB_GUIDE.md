# LUMI DRESS｜GitHub 更新與 NT$0 免費 HTTPS 部署／手機安裝方案

## 一、NT$0 免費 HTTPS 部署方案比較

| 平台 | 費用 | HTTPS 支援 | PWA / Service Worker | 適合原因 |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub Pages（最推薦）** | **NT$0** | 免費自動 HTTPS | 完整支援（`*.github.io`） | 專案已在 `leow717rm-debug/lumi-dress`，已內建 `.nojekyll` 與 `.github/workflows/pages.yml` |
| **Cloudflare Pages** | **NT$0** | 免費自動 HTTPS | 完整支援（全球 CDN 加速） | 連接同一 GitHub repo 即自動部署，無流量費 |
| **Netlify Drop / Git** | **NT$0** | 免費自動 HTTPS | 完整支援 | 可直接拖曳資料夾或連接 GitHub 立即上線 |

---

## 二、GitHub 推送與 GitHub Pages 啟用步驟（待您確認後執行）

> 註：目前本機尚未安裝 `git` CLI，推送至 GitHub 需要您的帳號授權（或透過 GitHub 網頁版上傳）。

### 方法 A：使用 GitHub Pages（推薦，NT$0）
1. 安裝 Git for Windows（或使用 GitHub Desktop / GitHub 網頁版「Add file → Upload files」）。
2. 將工作區 `c:\Users\User\Desktop\LUMI-DRESS` 的檔案推送至 `https://github.com/leow717rm-debug/lumi-dress` 的 `main` 分支：
   ```bash
   git init
   git remote add origin https://github.com/leow717rm-debug/lumi-dress.git
   git checkout -b main
   git add .
   git commit -m "feat: build LUMI DRESS Korean sweet PWA prototype"
   git push -u origin main
   ```
3. 前往 GitHub 倉庫 **Settings → Pages**：
   - **Source** 選擇 **GitHub Actions**（已備妥 `.github/workflows/pages.yml`）或選擇 **Deploy from a branch (`main` / `/root`)**。
4. 等待約 1 分鐘即可取得免費 HTTPS 網址：
   `https://leow717rm-debug.github.io/lumi-dress/`

---

## 三、手機安裝 PWA 與離線測試方式

> PWA 安裝功能在 **HTTPS 網址**（例如 GitHub Pages）或本機 `localhost` 下皆可完整運作。

### iPhone / iPad（iOS Safari）
1. 使用 **Safari** 開啟部署後的 HTTPS 網址。
2. 點擊底部工具列的 **「分享」按鈕**（方框＋向上箭頭）。
3. 向下滑動並點選 **「加入主畫面」**。
4. 確認品牌圖示為 `icon-192.png`、名稱為 **LUMI DRESS** 後點擊「新增」。
5. 從手機桌面開啟 App 後，切換為飛航模式仍可正常瀏覽首頁、全館商品、收藏與購物車。

### Android（Chrome / Edge）
1. 使用 **Chrome** 或 **Edge** 開啟 HTTPS 網址。
2. 點擊頁面右上角 **「安裝 App」** 按鈕（觸發 `beforeinstallprompt` 原生安裝彈窗），或從瀏覽器選單點選 **「安裝應用程式」**。
3. 安裝後桌面上會出現 **LUMI DRESS** 獨立圖示，啟動後為全螢幕 `standalone` 模式。
