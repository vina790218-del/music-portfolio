# 內容更新說明

網站內容全部在這個資料夾。改完存檔、上傳，網站就會更新。
格式錯誤時，網頁上對應區塊會顯示紅色錯誤提示，不會整頁空白。

注意：JSON 的文字要用「半形雙引號」，每筆資料之間要有逗號，最後一筆後面不要逗號。

## profile.json（基本資料）

| 欄位 | 說明 |
|---|---|
| name | 名字 |
| role | 首頁小標，例如「製作人 ・ 編曲人 ・ 吉他」 |
| tagline | 首頁一句話介紹 |
| about | 關於我，每個段落一個字串 |
| email | 聯絡信箱 |
| line | LINE 連結，沒有就留空字串 `""` |
| youtubeChannelId | YouTube 頻道 ID（UC 開頭），影片區會顯示該頻道最新上傳 |
| youtubeChannelUrl | YouTube 頻道網址 |
| teachingNote | 首頁最上方、簡介一句話下面的招生文字（留空就不顯示） |
| contactNote | 聯絡區下方的備註 |
| footer | 頁尾文字 |

## awards.json（獎項）

```json
{
  "year": "2021",
  "award": "金曲獎",
  "category": "最佳編曲人獎",
  "work": "作品名稱",
  "result": "入圍",
  "verified": true
}
```

`verified` 只是給自己備忘的記號（網頁上不會顯示）。確認屆數、類別與作品後再改成 `true`。

獎項如果想在旁邊放照片（例如獎座），多加 `"photo": "media/photos/檔名.jpg"` 和 `"photoAlt": "照片說明"`，只會顯示第一張。

## resume.json（音樂經歷）

```json
{
  "groups": [
    { "title": "流行音樂", "items": ["第一筆文字", "第二筆文字"] },
    { "title": "電影電視", "items": ["第一筆文字"] }
  ]
}
```

每一組有標題和一串文字，照順序顯示。新增一組就複製一整個 `{ ... }`，記得組與組之間要有逗號。

## videos.json（影片）

```json
{ "youtubeId": "4Uqrfjiu0vM", "title": "顯示在影片下方的標題", "channel": "上傳頻道名稱（可留空）" }
```

`youtubeId` 是 YouTube 網址裡 `v=` 後面那 11 個字元，例如 `https://www.youtube.com/watch?v=4Uqrfjiu0vM` 的 `4Uqrfjiu0vM`。注意大寫 I 和小寫 l 很像，最好直接從網址複製，不要看圖抄。網頁上會先顯示縮圖，點了才載入播放。

## photos.json（照片）

```json
{ "src": "media/photos/檔名.jpg", "alt": "用一句話描述這張照片" }
```

照片會統一裁成同樣大小排列。

## works.json（精選作品，建議 6 到 8 件）

```json
{
  "title": "歌名",
  "year": "2023",
  "artist": "演唱者",
  "roles": ["編曲", "製作", "吉他"],
  "cover": "media/cover-01.jpg",
  "description": "一句話說明你在這首歌做了什麼。",
  "audio": "media/song-01.mp3",
  "youtubeId": ""
}
```

`audio` 與 `youtubeId` 可以只填其中一個，也可以都不填。

## services.json（首頁的素人編曲簡介，不寫價格）

```json
{
  "intro": "一兩句話說明這項服務適合誰。",
  "plans": [
    {
      "name": "方案名稱",
      "description": "這個方案在做什麼。",
      "includes": ["包含項目一", "包含項目二"]
    }
  ],
  "steps": [
    { "title": "第一步", "description": "這一步要做什麼。" }
  ]
}
```

三個欄位都可以留空。網頁會固定在最後加上「寫一首屬於自己的歌」按鈕，連到方案價格頁。

## pricing.json（方案價格頁 pricing.html，價格只放這裡）

```json
{
  "title": "頁面大標",
  "intro": "一兩句話說明。",
  "plans": [
    { "name": "方案名稱", "tagline": "適合誰", "price": "NT$ 0000", "featured": false, "badge": "最多人選", "includes": ["項目一"], "payUrl": "https://付款連結（可省略）", "cta": "按鈕文字（可省略）" }
  ],
  "steps": [ { "title": "第一步", "description": "說明" } ],
  "notes": ["修改次數、交件天數、授權等注意事項"]
}
```

`featured` 為 `true` 的方案會用琥珀色框標出，`badge` 是右上角的小標籤，兩個都可以省略。價格直接寫文字（例如 `NT$ 3,000 起`）。方案與價格**只會出現在客人的專屬試聽頁（`listen.html`）**，方案頁 `pricing.html` 和需求表單都不顯示價格。`payUrl` 填金流平台產生的付款連結（必須 https 開頭），只會出現在客人的專屬試聽頁（`listen.html`）的「滿意，前往付款」按鈕上。付款連結本身不是機密，可以放在這裡；但**金流的密鑰、API Key 絕對不要放進專案**。

## start.json（需求表單 start.html）

每個步驟一筆，照順序顯示。`type` 有四種：`pills`（點選，要有 `options` 清單，選項叫「其他」會多一格可以自己寫）、`text`（單行）、`textarea`（多行，`max` 是字數上限）、`contact`（聯絡資料，固定欄位）。`key` 是這一題的代號，每題不能重複。客人填完會看到摘要，按「寄出需求」開啟信箱把內容寄給 `profile.json` 的 email，內容不會存在網站上。

## guitar.json（吉他教學預約 guitar.html）

格式和 `start.json` 一樣，一題一頁。額外可用的欄位：`"multi": true`（可複選）、`"optional": true`（可略過）、`"showIf": { "key": "題目代號", "equals": "某個答案" }`（答案符合才出現，也可以用 `notEquals`）。選項裡寫 `"ROOMS"` 會自動換成「教學地點」裡的教室名稱。最上面的 `"kind": "guitar"` 不要改。

## listens/（客人的專屬試聽頁 listen.html?id=代號）

客人在需求表單送出時，信裡會有一行「專屬試聽頁編號：xxxxxxxxxx」，客人當下就拿到對應的網址，那頁在做好之前會顯示「你的歌曲正在誕生」的等待頁，做好後每分鐘自動檢查並變成試聽頁。

1. 把試聽音檔放進 `media/listens/`。
2. 新增 `content/listens/信裡的編號.json`（編號直接用信裡那一串，不要自己改）：

```json
{
  "title": "歌名",
  "forName": "客人名字",
  "tag": "AI 試聽版",
  "cover": "media/listens/封面.jpg",
  "versions": [ { "label": "版本 A", "audio": "media/listens/檔名.mp3" } ],
  "lyrics": ["歌詞第一行", "歌詞第二行"],
  "note": "說明文字"
}
```

3. 把 `https://vina790218-del.github.io/music-portfolio/listen.html?id=代號` 傳給客人。`cover`、`lyrics`、`note` 可以省略。範例是 `demo.json`，正式使用前可以刪掉它和 `media/listens/demo.wav`。

網址知道的人都能聽到，所以不要放太私密的內容。

## locations.json（音樂教室教學地點）

```json
{
  "name": "教室名稱",
  "address": "完整地址（會產生「在 Google 地圖開啟」連結）",
  "subjects": ["吉他", "電貝斯"],
  "hours": "例如：週一至週五 14:00–21:00",
  "note": "補充說明，例如停車、捷運",
  "url": "https://...（選填）"
}
```

只有 `name` 是必填，其他可以省略。沒有資料時，網頁會顯示「教學地點整理中」。

## media/

封面圖與音檔放在 `media/`，檔名要和上面填的路徑一致。
