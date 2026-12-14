# 專案筆記 (PROJECT_NOTES)

## 2026-12-14 進度紀錄
### 已完成
- 完整擷取並核對 Padlet 看板（5 個欄位、共 31 則貼文）之結構、文字、連結與多媒體附件。
- 將 37 項遠端媒體與附件（包含背景壁紙、12 張高解析原圖、12 張縮圖、7 份 PDF、1 份 PPTX、1 份 Markdown 實作指南、3 份 Skill 安裝包）全部下載至本機 `assets/` 目錄，避免簽章連結過期失效。
- 建置純前端看板複刻網頁（`index.html`、`styles.css`、`app.js`），支援欄位／總覽切換、即時搜尋、一鍵複製提示詞與 Padlet 風格展開檢視燈箱。
- 實作原生 Web Crypto API（PBKDF2-SHA256, 120,000 次迭代 + AES-256-GCM）門禁加密，將 31 則貼文內容與 Markdown 指南加密封裝於 `data/board.enc.json` 與 `data/board-payload.js`。
- 本機 HTTP 預覽與無頭瀏覽器複驗通過：修正欄位模式圖片容器 flex 擠壓與延遲載入問題後，欄位／總覽雙模式共 24 張圖片與縮圖 100% 顯示正常，48 筆資源請求皆為 `200 OK`，無任何 Console 或 404 錯誤。

### 待辦
- 經使用者確認後，建立 GitHub 儲存庫並啟用 GitHub Pages 發布。
