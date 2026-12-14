(() => {
  "use strict";

  const SESSION_STORAGE_KEY = "workshop_157_gate_token";

  const state = {
    boardData: null,
    viewMode: "shelves",
    searchQuery: "",
    activeSectionId: "all",
    visiblePosts: [],
    lightboxIndex: -1,
  };

  // DOM Elements
  const gateEl = document.getElementById("access-gate");
  const gateForm = document.getElementById("gate-form");
  const gateInput = document.getElementById("access-key-input");
  const gateError = document.getElementById("gate-error");
  const gateSubmitBtn = document.getElementById("gate-submit-btn");
  const toggleVisibilityBtn = document.getElementById("toggle-key-visibility");

  const appShell = document.getElementById("app-shell");
  const authorLink = document.getElementById("author-link");
  const authorName = document.getElementById("author-name");
  const boardUpdated = document.getElementById("board-updated");
  const boardStats = document.getElementById("board-stats");
  const boardTitle = document.getElementById("board-title");
  const boardDesc = document.getElementById("board-desc");
  const searchInput = document.getElementById("search-input");
  const searchCount = document.getElementById("search-count");
  const sectionNav = document.getElementById("section-nav");
  const boardMain = document.getElementById("board-main");
  const lockBtn = document.getElementById("lock-btn");

  const lightboxEl = document.getElementById("lightbox");
  const lbBackdrop = document.getElementById("lb-backdrop");
  const lbClose = document.getElementById("lb-close");
  const lbStage = document.getElementById("lb-stage");
  const lbBoardName = document.getElementById("lb-board-name");
  const lbSectionName = document.getElementById("lb-section-name");
  const lbCounter = document.getElementById("lb-counter");
  const lbPrev = document.getElementById("lb-prev");
  const lbNext = document.getElementById("lb-next");
  const lbTitle = document.getElementById("lb-title");
  const lbBody = document.getElementById("lb-body");
  const lbLinks = document.getElementById("lb-links");
  const lbActions = document.getElementById("lb-actions");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add("hidden");
    }, 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function linkifyHtml(str) {
    const escaped = escapeHtml(str || "");
    return escaped.replace(/(https?:\/\/[^\s<>"']+)/g, (url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;
    });
  }

  function renderMarkdown(md) {
    const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    let html = "";
    let inCodeBlock = false;
    let codeBuffer = [];
    let inList = false;
    let inTable = false;
    let tableRows = [];

    function flushList() {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
    }

    function flushTable() {
      if (!inTable || tableRows.length === 0) {
        inTable = false;
        tableRows = [];
        return;
      }
      html += "<table>";
      tableRows.forEach((row, idx) => {
        if (idx === 1 && row.every((c) => /^:?-+:?$/.test(c.trim()))) {
          return;
        }
        const tag = idx === 0 ? "th" : "td";
        html += "<tr>" + row.map((cell) => `<${tag}>${inlineMd(cell.trim())}</${tag}>`).join("") + "</tr>";
      });
      html += "</table>";
      inTable = false;
      tableRows = [];
    }

    function inlineMd(text) {
      let out = escapeHtml(text);
      out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
      out = out.replace(/(https?:\/\/[^\s<>"']+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
      return out;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (line.trim().startsWith("```")) {
        flushList();
        flushTable();
        if (!inCodeBlock) {
          inCodeBlock = true;
          codeBuffer = [];
        } else {
          html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
          inCodeBlock = false;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      if (line.trim().startsWith("|") && line.trim().endsWith("|")) {
        flushList();
        inTable = true;
        const cells = line.trim().slice(1, -1).split("|");
        tableRows.push(cells);
        continue;
      } else if (inTable) {
        flushTable();
      }

      if (/^\s*$/.test(line)) {
        flushList();
        continue;
      }

      if (/^#\s+/.test(line)) {
        flushList();
        html += `<h1>${inlineMd(line.replace(/^#\s+/, ""))}</h1>`;
      } else if (/^##\s+/.test(line)) {
        flushList();
        html += `<h2>${inlineMd(line.replace(/^##\s+/, ""))}</h2>`;
      } else if (/^###\s+/.test(line)) {
        flushList();
        html += `<h3>${inlineMd(line.replace(/^###\s+/, ""))}</h3>`;
      } else if (/^-\s+/.test(line)) {
        if (!inList) {
          html += "<ul>";
          inList = true;
        }
        const itemText = line.replace(/^-\s+/, "").replace(/^\[ \]\s*/, "☐ ").replace(/^\[x\]\s*/i, "☑ ");
        html += `<li>${inlineMd(itemText)}</li>`;
      } else if (/^(chinese-style-slides\/|[├└│])/.test(line)) {
        flushList();
        codeBuffer = [line];
        while (i + 1 < lines.length && /^(chinese-style-slides\/|[├└│\s])/.test(lines[i + 1]) && lines[i + 1].trim() !== "") {
          i++;
          codeBuffer.push(lines[i]);
        }
        html += `<pre><code>${escapeHtml(codeBuffer.join("\n"))}</code></pre>`;
      } else {
        flushList();
        html += `<p>${inlineMd(line)}</p>`;
      }
    }

    flushList();
    flushTable();
    return html;
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  async function loadEncryptedPayload() {
    if (window.__ENCRYPTED_BOARD_PAYLOAD__) {
      return window.__ENCRYPTED_BOARD_PAYLOAD__;
    }
    const resp = await fetch("data/board.enc.json", { cache: "no-store" });
    if (!resp.ok) {
      throw new Error("無法載入加密資料檔");
    }
    return resp.json();
  }

  async function decryptBoard(passphrase) {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("此瀏覽器不支援 Web Crypto API，請使用現代瀏覽器或 HTTPS 環境。");
    }
    const payload = await loadEncryptedPayload();
    const enc = new TextEncoder();
    const salt = base64ToBytes(payload.salt);
    const iv = base64ToBytes(payload.iv);
    const cipherBytes = base64ToBytes(payload.data);

    const keyMaterial = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(passphrase),
      "PBKDF2",
      false,
      ["deriveKey"]
    );

    const aesKey = await window.crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt,
        iterations: payload.iterations || 120000,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      aesKey,
      cipherBytes
    );

    const jsonText = new TextDecoder().decode(decryptedBuffer);
    return JSON.parse(jsonText);
  }

  async function attemptUnlock(rawKey, isAuto = false) {
    const key = rawKey.trim();
    if (!key) {
      if (!isAuto) gateError.textContent = "請輸入存取金鑰";
      return;
    }

    gateError.textContent = "";
    gateSubmitBtn.disabled = true;
    gateSubmitBtn.querySelector("span").textContent = "正在驗證金鑰...";

    try {
      const data = await decryptBoard(key);
      state.boardData = data;
      try {
        sessionStorage.setItem(SESSION_STORAGE_KEY, key);
      } catch (_) {
        // Ignore storage quota errors
      }
      gateEl.classList.add("hidden");
      appShell.classList.remove("hidden");
      renderApp();
    } catch (_) {
      try {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch (_) {
        // Ignore
      }
      if (!isAuto) {
        gateError.textContent = "存取金鑰驗證失敗，請確認後再試。";
        gateInput.select();
      }
    } finally {
      gateSubmitBtn.disabled = false;
      gateSubmitBtn.querySelector("span").textContent = "驗證並進入看板";
    }
  }

  function lockBoard() {
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch (_) {
      // Ignore
    }
    state.boardData = null;
    closeLightbox();
    appShell.classList.add("hidden");
    gateInput.value = "";
    gateError.textContent = "";
    gateEl.classList.remove("hidden");
    gateInput.focus();
  }

  function copyText(text, label = "已複製到剪貼簿") {
    if (!navigator.clipboard) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(label);
      return;
    }
    navigator.clipboard.writeText(text).then(
      () => showToast(label),
      () => showToast("複製失敗，請手動選取")
    );
  }

  function renderHeader() {
    const { board, sections } = state.boardData;
    authorName.textContent = board.author.name;
    authorLink.href = board.author.profile_url;
    boardUpdated.textContent = board.display_time || "2026年12月14日";
    boardStats.textContent = `${sections.length} 個欄位 · ${board.total_posts} 則貼文`;
    boardTitle.textContent = board.title;
    boardDesc.textContent = board.description !== board.title ? board.description : "";
    if (!boardDesc.textContent) {
      boardDesc.classList.add("hidden");
    } else {
      boardDesc.classList.remove("hidden");
    }
  }

  function renderSectionNav() {
    const { sections } = state.boardData;
    const total = sections.reduce((acc, s) => acc + s.posts.length, 0);

    const buttons = [
      { id: "all", title: "全部欄位", count: total },
      ...sections.map((s) => ({ id: s.hashid, title: s.title, count: s.posts.length })),
    ];

    sectionNav.innerHTML = buttons
      .map(
        (b) => `
        <button type="button" class="section-pill ${state.activeSectionId === b.id ? "active" : ""}" data-section-id="${escapeHtml(b.id)}">
          <span>${escapeHtml(b.title)}</span>
          <span class="pill-count">${b.count}</span>
        </button>`
      )
      .join("");

    sectionNav.querySelectorAll(".section-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.dataset.sectionId;
        state.activeSectionId = targetId;
        renderSectionNav();

        if (targetId === "all") {
          renderBoard();
          boardMain.scrollTo({ left: 0, behavior: "smooth" });
          return;
        }

        if (state.viewMode === "shelves") {
          const colEl = document.getElementById(`section-${targetId}`);
          if (colEl) {
            colEl.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
          }
        } else {
          renderBoard();
        }
      });
    });
  }

  function matchesSearch(post, sectionTitle, q) {
    if (!q) return true;
    const haystack = [
      sectionTitle,
      post.subject,
      post.body,
      post.file_label,
      post.local_file,
      post.link_domain,
      post.external_url,
      ...(post.links || []),
    ]
      .filter(Boolean)
      .join("\n")
      .toLowerCase();
    return haystack.includes(q);
  }

  function getPostCardMediaHtml(post) {
    if (post.type === "image" && post.local_image) {
      return `
        <div class="card-media" data-open-lightbox="${post.order}">
          <img src="${escapeHtml(post.local_image)}" alt="${escapeHtml(post.subject || `貼文 ${post.order}`)}" />
        </div>`;
    }

    if (post.type === "pdf" || post.type === "pptx" || post.type === "md") {
      const badgeClass =
        post.type === "pdf" ? "badge-pdf" : post.type === "pptx" ? "badge-pptx" : "badge-md";
      const badgeLabel = post.type.toUpperCase();
      return `
        <div class="card-media" data-open-lightbox="${post.order}">
          <img src="${escapeHtml(post.local_thumb || "")}" alt="${escapeHtml(post.subject || badgeLabel)}" />
          <span class="media-type-badge ${badgeClass}">${badgeLabel}</span>
        </div>`;
    }

    if (post.type === "archive") {
      return `
        <a class="card-file-box" href="${escapeHtml(post.local_file)}" download>
          <div class="file-icon-pill">${escapeHtml(post.archive_ext || "FILE")}</div>
          <div class="file-meta">
            <div class="file-name">${escapeHtml(post.file_display_name || post.subject || "下載檔案")}</div>
            <div class="file-sub">${escapeHtml(post.file_label || "檔案下載")}</div>
          </div>
        </a>`;
    }

    if (post.type === "link") {
      const thumbHtml = post.local_thumb
        ? `<img src="${escapeHtml(post.local_thumb)}" alt="${escapeHtml(post.subject || post.link_domain)}" />`
        : "";
      return `
        <a class="card-link-preview" href="${escapeHtml(post.external_url)}" target="_blank" rel="noopener noreferrer">
          ${thumbHtml}
          <div class="link-domain-bar">
            <span>${escapeHtml(post.link_domain || "外部連結")}</span>
            <span>開啟 ↗</span>
          </div>
        </a>`;
    }

    return "";
  }

  function renderBoard() {
    const { sections } = state.boardData;
    const q = state.searchQuery.trim().toLowerCase();

    boardMain.className = `board-main view-${state.viewMode}`;

    const visibleSections =
      state.viewMode === "grid" && state.activeSectionId !== "all"
        ? sections.filter((s) => s.hashid === state.activeSectionId)
        : sections;

    const flatVisiblePosts = [];
    let html = "";

    visibleSections.forEach((sec) => {
      const filteredPosts = sec.posts.filter((p) => matchesSearch(p, sec.title, q));
      if (q && filteredPosts.length === 0) return;

      filteredPosts.forEach((p) => {
        flatVisiblePosts.push({ ...p, sectionTitle: sec.title });
      });

      const cardsHtml = filteredPosts
        .map((post) => {
          const mediaHtml = getPostCardMediaHtml(post);
          const hasSubject = Boolean(post.subject && post.subject.trim());
          const hasBody = Boolean(post.body && post.body.trim());
          const isLongBody = hasBody && (post.body.length > 180 || post.body.split("\n").length > 5);
          const copyContent = [post.subject, post.body].filter(Boolean).join("\n\n");

          return `
            <article class="post-card" data-order="${post.order}">
              ${mediaHtml}
              ${
                hasSubject || hasBody
                  ? `<div class="card-content">
                      <div class="card-header-row">
                        ${
                          hasSubject
                            ? `<h3 class="card-subject" data-open-lightbox="${post.order}">${escapeHtml(post.subject)}</h3>`
                            : `<span></span>`
                        }
                        <span class="card-index">#${post.order}</span>
                      </div>
                      ${
                        hasBody
                          ? `<div class="card-body ${isLongBody ? "clamped" : ""}">${linkifyHtml(post.body)}</div>`
                          : ""
                      }
                    </div>`
                  : `<div class="card-content" style="padding-bottom:6px">
                      <div class="card-header-row">
                        <span></span>
                        <span class="card-index">#${post.order}</span>
                      </div>
                    </div>`
              }
              <div class="card-footer">
                <div class="card-actions-left">
                  <button type="button" class="btn-mini" data-open-lightbox="${post.order}">展開檢視</button>
                  ${
                    copyContent
                      ? `<button type="button" class="btn-mini" data-copy-order="${post.order}">複製文字</button>`
                      : ""
                  }
                </div>
                <div class="card-actions-right">
                  ${
                    post.local_file
                      ? `<a class="btn-mini btn-primary-mini" href="${escapeHtml(post.local_file)}" download>下載</a>`
                      : ""
                  }
                  ${
                    post.external_url
                      ? `<a class="btn-mini btn-primary-mini" href="${escapeHtml(post.external_url)}" target="_blank" rel="noopener noreferrer">前往 ↗</a>`
                      : ""
                  }
                </div>
              </div>
            </article>`;
        })
        .join("");

      html += `
        <section class="shelf-column" id="section-${escapeHtml(sec.hashid)}">
          <div class="column-header">
            <h2 class="column-title">${escapeHtml(sec.title)}</h2>
            <span class="column-badge">${filteredPosts.length}</span>
          </div>
          <div class="column-cards">${cardsHtml}</div>
        </section>`;
    });

    state.visiblePosts = flatVisiblePosts;

    if (q) {
      searchCount.textContent = `符合 ${flatVisiblePosts.length} 則`;
      searchCount.classList.remove("hidden");
    } else {
      searchCount.classList.add("hidden");
    }

    if (!html) {
      boardMain.innerHTML = `
        <div class="empty-state">
          <h3>找不到符合條件的貼文</h3>
          <p>請嘗試其他關鍵字，或清除搜尋條件以檢視全部 31 則貼文。</p>
        </div>`;
      return;
    }

    boardMain.innerHTML = html;

    boardMain.querySelectorAll("[data-open-lightbox]").forEach((el) => {
      el.addEventListener("click", () => {
        const order = Number(el.dataset.openLightbox);
        openLightboxByOrder(order);
      });
    });

    boardMain.querySelectorAll("[data-copy-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = Number(btn.dataset.copyOrder);
        const post = state.visiblePosts.find((p) => p.order === order);
        if (post) {
          const text = [post.subject, post.body].filter(Boolean).join("\n\n");
          copyText(text, "已複製貼文內容");
        }
      });
    });
  }

  function openLightboxByOrder(order) {
    const idx = state.visiblePosts.findIndex((p) => p.order === order);
    if (idx === -1) return;
    state.lightboxIndex = idx;
    renderLightbox();
    lightboxEl.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightboxEl.classList.add("hidden");
    lbStage.innerHTML = "";
    document.body.style.overflow = "";
    state.lightboxIndex = -1;
  }

  function stepLightbox(delta) {
    if (state.visiblePosts.length === 0) return;
    const len = state.visiblePosts.length;
    state.lightboxIndex = (state.lightboxIndex + delta + len) % len;
    renderLightbox();
  }

  function renderLightbox() {
    const post = state.visiblePosts[state.lightboxIndex];
    if (!post) return;

    lbBoardName.textContent = state.boardData.board.title;
    lbSectionName.textContent = post.sectionTitle;
    lbCounter.textContent = `${state.lightboxIndex + 1} / ${state.visiblePosts.length}`;

    lbTitle.textContent = post.subject || `貼文 #${post.order}`;
    lbBody.innerHTML = post.body ? linkifyHtml(post.body) : `<span style="opacity:.6">（無額外說明文字）</span>`;

    // Stage content
    if (post.type === "image" && post.local_image) {
      lbStage.innerHTML = `<img src="${escapeHtml(post.local_image)}" alt="${escapeHtml(post.subject || `貼文 #${post.order}`)}" />`;
    } else if (post.type === "pdf" && post.local_file) {
      lbStage.innerHTML = `<iframe class="lb-pdf-frame" src="${escapeHtml(post.local_file)}" title="${escapeHtml(post.subject || "PDF 講義")}"></iframe>`;
    } else if (post.type === "md" && post.markdown_content) {
      lbStage.innerHTML = `<article class="lb-doc-panel">${renderMarkdown(post.markdown_content)}</article>`;
    } else if (post.type === "pptx") {
      lbStage.innerHTML = `
        <div class="lb-archive-stage">
          <div class="lb-archive-badge">PPTX 簡報成果</div>
          ${
            post.local_thumb
              ? `<img src="${escapeHtml(post.local_thumb)}" alt="${escapeHtml(post.subject || "簡報預覽")}" style="max-height:48vh;margin-bottom:16px;" />`
              : ""
          }
          <p style="margin:0 0 16px;color:#d1d5db;">${escapeHtml(post.body || post.subject || "PowerPoint 簡報檔")}</p>
          <a class="lb-btn lb-btn-primary" href="${escapeHtml(post.local_file)}" download>下載 PPTX 檔案</a>
        </div>`;
    } else if (post.type === "archive") {
      lbStage.innerHTML = `
        <div class="lb-archive-stage">
          <div class="lb-archive-badge">${escapeHtml(post.archive_ext || "ARCHIVE")} 技能安裝包</div>
          <h3 style="margin:0 0 10px;color:#fff;">${escapeHtml(post.subject || post.file_display_name)}</h3>
          <p style="margin:0 0 18px;color:#d1d5db;">${escapeHtml(post.body || "")}（${escapeHtml(post.file_label || "")}）</p>
          <a class="lb-btn lb-btn-primary" href="${escapeHtml(post.local_file)}" download>立即下載檔案</a>
        </div>`;
    } else if (post.type === "link") {
      lbStage.innerHTML = `
        <div class="lb-archive-stage">
          <div class="lb-archive-badge">${escapeHtml(post.link_domain || "外部資源")}</div>
          ${
            post.local_thumb
              ? `<img src="${escapeHtml(post.local_thumb)}" alt="${escapeHtml(post.subject || "")}" style="max-height:46vh;margin-bottom:16px;" />`
              : ""
          }
          <h3 style="margin:0 0 12px;color:#fff;">${escapeHtml(post.subject || post.link_domain)}</h3>
          <a class="lb-btn lb-btn-primary" href="${escapeHtml(post.external_url)}" target="_blank" rel="noopener noreferrer">開啟外部網頁 ↗</a>
        </div>`;
    } else {
      const textToShow = [post.subject, post.body].filter(Boolean).join("\n\n");
      lbStage.innerHTML = `<div class="lb-text-stage">${linkifyHtml(textToShow)}</div>`;
    }

    // Links list
    const linksHtml = [];
    if (post.external_url) {
      linksHtml.push(
        `<a class="lb-link-chip" href="${escapeHtml(post.external_url)}" target="_blank" rel="noopener noreferrer">🔗 ${escapeHtml(post.external_url)}</a>`
      );
    }
    (post.links || []).forEach((u) => {
      if (u !== post.external_url) {
        linksHtml.push(
          `<a class="lb-link-chip" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">🔗 ${escapeHtml(u)}</a>`
        );
      }
    });
    if (post.padlet_wish_url) {
      linksHtml.push(
        `<a class="lb-link-chip" href="${escapeHtml(post.padlet_wish_url)}" target="_blank" rel="noopener noreferrer">📌 原 Padlet 貼文連結</a>`
      );
    }
    lbLinks.innerHTML = linksHtml.join("");

    // Bottom action buttons
    const actionsHtml = [];
    if (post.local_file) {
      actionsHtml.push(
        `<a class="lb-btn lb-btn-primary" href="${escapeHtml(post.local_file)}" download>下載附件</a>`
      );
      if (post.type === "pdf") {
        actionsHtml.push(
          `<a class="lb-btn" href="${escapeHtml(post.local_file)}" target="_blank" rel="noopener noreferrer">新分頁開啟 PDF ↗</a>`
        );
      }
      if (post.type === "pptx" && /^https?:/i.test(window.location.protocol)) {
        const absUrl = new URL(post.local_file, window.location.href).href;
        const officeUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absUrl)}`;
        actionsHtml.push(
          `<a class="lb-btn" href="${escapeHtml(officeUrl)}" target="_blank" rel="noopener noreferrer">線上預覽簡報 ↗</a>`
        );
      }
    } else if (post.local_image) {
      actionsHtml.push(
        `<a class="lb-btn lb-btn-primary" href="${escapeHtml(post.local_image)}" download>下載原圖</a>`
      );
    }

    if (post.markdown_content) {
      actionsHtml.push(`<button type="button" class="lb-btn" id="lb-copy-md">複製 Markdown 全文</button>`);
    } else if (post.subject || post.body) {
      actionsHtml.push(`<button type="button" class="lb-btn" id="lb-copy-text">複製貼文內容</button>`);
    }

    lbActions.innerHTML = actionsHtml.join("");

    const copyMdBtn = document.getElementById("lb-copy-md");
    if (copyMdBtn) {
      copyMdBtn.addEventListener("click", () => copyText(post.markdown_content, "已複製完整 Markdown 指南"));
    }
    const copyTextBtn = document.getElementById("lb-copy-text");
    if (copyTextBtn) {
      copyTextBtn.addEventListener("click", () => {
        const text = [post.subject, post.body].filter(Boolean).join("\n\n");
        copyText(text, "已複製貼文內容");
      });
    }
  }

  function renderApp() {
    renderHeader();
    renderSectionNav();
    renderBoard();
  }

  // Event listeners
  toggleVisibilityBtn.addEventListener("click", () => {
    gateInput.type = gateInput.type === "password" ? "text" : "password";
  });

  gateForm.addEventListener("submit", (e) => {
    e.preventDefault();
    attemptUnlock(gateInput.value, false);
  });

  lockBtn.addEventListener("click", lockBoard);

  searchInput.addEventListener("input", () => {
    state.searchQuery = searchInput.value;
    renderBoard();
  });

  document.querySelectorAll(".view-toggle .toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".view-toggle .toggle-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.viewMode = btn.dataset.view;
      renderBoard();
    });
  });

  lbBackdrop.addEventListener("click", closeLightbox);
  lbClose.addEventListener("click", closeLightbox);
  lbPrev.addEventListener("click", () => stepLightbox(-1));
  lbNext.addEventListener("click", () => stepLightbox(1));

  document.addEventListener("keydown", (e) => {
    if (lightboxEl.classList.contains("hidden")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });

  // Auto-unlock within same browser tab session
  try {
    const saved = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (saved) {
      attemptUnlock(saved, true);
    }
  } catch (_) {
    // Ignore
  }
})();
