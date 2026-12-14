# ANTIGRAVITY 專案規範

## 專案概述
- **專案名稱**：115/12/14 新北市 AI 共創大聯盟系列研習分享 AI（高階場）#157
- **用途**：完整復刻研習 Padlet 欄位看板與所有課程講義、圖片、PDF、簡報及 Skill 技能包資源，並提供內部資源門禁保護，部署於 GitHub Pages。
- **架構**：純前端靜態網頁（HTML / CSS / Vanilla JS），搭配 Web Crypto API 門禁加密資料層（`data/board.enc.json`、`data/board-payload.js`）。

## 資安與門禁規範
- 嚴禁於任何原始碼、設定檔、文件、Git 提交訊息或對話回覆中記載通行金鑰明文或相關敏感詞彙。
- 一律採用「內部資源門禁保護」、「存取金鑰」、「通行金鑰」、「通行驗證」等專業術語。
- 資料層使用原生 Web Crypto API（PBKDF2-SHA256 + AES-256-GCM）密文封裝，僅於瀏覽器端輸入正確存取金鑰後即時解密渲染。
