# 《終極三國》三語觀前手冊驗收

**正式站已上線。越南語、繁體中文和英文的桌機與手機瀏覽器驗收全部通過。**

讀者可直接在瀏覽器開啟單檔版，預設為越南語。所有三語正文、劇照、字型與互動都收在檔案內。[離線閱讀](artifacts/inspect/guide.html) · [離線測試紀錄](artifacts/inspect/offline-report.json)

## 正式入口與驗證

正式站透過 Cloudflare Tunnel、Caddy 與 Nginx 供應靜態網站。2026-11-28 13:24（台北時間），帶斜線及不帶斜線的入口最終均回 HTTP 200，網站版本為 `ea6a7be6ac64`。TLS 憑證鏈及主機名稱通過驗證。24 個靜態資源與本地建置逐位元相同。[直接閱讀](https://momonong.me/ko3anguo/) · [公開 HTTPS 驗證](artifacts/inspect/public-origin.json)

四個新的手機瀏覽器階段實測直接開啟與分享連結。即使瀏覽器偏好英文，首次造訪仍顯示越南文。其餘連結分別帶著越南文、繁中或英文偏好，開在《終極一家》章。[手機分享連結驗證](artifacts/inspect/public-entry-languages.json)

## 三語閱讀內容與防雷邊界

三語均有 5 章、23 節、32 段，另有 7 位演員、16 個身分。正文從芭樂高中的下課鐘剪到夏家的吉他與東漢書院的上學路，帶出金、鐵、銀同時存在。分身規則舉夏天和失去力量的大東為例；旅客在他人名下許下一個承諾，用來說明脩對時空秩序的顧慮。開場剪接和承諾是作者的觀念示例。

《終極一班》從 KO 榜上兩個第三名的較勁講到友情與承擔，《終極一家》從夏天偷偷學吉他講到家人、脩和保護別人的選擇。兩部前作的結局各有一個可展開段落。《三國演義》章把結義、曹操、呂布與貂蟬、諸葛亮與周瑜帶回校園改編。《終極三國》章的敘事停在首集的硬幣、落石與頂替。

| 語言 | 三時空 | 終極一班 | 終極一家 | 三國梗 | 銀時空開場 | 正文合計 | 圖鑑文字 |
|---|---:|---:|---:|---:|---:|---:|---:|
| zh-TW | 731 | 644 | 730 | 641 | 393 | 3139 | 296 |
| vi | 631 | 528 | 623 | 560 | 334 | 2676 | 261 |
| en | 543 | 499 | 510 | 500 | 306 | 2358 | 220 |

正文計入章名、導言、小標與段落。圖鑑另計演員名、角色名與身分說明。繁中計漢字，英文以詞為單位；越文以空白分隔的拼寫單位計數（多音節詞可能跨數個單位）。排除操作選單和來源網址。

逐節比對三語內容結構、人物關係與關鍵名詞。越南語使用 Lưu Bị、Quan Vũ、Trương Phi、Tào Tháo、Lữ Bố、Điêu Thuyền、Gia Cát Lượng 等通行譯名。文字已編校，尚無目標讀者的試讀回饋。

25 個查核項目引用 35 個來源，含七位演員對照。分開核對 2005、2007 及 2009 原版。八大分集／角色頁、華研原聲帶說明及正版影集為主要依據，經典採《三國演義》原文對讀。首集治傷地的發行文案與對白整理有出入，正文寫作「帶走治傷」。八千點依首集傷者過門的對話表述。[原劇與典故考據](web/content/facts.json) · [三語正文原稿](web/content/guides.json) · [三語分身圖鑑](web/content/cast.json)

## 劇照與身分核對

19 張本地 WebP，含 3 張群像與 16 張角色卡配圖。每張皆有尺寸、原圖來源、編碼後 SHA-256 與人物判讀依據。缺圖待補共 0 張。小喬的八大原圖為 150 × 150；鬼龍採用與八大原攝影可對照的無水印刊本，銀時空部分角色取自八大公開宣傳圖中原本無字的獨立攝影區域。劇照著作權屬原權利人；清冊記錄公開來源，另行再利用的授權狀態尚未確認。[金、鐵素材原始紀錄](web/content/media-prequels.json) · [銀時空素材原始紀錄](web/content/media-silver.json) · [逐張解碼與雜湊](artifacts/inspect/media-report.json)

真劉備的結拜照與八大圖庫第 001 張同一畫面，第 1 回劇情介紹確認結拜早於落石；演員卡內標明他在畫面左側。代扮卡另有八大具名角色素材佐證。蔡五熊位於班級劇照中央偏右，圖說指出衣著及位置。下表連至原始來源，部分原站另有後段劇情。

| 圖片 | 角色／畫面 | 尺寸 | 來源與狀態 |
|---|---|---:|---|
| [gold-dadong](web/media/gold-dadong.webp) | 汪大東（汪東城） | 500 × 344 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2005112601/gallery001.htm) |
| [gold-yase](web/media/gold-yase.webp) | 王亞瑟（辰亦儒） | 344 × 500 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2005112601/gallery001.htm) |
| [gold-xiaoyu](web/media/gold-xiaoyu.webp) | 丁小雨（炎亞綸） | 344 × 500 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2005112601/gallery001.htm) |
| [gold-wuxiong](web/media/gold-wuxiong.webp) | 蔡五熊（蔡頤榛（五熊）） | 400 × 225 | 已核對 · [thetvdb.com](https://thetvdb.com/series/ko-one/episodes/3613911) |
| [gold-ensemble](web/media/gold-ensemble.webp) | 《終極一班》班級群像 | 500 × 344 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2005112601/gallery001.htm) |
| [iron-xiatian](web/media/iron-xiatian.webp) | 夏天（汪東城） | 220 × 212 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2007080101/cast02.htm) |
| [iron-guilong](web/media/iron-guilong.webp) | 鬼龍（汪東城） | 535 × 645 | 已核對 · [baike.so.com](https://baike.so.com/doc/1986793-2102673.html) |
| [iron-lanling](web/media/iron-lanling.webp) | 蘭陵王（辰亦儒） | 247 × 221 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2007080101/cast05.htm) |
| [iron-jiuwu](web/media/iron-jiuwu.webp) | 灸舞盟主（炎亞綸） | 227 × 326 | 已核對 · [ent.sina.com.cn](https://ent.sina.com.cn/d/2007-08-15/16321677523.shtml) |
| [iron-xiu](web/media/iron-xiu.webp) | 呼延覺羅・脩（陳德修） | 173 × 221 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2007080101/cast10.htm) |
| [iron-han](web/media/iron-han.webp) | 韓克拉瑪・寒（蔡芷紜） | 178 × 216 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2007080101/cast03.htm) |
| [iron-ensemble](web/media/iron-ensemble.webp) | 《終極一家》群像 | 1080 × 608 | 已核對 · [www.iq.com](https://www.iq.com/album/%E7%B5%82%E6%A5%B5%E4%B8%80%E5%AE%B6-2007-19rrhbhjat?lang=zh_tw) |
| [silver-ensemble](web/media/silver-ensemble.webp) | 《終極三國》五虎將／首頁主圖 | 1280 × 720 | 已核對 · [www.netflix.com](https://www.netflix.com/tw/title/81072752) |
| [silver-ce](web/media/silver-ce.webp) | 孫策（汪東城） | 420 × 533 | 已核對 · [www.youtube.com](https://www.youtube.com/watch?v=_lLW3eOVfMU) |
| [silver-liubei](web/media/silver-liubei.webp) | 真劉備（陳德修） | 806 × 400 | 已核對 · [www.ourchinastory.com](https://www.ourchinastory.com/zh/amp/15837) |
| [silver-standin](web/media/silver-standin.webp) | 代扮劉備的脩（陳德修） | 800 × 450 | 已核對 · [www.youtube.com](https://www.youtube.com/watch?v=LnAw1-sb0ls) |
| [silver-daqiao](web/media/silver-daqiao.webp) | 大喬（蔡芷紜） | 550 × 720 | 已核對 · [www.youtube.com](https://www.youtube.com/watch?v=Yd4AKRKajJ4) |
| [silver-xiaoqiao](web/media/silver-xiaoqiao.webp) | 小喬（蔡頤榛（五熊）） | 150 × 150 | 已核對 · [www.gtv.com.tw](https://www.gtv.com.tw/Program/P2009012001/per01.htm) |
| [silver-shangxiang](web/media/silver-shangxiang.webp) | 孫尚香（曾沛慈） | 372 × 537 | 已核對 · [www.youtube.com](https://www.youtube.com/watch?v=oPPzTrMB0gQ) |

## 瀏覽器及視覺驗收

Playwright 1.62.1、Chromium 151.0.7922.34，桌機 1440 × 900 與手機 390 × 844。每種尺寸逐一查三語的 5 章及 7 位演員，測試語言持久化、從無尾斜線英文網址直達鐵時空章、上一頁／下一頁、三個時空按鈕、閱讀進度、兩個前作結局的展收、圖鑑身分與來源連結。

| 環境 | 檢查結果 | 截圖與證據 |
|---|---|---|
| 正式站 | 107/107 通過，桌機與手機各三語 | [42 張線上截圖](artifacts/inspect/live/) · [逐項結果](artifacts/inspect/live/site-report.json) |
| 單檔版，瀏覽器斷網 | 三語 15 次逐章閱讀及 21 次人物選取，16 個角色身份的圖均解碼 | [斷網結果](artifacts/inspect/offline-report.json) |

正常頁面無 HTTP 404、主控台警告或錯誤。每張實際顯示圖片均可解碼，naturalWidth 大於零。版面檢查涵蓋頁寬、文字裁切，以及名稱、內文、按鈕、卡片與導覽間的幾何重疊。兩個刻意訪問的不存在網址均正確回 404。影像檢視保留原始比例；對小尺寸角色照另依實際顯示比例檢視，最大放大為小喬 1.36 倍。

桌面及手機的每種語言都保存了首頁、五個章節入口及展開陳德修對照的圖鑑。已逐張解碼並檢視 42 張正式站截圖。桌機與手機各收到 30 個正常資源回應，兩者的 console errors 和 warnings 都是零。

| 語言 | 桌機首頁 | 手機首頁 | 前作與圖鑑範例 |
|---|---|---|---|
| vi | [桌機](artifacts/inspect/live/desktop-vi-hero.png) | [手機](artifacts/inspect/live/mobile-vi-hero.png) | [一班](artifacts/inspect/live/desktop-vi-class.png) · [一家](artifacts/inspect/live/mobile-vi-family.png) · [圖鑑](artifacts/inspect/live/desktop-vi-atlas.png) |
| zh-TW | [桌機](artifacts/inspect/live/desktop-zh-TW-hero.png) | [手機](artifacts/inspect/live/mobile-zh-TW-hero.png) | [一班](artifacts/inspect/live/desktop-zh-TW-class.png) · [一家](artifacts/inspect/live/mobile-zh-TW-family.png) · [圖鑑](artifacts/inspect/live/desktop-zh-TW-atlas.png) |
| en | [桌機](artifacts/inspect/live/desktop-en-hero.png) | [手機](artifacts/inspect/live/mobile-en-hero.png) | [一班](artifacts/inspect/live/desktop-en-class.png) · [一家](artifacts/inspect/live/mobile-en-family.png) · [圖鑑](artifacts/inspect/live/desktop-en-atlas.png) |

每張截圖的名稱由尺寸、語言與位置組成，例如 `mobile-vi-worlds.png`。[圖片檢查腳本](scripts/inspect-media.py) · [瀏覽器檢查腳本](scripts/inspect-site.mjs) · [正式 HTTPS 檢查腳本](scripts/inspect-origin.py)
