# 菜太涼音樂工作室作品集網站：給 Claude 的說明

這是蔡侑良（菜太涼音樂工作室）的個人作品集網站。網站是純靜態（HTML、CSS、少量 JavaScript），沒有後端，用 GitHub Pages 發布。

使用者通常不會寫程式，請用**繁體中文**回覆，說明要簡單，每次改完用白話講清楚改了什麼。

## 網站怎麼運作

頁面內容都由 `content/` 裡的 JSON 檔讀取，改內容只要改這些檔案，**不需要動 `index.html`、`js/`、`css/`**。

| 檔案 | 內容 |
|---|---|
| `content/profile.json` | 名字、簡介、聯絡方式、Spotify 與 YouTube 連結、首頁照片 |
| `content/awards.json` | 獎項 |
| `content/resume.json` | 音樂經歷（分組列表） |
| `content/works.json` | 精選作品 |
| `content/services.json` | 首頁的素人編曲服務簡介（**不寫價格**） |
| `content/start.json` | 需求表單 `start.html`（專屬歌曲）的問題 |
| `content/guitar.json` | 吉他教學預約表單 `guitar.html` 的問題 |
| `content/listens/代號.json` | 客人專屬試聽頁 `listen.html?id=代號`（音檔放 `media/listens/`） |
| `content/pricing.json` | 方案價格頁 `pricing.html`（方案、價格、流程；價格只放這裡） |
| `content/locations.json` | 音樂教室教學地點（名稱、地址、教學項目、時間） |
| `content/photos.json` | 照片區 |
| `content/videos.json` | 影片區（YouTube 影片代碼與標題）。影片代碼要從網址複製，大寫 I 和小寫 l 容易看錯；可用 `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=代碼&format=json` 確認代碼有效 |

各欄位的寫法與範例都在 `content/README.md`，修改前先讀它。

## 修改時的規則

1. **JSON 格式要正確**：用半形雙引號，項目之間要有逗號，最後一項後面不能有逗號。改完用 `python3 -c "import json;json.load(open('檔案'))"` 檢查。格式錯了，網頁上對應的區塊會顯示紅字錯誤。
2. **首頁不寫價格**。價格只能出現在 `pricing.html`（資料在 `content/pricing.json`）；首頁只放「寫一首屬於自己的歌」之類的連結帶人過去。
3. **獎項要有依據**。`awards.json` 的 `verified` 預設是 `false`（只是備忘記號，網頁不顯示）。只有拿到可靠依據（官方名單、獎座照片等）才改成 `true`。不要自己編獎項或作品。
4. **圖片**放在 `media/photos/`，上傳前先縮小：`sips -Z 1600 --setProperty formatOptions 72 檔名.jpg`（macOS）。檔名用英文和數字。
5. **只有改了 `js/main.js` 或 `css/style.css` 才需要換版本號**：把 `index.html` 裡兩處 `?v=` 後面的數字改成新的（例如日期加一個字母），避免瀏覽器讀到舊檔。只改 `content/` 不需要。
6. 不要把密碼、金鑰、身分證字號、住址、電話放進這個專案。這是**公開**倉庫，所有內容任何人都看得到。
7. 他人的肖像和照片：確認有授權再放，並在 `alt` 寫清楚照片內容。

## 預覽與發布

本機預覽（直接雙擊 `index.html` 讀不到資料，要開本機伺服器）：

```
python3 -m http.server 8000
```

然後打開 `http://127.0.0.1:8000`。

發布：把變更提交並推到 `main` 分支，GitHub Pages 約 1 到 2 分鐘後更新。

```
git add -A
git commit -m "簡短說明改了什麼"
git push
```

發布後網址是公開的：`https://vina790218-del.github.io/music-portfolio/`。**推上去之前，先告訴使用者你改了什麼，等他同意。**

## 還沒做的事

- 影片區：需要 YouTube 頻道 ID（`UC` 開頭、共 24 字元）填進 `profile.json` 的 `youtubeChannelId`，才會在網站內直接播放。
- LINE：`profile.json` 的 `line` 欄位目前是空的。
- 付費影片教學：第二階段，`index.html` 裡預留了 `#lessons` 區塊，目前隱藏。
