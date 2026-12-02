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

`verified` 為 `false` 時，網頁會標示「待確認」。確認屆數、類別與作品後再改成 `true`。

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

## services.json（素人編曲服務，不公開價格）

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

三個欄位都可以留空。網頁會固定在最後加上「價格請來信或 LINE 詢問」和詢問按鈕。

## shows.json（演出行程）

```json
{
  "date": "2027-03-20",
  "title": "演出名稱",
  "venue": "場地",
  "url": "https://..."
}
```

日期格式是 `年-月-日`。日期過了會自動收進「過往演出」。

## media/

封面圖與音檔放在 `media/`，檔名要和上面填的路徑一致。
