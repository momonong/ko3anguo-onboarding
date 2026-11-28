# ko3anguo-onboarding

給第一次看 2009 年台劇《終極三國》的觀眾。手冊預設越南語，可切換繁體中文與英文。從金、鐵、銀三個平行時空開始，接著讀《終極一班》的三個朋友、《終極一家》的夏天與脩、《三國演義》的校園笑點，最後才走進《終極三國》第一集。兩部前作的結局可以點開閱讀。七位演員的十六張身分卡搭配真實劇照。

[開啟正式網站](https://momonong.me/ko3anguo/) · [下載離線手冊](https://raw.githubusercontent.com/momonong/ko3anguo-onboarding/main/artifacts/inspect/guide.html) · [驗收報告](INSPECT_REPORT.md)

## 建置與驗收網站

靜態網站使用 Node.js，產物在 `dist/ko3anguo/`，部署基底是 `/ko3anguo/`。建置本身使用 Node 標準函式庫。互動使用瀏覽器原生模組，字型、圖片和翻譯均隨網站發送。以下指令自專案根目錄執行。

```sh
npm run build
node scripts/export-preview.mjs
uv sync --locked
uv run --locked python scripts/inspect-media.py --out artifacts/inspect
python3 -m http.server --bind 127.0.0.1 --directory dist 4179
```

從另一個終端執行瀏覽器驗收。首次安裝 Playwright 時可用 `npm ci` 和 `npx playwright install chromium`。正式站另以系統信任的憑證及逐檔雜湊檢查公開入口。

```sh
node scripts/inspect-site.mjs --base http://127.0.0.1:4179/ko3anguo/ --out artifacts/inspect/local
python3 scripts/inspect-origin.py --out artifacts/inspect/public-origin.json
node scripts/inspect-site.mjs --base https://momonong.me/ko3anguo/ --out artifacts/inspect/live
```

正文、選單、角色和考據存於 [web/content](web/content/)，影像來源清單逐張記錄原頁、原圖、身分依據及尺寸。劇照在 [web/media](web/media/)。調整正文時，三種語言應有一致的章節、順序與段落數。介面會記住語言與目前章節，章節也能直接以 `?lang=vi#family` 這類網址分享。
