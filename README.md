# 115/12/14 新北市 AI 共創大聯盟系列研習分享 AI（高階場）#157

完整典藏與互動復刻研習看板資源，收錄 **5 大欄位、31 則貼文**之課程講義、圖表、PDF 教材、PPTX 範例、Markdown 實作指南與 Skill 安裝包。

## 功能特色
- **內部資源門禁保護**：採用瀏覽器原生 Web Crypto API（PBKDF2-SHA256 + AES-256-GCM）解密驗證，原始碼零明文金鑰。
- **Padlet 欄位與總覽雙模式**：支援水平「欄位（Shelves）」與「總覽（Grid）」切換，並提供欄位快速跳轉列與即時全文搜尋。
- **完整媒體與展開檢視燈箱**：支援原圖預覽、內嵌 PDF 閱讀、Markdown 渲染檢視、一鍵複製提示詞／內文，以及 `←` / `→` / `Esc` 鍵盤導覽。
- **本機化永續資源庫**：所有原圖、縮圖、PDF、PPTX、Markdown 與 Skill 安裝包皆已離線收錄於 `assets/`，不受原連結簽章時效限制。

## 檔案結構
```text
.
├── index.html             # 門禁與主看板頁面
├── styles.css             # Padlet 淺綠主題與燈箱樣式
├── app.js                 # Web Crypto 解密、看板渲染與燈箱邏輯
├── data/
│   ├── board.enc.json     # AES-256-GCM 加密看板資料
│   └── board-payload.js   # 離線相容加密資料載入模組
└── assets/
    ├── bg/                # 看板背景壁紙
    ├── images/            # 原尺寸圖片與資訊圖表
    ├── thumbs/            # PDF / PPTX / MD / 連結預覽縮圖
    └── files/             # PDF、PPTX、MD、ZIP 與 .skill 附件
```
