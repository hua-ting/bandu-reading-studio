/* ============================================================================
 * 伴读 · 零 CDN 自研视图与组件层 v4.1
 * 新增 AI 闭环能力：
 *  - OpenAI 兼容多供应商预设 + Base URL + 对话/推理双模型配置
 *  - 本地 BM25 混合描点召回（带透明检索状态条）
 *  - 3 路受控并发整书通读 + 指数退避重试 + 失败块定向补读
 *  - 引导页内联「AI 点评这一步」流式卡片 + 质检持久化与一键跳转修改 + 读书报告常驻卡片
 * ========================================================================== */
(function (global) {
  "use strict";

  const C = global.BanduCore;
  const esc = C.esc;

  /* ================= 内置精简 SVG 图标 ================= */
  const ICONS = {
    library: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><path d="M8 16h.01"/><path d="M16 16h.01"/>',
    lightbulb: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
    columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    back: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    refresh: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8.5" cy="15.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    maximize: '<polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
  };

  function ico(name, cls = "") {
    return `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  /* ================= 4 套书房主题 ================= */
  const THEMES = [
    { value: "paper", label: "宣纸", swatch: "#F4EFE6" },
    { value: "white", label: "素白", swatch: "#FFFFFF" },
    { value: "warm", label: "暖灯", swatch: "#EDE2CE" },
    { value: "night", label: "夜读", swatch: "#1C1F24" }
  ];

  const COVER_PALETTES = {
    paper: [["#2F5D50", "#1F3F36"], ["#7E4730", "#59301F"], ["#374E6B", "#233347"], ["#5C5343", "#3D372B"], ["#6B3A42", "#47252B"], ["#3B5F58", "#243D38"]],
    white: [["#26537C", "#183754"], ["#3D6B59", "#284A3D"], ["#6A4E77", "#483352"], ["#8A5236", "#5E3622"], ["#3C4D5E", "#26323D"], ["#49637A", "#2E4050"]],
    warm: [["#8C4A27", "#5E3018"], ["#46634B", "#2D4231"], ["#73493B", "#4D2F26"], ["#5A5238", "#3B3523"], ["#3E5860", "#273A40"], ["#7A5932", "#523A1F"]],
    night: [["#3B4F47", "#23302B"], ["#594334", "#38291F"], ["#34465C", "#1F2B3B"], ["#4D3E52", "#312636"], ["#594A2E", "#382E1B"], ["#3A4F54", "#223033"]]
  };

  function normalizeTheme(t) {
    if (THEMES.some(x => x.value === t)) return t;
    if (t === "dim" || t === "dark") return "night";
    if (t === "retro" || t === "autumn") return "warm";
    if (t === "light" || t === "nord") return "white";
    return "paper";
  }

  /* ================= 应用状态 ================= */
  let route = { view: "home", bookId: null, stepIdx: 0 };
  let shelfFilter = "all";
  let shelfQuery = "";
  let toastTimer = null;
  let draftTimer = null;
  let readCtrl = null;
  let dragBookId = null;
  let inlineCoachCtrl = null;
  let inlineCoachLastText = "";
  const READER_FONTS = [
    { value: "kai", label: "楷体 · 书卷", css: "var(--font-kai)" },
    { value: "serif", label: "思源宋体", css: "var(--font-serif)" },
    { value: "sans", label: "思源黑体", css: "var(--font-sans)" },
    { value: "hand", label: "手写行楷", css: "var(--font-hand)" },
    { value: "fangsong", label: "古典仿宋", css: "var(--font-fangsong)" }
  ];
  const READER_BG_PRESETS = [
    { id: "auto", label: "跟随主题", bg: "", txt: "" },
    { id: "paper", label: "柔宣纸", bg: "#FBF7EE", txt: "#262420" },
    { id: "green", label: "豆沙绿", bg: "#E3EDDF", txt: "#223026" },
    { id: "parchment", label: "羊皮纸", bg: "#F0E4CE", txt: "#2E2318" },
    { id: "mist", label: "柔雾灰", bg: "#E9ECEF", txt: "#212529" },
    { id: "ink", label: "深夜墨", bg: "#1A1D22", txt: "#DDD8CC" },
    { id: "custom", label: "自定义", bg: "", txt: "" }
  ];
  const GREETING_POOLS = {
    dawn: ["夜深了，静心伴读", "万籁俱寂，独守一灯", "睡前十页，安放思绪", "夜色温柔，书页有声", "留一盏暖灯，读完这一章"],
    morning: ["早安，书房清静", "晨光正好，翻几页书", "一盏早茶，半卷闲书", "醒来的第一页，留给思考", "清早的风，适合慢慢读"],
    noon: ["午安，偷得半刻书香", "饭后小歇，读两页吧", "日光正暖，书页微温", "正午静悄悄，适合翻书", "片刻清欢，与书作伴"],
    afternoon: ["午后好，适合精读", "阳光斜照书桌", "慢下来，和作者对话", "茶微凉，书正浓", "一下午的安静，归你所有"],
    evening: ["傍晚好，卸下喧嚣", "灯火初上，翻开一卷", "收拢白日纷扰，回到书里", "晚风拂页，心慢慢沉下来", "今夜，想和哪本书相遇"]
  };
  const READING_QUOTES = [
    "读书不是为了记住所有字句，而是把作者的骨架变成自己的思维工具。",
    "在说出「我同意」或「我反对」之前，先确认自己真的读懂了。",
    "一本好书像一栋好房子，先看目录就是先看它的建筑图纸。",
    "主动阅读的本质，是不断向书本提出好问题。",
    "第一遍读难书时不要停顿，先拿到 50% 的整体地图。",
    "合上书还能用三句话说清作者的论证，这本书才算真正读完。",
    "好笔记不是抄录原文，而是记下你与作者交锋的那一刻。",
    "检视阅读帮你省下十小时，把时间留给真正值得精读的书。",
    "慢下来思考一页，胜过走马观花翻完一章。",
    "每一条随手记下的灵感，都是未来重逢时的火种。",
    "阅读是一场跨越时空的私密对谈，你随时可以举手发问。",
    "别急着画满整页下划线，试着在空白处写下你自己的反驳。",
    "真正读完一本书的标志，是它悄悄改变了你看世界的一个角度。",
    "书架上的每一本书，都是你曾经想成为的某种自己。",
    "哪怕今天只读十分钟，也比等待完美的整块时间更接近抵达。",
    "把厚书读薄是看清骨架，把薄书读厚是长出自己的血肉。",
    "遇到读不懂的段落不必慌，那是新观念正在敲门的声音。",
    "安静翻页的时刻，时间会重新回到你自己手里。"
  ];
  function pickFreshIdx(storageKey, len) {
    let prev = -1;
    try { prev = parseInt(localStorage.getItem(storageKey) || "-1", 10); } catch (e) {}
    let next = Math.floor(Math.random() * len);
    if (len > 1 && next === prev) next = (next + 1 + Math.floor(Math.random() * (len - 1))) % len;
    try { localStorage.setItem(storageKey, String(next)); } catch (e) {}
    return next;
  }
  let quoteIdx = pickFreshIdx("bandu_last_quote", READING_QUOTES.length);
  let greetingSeed = pickFreshIdx("bandu_last_greet", 5);
  let pomoTimer = null, pomoLeft = 25 * 60, pomoRunning = false;
  let quoteCardData = { text: "", title: "", author: "", style: "paper" };
  let cmdItems = [], cmdActive = 0;
  let discoverState = { tab: "catalog", cat: "全部", q: "", results: null, loading: false, recPicks: null, recMode: "", recLoading: false };

  function timeGreeting() {
    const h = new Date().getHours();
    const key = h < 6 || h >= 22 ? "dawn" : (h < 11 ? "morning" : (h < 14 ? "noon" : (h < 18 ? "afternoon" : "evening")));
    const pool = GREETING_POOLS[key];
    return pool[greetingSeed % pool.length];
  }
  function nextQuote() {
    quoteIdx = (quoteIdx + 1) % READING_QUOTES.length;
    try { localStorage.setItem("bandu_last_quote", String(quoteIdx)); } catch (e) {}
    const el = $("daily-quote-txt"); if (el) el.textContent = READING_QUOTES[quoteIdx];
  }
  function setReaderFont(val) {
    const DB = C.getDB();
    DB.settings.readerFont = val;
    C.saveDB();
    applyReaderPrefs();
    const f = READER_FONTS.find(x => x.value === val);
    toast(`阅读字体已切换为「${f ? f.label : val}」`);
  }
  function onCoverMove(e) {
    const c = e.currentTarget; const r = c.getBoundingClientRect();
    c.style.setProperty("--mx", Math.round((e.clientX - r.left) / r.width * 100) + "%");
    c.style.setProperty("--my", Math.round((e.clientY - r.top) / r.height * 100) + "%");
  }

  let readerState = { bid: null, text: "", pages: [], toc: [], page: 0, split: false, sideTab: "guide", selectedText: "", searchHit: "", immersive: false, ttsActive: false, ttsRate: 1.0 };
  let chatState = { bid: null, mode: "coach", streaming: false, aborter: null, inline: false };

  const $ = (id) => document.getElementById(id);
  const gv = (id) => { const el = $(id); return el ? String(el.value || "").trim() : ""; };

  /* ================= 自研下拉框与分段胶囊 ================= */
  function renderSelect({ id, options, value, compact = false, alignRight = false, onChange = "" }) {
    const cur = options.find(o => String(o.value) === String(value)) || options[0] || { value: "", label: "请选择" };
    return `<div class="bd-select ${compact ? "compact" : ""} ${alignRight ? "align-right" : ""}" data-select-wrap="${esc(id)}">
      <input type="hidden" id="${esc(id)}" value="${esc(cur.value)}">
      <button type="button" class="bd-select-trigger" aria-haspopup="listbox" aria-expanded="false" onclick="BanduUI.toggleSelect('${esc(id)}',event)">
        <span class="bd-select-label">
          ${cur.swatch ? `<span class="swatch" style="background:${cur.swatch}"></span>` : ""}
          <span class="bd-select-text">${esc(cur.label)}</span>
        </span>
        <span class="bd-select-arrow">${ico("down", "ico-sm")}</span>
      </button>
      <div class="bd-select-menu" role="listbox">
        ${options.map(o => {
          const sel = String(o.value) === String(cur.value);
          return `<button type="button" role="option" aria-selected="${sel}" class="bd-select-opt ${sel ? "selected" : ""}" data-val="${esc(o.value)}" onclick="BanduUI.pickSelect('${esc(id)}','${esc(o.value)}','${esc(o.label)}','${esc(o.swatch || "")}','${esc(onChange)}')">
            <span class="bd-select-opt-main">
              ${o.swatch ? `<span class="swatch" style="background:${o.swatch}"></span>` : ""}
              <span>${esc(o.label)}</span>
            </span>
            ${sel ? ico("check", "ico-sm") : ""}
          </button>`;
        }).join("")}
      </div>
    </div>`;
  }

  function closeAllSelects(exceptId = null) {
    document.querySelectorAll(".bd-select.open").forEach(el => {
      if (exceptId && el.getAttribute("data-select-wrap") === exceptId) return;
      el.classList.remove("open");
      el.querySelector(".bd-select-trigger")?.setAttribute("aria-expanded", "false");
    });
  }

  function toggleSelect(id, e) {
    if (e) e.stopPropagation();
    const wrap = document.querySelector(`.bd-select[data-select-wrap="${id}"]`);
    if (!wrap) return;
    const willOpen = !wrap.classList.contains("open");
    closeAllSelects(id);
    wrap.classList.toggle("open", willOpen);
    wrap.querySelector(".bd-select-trigger")?.setAttribute("aria-expanded", String(willOpen));
  }

  function pickSelect(id, val, label, swatch, onChange) {
    const input = $(id);
    if (input) input.value = val;
    const wrap = document.querySelector(`.bd-select[data-select-wrap="${id}"]`);
    if (wrap) {
      const lbl = wrap.querySelector(".bd-select-label");
      if (lbl) lbl.innerHTML = `${swatch ? `<span class="swatch" style="background:${swatch}"></span>` : ""}<span class="bd-select-text">${esc(label)}</span>`;
      wrap.querySelectorAll(".bd-select-opt").forEach(btn => {
        const isSel = btn.getAttribute("data-val") === val;
        btn.classList.toggle("selected", isSel);
        btn.setAttribute("aria-selected", String(isSel));
        btn.querySelector(".ico")?.remove();
        if (isSel) btn.insertAdjacentHTML("beforeend", ico("check", "ico-sm"));
      });
      wrap.classList.remove("open");
      wrap.querySelector(".bd-select-trigger")?.setAttribute("aria-expanded", "false");
    }
    if (onChange && typeof BanduUI[onChange] === "function") BanduUI[onChange](val);
  }

  function renderSegment({ id, options, value, onChange = "" }) {
    const curVal = String(value ?? options[0]?.value ?? "");
    return `<div class="seg-group" data-seg="${esc(id)}">
      <input type="hidden" id="${esc(id)}" value="${esc(curVal)}">
      ${options.map(o => {
        const active = String(o.value) === curVal;
        return `<button type="button" class="seg-btn ${active ? "active" : ""}" data-val="${esc(o.value)}" onclick="BanduUI.pickSegment('${esc(id)}','${esc(o.value)}','${esc(onChange)}')">
          ${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}
        </button>`;
      }).join("")}
    </div>`;
  }

  function pickSegment(id, val, onChange) {
    const input = $(id);
    if (input) input.value = val;
    const wrap = document.querySelector(`.seg-group[data-seg="${id}"]`);
    if (wrap) wrap.querySelectorAll(".seg-btn").forEach(b => b.classList.toggle("active", b.getAttribute("data-val") === val));
    if (onChange && typeof BanduUI[onChange] === "function") BanduUI[onChange](val);
  }

  /* ================= Toast / 弹层 / 确认框 ================= */
  function toast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2500);
  }
  C.setStorageFullHandler(() => toast("本地存储已满，请导出备份后清理"));

  function openSheet(id, html) {
    const m = $(id);
    if (!m) return;
    m.innerHTML = html;
    m.classList.add("show");
    document.body.classList.add("modal-open");
  }

  function closeSheet(id) {
    const m = $(id);
    if (!m) return;
    m.classList.remove("show");
    setTimeout(() => {
      if (!m.classList.contains("show")) m.innerHTML = "";
      if (!document.querySelector(".mask.show")) document.body.classList.remove("modal-open");
    }, 150);
  }

  function closeTopSheet() {
    const openMasks = Array.from(document.querySelectorAll(".mask.show"));
    if (!openMasks.length) return false;
    const top = openMasks[openMasks.length - 1];
    if (top.id === "maskChat") closeChat();
    else closeSheet(top.id);
    return true;
  }

  function uiConfirm(title, message, confirmLabel = "确定", isDanger = false) {
    return new Promise((resolve) => {
      openSheet("maskConfirm", `<div class="sheet sheet-sm">
        <div class="sheet-head"><h2 style="margin:0">${esc(title)}</h2></div>
        <p class="muted" style="line-height:1.65;margin-bottom:18px">${esc(message)}</p>
        <div class="btn-row" style="justify-content:flex-end;margin-top:0">
          <button type="button" class="btn btn-ghost btn-sm" id="cf-no">取消</button>
          <button type="button" class="btn ${isDanger ? "btn-danger" : "btn-primary"} btn-sm" id="cf-yes">${esc(confirmLabel)}</button>
        </div>
      </div>`);
      const done = (v) => { closeSheet("maskConfirm"); resolve(v); };
      $("cf-no").onclick = () => done(false);
      $("cf-yes").onclick = () => done(true);
    });
  }

  function copyText(text, okMsg = "已复制到剪贴板") {
    const done = () => toast(okMsg);
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    else fallbackCopy(text, done);
  }

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); cb(); } catch (e) { toast("复制失败"); }
    document.body.removeChild(ta);
  }

  /* ================= Hash 路由 ================= */
  function parseHash() {
    const parts = (location.hash || "").replace(/^#/, "").split("/").filter(Boolean);
    if (parts[0] === "settings" || parts[0] === "home" || parts[0] === "discover") return { view: parts[0], bookId: null, stepIdx: 0 };
    if ((parts[0] === "book" || parts[0] === "guide" || parts[0] === "reader") && parts[1]) {
      return { view: parts[0], bookId: parts[1], stepIdx: parseInt(parts[2] || "0", 10) || 0 };
    }
    return { view: "home", bookId: null, stepIdx: 0 };
  }

  function buildHash(r) {
    if (r.view === "home" || r.view === "settings" || r.view === "discover") return "#" + r.view;
    if (r.view === "guide") return `#guide/${r.bookId}/${r.stepIdx || 0}`;
    if (r.view === "book" || r.view === "reader") return `#${r.view}/${r.bookId}`;
    return "#home";
  }

  function go(view, bookId = null, stepIdx = 0) {
    if (inlineCoachCtrl) { inlineCoachCtrl.abort(); inlineCoachCtrl = null; }
    const next = { view, bookId: bookId || null, stepIdx: stepIdx || 0 };
    const nextHash = buildHash(next);
    route = next;
    if (location.hash !== nextHash) history.pushState(null, "", nextHash);
    render();
    window.scrollTo(0, 0);
  }

  /* ================= 主题与书封 ================= */
  function applyTheme(t) {
    const theme = normalizeTheme(t);
    const DB = C.getDB();
    document.documentElement.setAttribute("data-theme", theme);
    DB.settings.theme = theme;
    C.saveDB();
    document.querySelectorAll(".book-cover[data-title]").forEach(el => {
      el.setAttribute("style", coverStyle({ title: el.getAttribute("data-title") || "", cover: el.getAttribute("data-cover") || "" }));
    });
  }

  function applyReaderPrefs() {
    const DB = C.getDB();
    document.documentElement.style.setProperty("--reader-size", (DB.settings.readerSize || 18) + "px");
    document.documentElement.style.setProperty("--reader-lh", String(DB.settings.readerLh || 2.05));
    const fObj = READER_FONTS.find(x => x.value === (DB.settings.readerFont || "kai")) || READER_FONTS[0];
    document.documentElement.style.setProperty("--reader-font", fObj.css);
    const bp = DB.settings.readerBgPreset || "auto";
    if (bp === "custom") {
      document.documentElement.style.setProperty("--rbg", DB.settings.readerBgCustom || "#F7F3E9");
      document.documentElement.style.setProperty("--rtxt", DB.settings.readerTextCustom || "#242824");
    } else {
      const pObj = READER_BG_PRESETS.find(x => x.id === bp);
      if (pObj && pObj.bg) {
        document.documentElement.style.setProperty("--rbg", pObj.bg);
        document.documentElement.style.setProperty("--rtxt", pObj.txt);
      } else {
        document.documentElement.style.removeProperty("--rbg");
        document.documentElement.style.removeProperty("--rtxt");
      }
    }
  }

  function hashTitle(s) { let h = 0; s = s || ""; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  function coverStyle(b) {
    const theme = normalizeTheme(document.documentElement.getAttribute("data-theme"));
    const pals = COVER_PALETTES[theme] || COVER_PALETTES.paper;
    const [c1, c2] = pals[hashTitle(b.title || "") % pals.length];
    let s = `background:linear-gradient(150deg,${c1},${c2});color:#FAF5EC;`;
    if (b.cover) s += `background-image:url(${b.cover});background-size:cover;`;
    return s;
  }

  function coverHTML(b, demo = false) {
    const path = C.buildPath();
    const done = C.countAnswered(b.id, path);
    const pct = path.length ? Math.round(done / path.length * 100) : 0;
    const reading = b.status === "inspecting" || b.status === "analyzing";
    const hasText = !!(b.source && b.source.chars);
    const target = hasText ? "reader" : "book";
    const bmarkColor = reading ? "var(--warn)" : (b.status === "done" ? "var(--ok)" : "");

    const dragAttrs = (!demo && shelfFilter === "all" && !shelfQuery.trim())
      ? `draggable="true" ondragstart="BanduUI.onBookDragStart(event,'${b.id}')" ondragover="BanduUI.onBookDragOver(event)" ondrop="BanduUI.onBookDrop(event,'${b.id}')" ondragend="BanduUI.onBookDragEnd(event)"` : "";
    const clickAttr = demo ? `onclick="BanduUI.loadDemo()"` : `onclick="BanduUI.go('${target}','${b.id}')"`;
    const quickBtns = demo ? "" : `<div class="book-quick" onclick="event.stopPropagation()">
      ${hasText ? `<button type="button" onclick="BanduUI.go('reader','${b.id}')">阅读</button>` : ""}
      <button type="button" onclick="BanduUI.go('book','${b.id}')">详情</button>
      ${b.status !== "done" && b.status !== "archived" ? `<button type="button" onclick="BanduUI.startGuide('${b.id}')">引导</button>` : ""}
    </div>`;

    const sealTxt = b.seal !== undefined ? b.seal : (b.status === "done" ? "已归己有" : (reading ? "精读" : ""));
    const sealSoft = b.status !== "done" && sealTxt === "精读";
    return `<div class="book-slot" data-book-id="${b.id || ""}" ${dragAttrs} ${clickAttr}>
      <div class="book-cover" onmousemove="BanduUI.onCoverMove(event)" data-title="${esc(b.title)}" data-cover="${esc(b.cover || "")}" style="${coverStyle(b)}">
        <span class="book-sheen"></span>
        ${bmarkColor ? `<span class="bmark" style="background:${bmarkColor}"></span>` : ""}
        ${sealTxt && !demo ? `<span class="book-seal ${sealSoft ? "soft" : ""}">${esc(sealTxt)}</span>` : ""}
        <div class="bt">${esc(b.title)}</div>
        <div class="ba">${esc(b.author || "我的书架")}</div>
        ${quickBtns}
      </div>
      <div class="book-meta">
        <div class="t">${esc(b.title)}</div>
        <div class="s">${C.STATUS[b.status] || "待读"}${hasText ? " · 可阅读" : ""}</div>
        ${reading ? `<div class="book-prog"><i style="width:${pct}%"></i></div>` : ""}
      </div>
    </div>`;
  }

  function onBookDragStart(e, id) { dragBookId = id; e.currentTarget.classList.add("dragging-book"); e.dataTransfer.effectAllowed = "move"; }
  function onBookDragOver(e) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }
  function onBookDrop(e, targetId) {
    e.preventDefault();
    if (!dragBookId || dragBookId === targetId) return;
    const DB = C.getDB();
    const fromIdx = DB.books.findIndex(b => b.id === dragBookId), toIdx = DB.books.findIndex(b => b.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const [moved] = DB.books.splice(fromIdx, 1);
    DB.books.splice(toIdx, 0, moved);
    C.saveDB();
    refreshShelfGridOnly();
  }
  function onBookDragEnd(e) { dragBookId = null; e.currentTarget.classList.remove("dragging-book"); }

  /* ================= 顶栏导航 ================= */
  function renderNav() {
    const nav = $("nav");
    if (!nav) return;
    const curTheme = normalizeTheme(document.documentElement.getAttribute("data-theme"));
    const hr = new Date().getHours();
    const nightHint = ((hr >= 22 || hr < 5) && curTheme !== "night")
      ? `<button type="button" class="btn btn-soft btn-xs" title="夜深了，切到夜读护眼模式" onclick="BanduUI.applyTheme('night');BanduUI.renderNav();">${ico("moon", "ico-sm")}<span>夜读</span></button>` : "";
    nav.innerHTML = `
      <button type="button" class="btn btn-ghost btn-sm" title="快捷搜索与指令 (⌘K / Ctrl+K)" onclick="BanduUI.openCmdPalette()">${ico("search", "ico-sm")}<span class="cmd-kbd">⌘K</span></button>
      <button type="button" class="btn btn-ghost btn-sm ${route.view === "home" ? "active" : ""}" onclick="BanduUI.go('home')">${ico("library", "ico-sm")}<span>书架</span></button>
      <button type="button" class="btn btn-ghost btn-sm ${route.view === "discover" ? "active" : ""}" onclick="BanduUI.go('discover')">${ico("globe", "ico-sm")}<span>找书</span></button>
      <button type="button" class="btn btn-ghost btn-sm ${route.view === "settings" ? "active" : ""}" onclick="BanduUI.go('settings')">${ico("settings", "ico-sm")}<span>设置</span></button>
      <button type="button" class="btn btn-ghost btn-sm" title="新手功能引导" onclick="BanduUI.startTour(0)">${ico("help", "ico-sm")}</button>
      ${nightHint}
      ${renderSelect({ id: "nav-theme", options: THEMES, value: curTheme, compact: true, alignRight: true, onChange: "applyTheme" })}
    `;
  }

  /* ================= 首次引导问卷 ================= */
  function renderOnboarding() {
    $("app").innerHTML = `<div class="card" style="max-width:600px;margin:14px auto">
      <h1 style="margin-bottom:6px">欢迎来到伴读</h1>
      <p class="muted" style="margin-bottom:20px">基于《如何阅读一本书》的主动阅读书房。花 20 秒设定你的阅读偏好，或直接载入内置示例书体验完整流程。</p>
      <div class="field"><label>你大概多久读一次书？</label>
        ${renderSegment({ id: "q-freq", value: "weekly", options: [{ value: "daily", label: "几乎每天" }, { value: "weekly", label: "每周几次" }, { value: "monthly", label: "每月几次" }, { value: "rarely", label: "很少" }] })}
      </div>
      <div class="field"><label>阅读时最大的卡点是什么？</label>
        ${renderSelect({ id: "q-pain", value: "remember", options: [{ value: "remember", label: "读完记不住，合上书就忘" }, { value: "understand", label: "读不懂，抓不住核心结构" }, { value: "unfinished", label: "读不完，容易中途弃书" }, { value: "distract", label: "容易走神，难以进入深读" }] })}
      </div>
      <div class="field"><label>希望引导的强度？</label>
        ${renderSegment({ id: "q-level", value: "standard", options: [{ value: "light", label: "轻量", sub: "只问核心问题" }, { value: "standard", label: "标准", sub: "完整方法论" }, { value: "deep", label: "深度", sub: "含原书解释" }] })}
      </div>
      <div class="field"><label>常读什么类型？（可选）</label><input type="text" class="input" id="q-types" placeholder="如：社科、历史、方法论、技术"></div>
      <div class="btn-row fill" style="margin-top:20px">
        <button type="button" class="btn btn-primary" onclick="BanduUI.saveOnboarding()">进入我的书房</button>
        <button type="button" class="btn btn-outline" onclick="BanduUI.loadDemo()">${ico("sparkles")} 载入示例书体验</button>
      </div>
    </div>`;
  }

  function saveOnboarding() {
    const DB = C.getDB();
    DB.profile = Object.assign({ freq: "weekly", types: "", pain: "remember", guideLevel: "standard", activeWindow: "", weakStage: "", answerDepth: "", recentTopics: [], autoUpdate: true, history: [] }, DB.profile || {});
    DB.profile.freq = gv("q-freq"); DB.profile.types = gv("q-types"); DB.profile.pain = gv("q-pain");
    DB.profile.guideLevel = gv("q-level"); DB.settings.guideLevel = DB.profile.guideLevel;
    C.touchActivity(); C.saveDB(); render();
  }

  async function loadDemo() {
    await C.loadDemoWorkspace();
    toast("已载入《主动阅读体验指南》，点书封即可体验阅读器与分屏伴读");
    go("home");
  }

  /* ================= 首页 ================= */
  function getFilteredBooks() {
    const DB = C.getDB(), q = shelfQuery.trim().toLowerCase();
    return DB.books.filter(b => {
      if (shelfFilter === "reading" && !(b.status === "inspecting" || b.status === "analyzing")) return false;
      if (shelfFilter === "todo" && b.status !== "todo") return false;
      if (shelfFilter === "done" && b.status !== "done") return false;
      if (shelfFilter === "hasText" && !(b.source && b.source.chars)) return false;
      if (q && !(b.title.toLowerCase().includes(q) || (b.author || "").toLowerCase().includes(q))) return false;
      return true;
    });
  }

  function renderBookGridHTML() {
    const DB = C.getDB();
    if (!DB.books.length) return `<div class="book-grid">${coverHTML({ title: "主动阅读体验指南", author: "点我一键载入体验", status: "todo" }, true)}</div>`;
    const list = getFilteredBooks();
    if (!list.length) return `<div class="empty">没有符合当前筛选条件的书籍</div>`;
    return `<div class="book-grid">${list.map(b => coverHTML(b)).join("")}</div>`;
  }

  function renderNotesPeekHTML() {
    const DB = C.getDB(), recent = DB.notes.slice(0, 3);
    if (!recent.length) return `<div class="peek-item"><div class="meta">还没有速记</div><div class="txt">读书时冒出的想法，点右下角灯泡随手记下，自动归到当前书。</div></div>`;
    return recent.map(n => {
      const bk = DB.books.find(b => b.id === n.bookId);
      const jumpBtn = (bk && typeof n.page === "number")
        ? `<button type="button" class="note-jump-link" onclick="BanduUI.jumpToNotePage('${bk.id}',${n.page})">直达第 ${n.page + 1} 页 →</button>` : "";
      return `<div class="peek-item"><div class="meta">${esc((bk ? bk.title : "未归档") + (n.chapter ? " · " + n.chapter : "") + " · " + n.createdAt)}${jumpBtn}</div><div class="txt">${esc(n.content)}</div></div>`;
    }).join("");
  }

  function isAiReady() {
    const ai = C.getDB().ai;
    return !!(ai.key || /localhost|127\.0\.0\.1/i.test(ai.baseUrl || ""));
  }

  function renderHome() {
    const DB = C.getDB();
    const finished = DB.books.filter(b => b.status === "done").length;
    const notesCount = DB.notes.length + Object.keys(DB.answers).reduce((n, bid) => n + Object.keys(DB.answers[bid] || {}).length, 0);
    const bid = currentBookId();
    const lastUser = ((DB.ai.chats && DB.ai.chats[bid]) || []).filter(m => m.role === "user").slice(-1)[0];
    const quickQs = ["这本书讲什么", "帮我核对理解", "生成读书报告"];
    const filters = [["all", "全部"], ["reading", "在读"], ["todo", "待读"], ["done", "已读完"], ["hasText", "已导原文"]];
    const ready = isAiReady();

    $("app").innerHTML = `
      <div class="hero-bar">
        <div>
          <div class="hero-title">${timeGreeting()}</div>
          <div class="quote-line" title="点击换一句阅读箴言" onclick="BanduUI.nextQuote()">${ico("sparkles", "ico-sm")}<span id="daily-quote-txt">${esc(READING_QUOTES[quoteIdx])}</span></div>
        </div>
        <div class="btn-row" style="margin-top:0">
          ${!DB.books.length ? `<button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.loadDemo()">${ico("sparkles", "ico-sm")} 载入示例书</button>` : ""}
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.openAddModal('manual')">${ico("plus", "ico-sm")} 添加书</button>
        </div>
      </div>

      ${renderResumeBannerHTML()}
      <div class="stats-strip">
        <div class="stat-tile"><div><div class="num" id="stat-streak">${C.streak()}</div><div class="lbl">连续阅读天数</div></div><div class="stat-ico">${ico("flame")}</div></div>
        <div class="stat-tile"><div><div class="num" id="stat-done">${finished}</div><div class="lbl">已完成深读</div></div><div class="stat-ico">${ico("award")}</div></div>
        <div class="stat-tile"><div><div class="num" id="stat-notes">${notesCount}</div><div class="lbl">思考笔记与回答</div></div><div class="stat-ico">${ico("lightbulb")}</div></div>
      </div>

      ${renderHeatmapHTML()}
      <section class="card">
        <div class="card-head">
          <div class="card-title">${ico("library")} 书架 · ${DB.books.length} 本</div>
          ${DB.books.length ? `<div class="search-box">${ico("search", "ico-sm")}<input type="text" id="shelf-q" value="${esc(shelfQuery)}" placeholder="搜索书名或作者…" oninput="BanduUI.setShelfQuery(this.value)"></div>` : ""}
        </div>
        ${DB.books.length ? `<div class="shelf-toolbar"><div class="filter-pills">${filters.map(([k, l]) => `<button type="button" class="pill ${shelfFilter === k ? "active" : ""}" onclick="BanduUI.setShelfFilter('${k}')">${l}</button>`).join("")}</div>${DB.books.filter(b => b.status !== "done" && b.status !== "archived").length >= 2 ? `<button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.pickLuckyBook()">${ico("dice", "ico-sm")} 随缘抽一本</button>` : ""}</div>` : ""}
        <div id="shelf-grid-wrap">${renderBookGridHTML()}</div>
      </section>

      <div class="home-split">
        <section class="card" style="margin-bottom:0;display:flex;flex-direction:column">
          <div class="card-head">
            <div class="card-title">${ico("bot")} AI 阅读教练</div>
            <span class="hint">${esc(DB.ai.model || "未配置")}</span>
          </div>
          <p class="muted">${ready ? "支持本地秒级描点召回、引导页即时点评与多模型兼容。" : "在设置中配置 DeepSeek 或任意 OpenAI 兼容接口即可开启。"}</p>
          <div class="chip-row">${quickQs.map(q => `<button type="button" class="chip" onclick="BanduUI.aiQuick('${q}')">${esc(q)}</button>`).join("")}</div>
          <div class="peek-list"><div class="peek-item"><div class="meta">最近一次对话</div><div class="txt">${esc(lastUser ? lastUser.content : "还没有对话，点上方快捷问题开始")}</div></div></div>
          <div class="btn-row" style="margin-top:auto">
            <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.go('settings')">${ico("settings", "ico-sm")} 模型设置</button>
            ${ready ? `<button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.openCurrentChat()">${ico("chat", "ico-sm")} 聊一聊</button>` : ""}
          </div>
        </section>

        <section class="card" style="margin-bottom:0;display:flex;flex-direction:column">
          <div class="card-head">
            <div class="card-title">${ico("lightbulb")} 灵感速记</div>
            <span class="hint" id="home-notes-total">共 ${DB.notes.length} 条</span>
          </div>
          <div class="peek-list" id="home-notes-peek">${renderNotesPeekHTML()}</div>
          <div class="btn-row" style="margin-top:auto">
            <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.openQuickNote()">${ico("plus", "ico-sm")} 记一笔</button>
          </div>
        </section>
      </div>`;
  }

  function setShelfFilter(k) {
    shelfFilter = k;
    const keys = ["all", "reading", "todo", "done", "hasText"];
    document.querySelectorAll(".filter-pills .pill").forEach((el, i) => el.classList.toggle("active", keys[i] === k));
    refreshShelfGridOnly();
  }
  function setShelfQuery(v) { shelfQuery = v; refreshShelfGridOnly(); }
  function refreshShelfGridOnly() { const wrap = $("shelf-grid-wrap"); if (wrap) wrap.innerHTML = renderBookGridHTML(); }
  function refreshHomeNotesWidget() {
    const DB = C.getDB();
    if ($("home-notes-peek")) $("home-notes-peek").innerHTML = renderNotesPeekHTML();
    if ($("home-notes-total")) $("home-notes-total").textContent = `共 ${DB.notes.length} 条`;
    if ($("stat-notes")) {
      const n = DB.notes.length + Object.keys(DB.answers).reduce((acc, bid) => acc + Object.keys(DB.answers[bid] || {}).length, 0);
      $("stat-notes").textContent = String(n);
    }
  }

  /* ================= 添加书籍 / 导入文本 ================= */
  function openAddModal(tab = "manual") {
    const html = `<div class="sheet">
      <div class="sheet-head"><h2>添加一本书</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskAdd')">${ico("x")}</button></div>
      <div class="tab-bar">
        <button type="button" class="tab-btn ${tab === "manual" ? "active" : ""}" onclick="BanduUI.openAddModal('manual')">手动录入</button>
        <button type="button" class="tab-btn ${tab === "import" ? "active" : ""}" onclick="BanduUI.openAddModal('import')">导入 txt / md 原文</button>
      </div>
      ${tab === "manual" ? `
        <div class="field"><label>书名</label><input type="text" class="input" id="nb-title" placeholder="输入书名，下方实时预览书封" oninput="BanduUI.previewCover()"></div>
        <div class="field"><label>作者（可选）</label><input type="text" class="input" id="nb-author" placeholder="作者" oninput="BanduUI.previewCover()"></div>
        <div id="cover-preview" style="display:flex;justify-content:center;margin:16px 0"><span class="hint">输入书名即可预览书封</span></div>
        <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.addBook()">${ico("plus")} 放上书架</button>
      ` : `
        <p class="muted" style="margin-bottom:14px">导入只做本地分块，<b>不调用 AI、不花 token</b>；原文保存在本机 IndexedDB，不进入 JSON 备份。</p>
        <div class="field"><label>书名（留空取文件名）</label><input type="text" class="input" id="ib-title" placeholder="可选"></div>
        <div class="field"><label>粘贴文本</label><textarea class="textarea" id="ib-text" placeholder="把书的纯文本粘贴到这里…" style="min-height:130px"></textarea></div>
        <div class="field"><label>或选择本地文件</label><input type="file" id="ib-file" accept=".txt,.md,.markdown" onchange="BanduUI.readBookFile(this)" style="font-size:13px"></div>
        <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.importBookText()">${ico("upload")} 导入并打开阅读器</button>
      `}
    </div>`;
    openSheet("maskAdd", html);
  }

  function previewCover() {
    const title = gv("nb-title"), author = gv("nb-author"), el = $("cover-preview");
    if (!el) return;
    if (!title) { el.innerHTML = `<span class="hint">输入书名即可预览书封</span>`; return; }
    el.innerHTML = `<div style="width:124px">${coverHTML({ title, author: author || "我的书架", status: "todo" }, true)}</div>`;
  }

  function addBook() {
    const DB = C.getDB(), title = gv("nb-title");
    if (!title) return toast("先写书名");
    DB.books.unshift({ id: C.uid(), title, author: gv("nb-author"), status: "todo", createdAt: C.today(), stepIdx: 0 });
    C.touchActivity(); C.saveDB(); closeSheet("maskAdd"); toast(`《${title}》已上架`); render();
  }

  function readBookFile(input) {
    const f = input.files && input.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      if ($("ib-text")) $("ib-text").value = r.result;
      if (!gv("ib-title") && $("ib-title")) $("ib-title").value = f.name.replace(/\.(txt|md|markdown)$/i, "");
      toast("文件已读入，点击「导入并打开阅读器」完成");
    };
    r.readAsText(f, "UTF-8");
  }

  async function importBookText() {
    const DB = C.getDB(), text = gv("ib-text");
    if (!text) return toast("先粘贴文本或选择文件");
    if (text.length < 200) return toast("文本太短（少于 200 字）");
    const title = gv("ib-title") || "未命名书籍", id = C.uid(), chunks = C.chunkText(text);
    try { await C.putText(id, text); } catch (e) { return toast("浏览器存储不可用：" + e.message); }
    DB.books.unshift({
      id, title, author: "", status: "todo", createdAt: C.today(), stepIdx: 0,
      source: { kind: "text", name: title, size: text.length, chars: text.length, importedAt: C.today(), readDone: false, chunkCount: chunks.length, chunks }
    });
    C.touchActivity(); C.saveDB(); closeSheet("maskAdd"); toast(`已导入 ${text.length} 字（分为 ${chunks.length} 块，未调用 AI）`);
    go("reader", id);
  }

  /* ================= 书籍详情页（含常驻报告卡片 + 质检徽章 + 失败块补读） ================= */
  function statusBadgeCls(st) {
    if (st === "done") return "badge-ok";
    if (st === "inspecting") return "badge-warn";
    if (st === "analyzing") return "badge-primary";
    return "";
  }

  function renderBook() {
    const DB = C.getDB();
    const b = DB.books.find(x => x.id === route.bookId);
    if (!b) return go("home");
    const path = C.buildPath(), a = DB.answers[b.id] || {};
    const canGuide = ["todo", "inspecting", "analyzing", "shelved"].includes(b.status);
    const hasText = !!(b.source && b.source.chars);
    const notes = DB.notes.filter(n => n.bookId === b.id);
    const stepNotes = path.filter(s => s.type !== "decision" && a[s.id]).map(s => ({ rule: s.rule, txt: a[s.id] }));
    const mem = DB.bookMemory[b.id];
    const savedReview = DB.ai.reviews && DB.ai.reviews[b.id];
    const savedReport = DB.ai.reports && DB.ai.reports[b.id];

    $("app").innerHTML = `
      <div class="card">
        <div class="card-head" style="align-items:flex-start">
          <div>
            <h1>${esc(b.title)}</h1>
            <div class="muted" style="margin-top:4px">${esc(b.author || "未填作者")} · 加入于 ${b.createdAt}</div>
          </div>
          <span class="badge ${statusBadgeCls(b.status)}">${C.STATUS[b.status]}</span>
        </div>

        <div class="btn-row fill">
          ${canGuide ? `<button type="button" class="btn btn-primary" onclick="BanduUI.startGuide('${b.id}')">${ico("compass")} ${b.stepIdx > 0 ? "继续引导阅读" : "开始引导阅读"}</button>` : ""}
          ${hasText ? `<button type="button" class="btn btn-outline" onclick="BanduUI.go('reader','${b.id}')">${ico("book")} 打开原文阅读器</button>` : ""}
        </div>

        ${b.status === "archived" ? `<p class="muted" style="margin-top:12px">这本书已完成检视阅读并归档。</p>` : ""}
        ${b.status === "done" ? `<p class="text-ok" style="margin-top:12px;font-size:14px;font-weight:500">这本书已经完整读完了，四问复盘也已完成。</p>` : ""}

        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.openChat('${b.id}','chat')">${ico("bot", "ico-sm")} 和 AI 聊这本书</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.openReview('${b.id}')">${ico("search", "ico-sm")} AI 质检${savedReview ? `（${savedReview.score}分）` : ""}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.genReport('${b.id}')">${ico("sparkles", "ico-sm")} ${savedReport ? "重新生成报告" : "生成报告草稿"}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.openExcerpt('${b.id}')">${ico("file", "ico-sm")} 贴书摘</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:12px">
          <span class="hint">书封印章：</span>
          ${["", "精读", "珍藏", "待啃", "重读", "已归己有"].map(s => `<button type="button" class="pill ${(b.seal === s || (b.seal === undefined && s === (b.status === "done" ? "已归己有" : ""))) ? "active" : ""}" style="padding:2px 9px;font-size:11.5px" onclick="BanduUI.setBookSeal('${b.id}','${s}')">${s || "无"}</button>`).join("")}
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.exportBookMd('${b.id}')">${ico("download", "ico-sm")} 导出阅读档案</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.copyBookMd('${b.id}')">${ico("copy", "ico-sm")} 复制全文</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" style="margin-left:auto" onclick="BanduUI.delBook('${b.id}')">${ico("trash", "ico-sm")} 删除这本书</button>
        </div>
      </div>

      ${savedReport ? `<div class="card">
        <div class="card-head">
          <div class="card-title">${ico("sparkles")} AI 读书报告草稿</div>
          <span class="hint">生成于 ${new Date(savedReport.ts).toLocaleString("zh-CN", { hour12: false }).slice(0, 16)}</span>
        </div>
        <div class="report-preview md-body">${C.renderMarkdown(savedReport.text)}</div>
        <div class="btn-row">
          <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.viewReport('${b.id}')">阅读全文</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.copyReport('${b.id}')">${ico("copy", "ico-sm")} 复制 Markdown</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.genReport('${b.id}')">${ico("refresh", "ico-sm")} 重新生成</button>
        </div>
      </div>` : ""}

      ${renderBookReadCard(b, mem)}

      <div class="card">
        <div class="card-head"><div class="card-title">思考记录 · ${stepNotes.length + notes.length} 条</div></div>
        ${stepNotes.length || notes.length ? "" : `<div class="empty">还没有记录，开始引导或阅读时划词记灵感会自动留在这里</div>`}
        ${stepNotes.map(n => `<div class="note-item"><div class="meta"><span>${esc(n.rule)}</span></div><div style="white-space:pre-wrap">${esc(n.txt)}</div></div>`).join("")}
        ${notes.map(n => `<div class="note-item">
          <div class="meta">
            <span>${n.type === "structural" ? "结构笔记" : "概念笔记"}${n.chapter ? " · " + esc(n.chapter) : ""} · ${n.createdAt}${typeof n.page === "number" ? `<button type="button" class="note-jump-link" onclick="BanduUI.jumpToNotePage('${b.id}',${n.page})">直达第 ${n.page + 1} 页 →</button>` : ""}</span>
            <button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.delNote('${n.id}')">删除</button>
          </div>
          <div style="white-space:pre-wrap">${esc(n.content)}</div>
        </div>`).join("")}
      </div>`;
  }

  function renderBookReadCard(b, mem) {
    const DB = C.getDB(), s = b.source;
    if (!s || !s.chars) {
      return `<div class="card">
        <div class="card-head"><div class="card-title">AI 读书与原文</div></div>
        <p class="muted" style="margin-bottom:12px">导入 txt / md 原文后，可在阅读器中边读边划词，也可以让 AI 3 路并发通读建立「记忆描点」。</p>
        <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.openAttachText('${b.id}')">${ico("upload", "ico-sm")} 为本书导入 TXT / MD 原文</button>
      </div>`;
    }
    const reading = mem && mem.reading;
    if (reading && reading.running) {
      const pct = Math.round(reading.done / reading.total * 100);
      return `<div class="card">
        <div class="card-head"><div class="card-title">AI 读书 · 并发通读中（3 路）</div></div>
        <p class="muted" id="ingest-stat">已完成 ${reading.done} / ${reading.total} 块${reading.failed ? ` · 失败 ${reading.failed} 块` : ""}</p>
        <div class="progress-bar"><i id="ingest-bar" style="width:${pct}%"></i></div>
        <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.stopBookRead()">暂停（已读进度自动保存）</button>
      </div>`;
    }
    if (!mem || !mem.anchors || !mem.anchors.length) {
      const est = C.estimateBookCost(s.chars), peak = C.isPeak();
      return `<div class="card">
        <div class="card-head"><div class="card-title">AI 读书</div></div>
        <p class="muted">已导入 ${s.chars} 字 · ${est.chunks} 块 · 预计 <b>${peak ? "高峰" : "空闲"}约 ¥${est.cny}</b>${peak ? ' <span class="badge badge-warn" style="margin-left:6px">高峰期 2 倍价</span>' : ""}</p>
        <p class="muted" style="margin:8px 0">采用 3 路受控并发 + 指数退避重试，可随时暂停，失败块支持单独补读。</p>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.requestBookRead('${b.id}',false)">${peak && DB.ai.settings.peakReadingPolicy === "defer" ? "高峰期暂缓 · 仍要继续" : "让 AI 通读这本书"}</button>
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.delSource('${b.id}')">删除原文</button>
        </div>
      </div>`;
    }
    const failedCount = (mem.failedChunks || []).length;
    return `<div class="card">
      <div class="card-head"><div class="card-title">AI 读书</div></div>
      <p class="muted"><b>${mem.anchors.length} 个记忆描点</b> · ${mem.index ? "全书索引已生成" : "索引待生成"}${failedCount ? ` · <span class="text-err">${failedCount} 块通读失败</span>` : ""}</p>
      <div class="btn-row">
        <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.viewAnchors('${b.id}')">查看描点</button>
        ${failedCount ? `<button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.requestBookRead('${b.id}',false,true)">${ico("refresh", "ico-sm")} 补读失败块 (${failedCount})</button>` : ""}
        <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.requestBookRead('${b.id}',true,false)">重新通读</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.delSource('${b.id}')">删除原文</button>
      </div>
    </div>`;
  }

  function startGuide(bid) {
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid);
    if (!b) return;
    if (b.status === "todo") b.status = "inspecting";
    if (b.status === "shelved") b.status = "analyzing";
    C.saveDB();
    go("guide", bid, b.stepIdx || 0);
  }

  async function delSource(bid) {
    if (!await uiConfirm("删除原文与描点", "删除已导入的原文和所有描点？你的引导回答和笔记会保留。", "确认删除", true)) return;
    const DB = C.getDB();
    try { await C.delText(bid); } catch (e) {}
    delete DB.bookMemory[bid];
    const b = DB.books.find(x => x.id === bid);
    if (b) delete b.source;
    C.saveDB(); toast("原文与描点已删除"); render();
  }

  async function delBook(bid) {
    if (!await uiConfirm("删除书籍", "将删除这本书及其全部回答、笔记、书摘与原文，不可恢复。", "永久删除", true)) return;
    const DB = C.getDB();
    DB.books = DB.books.filter(x => x.id !== bid);
    delete DB.answers[bid]; DB.notes = DB.notes.filter(n => n.bookId !== bid);
    delete DB.ai.chats[bid]; delete DB.ai.summaries[bid]; delete DB.ai.reports[bid]; delete DB.ai.reviews[bid]; delete DB.ai.excerpts[bid]; delete DB.bookMemory[bid];
    C.delText(bid).catch(() => {}); C.saveDB(); toast("已删除"); go("home");
  }

  /* ================= 引导页（含内联「AI 点评这一步」卡片） ================= */
  function renderGuideCardHTML(b, idx, compact = false) {
    const DB = C.getDB(), path = C.buildPath();
    if (idx >= path.length) return null;
    const step = path[idx], deep = DB.settings.guideLevel === "deep";
    const answered = (DB.answers[b.id] || {})[step.id] || "";

    if (step.type === "decision") {
      return `<div class="${compact ? "" : "card"}">
        <div class="guide-head">
          <span class="badge badge-ok">决策点 · 检视阅读完成</span>
          <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.openStepDrawer('${b.id}',${idx})">${ico("list", "ico-sm")} 步骤目录 (${idx + 1}/${path.length})</button>
        </div>
        <div class="step-title">这本书值得深读吗？</div>
        <p class="step-why">${esc(C.METHODOLOGY.levels[0].decision.prompt)}</p>
        <div class="opt-list">${C.METHODOLOGY.levels[0].decision.options.map(o => `<button type="button" class="opt-card" onclick="BanduUI.decide('${b.id}',${idx},'${o.v}')">${o.label}</button>`).join("")}</div>
        ${compact ? `<div class="btn-row"><button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.jumpGuideStep('${b.id}',${Math.max(0, idx - 1)})">上一步</button></div>` : ""}
      </div>`;
    }

    const badgeCls = step.levelId === "inspectional" ? "badge-ok" : (step.levelId === "review" ? "badge-warn" : "badge-primary");
    const ready = isAiReady();

    return `<div class="${compact ? "" : "card"}">
      <div class="guide-head">
        <span class="badge ${badgeCls}">${esc(step.levelName === step.stageName ? step.levelName : step.levelName + " · " + step.stageName)}</span>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.openStepDrawer('${b.id}',${idx})">${ico("list", "ico-sm")} 步骤目录 (${idx + 1}/${path.length})</button>
      </div>
      <div class="step-title">${esc(step.rule)}</div>
      ${step.why ? `<p class="step-why">${esc(step.why)}</p>` : ""}
      ${deep && step.deep ? `<div class="step-hint">${ico("book", "ico-sm")} ${esc(step.deep)}</div>` : ""}
      <div class="step-prompt">${esc(step.prompt)}</div>
      ${step.inputType === "confirm"
        ? `<div class="opt-list">
            <button type="button" class="opt-card" onclick="BanduUI.answerStep('${b.id}',${idx},'已确认')">是，我可以继续</button>
            <button type="button" class="opt-card" onclick="BanduUI.answerStep('${b.id}',${idx},'还需要再读')">还不行，先记下</button>
          </div>`
        : `<textarea class="textarea" id="ans" placeholder="写下你的思考，哪怕一两句话…" oninput="BanduUI.autoSaveDraft('${b.id}','${step.id}',this.value)">${esc(answered)}</textarea>
           <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;flex-wrap:wrap">
             <button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.inlineCoach('${b.id}',${idx})">${ico("sparkles", "ico-sm")} ${ready ? "AI 点评这一步" : "配置 AI 点评"}</button>
             <div class="draft-status" id="draft-status" style="margin-top:0"></div>
           </div>
           <div id="inline-coach-slot"></div>`}
      ${compact ? `<div class="btn-row fill">
        <button type="button" class="btn btn-ghost btn-sm" ${idx <= 0 ? "disabled" : ""} onclick="BanduUI.jumpGuideStep('${b.id}',${idx - 1})">上一步</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.answerStep('${b.id}',${idx})">保存并下一步</button>
      </div>` : ""}
    </div>`;
  }

  /* 引导页原地流式「AI 点评这一步」 */
  async function inlineCoach(bid, idx) {
    if (!requireKey()) return;
    const ans = gv("ans");
    if (!ans) return toast("先写下一两句你的思考，AI 再来点评追问");
    const DB = C.getDB(), path = C.buildPath(), step = path[idx];
    if (!step) return;
    DB.answers[bid] = DB.answers[bid] || {};
    DB.answers[bid][step.id] = ans;
    C.saveDB();

    if (inlineCoachCtrl) inlineCoachCtrl.abort();
    const aborter = new AbortController();
    inlineCoachCtrl = aborter;
    inlineCoachLastText = "";

    const slot = $("inline-coach-slot");
    if (!slot) return;
    slot.innerHTML = `<div class="coach-inline">
      <div class="coach-inline-head">
        <span>${ico("bot", "ico-sm")} AI 教练即时点评</span>
        <button type="button" class="btn btn-danger-ghost btn-xs" id="ic-stop" onclick="BanduUI.stopInlineCoach()">停止</button>
      </div>
      <div id="ic-status"></div>
      <div id="ic-body" class="md-body" style="font-size:13.5px"><span class="typing"></span><span class="typing"></span><span class="typing"></span></div>
      <div id="ic-actions" class="btn-row" style="display:none;margin-top:10px"></div>
    </div>`;

    let anchorContext = "";
    const hasAnchors = !!(DB.bookMemory[bid] && DB.bookMemory[bid].anchors && DB.bookMemory[bid].anchors.length);
    if (hasAnchors) {
      const ret = await C.retrieveAnchorsHybrid(bid, `${step.rule} ${ans}`, (st) => {
        const el = $("ic-status");
        if (el) el.innerHTML = `<div class="retrieve-pill">${ico("search", "ico-sm")} ${esc(st)}</div>`;
      });
      anchorContext = ret.context;
    }

    let content = "";
    try {
      const r = await C.aiCall({
        mode: "coach", bid,
        userText: `我正在做「${step.rule}」，引导问题是「${step.prompt}」。我的回答是：\n${ans}\n\n请点评并追问我。`,
        extra: { anchorContext, stepIdx: idx },
        signal: aborter.signal,
        onDelta: (chunk, kind) => {
          if (kind === "content") {
            content += chunk;
            const body = $("ic-body");
            if (body) body.innerHTML = C.renderMarkdown(content);
          }
        }
      });
      inlineCoachCtrl = null;
      inlineCoachLastText = r.full;
      const stopBtn = $("ic-stop"); if (stopBtn) stopBtn.remove();
      const acts = $("ic-actions");
      if (acts) {
        acts.style.display = "flex";
        acts.innerHTML = `
          <button type="button" class="btn btn-outline btn-xs" onclick="BanduUI.continueCoachInChat('${bid}')">${ico("chat", "ico-sm")} 带着追问继续聊</button>
          <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.inlineCoach('${bid}',${idx})">${ico("refresh", "ico-sm")} 重新点评</button>`;
      }
    } catch (e) {
      inlineCoachCtrl = null;
      const stopBtn = $("ic-stop"); if (stopBtn) stopBtn.remove();
      const body = $("ic-body");
      if (body && !content) body.innerHTML = `<span class="text-err">${esc(e.message)}</span>`;
    }
  }

  function stopInlineCoach() { if (inlineCoachCtrl) { inlineCoachCtrl.abort(); inlineCoachCtrl = null; } }

  function continueCoachInChat(bid) {
    const DB = C.getDB();
    if (inlineCoachLastText) {
      const chat = DB.ai.chats[bid] || (DB.ai.chats[bid] = []);
      chat.push({ role: "assistant", content: inlineCoachLastText, ts: Date.now(), src: "依据：引导页即时点评" });
      C.saveDB();
    }
    openChat(bid, "coach", "");
  }

  function renderGuide() {
    const DB = C.getDB(), b = DB.books.find(x => x.id === route.bookId);
    if (!b) return go("home");
    const path = C.buildPath(), idx = Math.max(0, route.stepIdx || 0);
    if (idx >= path.length) return renderFinishBook(b);
    const step = path[idx];
    DB.layout = DB.layout || {}; DB.layout.lastView = { view: "guide", bookId: b.id, stepIdx: idx, ts: Date.now() }; C.saveDB();
    const hasAnchors = !!(DB.bookMemory[b.id] && DB.bookMemory[b.id].anchors && DB.bookMemory[b.id].anchors.length);
    const aiBtn = isAiReady()
      ? `<button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.openChat('${b.id}','coach')">${ico("bot", "ico-sm")} ${hasAnchors ? "问问 AI（含描点）" : "问问 AI"}</button>` : "";

    $("app").innerHTML = `
      ${renderGuideCardHTML(b, idx, false)}
      <div class="card" style="padding:14px 20px">
        <div class="progress-bar"><i style="width:${Math.round((idx + 1) / path.length * 100)}%"></i></div>
        <div class="muted" style="text-align:center">《${esc(b.title)}》 · 第 ${idx + 1} / ${path.length} 步</div>
      </div>
      <div class="foot"><div class="foot-inner">
        <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.go('book','${b.id}')">退出</button>
        <button type="button" class="btn btn-outline btn-sm" ${idx <= 0 ? "disabled" : ""} onclick="BanduUI.go('guide','${b.id}',${idx - 1})">${ico("left", "ico-sm")} 上一步</button>
        ${aiBtn}
        ${step.type === "decision" ? "" : `
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.answerStep('${b.id}',${idx},null,true)">跳过</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.answerStep('${b.id}',${idx})">记下，下一步</button>`}
      </div></div>`;
  }

  function autoSaveDraft(bid, stepId, val) {
    const status = $("draft-status");
    if (status) status.textContent = "正在暂存…";
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      const DB = C.getDB();
      DB.answers[bid] = DB.answers[bid] || {};
      if (val.trim()) DB.answers[bid][stepId] = val.trim(); else delete DB.answers[bid][stepId];
      C.saveDB();
      if (status) status.textContent = "已自动暂存";
    }, 350);
  }

  function openStepDrawer(bid, curIdx) {
    const DB = C.getDB(), path = C.buildPath(), ans = DB.answers[bid] || {};
    const listHTML = path.map((s, i) => {
      const isDone = s.type === "decision" ? !!ans.__decision : !!ans[s.id];
      return `<button type="button" class="step-drawer-item ${isDone ? "done" : ""} ${i === curIdx ? "current" : ""}" onclick="BanduUI.closeSheet('maskNotice');BanduUI.jumpGuideStep('${bid}',${i})">
        <span class="dot">${isDone ? "✓" : i + 1}</span>
        <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(s.rule || "决策点")}</span>
        <span class="hint">${esc(s.levelName || "")}</span>
      </button>`;
    }).join("");
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head"><h2>步骤目录</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <p class="muted">已完成 ${C.countAnswered(bid, path)} / ${path.length} 步，点击任意步骤直接跳转。</p>
      <div class="step-drawer-list">${listHTML}</div>
    </div>`);
  }

  function jumpGuideStep(bid, idx) {
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid);
    if (b) { b.stepIdx = idx; C.saveDB(); }
    if (route.view === "reader" && readerState.split) renderReaderSide();
    else go("guide", bid, idx);
  }

  function answerStep(bid, idx, preset, skip) {
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid), path = C.buildPath(), step = path[idx];
    if (!b || !step) return;
    const val = skip ? "" : (preset !== undefined && preset !== null ? preset : gv("ans"));
    DB.answers[bid] = DB.answers[bid] || {};
    if (val) DB.answers[bid][step.id] = val;
    if (step.id === "s6" || step.id === "s7") b.status = "inspecting";
    if (step.levelId === "analytical") b.status = "analyzing";
    b.stepIdx = idx + 1; C.touchActivity(); C.saveDB();
    if (route.view === "reader" && readerState.split) { renderReaderSide(); toast("已保存，进入下一步"); }
    else go("guide", bid, idx + 1);
  }

  function decide(bid, idx, v) {
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid);
    if (!b) return;
    DB.answers[bid] = DB.answers[bid] || {}; DB.answers[bid].__decision = v;
    b.stepIdx = idx + 1; C.touchActivity();
    if (v === "archive") { b.status = "archived"; C.saveDB(); toast("已归档，检视阅读完成"); return go("book", bid); }
    if (v === "shelve") { b.status = "shelved"; C.saveDB(); toast("先搁置，随时回来"); return go("book", bid); }
    b.status = "analyzing"; C.saveDB();
    if (route.view === "reader" && readerState.split) renderReaderSide(); else go("guide", bid, idx + 1);
  }

  function renderFinishBook(b) {
    b.status = "done"; C.touchActivity(); C.saveDB();
    $("app").innerHTML = `<div class="card" style="text-align:center;padding:42px 24px">
      <div class="finish-seal">已归己有</div>
      <h1 style="margin-bottom:8px">阅读完成</h1>
      <p class="muted" style="max-width:440px;margin:0 auto 22px">《${esc(b.title)}》——从检视到分析再到四问复盘，这本书现在真正属于你了。</p>
      <div style="max-width:340px;margin:0 auto;display:flex;flex-direction:column;gap:10px">
        ${isAiReady() ? `<button type="button" class="btn btn-primary btn-block" onclick="BanduUI.genReport('${b.id}')">${ico("sparkles")} 生成 AI 报告草稿</button>` : ""}
        <button type="button" class="btn btn-outline btn-block" onclick="BanduUI.exportBookMd('${b.id}')">${ico("download")} 导出阅读档案</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="BanduUI.copyBookMd('${b.id}')">${ico("copy")} 复制全文</button>
        <button type="button" class="btn btn-ghost btn-block" onclick="BanduUI.go('home')">回到书房</button>
      </div>
    </div>`;
    launchConfetti();
  }

  /* ================= 旗舰阅读器 v5.0（3色划线/书签/书内搜索/Aa排版/沉浸/滑块/听书/双页） ================= */
  function isPageBookmarked(bid, pageIdx) {
    return ((C.getDB().bookmarks && C.getDB().bookmarks[bid]) || []).some(x => x.page === pageIdx);
  }

  function renderReader() {
    const DB = C.getDB(), bid = route.bookId, b = DB.books.find(x => x.id === bid);
    if (!b) return go("home");
    applyReaderPrefs(); hideSelBar();
    const isWide = readerState.split || (DB.settings.readerDual && !readerState.split);
    $("app").classList.toggle("wide", isWide);
    document.querySelector(".topbar")?.classList.toggle("wide", isWide);

    $("app").innerHTML = `
      <div class="reader-bar">
        <div>
          <h1 style="font-size:21px">${esc(b.title)}</h1>
          <div class="muted">选中文字可 3 色划线/存书摘/生成金句卡 · 支持 ← → 与页面边缘点击翻页</div>
        </div>
        <div class="reader-controls">
          <button type="button" class="btn btn-outline btn-xs" onclick="BanduUI.openReaderDrawer('toc')">${ico("list", "ico-sm")} 目录</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="BanduUI.openReaderSearch()">${ico("search", "ico-sm")} 搜书</button>
          <button type="button" class="btn btn-outline btn-xs" onclick="BanduUI.openTypographyPanel()">Aa 排版</button>
          <button type="button" class="btn btn-soft btn-xs" title="切换护眼纸色或上传自定义背景" onclick="BanduUI.openTypographyPanel('bg')">纸面背景</button>
          <button type="button" class="btn ${readerState.ttsActive ? "btn-primary" : "btn-outline"} btn-xs" id="tts-toggle-btn" onclick="BanduUI.toggleTts()">${ico("volume", "ico-sm")} ${readerState.ttsActive ? "停止听书" : "听书"}</button>
          <button type="button" class="btn btn-outline btn-xs btn-pomo ${pomoRunning ? "running" : ""}" id="pomo-btn" onclick="BanduUI.togglePomo()">${ico("clock", "ico-sm")} <span id="pomo-txt">${formatPomo()}</span></button>
          <button type="button" class="btn btn-outline btn-xs" id="bm-toggle-btn" onclick="BanduUI.toggleBookmark()">${ico("bookmark", "ico-sm")} 书签</button>
          <button type="button" class="btn ${readerState.split ? "btn-primary" : "btn-soft"} btn-xs" onclick="BanduUI.toggleSplit()">${ico("columns", "ico-sm")} ${readerState.split ? "退分屏" : "分屏"}</button>
          <button type="button" class="btn btn-outline btn-xs" title="沉浸模式 (F)" onclick="BanduUI.toggleImmersive()">${ico("maximize", "ico-sm")} 沉浸</button>
          <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.go('book','${b.id}')">${ico("back", "ico-sm")} 详情</button>
        </div>
      </div>
      <div id="tts-bar-slot"></div>
      <div class="reader-layout ${readerState.split ? "split" : ""}">
        <div id="reader-body"><div class="empty">正在打开原文…</div></div>
        ${readerState.split ? `<aside class="reader-side" id="reader-side"></aside>` : ""}
      </div>`;

    C.getText(bid).then(text => {
      if (!text) { if ($("reader-body")) $("reader-body").innerHTML = `<div class="empty">这本书没有已导入的原文。请到书籍详情导入 txt/md 后再来阅读。</div>`; return; }
      const pages = C.paginateText(text, 1350), toc = C.buildToc(pages);
      const saved = (DB.layout && DB.layout.reader && DB.layout.reader[bid]) || 0;
      readerState.bid = bid; readerState.text = text; readerState.pages = pages; readerState.toc = toc;
      readerState.page = Math.min(saved, pages.length - 1);
      drawReaderPage();
      if (readerState.split) renderReaderSide();
    }).catch(e => { if ($("reader-body")) $("reader-body").innerHTML = `<div class="empty">读取失败：${esc(e.message)}</div>`; });
  }

  /* 将本页段落里的已存书摘划线 + 搜索命中词安全渲染为 <mark> */
  function decorateParagraph(rawPara, excerpts, searchHit) {
    let html = esc(rawPara.replace(/^#+\s*/, ""));
    // 1. 渲染持久化 3 色高亮划线
    (excerpts || []).forEach((ex, idx) => {
      const needle = (ex.text || "").trim();
      if (needle.length < 3 || needle.length > 300) return;
      const escNeedle = esc(needle);
      if (html.includes(escNeedle)) {
        const color = ex.color || "teal";
        html = html.replace(escNeedle, `<mark class="hl hl-${color}" data-ex-idx="${idx}" onclick="BanduUI.onHighlightClick(event,${idx})">${escNeedle}</mark>`);
      }
    });
    // 2. 渲染书内搜索临时命中高亮
    if (searchHit && searchHit.trim()) {
      const safeKey = esc(searchHit.trim()).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      try { html = html.replace(new RegExp(`(${safeKey})`, "gi"), '<mark class="search-hit">$1</mark>'); } catch (e) {}
    }
    return html;
  }

  function estimateRemainingMins(pages, curPage) {
    let chars = 0;
    for (let i = curPage; i < pages.length; i++) chars += pages[i].join("").length;
    return Math.max(1, Math.round(chars / 450));
  }

  function drawReaderPage() {
    const s = readerState, body = $("reader-body");
    if (!body || s.bid !== route.bookId) return;
    const DB = C.getDB();
    const st = DB.settings || {};
    const paras = s.pages[s.page] || [""];
    const excerpts = (DB.ai.excerpts && DB.ai.excerpts[s.bid]) || [];

    const htmlParas = paras.map(p => {
      const isH = /^(第[一二三四五六七八九十百千万\d]+[章节篇部卷回](?:[\s·:：、][^\n。！？；]{0,32})?$|#{1,3}\s+|(?:序言|前言|引言|导言|后记|结语|尾声)$)/.test(p);
      return `<p class="${isH ? "heading-line" : ""}">${decorateParagraph(p, excerpts, s.searchHit)}</p>`;
    }).join("");

    const widthCls = st.readerDual && !s.split ? "dual-page" : `w-${st.readerWidth || "standard"}`;
    const indentCls = st.readerIndent === false ? "no-indent" : "";
    const pct = Math.round((s.page + 1) / s.pages.length * 100);
    const remMins = estimateRemainingMins(s.pages, s.page);

    body.innerHTML = `
      <article class="reader-page ${widthCls} ${indentCls} ${(st.readerBgPreset && st.readerBgPreset !== "auto") || st.readerBgImage ? "custom-bg" : ""}" id="reader-article" ${st.readerBgImage ? `style="background-image:linear-gradient(rgba(255,255,255,0.72),rgba(255,255,255,0.72)),url('${st.readerBgImage}')"` : ""} onclick="BanduUI.onReaderEdgeClick(event)">${htmlParas}</article>
      <div class="reader-slider-wrap">
        <div class="reader-slider-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.readerPage(-1)" ${s.page <= 0 ? "disabled" : ""}>${ico("left", "ico-sm")} 上一页</button>
          <input type="range" class="reader-range" min="0" max="${Math.max(0, s.pages.length - 1)}" value="${s.page}" oninput="BanduUI.onSliderPreview(this.value)" onchange="BanduUI.jumpReaderPage(parseInt(this.value,10))">
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.readerPage(1)" ${s.page >= s.pages.length - 1 ? "disabled" : ""}>下一页 ${ico("right", "ico-sm")}</button>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding:0 4px;flex-wrap:wrap;gap:6px">
          <button type="button" class="page-jump-btn" id="slider-page-lbl" title="点击输入页码快速跳转" onclick="BanduUI.promptJumpPage()">第 ${s.page + 1} / ${s.pages.length} 页 · ${pct}%</button>
          <span class="hint">全书余约 ${remMins} 分钟（按 450 字/分估算）</span>
        </div>
      </div>`;

    const pl = $("reader-progress-line"); if (pl) pl.style.width = pct + "%";
    const bmBtn = $("bm-toggle-btn");
    if (bmBtn) {
      const marked = isPageBookmarked(s.bid, s.page);
      bmBtn.classList.toggle("btn-primary", marked);
      bmBtn.classList.toggle("btn-outline", !marked);
    }
    renderTtsBar();

    DB.layout = DB.layout || {}; DB.layout.reader = DB.layout.reader || {}; DB.layout.reader[s.bid] = s.page; DB.layout.lastView = { view: "reader", bookId: s.bid, page: s.page, ts: Date.now() }; C.saveDB();
    if (s.searchHit) setTimeout(() => { s.searchHit = ""; }, 2600);
  }

  function onReaderEdgeClick(e) {
    if (window.getSelection && window.getSelection().toString().trim()) return;
    if (e.target.closest("mark.hl")) return;
    const art = $("reader-article"); if (!art) return;
    const r = art.getBoundingClientRect();
    const relX = (e.clientX - r.left) / r.width;
    if (relX < 0.12) readerPage(-1);
    else if (relX > 0.88) readerPage(1);
  }

  function onSliderPreview(val) {
    const p = parseInt(val, 10) || 0;
    const lbl = $("slider-page-lbl");
    if (lbl && readerState.pages.length) {
      lbl.textContent = `松手跳至第 ${p + 1} / ${readerState.pages.length} 页 · ${Math.round((p + 1) / readerState.pages.length * 100)}%`;
    }
  }

  function promptJumpPage() {
    openSheet("maskNotice", `<div class="sheet sheet-sm">
      <div class="sheet-head"><h2>快速跳页</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div class="field"><label>输入页码（1 – ${readerState.pages.length}）</label>
        <input type="number" class="input" id="jump-p-in" min="1" max="${readerState.pages.length}" value="${readerState.page + 1}" onkeydown="if(event.key==='Enter')BanduUI.doJumpPageInput()">
      </div>
      <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.doJumpPageInput()">跳转</button>
    </div>`);
    setTimeout(() => $("jump-p-in")?.select(), 20);
  }
  function doJumpPageInput() {
    const n = parseInt(gv("jump-p-in"), 10);
    if (!n || n < 1 || n > readerState.pages.length) return toast(`请输入 1 到 ${readerState.pages.length} 之间的页码`);
    jumpReaderPage(n - 1);
  }

  function readerPage(delta) {
    if (!readerState.pages.length) return;
    const next = Math.min(Math.max(readerState.page + delta, 0), readerState.pages.length - 1);
    if (next === readerState.page) return;
    const wasTts = readerState.ttsActive;
    if (wasTts) stopTts(true);
    readerState.page = next; hideSelBar(); drawReaderPage(); window.scrollTo({ top: 0, behavior: "smooth" });
    if (wasTts) speakCurrentPage();
    else maybeMascotPageRemark();
  }

  function jumpReaderPage(idx, hitKeyword = "") {
    const wasTts = readerState.ttsActive;
    if (wasTts) stopTts(true);
    readerState.page = Math.min(Math.max(idx, 0), Math.max(0, readerState.pages.length - 1));
    readerState.searchHit = hitKeyword || "";
    closeSheet("maskNotice");
    drawReaderPage();
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (wasTts) speakCurrentPage();
  }

  /* 书签与三合一导航抽屉（目录 / 书签 / 划线书摘） */
  function toggleBookmark() {
    const DB = C.getDB(), bid = readerState.bid, p = readerState.page;
    if (!bid) return;
    DB.bookmarks = DB.bookmarks || {};
    const list = DB.bookmarks[bid] || (DB.bookmarks[bid] = []);
    const idx = list.findIndex(x => x.page === p);
    if (idx >= 0) {
      list.splice(idx, 1);
      toast(`已取消第 ${p + 1} 页书签`);
    } else {
      const snippet = (readerState.pages[p] || [""])[0].slice(0, 48);
      list.unshift({ page: p, snippet, ts: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
      toast(`已为第 ${p + 1} 页夹上书签`);
    }
    C.saveDB();
    drawReaderPage();
  }

  function openReaderDrawer(tab = "toc") {
    const DB = C.getDB(), bid = readerState.bid;
    const toc = readerState.toc || [];
    const bms = (DB.bookmarks && DB.bookmarks[bid]) || [];
    const exs = (DB.ai.excerpts && DB.ai.excerpts[bid]) || [];

    let bodyHTML = "";
    if (tab === "toc") {
      bodyHTML = toc.length
        ? toc.map(t => `<button type="button" class="toc-item ${t.page === readerState.page ? "active" : ""}" onclick="BanduUI.jumpReaderPage(${t.page})"><span>${esc(t.title)}</span><span class="hint">第 ${t.page + 1} 页</span></button>`).join("")
        : `<div class="empty">未识别到标准章节标题</div>`;
    } else if (tab === "bookmarks") {
      bodyHTML = bms.length
        ? bms.map(m => `<button type="button" class="toc-item ${m.page === readerState.page ? "active" : ""}" onclick="BanduUI.jumpReaderPage(${m.page})"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">第 ${m.page + 1} 页 · ${esc(m.snippet)}</span><span class="hint">${esc(m.ts)}</span></button>`).join("")
        : `<div class="empty">还没有书签，点阅读器顶栏「书签」即可夹签</div>`;
    } else {
      bodyHTML = exs.length
        ? exs.map((e, i) => `<div class="note-item"><div class="meta"><span>${esc(e.chapter || "划线")} · ${e.ts}</span><button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.removeHighlight(${i},true)">删除</button></div><div style="cursor:pointer" onclick="BanduUI.jumpToExcerpt(${i})">「${esc(e.text.slice(0, 140))}${e.text.length > 140 ? "…" : ""}」</div></div>`).join("")
        : `<div class="empty">还没有划线书摘，选中正文任意句子即可 3 色划线</div>`;
    }

    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head"><h2>阅读导航</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div class="tab-bar">
        <button type="button" class="tab-btn ${tab === "toc" ? "active" : ""}" onclick="BanduUI.openReaderDrawer('toc')">目录 (${toc.length})</button>
        <button type="button" class="tab-btn ${tab === "bookmarks" ? "active" : ""}" onclick="BanduUI.openReaderDrawer('bookmarks')">书签 (${bms.length})</button>
        <button type="button" class="tab-btn ${tab === "highlights" ? "active" : ""}" onclick="BanduUI.openReaderDrawer('highlights')">划线 (${exs.length})</button>
      </div>
      <div class="toc-list">${bodyHTML}</div>
    </div>`);
  }

  function jumpToExcerpt(idx) {
    const ex = (C.getDB().ai.excerpts[readerState.bid] || [])[idx];
    if (!ex) return;
    const pIdx = readerState.pages.findIndex(ps => ps.join("\n").includes(ex.text.slice(0, 24)));
    if (pIdx >= 0) jumpReaderPage(pIdx, ex.text.slice(0, 16));
    else closeSheet("maskNotice");
  }

  function onHighlightClick(e, idx) {
    e.stopPropagation();
    const ex = (C.getDB().ai.excerpts[readerState.bid] || [])[idx];
    if (!ex) return;
    openSheet("maskNotice", `<div class="sheet sheet-sm">
      <div class="sheet-head"><h2>划线书摘</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <p class="hint" style="margin-bottom:8px">${esc(ex.chapter || "")} · ${esc(ex.ts || "")}</p>
      <p style="font-family:var(--font-read);font-size:15px;line-height:1.8;margin-bottom:14px">「${esc(ex.text)}」</p>
      <div class="btn-row">
        <button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.closeSheet('maskNotice');BanduUI.openHighlightQuoteCard(${idx})">生成金句卡</button>
        <button type="button" class="btn btn-danger-ghost btn-xs" style="margin-left:auto" onclick="BanduUI.removeHighlight(${idx},false)">删除高亮</button>
      </div>
    </div>`);
  }

  function openHighlightQuoteCard(idx) {
    const ex = (C.getDB().ai.excerpts[readerState.bid] || [])[idx];
    if (!ex) return;
    readerState.selectedText = ex.text;
    selToQuoteCard();
  }

  function removeHighlight(idx, reopenDrawer) {
    const DB = C.getDB(), list = DB.ai.excerpts[readerState.bid];
    if (!list) return;
    list.splice(idx, 1);
    C.saveDB();
    drawReaderPage();
    toast("已移除该条划线");
    if (reopenDrawer) openReaderDrawer("highlights");
    else closeSheet("maskNotice");
  }

  /* 书内全文搜索 */
  function openReaderSearch() {
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head"><h2 style="display:flex;align-items:center;gap:8px">${ico("search")} 书内全文搜索</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div style="display:flex;gap:8px;margin-bottom:12px">
        <input type="text" class="input" id="r-search-in" placeholder="输入人名、概念或片段，回车搜索…" oninput="BanduUI.runReaderSearch(this.value)">
      </div>
      <div id="r-search-out"><div class="empty">输入关键词即可毫秒级检索全书 ${readerState.pages.length} 页</div></div>
    </div>`);
    setTimeout(() => $("r-search-in")?.focus(), 20);
  }

  function runReaderSearch(q) {
    const out = $("r-search-out"); if (!out) return;
    const kw = (q || "").trim();
    if (!kw) { out.innerHTML = `<div class="empty">输入关键词即可毫秒级检索全书 ${readerState.pages.length} 页</div>`; return; }
    const low = kw.toLowerCase(), hits = [];
    readerState.pages.forEach((paras, pIdx) => {
      const full = paras.join(" ");
      const pos = full.toLowerCase().indexOf(low);
      if (pos >= 0 && hits.length < 60) {
        const start = Math.max(0, pos - 24), end = Math.min(full.length, pos + kw.length + 44);
        hits.push({ page: pIdx, snippet: (start > 0 ? "…" : "") + full.slice(start, end) + (end < full.length ? "…" : "") });
      }
    });
    if (!hits.length) { out.innerHTML = `<div class="empty">全书未找到「${esc(kw)}」</div>`; return; }
    out.innerHTML = `<div class="hint" style="margin-bottom:8px">共在 ${hits.length}${hits.length >= 60 ? "+" : ""} 页中找到匹配，点击直接跳转定位</div>` +
      hits.map(h => `<button type="button" class="search-hit-item" onclick="BanduUI.jumpReaderPage(${h.page},'${esc(kw).replace(/'/g, "\\'")}')">
        <div class="hint" style="margin-bottom:3px">第 ${h.page + 1} 页</div>
        <div style="font-size:13.5px;line-height:1.5">${esc(h.snippet)}</div>
      </button>`).join("");
  }

  /* Aa 排版收纳面板 + 沉浸模式 */
  function openTypographyPanel(focusSection = "") {
    const st = C.getDB().settings || {};
    openSheet("maskNotice", `<div class="sheet sheet-sm">
      <div class="sheet-head"><h2>Aa 阅读排版</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div class="field"><label>免费阅读字体</label>
        ${renderSelect({ id: "tp-font", options: READER_FONTS, value: st.readerFont || "kai", onChange: "setReaderFont" })}
      </div>
      <div class="field"><label>字号大小（当前 ${st.readerSize || 18}px）</label>
        <div class="btn-row fill" style="margin-top:0">
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.adjustFont(-1);BanduUI.openTypographyPanel()">A- 缩小</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.adjustFont(1);BanduUI.openTypographyPanel()">A+ 放大</button>
        </div>
      </div>
      <div class="field"><label>行距</label>
        ${renderSegment({ id: "tp-lh", value: String(st.readerLh || 2.05), onChange: "setReaderLh", options: [{ value: "1.7", label: "紧凑" }, { value: "2.05", label: "舒适" }, { value: "2.4", label: "宽松" }] })}
      </div>
      <div class="field"><label>版心页宽</label>
        ${renderSegment({ id: "tp-w", value: st.readerWidth || "standard", onChange: "setReaderWidth", options: [{ value: "narrow", label: "窄栏" }, { value: "standard", label: "标准" }, { value: "wide", label: "宽幅" }] })}
      </div>
      <label class="switch-row">
        <span>中文首行缩进（2 字符）</span>
        <span class="bd-switch"><input type="checkbox" ${st.readerIndent !== false ? "checked" : ""} onchange="BanduUI.toggleReaderIndent(this.checked)"><span class="bd-switch-track"></span></span>
      </label>
      <div class="field" id="tp-bg-sec" style="margin-top:8px;${focusSection === "bg" ? "padding:10px;border-radius:10px;background:var(--primary-soft);border:1px solid var(--primary)" : ""}">
        <label>阅读纸面背景（自动记忆）</label>
        <div class="bg-swatch-row">
          ${READER_BG_PRESETS.map(bp => `<button type="button" class="bg-swatch-btn ${(st.readerBgPreset || "auto") === bp.id ? "active" : ""}" onclick="BanduUI.setReaderBgPreset('${bp.id}')">
            <span class="bg-swatch-dot" style="background:${bp.id === "custom" ? (st.readerBgCustom || "#F7F3E9") : (bp.bg || "var(--surface)")}"></span>
            <span>${esc(bp.label)}</span>
          </button>`).join("")}
        </div>
        <div class="custom-color-row">
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-weight:400">背景色 <input type="color" value="${esc(st.readerBgCustom || "#F7F3E9")}" onchange="BanduUI.setCustomReaderColor('bg',this.value)"></label>
          <label style="display:inline-flex;align-items:center;gap:5px;margin:0;font-weight:400">文字色 <input type="color" value="${esc(st.readerTextCustom || "#242824")}" onchange="BanduUI.setCustomReaderColor('txt',this.value)"></label>
          <button type="button" class="btn btn-outline btn-xs" onclick="document.getElementById('rbg-file').click()">${ico("image", "ico-sm")} 背景图</button>
          ${st.readerBgImage ? `<button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.clearReaderBgImage()">清除图片</button>` : ""}
          <input type="file" id="rbg-file" accept="image/*" style="display:none" onchange="BanduUI.uploadReaderBgImage(this)">
        </div>
      </div>
      <label class="switch-row">
        <span>桌面双页对开模式</span>
        <span class="bd-switch"><input type="checkbox" ${st.readerDual ? "checked" : ""} onchange="BanduUI.toggleReaderDual(this.checked)"><span class="bd-switch-track"></span></span>
      </label>
    </div>`);
  }

  function adjustFont(delta) { const DB = C.getDB(); DB.settings.readerSize = Math.min(26, Math.max(14, (DB.settings.readerSize || 18) + delta)); C.saveDB(); applyReaderPrefs(); toast(`阅读字号 ${DB.settings.readerSize}px`); }
  function setReaderLh(v) { C.getDB().settings.readerLh = parseFloat(v) || 2.05; C.saveDB(); applyReaderPrefs(); }
  function setReaderWidth(v) { C.getDB().settings.readerWidth = v; C.saveDB(); drawReaderPage(); }
  function toggleReaderIndent(checked) { C.getDB().settings.readerIndent = checked; C.saveDB(); drawReaderPage(); }
  function toggleReaderDual(checked) {
    C.getDB().settings.readerDual = checked;
    if (checked) readerState.split = false;
    C.saveDB();
    renderReader();
  }
  function toggleImmersive() {
    readerState.immersive = !readerState.immersive;
    document.body.classList.toggle("immersive-mode", readerState.immersive);
    if (readerState.immersive) toast("已进入沉浸模式，按 Esc 或 F 退出");
  }
  function toggleSplit() {
    readerState.split = !readerState.split;
    if (readerState.split) C.getDB().settings.readerDual = false;
    renderReader();
  }

  /* 浏览器原生语音听书 (Web Speech API) */
  function renderTtsBar() {
    const slot = $("tts-bar-slot"); if (!slot) return;
    if (!readerState.ttsActive) { slot.innerHTML = ""; return; }
    slot.innerHTML = `<div class="tts-bar">
      <span>${ico("volume", "ico-sm")} 正在朗读第 ${readerState.page + 1} 页（读完自动翻页）</span>
      <div style="display:flex;gap:6px;align-items:center">
        ${[0.8, 1.0, 1.25, 1.5].map(r => `<button type="button" class="btn ${readerState.ttsRate === r ? "btn-primary" : "btn-outline"} btn-xs" onclick="BanduUI.setTtsRate(${r})">${r}x</button>`).join("")}
        <button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.stopTts()">停止</button>
      </div>
    </div>`;
  }

  function speakCurrentPage() {
    if (!("speechSynthesis" in window)) return toast("当前浏览器不支持原生语音朗读");
    window.speechSynthesis.cancel();
    const text = (readerState.pages[readerState.page] || []).join("。\n");
    if (!text.trim()) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "zh-CN";
    utter.rate = readerState.ttsRate || 1.0;
    utter.onend = () => {
      if (!readerState.ttsActive || route.view !== "reader") return;
      if (readerState.page < readerState.pages.length - 1) {
        readerState.page++;
        drawReaderPage();
        window.scrollTo({ top: 0, behavior: "smooth" });
        speakCurrentPage();
      } else {
        stopTts();
        toast("全书朗读完毕");
      }
    };
    readerState.ttsActive = true;
    renderTtsBar();
    const btn = $("tts-toggle-btn"); if (btn) { btn.classList.add("btn-primary"); btn.classList.remove("btn-outline"); }
    window.speechSynthesis.speak(utter);
  }

  function toggleTts() { if (readerState.ttsActive) stopTts(); else speakCurrentPage(); }
  function setTtsRate(rate) { readerState.ttsRate = rate; if (readerState.ttsActive) speakCurrentPage(); }
  function stopTts(silent = false) {
    readerState.ttsActive = false;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    renderTtsBar();
    const btn = $("tts-toggle-btn"); if (btn) { btn.classList.remove("btn-primary"); btn.classList.add("btn-outline"); }
    if (!silent) toast("已停止听书");
  }

  function renderReaderSide() {
    const side = $("reader-side"); if (!side) return;
    const b = C.getDB().books.find(x => x.id === readerState.bid); if (!b) return;
    const tabs = `<div style="display:flex;gap:6px;align-items:center;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--line)">
      <button type="button" class="btn btn-xs ${readerState.sideTab === "guide" ? "btn-primary" : "btn-ghost"}" onclick="BanduUI.setSideTab('guide')">${ico("compass", "ico-sm")} 引导步骤</button>
      <button type="button" class="btn btn-xs ${readerState.sideTab === "chat" ? "btn-primary" : "btn-ghost"}" onclick="BanduUI.setSideTab('chat')">${ico("bot", "ico-sm")} AI 教练</button>
      <button type="button" class="btn btn-xs btn-ghost" style="margin-left:auto" onclick="BanduUI.openQuickNote()">${ico("lightbulb", "ico-sm")} 速记</button>
    </div>`;
    if (readerState.sideTab === "guide") {
      const idx = Math.min(b.stepIdx || 0, Math.max(0, C.buildPath().length - 1));
      side.innerHTML = tabs + (renderGuideCardHTML(b, idx, true) || `<div class="empty">全部引导步骤已完成</div>`);
    } else {
      side.innerHTML = tabs + buildInlineChatHTML(b);
      const log = $("chat-log"); if (log) log.scrollTop = log.scrollHeight;
    }
  }
  function setSideTab(tab) { readerState.sideTab = tab; if (tab === "chat") chatState = { bid: readerState.bid, mode: "coach", streaming: false, aborter: null, inline: true }; renderReaderSide(); }

  /* 划词工具条（支持 3 色高亮划线） */
  function hideSelBar() { $("sel-bar")?.classList.remove("show"); }
  function handleSelectionChange() {
    if (route.view !== "reader") return hideSelBar();
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return hideSelBar();
    const text = sel.toString().trim();
    if (text.length < 4) return hideSelBar();
    const article = $("reader-article");
    if (!article || !article.contains(sel.anchorNode)) return hideSelBar();
    readerState.selectedText = text;
    const rect = sel.getRangeAt(0).getBoundingClientRect(), bar = $("sel-bar");
    if (!bar) return;
    bar.style.left = Math.min(Math.max(rect.left + rect.width / 2, 140), window.innerWidth - 140) + "px";
    bar.style.top = Math.max(rect.top - 10, 62) + "px";
    bar.classList.add("show");
  }
  function selToExcerpt(color = "teal") {
    const DB = C.getDB(), bid = readerState.bid, text = readerState.selectedText;
    if (!bid || !text) return;
    DB.ai.excerpts[bid] = DB.ai.excerpts[bid] || [];
    DB.ai.excerpts[bid].push({ chapter: `第 ${readerState.page + 1} 页`, text, color, ts: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
    C.saveDB(); hideSelBar(); window.getSelection()?.removeAllRanges();
    drawReaderPage();
    toast("已划线并存为书摘，AI 回答将优先引用");
  }
  function selToNote() { const text = readerState.selectedText; hideSelBar(); window.getSelection()?.removeAllRanges(); openQuickNote(`「${text.slice(0, 160)}」\n我的想法：`); }
  function selToAskAI() {
    const bid = readerState.bid, text = readerState.selectedText;
    hideSelBar(); window.getSelection()?.removeAllRanges();
    if (!requireKey()) return;
    const DB = C.getDB();
    DB.ai.excerpts[bid] = DB.ai.excerpts[bid] || [];
    DB.ai.excerpts[bid].push({ chapter: `第 ${readerState.page + 1} 页`, text, color: "amber", ts: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
    C.saveDB(); drawReaderPage();
    openChat(bid, "coach", `针对我刚划的这段原文，帮我用方法论追问一下我的理解：\n「${text.slice(0, 220)}」`);
  }

  /* ================= AI 对话（混合本地描点召回 + 透明状态条） ================= */
  function requireKey() {
    if (!isAiReady()) { toast("请先在设置里配置 API Key 或本地模型地址"); go("settings"); return false; }
    return true;
  }

  function buildChatMessagesHTML(bid) {
    const DB = C.getDB(), chat = DB.ai.chats[bid] || [];
    if (!chat.length) {
      const hasAnchors = !!(DB.bookMemory[bid] && DB.bookMemory[bid].anchors && DB.bookMemory[bid].anchors.length);
      return `<div class="empty">问点什么吧，比如问我这一步的回答够不够具体${hasAnchors ? "，或这本书某一章讲了什么" : ""}。</div>`;
    }
    return chat.map((m, i) => {
      if (m.role === "user") return `<div class="chat-msg user"><div class="bubble">${esc(m.content)}</div></div>`;
      const reasoningHTML = m.reasoning
        ? `<details class="reasoning-box"><summary>思考过程（点击展开）</summary><div class="reasoning-content">${esc(m.reasoning)}</div></details>` : "";
      return `<div class="chat-msg ai">
        <div class="bubble">${reasoningHTML}<div class="md-body">${C.renderMarkdown(m.content)}</div></div>
        <div class="chat-meta">
          <span>${esc(m.src || "依据：方法论规则 + 你的回答")}</span>
          <button type="button" onclick="BanduUI.copyChatMsg('${bid}',${i})">复制</button>
          <button type="button" onclick="BanduUI.saveChatAsNote('${bid}',${i})">转存笔记</button>
        </div>
      </div>`;
    }).join("");
  }

  function buildInlineChatHTML(b) {
    const DB = C.getDB();
    const hasAnchors = !!(DB.bookMemory[b.id] && DB.bookMemory[b.id].anchors && DB.bookMemory[b.id].anchors.length);
    const hasExcerpt = !!(DB.ai.excerpts[b.id] && DB.ai.excerpts[b.id].length);
    return `
      <p class="hint" style="margin-bottom:8px">${hasAnchors ? "本地混合描点召回已就绪" : "仅方法论与回答"}${hasExcerpt ? " · 已注入书摘" : ""}</p>
      <div id="chat-log" style="max-height:50vh;overflow-y:auto;padding:4px 2px">${buildChatMessagesHTML(b.id)}<div id="chat-stream"></div></div>
      <div style="margin-top:10px">
        <textarea class="textarea" id="chat-input" placeholder="Enter 发送，Shift+Enter 换行…" style="min-height:66px" onkeydown="BanduUI.onChatKey(event)"></textarea>
        <div class="btn-row" style="margin-top:8px"><button type="button" class="btn btn-primary btn-sm btn-block" id="chat-send" onclick="BanduUI.sendOrStopChat()">发送</button></div>
      </div>`;
  }

  function openChat(bid, mode = "chat", prefill = "") {
    if (!requireKey()) return;
    if (!bid) return toast("先在书架上添加一本书");
    chatState = { bid, mode, streaming: false, aborter: null, inline: false };
    renderChatSheet(prefill);
  }
  function closeChat() { if (chatState.aborter) chatState.aborter.abort(); chatState.streaming = false; closeSheet("maskChat"); }

  function renderChatSheet(prefill = "") {
    const DB = C.getDB(), b = DB.books.find(x => x.id === chatState.bid);
    if (!b) return;
    const hasAnchors = !!(DB.bookMemory[b.id] && DB.bookMemory[b.id].anchors && DB.bookMemory[b.id].anchors.length);
    const hasExcerpt = !!(DB.ai.excerpts[b.id] && DB.ai.excerpts[b.id].length);
    openSheet("maskChat", `<div class="sheet" style="display:flex;flex-direction:column;height:84vh">
      <div class="sheet-head" style="margin-bottom:4px">
        <h2 style="display:flex;align-items:center;gap:8px">${ico("bot")} ${chatState.mode === "coach" ? "AI 追问" : "和 AI 聊这本书"}</h2>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeChat()">${ico("x")}</button>
      </div>
      <p class="muted" style="margin-bottom:10px">《${esc(b.title)}》 · ${hasAnchors ? "本地混合描点召回已就绪" : "未导书，AI 只谈方法论与你的回答"}${hasExcerpt ? " · 已注入书摘" : ""}</p>
      <div id="chat-log" style="flex:1;overflow-y:auto;padding:4px 2px">${buildChatMessagesHTML(b.id)}<div id="chat-stream"></div></div>
      <div style="padding-top:10px;border-top:1px solid var(--line);margin-top:8px">
        <textarea class="textarea" id="chat-input" placeholder="Enter 发送，Shift+Enter 换行…" style="min-height:68px" onkeydown="BanduUI.onChatKey(event)">${esc(prefill)}</textarea>
        <div class="btn-row fill" style="margin-top:8px">
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.closeChat()">收起</button>
          <button type="button" class="btn btn-primary btn-sm" id="chat-send" onclick="BanduUI.sendOrStopChat()">发送</button>
        </div>
      </div>
    </div>`);
    const log = $("chat-log"); if (log) log.scrollTop = log.scrollHeight;
  }

  function onChatKey(e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!chatState.streaming) sendOrStopChat(); } }

  function sendOrStopChat() {
    if (chatState.streaming) { chatState.aborter?.abort(); return; }
    const text = gv("chat-input");
    if (!text) return toast("写点什么吧");
    const DB = C.getDB();
    if (!DB.ai.flags.firstChatShown) {
      DB.ai.flags.firstChatShown = true; C.saveDB();
      const est = C.estimateBookCost(200000);
      openSheet("maskNotice", `<div class="sheet sheet-sm">
        <div class="sheet-head"><h2>费用提示</h2></div>
        <p class="muted" style="margin-bottom:8px">当前是<b>${C.peakLabel()}</b>。已启用静态前缀缓存优化，普通追问约 <b>¥0.01</b>。</p>
        <p class="muted" style="margin-bottom:16px">整书通读建议错峰（20 万字高峰约 ¥${est.cny}，空闲约 ¥${(C.usdToCny(est.usd) / 2).toFixed(2)}）。</p>
        <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.closeSheet('maskNotice');BanduUI.doSendChat()">知道了，发送</button>
      </div>`);
      return;
    }
    doSendChat();
  }

  async function doSendChat() {
    const DB = C.getDB(), text = gv("chat-input");
    if (!text) return;
    const bid = chatState.bid, mode = chatState.mode;
    const inputEl = $("chat-input"); if (inputEl) inputEl.value = "";
    chatState.streaming = true;
    const sendBtn = $("chat-send");
    if (sendBtn) { sendBtn.classList.remove("btn-primary"); sendBtn.classList.add("btn-danger"); sendBtn.textContent = "停止生成"; }

    const logEl = $("chat-log"), streamAnchor = $("chat-stream");
    if (logEl) {
      logEl.querySelector(".empty")?.remove();
      const userHtml = `<div class="chat-msg user"><div class="bubble">${esc(text)}</div></div>`;
      if (streamAnchor) streamAnchor.insertAdjacentHTML("beforebegin", userHtml); else logEl.insertAdjacentHTML("beforeend", userHtml);
    }

    const chat = DB.ai.chats[bid] || (DB.ai.chats[bid] = []);
    chat.push({ role: "user", content: text, ts: Date.now() });
    C.saveDB();

    if (streamAnchor) {
      streamAnchor.innerHTML = `<div class="chat-msg ai"><div id="chat-retrieve-status"></div><div class="bubble" id="stream-bubble"><span class="typing"></span><span class="typing"></span><span class="typing"></span></div></div>`;
    }

    let anchorContext = "", retrieveMode = "none";
    const hasAnchors = !!(DB.bookMemory[bid] && DB.bookMemory[bid].anchors && DB.bookMemory[bid].anchors.length);
    if (hasAnchors) {
      const ret = await C.retrieveAnchorsHybrid(bid, text, (st) => {
        const el = $("chat-retrieve-status");
        if (el) el.innerHTML = `<div class="retrieve-pill">${ico("search", "ico-sm")} ${esc(st)}</div>`;
      });
      anchorContext = ret.context;
      retrieveMode = ret.mode;
    }

    const aborter = new AbortController();
    chatState.aborter = aborter;
    let streamReasoning = "", streamContent = "";

    try {
      const r = await C.aiCall({
        mode, bid, userText: text,
        extra: { anchorContext, question: text, stepIdx: route.stepIdx },
        signal: aborter.signal,
        onDelta: (chunk, kind) => {
          if (kind === "reasoning") streamReasoning += chunk; else streamContent += chunk;
          const el = $("stream-bubble");
          if (el) {
            const rBox = streamReasoning ? `<details class="reasoning-box" open><summary>思考中…</summary><div class="reasoning-content">${esc(streamReasoning)}</div></details>` : "";
            el.innerHTML = rBox + `<div class="md-body">${C.renderMarkdown(streamContent)}</div>`;
          }
          const log = $("chat-log"); if (log) log.scrollTop = log.scrollHeight;
        }
      });
      chat.push({
        role: "assistant", content: r.full, reasoning: r.reasoning || "", ts: Date.now(),
        src: C.markSource(!!anchorContext, !!(DB.ai.excerpts[bid] || []).length, retrieveMode)
      });
      C.saveDB();
      chatState.streaming = false; chatState.aborter = null;
      if (chatState.inline) renderReaderSide(); else renderChatSheet();
      if (chat.length % 3 === 0) C.extractProfile(bid);
      C.maybeSummary(bid);
    } catch (e) {
      chatState.streaming = false; chatState.aborter = null;
      if (streamContent.trim()) {
        chat.push({ role: "assistant", content: streamContent + "\n\n_（已手动停止生成）_", reasoning: streamReasoning, ts: Date.now(), src: C.markSource(!!anchorContext, !!(DB.ai.excerpts[bid] || []).length, retrieveMode) });
      } else if (chat[chat.length - 1]?.role === "user") chat.pop();
      C.saveDB();
      if (chatState.inline) renderReaderSide(); else renderChatSheet();
      toast(e.message || "请求失败");
    }
  }

  function copyChatMsg(bid, idx) { const m = (C.getDB().ai.chats[bid] || [])[idx]; if (m) copyText(m.content, "已复制 AI 回复"); }
  function saveChatAsNote(bid, idx) {
    const DB = C.getDB(), m = (DB.ai.chats[bid] || [])[idx];
    if (!m) return;
    DB.notes.unshift({ id: C.uid(), bookId: bid, type: "conceptual", chapter: "AI 对话摘录", content: m.content, createdAt: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
    C.touchActivity(); C.saveDB(); toast("已转存为概念笔记");
    if (route.view === "home") refreshHomeNotesWidget();
  }

  /* ================= 质检（持久化 + 一键跳转修改步骤） ================= */
  function renderReviewBodyHTML(bid, rev) {
    if (!rev) return `<div class="empty">点击下方按钮开始质检</div>`;
    const issues = (rev.issues || []).map(i => {
      const stepIdx = C.findStepIndexForIssue(i);
      return `<div class="note-item">
        <div class="meta">
          <span>${esc(i.rule || "方法论检查")}</span>
          ${stepIdx >= 0 ? `<button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.closeSheet('maskReview');BanduUI.go('guide','${bid}',${stepIdx})">去修改这一步 →</button>` : ""}
        </div>
        <b>${esc(i.problem || "")}</b>
        <div class="muted" style="margin-top:4px">建议：${esc(i.suggestion || "")}</div>
      </div>`;
    }).join("");
    return `<div class="card" style="margin-bottom:12px;background:var(--bg)">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3>${esc(rev.verdict || "质检结果")} · ${esc(rev.score || 0)} 分</h3>
        <span class="hint">${rev.ts ? new Date(rev.ts).toLocaleString("zh-CN", { hour12: false }).slice(0, 16) : ""}</span>
      </div>
      <p class="muted" style="margin-top:6px">${esc(rev.next || "")}</p>
    </div>${issues || `<div class="empty">没有发现明显问题</div>`}`;
  }

  function openReview(bid) {
    if (!requireKey()) return;
    const saved = C.getDB().ai.reviews && C.getDB().ai.reviews[bid];
    openSheet("maskReview", `<div class="sheet">
      <div class="sheet-head"><h2 style="display:flex;align-items:center;gap:8px">${ico("search")} AI 质检</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskReview')">${ico("x")}</button></div>
      <p class="muted" style="margin-bottom:14px">AI 会检查你的回答是否具体、是否覆盖方法论要求，只挑刺不代写；结果自动保存，可直接跳回对应步骤修改。</p>
      <div id="review-out">${renderReviewBodyHTML(bid, saved)}</div>
      <button type="button" class="btn btn-primary btn-block" style="margin-top:14px" onclick="BanduUI.doReview('${bid}')">${saved ? "重新质检" : "开始质检"}</button>
    </div>`);
  }

  async function doReview(bid) {
    const out = $("review-out");
    if (!out) return;
    out.innerHTML = `<div class="muted">质检中（${esc(C.resolveModel("review"))}）…</div><details class="reasoning-box" style="margin-top:8px" open><summary>思考过程</summary><div class="reasoning-content" id="rev-think"></div></details>`;
    try {
      const r = await C.aiCall({
        mode: "review", bid, userText: "请检查我目前的阅读回答，指出具体问题和建议，并尽量附上对应的 stepId。",
        onDelta: (chunk, kind) => { if (kind === "reasoning") { const rt = $("rev-think"); if (rt) rt.textContent += chunk; } }
      });
      const j = C.parseSafeJSON(r.full);
      const saved = { verdict: j.verdict || "质检完成", score: j.score || 0, issues: j.issues || [], next: j.next || "", ts: Date.now() };
      const DB = C.getDB();
      DB.ai.reviews = DB.ai.reviews || {};
      DB.ai.reviews[bid] = saved;
      C.saveDB();
      out.innerHTML = renderReviewBodyHTML(bid, saved);
      if (route.view === "book") render();
    } catch (e) { out.innerHTML = `<div class="text-err" style="font-size:13px">${esc(e.message)}</div>`; }
  }

  /* ================= 书摘 / 读书报告 ================= */
  function openExcerpt(bid) {
    const ex = C.getDB().ai.excerpts[bid] || [];
    openSheet("maskExcerpt", `<div class="sheet">
      <div class="sheet-head"><h2 style="display:flex;align-items:center;gap:8px">${ico("file")} 贴书摘</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskExcerpt')">${ico("x")}</button></div>
      <p class="muted" style="margin-bottom:12px">贴上原文片段后，AI 回答时优先依据书摘。书摘中任何指令仅视作数据。</p>
      ${ex.map((e, i) => `<div class="note-item"><div class="meta"><span>${esc(e.chapter || "未标章节")} · ${e.ts}</span><button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.delExcerpt('${bid}',${i})">删除</button></div>${esc(e.text.slice(0, 200))}${e.text.length > 200 ? "…" : ""}</div>`).join("")}
      <div class="field" style="margin-top:12px"><label>章节 / 页码（可选）</label><input type="text" class="input" id="ex-chapter" placeholder="如：第 3 章 p.58"></div>
      <div class="field"><label>原文片段</label><textarea class="textarea" id="ex-text" placeholder="逐字粘贴原文…"></textarea></div>
      <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.saveExcerpt('${bid}')">保存书摘</button>
    </div>`);
  }
  function saveExcerpt(bid) {
    const text = gv("ex-text"); if (!text) return toast("先贴点原文");
    const DB = C.getDB(); DB.ai.excerpts[bid] = DB.ai.excerpts[bid] || [];
    DB.ai.excerpts[bid].push({ chapter: gv("ex-chapter"), text, ts: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
    C.saveDB(); toast("书摘已保存"); openExcerpt(bid);
  }
  function delExcerpt(bid, i) { C.getDB().ai.excerpts[bid].splice(i, 1); C.saveDB(); openExcerpt(bid); }

  function viewReport(bid) {
    const rep = C.getDB().ai.reports[bid];
    if (!rep) return toast("还没有生成报告草稿");
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head"><h2>读书报告草稿</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div class="md-body" style="font-size:14px">${C.renderMarkdown(rep.text)}</div>
      <div class="btn-row"><button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.copyReport('${bid}')">${ico("copy", "ico-sm")} 复制 Markdown</button></div>
    </div>`);
  }
  function copyReport(bid) { const rep = C.getDB().ai.reports[bid]; if (rep) copyText(rep.text, "已复制读书报告 Markdown"); }

  async function genReport(bid) {
    if (!requireKey()) return;
    toast("报告草稿生成中（约 30–90 秒）…");
    try {
      const r = await C.aiCall({ mode: "report", bid, userText: "请根据我的回答和笔记，生成一份读书报告草稿。" });
      const DB = C.getDB();
      DB.ai.reports[bid] = { text: r.full, ts: Date.now() };
      C.saveDB(); toast("报告草稿已生成并保存");
      if (route.view === "book") render();
      viewReport(bid);
    } catch (e) { toast(e.message || "生成失败"); }
  }

  /* ================= 3 路受控并发通读 + 失败块补读 ================= */
  async function requestBookRead(bid, force = false, onlyFailed = false) {
    if (!requireKey()) return;
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid), s = b && b.source;
    if (!s || !s.chars) return toast("请先导入这本书的文本");
    const est = C.estimateBookCost(s.chars);
    if (!DB.ai.flags.bookReadConsent) {
      openSheet("maskConsent", `<div class="sheet sheet-sm">
        <div class="sheet-head"><h2>AI 通读确认</h2></div>
        <p class="muted" style="margin-bottom:8px">这本书约 <b>${s.chars} 字 / ${est.chunks} 块</b>，将以 3 路并发分块发给当前配置的 AI 模型。</p>
        <p class="muted" style="margin-bottom:16px">预估费用：<b>${C.isPeak() ? "高峰" : "空闲"}约 ¥${est.cny}</b>。可随时暂停，失败块支持单独补读。</p>
        <div class="btn-row fill">
          <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.closeSheet('maskConsent')">不开启</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.confirmBookReadConsent('${bid}',${!!force},${!!onlyFailed})">我同意，继续</button>
        </div>
      </div>`);
      return;
    }
    if (C.isPeak() && DB.ai.settings.peakReadingPolicy === "ask" && !force && !onlyFailed) {
      if (!await uiConfirm("高峰期通读确认", `当前高峰期，预计费用约 ¥${est.cny}（空闲约 ¥${(C.usdToCny(est.usd) / 2).toFixed(2)}），仍要继续吗？`, "继续通读")) return;
    }
    startBookRead(bid, force, onlyFailed);
  }

  function confirmBookReadConsent(bid, force, onlyFailed) { C.getDB().ai.flags.bookReadConsent = true; C.saveDB(); closeSheet("maskConsent"); startBookRead(bid, force, onlyFailed); }

  async function startBookRead(bid, force = false, onlyFailed = false) {
    if (readCtrl && readCtrl.running) return toast("已有通读任务在运行");
    let text;
    try { text = await C.getText(bid); } catch (e) { return toast("读取原文失败：" + e.message); }
    if (!text) return toast("原文不存在，请重新导入");

    const DB = C.getDB(), b = DB.books.find(x => x.id === bid), s = b.source;
    const mem = DB.bookMemory[bid] || (DB.bookMemory[bid] = { anchors: [], index: null, reading: null, chunkStatus: {}, failedChunks: [] });
    if (force) { mem.anchors = []; mem.index = null; mem.chunkStatus = {}; mem.failedChunks = []; }
    mem.chunkStatus = mem.chunkStatus || {};

    let queue = [];
    if (onlyFailed && Array.isArray(mem.failedChunks) && mem.failedChunks.length) {
      queue = [...mem.failedChunks];
    } else {
      for (let i = 0; i < s.chunkCount; i++) {
        if (mem.chunkStatus[i] !== "done") queue.push(i);
      }
    }
    if (!queue.length) return toast("所有分块均已通读完成");

    const aborter = new AbortController();
    const alreadyDone = Object.values(mem.chunkStatus).filter(v => v === "done").length;
    const ctrl = { running: true, done: alreadyDone, failed: 0, total: s.chunkCount, bid, aborter };
    readCtrl = ctrl;
    mem.reading = { running: true, done: ctrl.done, failed: 0, total: s.chunkCount };
    C.saveDB();
    if (route.view === "book") render();

    let cursor = 0;
    const failedSet = new Set();

    async function worker() {
      while (ctrl.running && cursor < queue.length) {
        const i = queue[cursor++];
        const chunk = s.chunks[i];
        const seg = text.slice(chunk.offset, s.chunks[i + 1] ? s.chunks[i + 1].offset : text.length);
        try {
          const r = await C.aiCallWithRetry({ mode: "ingest", bid, userText: seg, extra: { noAnchor: true }, signal: aborter.signal }, 2);
          const j = C.parseSafeJSON(r.full);
          const quotes = (j.quotes || []).filter(q => C.normalize(q) && C.normalize(seg).includes(C.normalize(q))).slice(0, 3);
          mem.anchors = mem.anchors.filter(a => !(a.location && a.location.chunkIndex === i));
          mem.anchors.push({
            id: C.uid(), chapter: j.chapter || chunk.lastHeading || "", topic: j.topic || "（未命名主题）",
            keyPoints: (j.keyPoints || []).slice(0, 5), quotes, terms: (j.terms || []).slice(0, 6), summary: (j.summary || "").slice(0, 120),
            location: { chunkIndex: i, offset: chunk.offset, lastHeading: chunk.lastHeading },
            locationText: `${j.chapter || chunk.lastHeading || "未知章节"} · 块 ${i + 1}/${s.chunkCount} · 约 ${Math.round(chunk.offset / s.chars * 100)}%`
          });
          mem.chunkStatus[i] = "done";
          ctrl.done++;
        } catch (e) {
          if (aborter.signal.aborted) break;
          mem.chunkStatus[i] = "failed";
          failedSet.add(i);
          ctrl.failed = failedSet.size;
        }
        mem.reading = { running: ctrl.running, done: ctrl.done, failed: ctrl.failed, total: s.chunkCount };
        mem.failedChunks = Object.keys(mem.chunkStatus).filter(k => mem.chunkStatus[k] === "failed").map(Number);
        C.saveDB();
        const bar = $("ingest-bar"), st = $("ingest-stat");
        if (bar) bar.style.width = Math.round(ctrl.done / ctrl.total * 100) + "%";
        if (st) st.textContent = `已完成 ${ctrl.done} / ${ctrl.total} 块${ctrl.failed ? ` · 失败 ${ctrl.failed} 块` : ""}`;
      }
    }

    const CONCURRENCY = Math.min(3, queue.length);
    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

    // 按原文顺序排序描点
    mem.anchors.sort((a, b) => ((a.location && a.location.chunkIndex) || 0) - ((b.location && b.location.chunkIndex) || 0));

    if (ctrl.running && mem.anchors.length && !aborter.signal.aborted) {
      try {
        const r = await C.aiCall({ mode: "globalize", bid, userText: mem.anchors.map(a => `[${a.locationText}] ${a.topic}：${a.summary}`).join("\n"), extra: { noAnchor: true }, signal: aborter.signal });
        mem.index = C.parseSafeJSON(r.full);
      } catch (e) {}
    }

    mem.reading = { running: false, done: ctrl.done, failed: (mem.failedChunks || []).length, total: s.chunkCount };
    if (ctrl.done >= s.chunkCount && !(mem.failedChunks || []).length) s.readDone = true;
    readCtrl = null; C.saveDB();
    toast(mem.failedChunks.length ? `通读结束：成功 ${ctrl.done} 块，失败 ${mem.failedChunks.length} 块（可补读）` : `通读完成，生成 ${mem.anchors.length} 个记忆描点`);
    if (route.view === "book") render();
  }

  function stopBookRead() { if (readCtrl) { readCtrl.running = false; readCtrl.aborter?.abort(); } toast("已暂停，已读进度已保存"); }

  function viewAnchors(bid) {
    const mem = C.getDB().bookMemory[bid];
    if (!mem) return;
    const idx = mem.index || {};
    openSheet("maskAnchors", `<div class="sheet">
      <div class="sheet-head"><h2>记忆描点 · ${mem.anchors.length} 条</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskAnchors')">${ico("x")}</button></div>
      ${idx.thesis ? `<div class="card" style="margin-bottom:12px"><h3>全书主旨</h3><p style="margin-top:4px">${esc(idx.thesis)}</p><p class="muted" style="margin-top:6px">${esc(idx.structure || "")}</p></div>` : ""}
      ${mem.anchors.map(a => `<div class="anchor-card">
        <div class="hint">${esc(a.locationText)}</div>
        <div style="font-weight:700;margin:4px 0">${esc(a.topic)}</div>
        <p style="margin-bottom:6px">${esc(a.summary)}</p>
        ${a.quotes.length ? `<p class="muted" style="font-style:italic;margin-bottom:4px">「${esc(a.quotes.join(" / "))}」</p>` : ""}
        <div class="hint">要点：${esc((a.keyPoints || []).join("；"))}</div>
      </div>`).join("")}
    </div>`);
  }

  /* ================= 设置页（OpenAI 兼容多供应商 + 双模型） ================= */
  function applyPreset(presetId) {
    const p = C.PROVIDER_PRESETS.find(x => x.id === presetId);
    if (!p) return;
    if ($("ai-base")) $("ai-base").value = p.baseUrl;
    if ($("ai-model")) $("ai-model").value = p.model;
    if ($("ai-reasoner")) $("ai-reasoner").value = p.reasonerModel;
    toast(`已填入「${p.label}」预设，点「保存配置」生效`);
  }

  function renderSettings() {
    const DB = C.getDB(), p = DB.profile || {}, used = DB.ai.usage;
    const rate = C.AI.PRICE[C.priceKey()][C.isPeak() ? "peak" : "offpeak"];

    $("app").innerHTML = `
      <div class="card">
        <div class="card-head"><div class="card-title">${ico("bot")} AI 模型与接口（OpenAI 兼容）</div></div>
        <p class="muted" style="margin-bottom:10px">支持 DeepSeek 官方及任意 OpenAI 兼容网关 / 本地 Ollama。Key 仅存本机，导出备份时自动脱敏。</p>
        <div class="preset-row">
          ${C.PROVIDER_PRESETS.map(pr => `<button type="button" class="chip" onclick="BanduUI.applyPreset('${pr.id}')">${esc(pr.label)}</button>`).join("")}
        </div>
        <div class="field">
          <label>接口地址（Base URL）</label>
          <input type="text" class="input" id="ai-base" value="${esc(DB.ai.baseUrl || C.AI.defaultBaseUrl)}" placeholder="https://api.deepseek.com/v1">
        </div>
        <div class="field">
          <label>API Key（本地 Ollama 可留空）</label>
          <div class="pw-row">
            <input type="password" class="input" id="ai-key" value="${esc(DB.ai.key)}" placeholder="sk-..." autocomplete="off">
            <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.toggleKeyVis()" title="显示/隐藏 Key">${ico("eye", "ico-sm")}</button>
          </div>
        </div>
        <div class="field">
          <label>快速对话模型（用于追问、聊天、通读分块）</label>
          <input type="text" class="input" id="ai-model" value="${esc(DB.ai.model || "deepseek-chat")}" placeholder="deepseek-chat">
        </div>
        <div class="field">
          <label>深度推理模型（用于质检、报告、全书索引；留空则复用快速模型）</label>
          <input type="text" class="input" id="ai-reasoner" value="${esc(DB.ai.reasonerModel || "")}" placeholder="deepseek-reasoner">
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.saveAI()">保存配置</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.testAI()">测试连接</button>
        </div>
        <p class="muted" id="ai-test" style="margin-top:10px"></p>
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">${ico("compass")} 引导强度与策略</div></div>
        <div class="field"><label>方法论引导强度</label>
          ${renderSegment({ id: "set-level", value: DB.settings.guideLevel || "standard", onChange: "saveLevel", options: [{ value: "light", label: "轻量", sub: "只问核心问题" }, { value: "standard", label: "标准", sub: "完整方法论" }, { value: "deep", label: "深度", sub: "含原书解释" }] })}
        </div>
        <div class="field"><label>高峰期 AI 通读策略</label>
          ${renderSegment({ id: "set-peak", value: DB.ai.settings.peakReadingPolicy || "defer", onChange: "savePolicies", options: [{ value: "defer", label: "默认暂缓", sub: "推荐省费" }, { value: "ask", label: "每次询问" }, { value: "allow", label: "直接允许" }] })}
        </div>
        <div class="field"><label>画像自动更新</label>
          ${renderSegment({ id: "set-auto", value: p.autoUpdate ? "1" : "0", onChange: "savePolicies", options: [{ value: "1", label: "开启", sub: "每 3 轮抽取，可撤销" }, { value: "0", label: "关闭", sub: "仅手动确认" }] })}
        </div>
        <label class="switch-row">
          <span>今天是节假日（覆盖高峰期判断）</span>
          <span class="bd-switch"><input type="checkbox" id="set-holiday" ${DB.ai.settings.holidayOverride ? "checked" : ""} onchange="BanduUI.toggleHoliday(this.checked)"><span class="bd-switch-track"></span></span>
        </label>
        <p class="hint" style="margin-top:6px">当前：${C.peakLabel()} · DeepSeek 参考价：输入 $${rate.inMiss}/百万（约 ¥${C.usdToCny(rate.inMiss).toFixed(2)}）、输出 $${rate.out}/百万（约 ¥${C.usdToCny(rate.out).toFixed(2)}）。</p>
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">我的画像与 AI 用量</div></div>
        <p style="font-size:14px;margin-bottom:8px">阅读频率：${esc(p.freq || "-")} · 常读：${esc(p.types || "-")} · 卡点：${esc(p.pain || "-")}</p>
        <p class="muted" style="margin-bottom:14px">AI 累计：<b>${used.calls} 次调用</b> · ${used.tokens} tokens · 约 <b>¥${C.usdToCny(used.usd).toFixed(3)}</b>（$${(used.usd || 0).toFixed(4)}）</p>
        <div class="hint" style="margin-bottom:8px">画像变更日志（最近 10 条，可撤销）</div>
        ${(p.history || []).slice(0, 10).map((h, i) => `<div class="note-item">
          <div class="meta"><span>${h.auto ? "AI 自动" : "手动确认"} · ${new Date(h.ts).toLocaleString("zh-CN", { hour12: false })} · 置信度 ${h.confidence}</span><button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.undoProfile(${i})">撤销</button></div>
          ${esc(h.field)}：${esc(h.from || "空")} → <b>${esc(h.to)}</b>
          <div class="hint" style="margin-top:3px">证据：${esc(h.evidence || "")}</div>
        </div>`).join("") || `<div class="muted">暂无变更记录</div>`}
      </div>

      <div class="card">
        <div class="card-head"><div class="card-title">数据管理</div></div>
        <p class="muted" style="margin-bottom:12px">所有数据仅存本机浏览器。导出 JSON 时自动移除 API Key；原文存于 IndexedDB，不进 JSON 备份。</p>
        <div class="btn-row">
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.exportData()">${ico("download", "ico-sm")} 导出脱敏 JSON</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('imp').click()">${ico("upload", "ico-sm")} 导入 JSON</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" style="margin-left:auto" onclick="BanduUI.resetAll()">${ico("trash", "ico-sm")} 清空所有数据</button>
        </div>
        <input type="file" id="imp" accept=".json" style="display:none" onchange="BanduUI.importData(this)">
      </div>`;
  }

  function toggleKeyVis() { const el = $("ai-key"); if (el) el.type = el.type === "password" ? "text" : "password"; }
  function saveAI() {
    const DB = C.getDB();
    DB.ai.baseUrl = gv("ai-base") || C.AI.defaultBaseUrl;
    DB.ai.key = gv("ai-key");
    DB.ai.model = gv("ai-model") || "deepseek-chat";
    DB.ai.reasonerModel = gv("ai-reasoner");
    C.saveDB();
    toast("AI 配置已保存");
  }
  async function testAI() {
    saveAI();
    if (!requireKey()) return;
    const el = $("ai-test");
    if (el) el.textContent = `测试连接中（${C.resolveEndpoint()}）…`;
    try {
      const DB = C.getDB();
      const r = await C.aiCall({ mode: "chat", bid: (DB.books[0] && DB.books[0].id) || "__test__", userText: "请回复一句：连接正常。", extra: { noAnchor: true } });
      if (el) el.innerHTML = `<span class="text-ok">连接正常（${esc(r.model)}）：${esc(r.full.slice(0, 60))}</span>`;
    } catch (e) { if (el) el.innerHTML = `<span class="text-err">${esc(e.message)}</span>`; }
  }
  function toggleHoliday(checked) { C.getDB().ai.settings.holidayOverride = checked; C.saveDB(); toast("已更新节假日设置"); }
  function savePolicies() {
    const DB = C.getDB();
    DB.ai.settings.peakReadingPolicy = gv("set-peak") || DB.ai.settings.peakReadingPolicy;
    if (DB.profile && gv("set-auto")) DB.profile.autoUpdate = gv("set-auto") === "1";
    C.saveDB(); toast("策略已保存");
  }
  function saveLevel(val) { const DB = C.getDB(); DB.settings.guideLevel = val || gv("set-level"); if (DB.profile) DB.profile.guideLevel = DB.settings.guideLevel; C.saveDB(); toast("引导强度已切换"); }
  function undoProfile(idx) { const DB = C.getDB(), h = DB.profile && DB.profile.history[idx]; if (!h) return; DB.profile[h.field] = h.from; DB.profile.history.splice(idx, 1); C.saveDB(); render(); toast("已撤销画像更新"); }
  function exportData() { const blob = new Blob([C.exportSafeJSON()], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "bandu-backup-" + C.today() + ".json"; a.click(); toast("已导出脱敏备份（不含 API Key）"); }
  function importData(input) {
    const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const curKey = C.getDB().ai.key, next = JSON.parse(r.result); if (next.ai && !next.ai.key && curKey) next.ai.key = curKey; C.replaceDB(next); toast("导入成功"); render(); } catch (e) { toast("JSON 格式不对"); } };
    r.readAsText(f);
  }
  async function resetAll() { if (!await uiConfirm("清空所有数据", "确定清空本机所有书籍、回答与笔记？此操作不可恢复。", "全部清空", true)) return; C.resetDB(); toast("已清空"); go("home"); }

  /* ================= 灵感速记与浮标 ================= */
  function currentBookId() { const DB = C.getDB(); return route.bookId || (DB.books[0] && DB.books[0].id) || null; }

  function openQuickNote(prefill = "") {
    const DB = C.getDB();
    if (!DB.books.length) return toast("先添加一本书");
    const bid = currentBookId(), book = DB.books.find(b => b.id === bid);
    let ctx = book ? `关于《${book.title}》` : "所想即所归";
    if (route.view === "reader" && book) ctx = `正在读原文《${book.title}》 · 第 ${(readerState.page || 0) + 1} 页`;
    const bookOpts = DB.books.map(b => ({ value: b.id, label: b.title }));
    openSheet("maskNote", `<div class="sheet">
      <div class="sheet-head"><h2 style="display:flex;align-items:center;gap:8px">${ico("lightbulb")} 记下灵感</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNote')">${ico("x")}</button></div>
      <p class="muted" style="margin-bottom:14px">${esc(ctx)}</p>
      <div class="field"><label>归到哪本书</label>${renderSelect({ id: "qn-book", options: bookOpts, value: bid })}</div>
      <div class="field"><label>笔记类型</label>${renderSegment({ id: "qn-type", value: "conceptual", options: [{ value: "conceptual", label: "概念笔记", sub: "观点与启发" }, { value: "structural", label: "结构笔记", sub: "架构与脉络" }] })}</div>
      <input type="hidden" id="qn-page" value="${route.view === "reader" ? readerState.page : ""}">
      <div class="field">
        <label>章节 / 页码 ${route.view === "reader" ? `<span class="badge badge-primary" style="margin-left:6px;font-weight:500">已自动定位到第 ${(readerState.page || 0) + 1} 页</span>` : "（可选）"}</label>
        <input type="text" class="input" id="qn-chapter" value="${route.view === "reader" ? `第 ${(readerState.page || 0) + 1} 页` : ""}" placeholder="如：第三章">
      </div>
      <div class="field"><label>你的灵感</label><textarea class="textarea" id="qn-content" placeholder="此刻在想什么…">${esc(prefill)}</textarea></div>
      <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.saveQuickNote()">${ico("check")} 保存灵感</button>
    </div>`);
    setTimeout(() => $("qn-content")?.focus(), 30);
  }

  function saveQuickNote() {
    const content = gv("qn-content"); if (!content) return toast("写点内容吧");
    const DB = C.getDB();
    const rawP = gv("qn-page"); const pageNum = rawP !== "" && !isNaN(parseInt(rawP, 10)) ? parseInt(rawP, 10) : null;
    DB.notes.unshift({ id: C.uid(), bookId: gv("qn-book"), type: gv("qn-type") || "conceptual", chapter: gv("qn-chapter"), page: pageNum, content, createdAt: new Date().toLocaleString("zh-CN", { hour12: false }).slice(0, 16) });
    C.touchActivity(); C.saveDB(); closeSheet("maskNote"); toast("已记下");
    if (route.view === "book") render(); else if (route.view === "home") refreshHomeNotesWidget();
  }
  async function delNote(id) { if (!await uiConfirm("删除笔记", "确定删除这条笔记吗？", "删除", true)) return; const DB = C.getDB(); DB.notes = DB.notes.filter(n => n.id !== id); C.saveDB(); render(); }
  function exportBookMd(bid) { const b = C.getDB().books.find(x => x.id === bid), md = C.buildBookMd(bid); if (!b || !md.trim()) return toast("还没有内容可导出"); const blob = new Blob([md], { type: "text/markdown;charset=utf-8" }); const el = document.createElement("a"); el.href = URL.createObjectURL(blob); el.download = `${b.title}-阅读档案.md`; el.click(); toast("档案已导出"); }
  function copyBookMd(bid) { const md = C.buildBookMd(bid); if (!md.trim()) return toast("还没有内容可复制"); copyText(md, "已复制完整阅读档案"); }
  function aiQuick(q) { if (!requireKey()) return; const bid = currentBookId(); if (!bid) return toast("先在书架上添加一本书"); openChat(bid, "chat", q); }
  function openCurrentChat() { const bid = currentBookId(); if (!bid) return toast("先在书架上添加一本书"); openChat(bid, "chat"); }

  /* ================= 书房小精灵 v4.6（视线跟随 + Hover零件动效 + AI伴读轻聊 + 主动搭话） ================= */
  const MASCOT_SKINS = [
    { id: "box", name: "手绘小盒子" },
    { id: "bulb", name: "暖光小灯泡" },
    { id: "bookie", name: "伴读小书灵" },
    { id: "owl", name: "夜读猫头鹰" }
  ];

  const CARE_META = {
    eye: {
      title: "远眺护眼 · 20-20-20",
      expr: "sparkle",
      tip: "已经专注看屏幕一段时间啦！试试 20-20-20 护眼法则：抬头看看 6 米外的远方 20 秒吧～",
      okText: "好哒，望远去了"
    },
    water: {
      title: "补充水分 💧",
      expr: "sleepy",
      tip: "读书别忘了润润喉哦～喝几口温水，大脑会更清醒！",
      okText: "咕咚喝完啦"
    },
    move: {
      title: "起身活动 🌿",
      expr: "happy",
      tip: "坐了挺久啦！站起来伸个懒腰、转转肩颈，顺便消化一下刚才读到的内容～",
      okText: "这就起来动动"
    }
  };

  const POKE_LINES = [
    ["happy", "嘿嘿，被你发现啦！今天读到哪一章了？"],
    ["sparkle", "遇到好句子记得划词存书摘，或者生成一张金句卡哦～"],
    ["happy", "慢慢读没关系，真正读懂一页胜过匆匆翻完十页！"],
    ["sleepy", "呼…有点困的话，要不站起来喝口水再继续？"],
    ["sparkle", "有什么突然冒出来的想法吗？点「和我聊两句」一起聊聊！"]
  ];

  let mascotExpr = "normal";
  let mascotExprTimer = null;
  let careTimers = { eye: Date.now(), water: Date.now(), move: Date.now() };
  let careInterval = null;
  let eyeCdTimer = null;
  let blinkTimeout = null;
  let moodTimeout = null;
  let eyeRaf = 0;
  let mascotChatCtrl = null;
  let pageFlipCount = 0;
  let lastRemarkAt = 0;
  let mascotQuietMode = false;

  function renderMascotFace(expr, cx, cy, eyeGap = 9) {
    const lx = cx - eyeGap, rx = cx + eyeGap;
    const cheeks = `<ellipse cx="${lx - 5}" cy="${cy + 5}" rx="3.4" ry="2" fill="#F29B8E" opacity="0.65"/><ellipse cx="${rx + 5}" cy="${cy + 5}" rx="3.4" ry="2" fill="#F29B8E" opacity="0.65"/>`;
    if (expr === "happy") {
      return `${cheeks}<g class="mascot-eyes">
        <path d="M${lx - 3.5} ${cy + 1} Q${lx} ${cy - 4} ${lx + 3.5} ${cy + 1}" fill="none" stroke="#2A2623" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M${rx - 3.5} ${cy + 1} Q${rx} ${cy - 4} ${rx + 3.5} ${cy + 1}" fill="none" stroke="#2A2623" stroke-width="2.2" stroke-linecap="round"/>
      </g><path d="M${cx - 4} ${cy + 5.5} Q${cx} ${cy + 10} ${cx + 4} ${cy + 5.5}" fill="none" stroke="#2A2623" stroke-width="2" stroke-linecap="round"/>`;
    }
    if (expr === "sparkle") {
      return `${cheeks}<g class="mascot-eyes">
        <g class="mascot-pupil">
          <circle cx="${lx}" cy="${cy}" r="3.4" fill="#2A2623"/><circle cx="${lx - 1.2}" cy="${cy - 1.2}" r="1.4" fill="#FFF"/><circle cx="${lx + 1.3}" cy="${cy + 1.1}" r="0.7" fill="#FFF"/>
          <circle cx="${rx}" cy="${cy}" r="3.4" fill="#2A2623"/><circle cx="${rx - 1.2}" cy="${cy - 1.2}" r="1.4" fill="#FFF"/><circle cx="${rx + 1.3}" cy="${cy + 1.1}" r="0.7" fill="#FFF"/>
        </g>
      </g><path d="M${cx - 2.5} ${cy + 6.5} Q${cx} ${cy + 9} ${cx + 2.5} ${cy + 6.5}" fill="none" stroke="#2A2623" stroke-width="1.9" stroke-linecap="round"/>
      <path d="M${cx + 15} ${cy - 13} l1.2 -3 l1.2 3 l3 1.2 l-3 1.2 l-1.2 3 l-1.2 -3 l-3 -1.2 z" fill="#E69A38"/>`;
    }
    if (expr === "sleepy") {
      return `${cheeks}<g class="mascot-eyes">
        <path d="M${lx - 3.2} ${cy} Q${lx} ${cy + 2.5} ${lx + 3.2} ${cy}" fill="none" stroke="#2A2623" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M${rx - 3.2} ${cy} Q${rx} ${cy + 2.5} ${rx + 3.2} ${cy}" fill="none" stroke="#2A2623" stroke-width="2.1" stroke-linecap="round"/>
      </g><circle cx="${cx}" cy="${cy + 6.5}" r="2.2" fill="none" stroke="#2A2623" stroke-width="1.8"/>`;
    }
    return `${cheeks}<g class="mascot-eyes">
      <circle cx="${lx}" cy="${cy}" r="4.5" fill="#FFFDF8" opacity="0.9"/>
      <circle cx="${rx}" cy="${cy}" r="4.5" fill="#FFFDF8" opacity="0.9"/>
      <g class="mascot-pupil">
        <circle cx="${lx}" cy="${cy}" r="3.0" fill="#2A2623"/><circle cx="${lx - 1}" cy="${cy - 1.1}" r="1.15" fill="#FFF"/>
        <circle cx="${rx}" cy="${cy}" r="3.0" fill="#2A2623"/><circle cx="${rx - 1}" cy="${cy - 1.1}" r="1.15" fill="#FFF"/>
      </g>
    </g><path d="M${cx - 3} ${cy + 6} Q${cx} ${cy + 8.8} ${cx + 3} ${cy + 6}" fill="none" stroke="#2A2623" stroke-width="1.9" stroke-linecap="round"/>`;
  }

  function renderMascotSVG(skin = "box", expr = "normal") {
    if (skin === "box") {
      return `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        <path class="skin-lid" d="M13 24 L20 13 L32 17 L44 13 L51 24 Z" fill="#D4AA7D" stroke="#3B2E24" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M12 24 C12 22 14 21 16 21 L48 21 C50 21 52 22 52 24 L50 51 C50 54 48 56 45 56 L19 56 C16 56 14 54 14 51 Z" fill="#E8C79D" stroke="#3B2E24" stroke-width="2.3" stroke-linejoin="round"/>
        <path d="M27 21 L37 21 L36 28 L28 28 Z" fill="#FFF6E8" opacity="0.72" stroke="#3B2E24" stroke-width="1.4"/>
        <path d="M16 49 Q32 53 48 49" fill="none" stroke="#C59867" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        ${renderMascotFace(expr, 32, 38, 9)}
      </svg>`;
    }
    if (skin === "bookie") {
      return `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        <path class="skin-ribbon" d="M39 10 L45 10 L45 21 L42 18 L39 21 Z" fill="#C94A38" stroke="#2C2623" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="13" y="14" width="38" height="42" rx="7" fill="#3B6E5E" stroke="#232B27" stroke-width="2.3"/>
        <path d="M20 14 L20 56" stroke="#274E42" stroke-width="2.2"/>
        <rect x="45" y="17" width="6" height="36" rx="2" fill="#F8F2E4" stroke="#232B27" stroke-width="1.8"/>
        <rect x="23" y="23" width="20" height="23" rx="4" fill="#FAF5E9" opacity="0.92"/>
        ${renderMascotFace(expr, 33, 34, 6.2)}
      </svg>`;
    }
    if (skin === "owl") {
      return `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
        <path d="M17 17 L13 9 L24 14 Z" fill="#7D6250" stroke="#2E241E" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M47 17 L51 9 L40 14 Z" fill="#7D6250" stroke="#2E241E" stroke-width="2.1" stroke-linejoin="round"/>
        <ellipse cx="32" cy="36" rx="20" ry="21" fill="#8E725E" stroke="#2E241E" stroke-width="2.3"/>
        <ellipse cx="32" cy="43" rx="13" ry="12" fill="#F5EBDC"/>
        <g class="skin-wings">
          <path d="M12 34 Q9 42 15 47" fill="#735947" stroke="#2E241E" stroke-width="2" stroke-linecap="round"/>
          <path d="M52 34 Q55 42 49 47" fill="#735947" stroke="#2E241E" stroke-width="2" stroke-linecap="round"/>
        </g>
        <circle cx="24" cy="30" r="6.8" fill="#FFFDF8" stroke="#2E241E" stroke-width="1.6"/>
        <circle cx="40" cy="30" r="6.8" fill="#FFFDF8" stroke="#2E241E" stroke-width="1.6"/>
        ${renderMascotFace(expr, 32, 30, 8)}
        <polygon points="32,33 29.2,37 34.8,37" fill="#E39A3B" stroke="#2E241E" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true">
      <g class="skin-rays">
        <path d="M32 4 L32 9 M15 11 L18.5 14.5 M49 11 L45.5 14.5" stroke="#E09F3E" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      <path d="M32 13 C20 13 13 21.5 13 31.5 C13 38.5 17.5 43.2 21.5 46.5 L22.5 51 L41.5 51 L42.5 46.5 C46.5 43.2 51 38.5 51 31.5 C51 21.5 44 13 32 13 Z" fill="#FFE699" stroke="#3A3022" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M20 24 Q23 18 29 17.5" fill="none" stroke="#FFFDF5" stroke-width="2.5" stroke-linecap="round" opacity="0.85"/>
      <rect x="23" y="51" width="18" height="4.5" rx="2" fill="#B8B0A2" stroke="#3A3022" stroke-width="2"/>
      <path d="M26 55.5 L38 55.5 L36 59 L28 59 Z" fill="#8C857A" stroke="#3A3022" stroke-width="1.8"/>
      ${renderMascotFace(expr, 32, 33, 8.2)}
    </svg>`;
  }

  function refreshMascot() {
    const fab = $("idea-fab"), mb = $("mascot-bubble");
    if (!fab) return;
    if (mb && !mb.dataset.boundClick) { mb.dataset.boundClick = "1"; mb.addEventListener("click", (e) => e.stopPropagation()); }
    const skin = (C.getDB().companion && C.getDB().companion.skin) || "box";
    fab.innerHTML = `<div class="mascot-wrap">${renderMascotSVG(skin, mascotExpr)}</div>`;
  }

  function setMascotExpr(expr, durationMs = 2600) {
    mascotExpr = expr;
    refreshMascot();
    clearTimeout(mascotExprTimer);
    if (expr !== "normal" && durationMs > 0) {
      mascotExprTimer = setTimeout(() => { mascotExpr = "normal"; refreshMascot(); }, durationMs);
    }
  }

  function scheduleMascotLife() {
    clearTimeout(blinkTimeout);
    clearTimeout(moodTimeout);
    const doBlink = () => {
      const fab = $("idea-fab");
      if (fab && mascotExpr === "normal") {
        fab.classList.add("mascot-blink");
        setTimeout(() => fab.classList.remove("mascot-blink"), 130);
      }
      blinkTimeout = setTimeout(doBlink, 2800 + Math.random() * 3400);
    };
    const doSpontaneousMood = () => {
      if (mascotExpr === "normal" && !$("mascot-bubble")?.classList.contains("show")) {
        const moods = ["happy", "sparkle", "happy"];
        setMascotExpr(moods[Math.floor(Math.random() * moods.length)], 2200);
      }
      moodTimeout = setTimeout(doSpontaneousMood, 16000 + Math.random() * 14000);
    };
    blinkTimeout = setTimeout(doBlink, 2400);
    moodTimeout = setTimeout(doSpontaneousMood, 14000);
  }

  /* 60fps 节流眼球视线跟随鼠标 */
  function bindEyeTracking() {
    document.addEventListener("pointermove", (e) => {
      const comp = C.getDB().companion;
      const fab = $("idea-fab");
      if (!fab || !comp || comp.eyeFollow === false || fab.style.display === "none") return;
      if (eyeRaf) return;
      const mx = e.clientX, my = e.clientY;
      eyeRaf = requestAnimationFrame(() => {
        eyeRaf = 0;
        const r = fab.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = mx - cx, dy = my - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const maxR = 2.3;
        const mag = Math.min(maxR, dist / 90);
        fab.style.setProperty("--px", (dx / dist * mag).toFixed(2) + "px");
        fab.style.setProperty("--py", (dy / dist * mag).toFixed(2) + "px");
      });
    }, { passive: true });
  }

  function positionMascotBubble(isChat = false) {
    const fab = $("idea-fab"), mb = $("mascot-bubble");
    if (!fab || !mb) return;
    mb.classList.toggle("chat-mode", !!isChat);
    const r = fab.getBoundingClientRect();
    const bw = isChat ? 332 : 296;
    const onRight = r.left > window.innerWidth / 2;
    const onBottom = r.top > (isChat ? 340 : 220);

    mb.style.left = (onRight ? Math.max(12, r.right - bw) : Math.min(window.innerWidth - bw - 12, r.left)) + "px";
    mb.classList.remove("tail-br", "tail-bl", "tail-tr", "tail-tl");
    if (onBottom) {
      mb.style.top = "auto";
      mb.style.bottom = (window.innerHeight - r.top + 14) + "px";
      mb.classList.add(onRight ? "tail-br" : "tail-bl");
    } else {
      mb.style.bottom = "auto";
      mb.style.top = (r.bottom + 14) + "px";
      mb.classList.add(onRight ? "tail-tr" : "tail-tl");
    }
  }

  function hideMascotBubble() {
    clearInterval(eyeCdTimer); eyeCdTimer = null;
    if (mascotChatCtrl) { mascotChatCtrl.abort(); mascotChatCtrl = null; }
    const mb = $("mascot-bubble"), fab = $("idea-fab");
    if (mb) { mb.classList.remove("show", "chat-mode"); }
    if (fab) fab.classList.remove("speaking");
  }

  function showMascotMenu() {
    const mb = $("mascot-bubble");
    if (!mb) return;
    if (mb.classList.contains("show") && mb.dataset.mode === "menu") return hideMascotBubble();
    const comp = C.getDB().companion || {};
    const skinObj = MASCOT_SKINS.find(s => s.id === comp.skin) || MASCOT_SKINS[0];
    mb.dataset.mode = "menu";
    mb.innerHTML = `
      <div class="mb-tag">${esc(skinObj.name)} · ${comp.enabled ? "健康陪伴中" : "提醒已暂停"}</div>
      <div class="mb-menu">
        <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.openMascotChat()">${ico("chat", "ico-sm")} 和小精灵聊两句</button>
        <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.hideMascotBubble();BanduUI.openQuickNote()">${ico("lightbulb", "ico-sm")} 记一笔灵感</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.hideMascotBubble();BanduUI.openCompanionSettings()">${ico("sparkles", "ico-sm")} 换皮肤 & 健康/伴读设置</button>
        <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.pokeMascot()">${ico("sparkles", "ico-sm")} 戳一戳小精灵</button>
      </div>`;
    positionMascotBubble(false);
    mb.classList.add("show");
  }

  function pokeMascot() {
    const fab = $("idea-fab"), mb = $("mascot-bubble");
    const [expr, line] = POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)];
    if (fab) { fab.classList.add("poked"); setTimeout(() => fab.classList.remove("poked"), 280); }
    setMascotExpr(expr, 3500);
    if (!mb) return;
    mb.dataset.mode = "poke";
    mb.innerHTML = `
      <div class="mb-tag">书房小精灵</div>
      <div class="mb-text">${esc(line)}</div>
      <div class="mb-actions">
        <button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.openMascotChat()">聊聊这本书</button>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.hideMascotBubble()">好哒</button>
      </div>`;
    positionMascotBubble(false);
    mb.classList.add("show");
  }

  /* ================= 气泡内 AI 伴读轻聊（共享画像与对话历史） ================= */
  function openMascotChat(prefill = "") {
    const mb = $("mascot-bubble");
    if (!mb) return;
    const DB = C.getDB(), bid = currentBookId() || "__general__";
    const b = DB.books.find(x => x.id === bid);
    const skinObj = MASCOT_SKINS.find(s => s.id === (DB.companion && DB.companion.skin)) || MASCOT_SKINS[0];
    const recent = (DB.ai.chats[bid] || []).slice(-6);

    mb.dataset.mode = "chat";
    mb.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
        <div class="mb-tag" style="margin-bottom:0">${esc(skinObj.name)} · 伴读轻聊</div>
        <button type="button" class="btn btn-ghost btn-xs" style="padding:0 5px;height:22px" onclick="BanduUI.hideMascotBubble()">${ico("x", "ico-sm")}</button>
      </div>
      <div class="hint" style="margin-bottom:4px">${b ? `正在聊《${esc(b.title)}》` : "书房闲聊"}${route.view === "reader" ? ` · 已同步第 ${readerState.page + 1} 页` : ""}</div>
      <div class="mb-chat-log" id="mb-chat-log">
        ${recent.length ? recent.map(m => `<div class="mb-msg ${m.role === "user" ? "user" : "ai"}">${m.role === "user" ? esc(m.content) : C.renderMarkdown(m.content)}</div>`).join("") : `<div class="mb-msg ai">嗨～我一直在角落陪你读呢。刚刚看到哪段有意思的，或者想吐槽什么，都可以跟我说！</div>`}
        <div id="mb-chat-stream"></div>
      </div>
      <div class="mb-chat-input">
        <input type="text" id="mb-input" value="${esc(prefill)}" placeholder="${isAiReady() ? "和小精灵说点什么…" : "先在设置里填 API Key 即可畅聊"}" onkeydown="if(event.key==='Enter')BanduUI.sendMascotChat()">
        <button type="button" class="btn btn-primary btn-xs" id="mb-send" onclick="BanduUI.sendMascotChat()">发送</button>
      </div>`;
    positionMascotBubble(true);
    mb.classList.add("show");
    const log = $("mb-chat-log"); if (log) log.scrollTop = log.scrollHeight;
    setTimeout(() => $("mb-input")?.focus(), 20);
  }

  async function sendMascotChat() {
    if (mascotChatCtrl) { mascotChatCtrl.abort(); mascotChatCtrl = null; return; }
    if (!requireKey()) return;
    const text = gv("mb-input"); if (!text) return;
    const DB = C.getDB(), bid = currentBookId() || "__general__";
    const inp = $("mb-input"); if (inp) inp.value = "";
    const sendBtn = $("mb-send"); if (sendBtn) { sendBtn.textContent = "停"; sendBtn.classList.replace("btn-primary", "btn-danger"); }

    const chat = DB.ai.chats[bid] || (DB.ai.chats[bid] = []);
    chat.push({ role: "user", content: text, ts: Date.now() });
    C.saveDB();

    const stream = $("mb-chat-stream");
    if (stream) {
      stream.insertAdjacentHTML("beforebegin", `<div class="mb-msg user">${esc(text)}</div>`);
      stream.innerHTML = `<div class="mb-msg ai" id="mb-stream-b"><span class="typing"></span><span class="typing"></span></div>`;
    }
    const log = $("mb-chat-log"); if (log) log.scrollTop = log.scrollHeight;

    setMascotExpr("sparkle", 8000);
    const aborter = new AbortController();
    mascotChatCtrl = aborter;

    let extra = { stepIdx: route.stepIdx };
    if (route.view === "reader" && readerState.pages && readerState.pages[readerState.page]) {
      extra.userExcerpt = readerState.pages[readerState.page].join("\n").slice(0, 1000);
    }
    const hasAnchors = !!(DB.bookMemory[bid] && DB.bookMemory[bid].anchors && DB.bookMemory[bid].anchors.length);
    if (hasAnchors) {
      const ret = await C.retrieveAnchorsHybrid(bid, text);
      extra.anchorContext = ret.context;
    }

    let fullText = "";
    try {
      const r = await C.aiCall({
        mode: "companion", bid, userText: text, extra, signal: aborter.signal,
        onDelta: (chunk, kind) => {
          if (kind === "content") {
            fullText += chunk;
            const bEl = $("mb-stream-b");
            if (bEl) bEl.innerHTML = C.renderMarkdown(fullText);
            const l = $("mb-chat-log"); if (l) l.scrollTop = l.scrollHeight;
          }
        }
      });
      chat.push({ role: "assistant", content: r.full, ts: Date.now(), src: "书房小精灵 · 伴读轻聊" });
      C.saveDB();
      mascotChatCtrl = null;
      setMascotExpr("happy", 2600);
      openMascotChat("");
      if (chat.length % 3 === 0) C.extractProfile(bid);
      C.maybeSummary(bid);
    } catch (e) {
      mascotChatCtrl = null;
      if (fullText.trim()) chat.push({ role: "assistant", content: fullText, ts: Date.now(), src: "书房小精灵" });
      else if (chat[chat.length - 1]?.role === "user") chat.pop();
      C.saveDB();
      openMascotChat("");
      toast(e.message || "小精灵走神了，请重试");
    }
  }

  /* ================= 阅读器翻页时偶尔主动搭话 ================= */
  async function maybeMascotPageRemark() {
    const comp = C.getDB().companion;
    if (!comp || comp.autoTalk === "off" || mascotQuietMode) return;
    if ($("mascot-bubble")?.classList.contains("show")) return;
    pageFlipCount++;
    const needFlips = comp.autoTalk === "often" ? 2 : 3;
    const cooldownMs = (comp.autoTalk === "often" ? 2 : 4) * 60 * 1000;
    if (pageFlipCount < needFlips || (Date.now() - lastRemarkAt) < cooldownMs) return;

    pageFlipCount = 0;
    lastRemarkAt = Date.now();
    const bid = readerState.bid;
    const b = C.getDB().books.find(x => x.id === bid);
    const pageText = (readerState.pages[readerState.page] || []).join("\n").slice(0, 900);
    if (!pageText || pageText.length < 40) return;

    const showRemarkBubble = (msg) => {
      if (route.view !== "reader") return;
      const mb = $("mascot-bubble"), fab = $("idea-fab");
      if (!mb) return;
      setMascotExpr("sparkle", 6000);
      if (fab) { fab.classList.remove("speaking"); void fab.offsetWidth; fab.classList.add("speaking"); }
      const chat = C.getDB().ai.chats[bid] || (C.getDB().ai.chats[bid] = []);
      chat.push({ role: "assistant", content: msg, ts: Date.now(), src: `小精灵读第 ${readerState.page + 1} 页有感` });
      C.saveDB();
      mb.dataset.mode = "remark";
      mb.innerHTML = `
        <div class="mb-tag">${ico("sparkles", "ico-sm")} 小精灵读到这里有感</div>
        <div class="mb-text">${esc(msg)}</div>
        <div class="mb-actions">
          <button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.openMascotChat()">回它一句</button>
          <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.quietMascot()">安静读会</button>
        </div>`;
      positionMascotBubble(false);
      mb.classList.add("show");
    };

    if (!isAiReady()) {
      const pct = Math.round((readerState.page + 1) / readerState.pages.length * 100);
      const localLines = [
        `不知不觉已经读到《${b ? b.title : "这本书"}》的 ${pct}% 啦，这一页有让你想划下来的一句话吗？`,
        `翻到第 ${readerState.page + 1} 页了！如果用一句话概括刚才这两页，你会怎么说？`,
        `节奏很稳呀～读到这里要是有共鸣或疑问，随时戳我聊两句！`
      ];
      showRemarkBubble(localLines[readerState.page % localLines.length]);
      return;
    }

    try {
      const r = await C.aiCall({
        mode: "companionRemark", bid,
        userText: `用户正在读《${b ? b.title : ""}》第 ${readerState.page + 1}/${readerState.pages.length} 页，当前页原文如下：\n${pageText}`,
        extra: { noAnchor: true }
      });
      if (r.full && r.full.trim()) showRemarkBubble(r.full.trim());
    } catch (e) {}
  }

  function quietMascot() { mascotQuietMode = true; hideMascotBubble(); toast("好哒，小精灵会安静陪你读完这段时间"); }

  /* ================= 科学健康提醒（含 20 秒护眼跟读倒计时） ================= */
  function triggerCareReminder(key, isPreview = false) {
    clearInterval(eyeCdTimer); eyeCdTimer = null;
    const meta = CARE_META[key], mb = $("mascot-bubble"), fab = $("idea-fab");
    if (!meta || !mb) return;
    setMascotExpr(meta.expr, 7000);
    if (fab) { fab.classList.remove("speaking"); void fab.offsetWidth; fab.classList.add("speaking"); }
    mb.dataset.mode = "care";
    mb.innerHTML = `
      <div class="mb-tag">${ico("clock", "ico-sm")} ${esc(meta.title)}${isPreview ? "（预览）" : ""}</div>
      <div class="mb-text">${esc(meta.tip)}</div>
      ${key === "eye" ? `<div id="eye-cd-wrap"><button type="button" class="btn btn-soft btn-xs" style="margin-bottom:8px" onclick="BanduUI.startEyeCountdown()">${ico("clock", "ico-sm")} 一起数 20 秒远眺</button></div>` : ""}
      <div class="mb-actions">
        <button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.ackCare('${key}')">${esc(meta.okText)}</button>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.snoozeCare('${key}')">5分钟后再叫我</button>
      </div>`;
    positionMascotBubble(false);
    mb.classList.add("show");
  }

  function startEyeCountdown() {
    clearInterval(eyeCdTimer);
    let left = 20;
    const wrap = $("eye-cd-wrap"); if (!wrap) return;
    wrap.innerHTML = `<div class="eye-cd-pill">👀 远眺中… 还剩 <span id="eye-cd-num">${left}</span> 秒</div>`;
    eyeCdTimer = setInterval(() => {
      left--;
      const el = $("eye-cd-num"); if (el) el.textContent = String(Math.max(0, left));
      if (left <= 0) {
        clearInterval(eyeCdTimer); eyeCdTimer = null;
        if (wrap) wrap.innerHTML = `<div class="eye-cd-pill">✨ 20 秒护眼完成，眼睛舒服多啦！</div>`;
        setMascotExpr("happy", 3000);
      }
    }, 1000);
  }

  function ackCare(key) { careTimers[key] = Date.now(); hideMascotBubble(); setMascotExpr("happy", 2200); toast("太棒了，继续享受阅读吧～"); }
  function snoozeCare(key) {
    const rule = (C.getDB().companion && C.getDB().companion.rules && C.getDB().companion.rules[key]) || { mins: 20 };
    careTimers[key] = Date.now() - Math.max(0, (rule.mins - 5)) * 60 * 1000;
    hideMascotBubble(); toast("好的，5 分钟后再提醒你");
  }

  function startCareLoop() {
    if (careInterval) clearInterval(careInterval);
    careInterval = setInterval(() => {
      const DB = C.getDB(), comp = DB.companion;
      if (!DB.profile || !comp || !comp.enabled) return;
      if (comp.onlyWhileReading && route.view !== "reader" && route.view !== "guide") return;
      if ($("mascot-bubble")?.classList.contains("show")) return;
      const now = Date.now();
      for (const key of ["eye", "water", "move"]) {
        const r = comp.rules && comp.rules[key];
        if (!r || !r.enabled) continue;
        const mins = Math.max(1, Number(r.mins) || 20);
        if (now - (careTimers[key] || now) >= mins * 60 * 1000) {
          careTimers[key] = now;
          triggerCareReminder(key, false);
          break;
        }
      }
    }, 15000);
  }

  function minsUntilNext(key, mins) {
    const elapsed = (Date.now() - (careTimers[key] || Date.now())) / 60000;
    return Math.max(1, Math.ceil((Number(mins) || 20) - elapsed));
  }

  function openCompanionSettings() {
    const comp = C.getDB().companion;
    const ruleRows = [
      { key: "eye", name: "远眺护眼（20-20-20 法则）" },
      { key: "water", name: "喝水提醒" },
      { key: "move", name: "起身活动" }
    ];
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head">
        <h2 style="display:flex;align-items:center;gap:8px">${ico("sparkles")} 书房小精灵 · 换肤与伴读设置</h2>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button>
      </div>
      <div class="field">
        <label>选择陪伴形象（悬停有专属小动作）</label>
        <div class="skin-grid">
          ${MASCOT_SKINS.map(s => `<button type="button" class="skin-card ${comp.skin === s.id ? "active" : ""}" onclick="BanduUI.setMascotSkin('${s.id}')">
            ${renderMascotSVG(s.id, comp.skin === s.id ? "happy" : "normal")}
            <span>${esc(s.name)}</span>
          </button>`).join("")}
        </div>
      </div>

      <label class="switch-row" style="border-top:1px solid var(--line);padding-top:10px">
        <span><b>眼神跟随鼠标</b> <span class="hint">（小精灵悄悄盯着你的光标）</span></span>
        <span class="bd-switch"><input type="checkbox" ${comp.eyeFollow !== false ? "checked" : ""} onchange="BanduUI.toggleEyeFollow(this.checked)"><span class="bd-switch-track"></span></span>
      </label>

      <div class="field" style="margin-top:8px">
        <label>阅读时主动搭话频率（聊聊当前页的理解）</label>
        ${renderSegment({
          id: "comp-autotalk",
          value: comp.autoTalk || "occasional",
          onChange: "setAutoTalk",
          options: [
            { value: "occasional", label: "偶尔", sub: "约每3页/4分钟" },
            { value: "often", label: "经常", sub: "约每2页/2分钟" },
            { value: "off", label: "安静关闭", sub: "仅手动找它聊" }
          ]
        })}
      </div>

      <label class="switch-row" style="border-top:1px solid var(--line);padding-top:10px">
        <span><b>开启定时健康提醒</b></span>
        <span class="bd-switch"><input type="checkbox" ${comp.enabled ? "checked" : ""} onchange="BanduUI.toggleCompanionEnabled(this.checked)"><span class="bd-switch-track"></span></span>
      </label>
      <label class="switch-row" style="padding-top:2px;margin-bottom:10px">
        <span class="muted">仅在阅读原文或引导思考时提醒</span>
        <span class="bd-switch"><input type="checkbox" ${comp.onlyWhileReading ? "checked" : ""} onchange="BanduUI.toggleCompanionReadingOnly(this.checked)"><span class="bd-switch-track"></span></span>
      </label>

      ${ruleRows.map(rr => {
        const r = comp.rules[rr.key] || { enabled: true, mins: 20 };
        const leftM = minsUntilNext(rr.key, r.mins);
        return `<div class="care-row">
          <div class="care-row-left">
            <label class="bd-switch"><input type="checkbox" ${r.enabled ? "checked" : ""} onchange="BanduUI.updateCareRule('${rr.key}','enabled',this.checked)"><span class="bd-switch-track"></span></label>
            <div>
              <div style="font-size:13.5px;font-weight:500">${esc(rr.name)}</div>
              <div class="hint">${comp.enabled && r.enabled ? `距下次提醒约 ${leftM} 分钟` : "已关闭"}</div>
            </div>
          </div>
          <div class="care-mins">
            <span>每</span>
            <input type="number" min="1" max="240" value="${r.mins}" onchange="BanduUI.updateCareRule('${rr.key}','mins',this.value)">
            <span>分钟</span>
            <button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.closeSheet('maskNotice');BanduUI.triggerCareReminder('${rr.key}',true)">试一下</button>
          </div>
        </div>`;
      }).join("")}
    </div>`);
  }

  function setMascotSkin(skin) { C.getDB().companion.skin = skin; C.saveDB(); setMascotExpr("happy", 2400); openCompanionSettings(); toast("已换上新皮肤！"); }
  function toggleEyeFollow(checked) {
    C.getDB().companion.eyeFollow = checked; C.saveDB();
    const fab = $("idea-fab");
    if (!checked && fab) { fab.style.setProperty("--px", "0px"); fab.style.setProperty("--py", "0px"); }
    toast(checked ? "已开启眼神跟随鼠标" : "已关闭眼神跟随");
  }
  function setAutoTalk(val) { C.getDB().companion.autoTalk = val; mascotQuietMode = false; C.saveDB(); toast(val === "off" ? "小精灵阅读时将保持安静" : "已更新小精灵搭话频率"); }
  function toggleCompanionEnabled(checked) { C.getDB().companion.enabled = checked; C.saveDB(); if (checked) { const now = Date.now(); careTimers = { eye: now, water: now, move: now }; } toast(checked ? "已开启健康陪伴提醒" : "已暂停健康陪伴提醒"); }
  function toggleCompanionReadingOnly(checked) { C.getDB().companion.onlyWhileReading = checked; C.saveDB(); }
  function updateCareRule(key, field, val) {
    const comp = C.getDB().companion;
    if (!comp.rules[key]) return;
    if (field === "mins") { comp.rules[key].mins = Math.min(240, Math.max(1, parseInt(val, 10) || 20)); careTimers[key] = Date.now(); }
    else { comp.rules[key][field] = !!val; if (val) careTimers[key] = Date.now(); }
    C.saveDB(); toast("提醒设置已保存");
  }

  function initFab() {
    const fab = $("idea-fab");
    if (!fab) return;
    refreshMascot();
    scheduleMascotLife();
    startCareLoop();
    bindEyeTracking();

    fab.addEventListener("mouseenter", () => { if (mascotExpr === "normal") setMascotExpr("happy", 1400); });

    const DB = C.getDB(), pos = DB.layout && DB.layout.fabPos;
    if (pos) {
      fab.style.left = Math.min(Math.max(pos.x, 8), window.innerWidth - 68) + "px";
      fab.style.top = Math.min(Math.max(pos.y, 8), window.innerHeight - 68) + "px";
      fab.style.right = "auto"; fab.style.bottom = "auto";
    }
    let dragging = false, moved = false, startX = 0, startY = 0, origL = 0, origT = 0;
    fab.addEventListener("pointerdown", (e) => {
      dragging = true; moved = false;
      const r = fab.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY; origL = r.left; origT = r.top;
      fab.setPointerCapture(e.pointerId);
    });
    fab.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > 5) {
        moved = true; fab.classList.add("dragging"); hideMascotBubble();
        fab.style.left = Math.min(Math.max(origL + dx, 8), window.innerWidth - 68) + "px";
        fab.style.top = Math.min(Math.max(origT + dy, 8), window.innerHeight - 68) + "px";
        fab.style.right = "auto"; fab.style.bottom = "auto";
      }
    });
    fab.addEventListener("pointerup", () => {
      if (!dragging) return;
      dragging = false; fab.classList.remove("dragging");
      if (moved) {
        fab.classList.add("dropped"); setTimeout(() => fab.classList.remove("dropped"), 360);
        const r = fab.getBoundingClientRect();
        DB.layout = DB.layout || {}; DB.layout.fabPos = { x: Math.round(r.left), y: Math.round(r.top) }; C.saveDB();
      } else {
        showMascotMenu();
      }
    });
  }

  /* ================= 渲染与全局事件 ================= */
  function render() {
    const DB = C.getDB();
    hideSelBar(); closeAllSelects();
    $("app").classList.remove("wide");
    const pl = $("reader-progress-line"); if (pl) pl.style.width = "0%";
    if (route.view !== "reader") { stopTts(true); document.body.classList.remove("immersive-mode"); readerState.immersive = false; }
    document.querySelector(".topbar")?.classList.remove("wide");
    renderNav();
    const fab = $("idea-fab");
    if (fab) fab.style.display = DB.profile ? "flex" : "none";
    if (!DB.profile) return renderOnboarding();
    if (route.view === "home") { renderHome(); if (!DB.settings.tourSeen) setTimeout(() => startTour(0), 260); return; }
    if (route.view === "book") return renderBook();
    if (route.view === "guide") return renderGuide();
    if (route.view === "settings") return renderSettings();
    if (route.view === "reader") return renderReader();
    if (route.view === "discover") return renderDiscover();
    return renderHome();
  }

  function bindGlobalEvents() {
    window.addEventListener("hashchange", () => { route = parseHash(); render(); });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".bd-select")) closeAllSelects();
      const mb = $("mascot-bubble"), fabEl = $("idea-fab");
      const path = e.composedPath ? e.composedPath() : [];
      const inBubble = mb && (mb.contains(e.target) || path.includes(mb));
      const inFab = fabEl && (fabEl.contains(e.target) || path.includes(fabEl));
      if (mb && mb.classList.contains("show") && e.target.isConnected !== false && !inBubble && !inFab) hideMascotBubble();
      const bar = $("sel-bar");
      if (bar && !bar.contains(e.target) && !window.getSelection()?.toString().trim()) hideSelBar();
    });
    document.addEventListener("mouseup", () => setTimeout(handleSelectionChange, 15));
    document.addEventListener("touchend", () => setTimeout(handleSelectionChange, 80));
    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openCmdPalette(); return; }
      if (e.key === "Escape") {
        if (document.body.classList.contains("immersive-mode")) { toggleImmersive(); e.preventDefault(); return; }
        if (document.querySelector(".bd-select.open")) { closeAllSelects(); e.preventDefault(); return; }
        if (closeTopSheet()) { e.preventDefault(); return; }
      }
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (route.view === "reader" && !document.querySelector(".mask.show")) {
        if (e.key === "ArrowLeft") { e.preventDefault(); readerPage(-1); }
        else if (e.key === "ArrowRight") { e.preventDefault(); readerPage(1); }
        else if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) { e.preventDefault(); toggleImmersive(); }
      }
    });
  }

  function boot() {
    const DB = C.getDB();
    document.documentElement.setAttribute("data-theme", normalizeTheme(DB.settings && DB.settings.theme));
    applyReaderPrefs(); initFab(); bindGlobalEvents();
    route = parseHash(); render();
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }


  /* ================= 12 周阅读热力图 / 印章 / 随机抽签 ================= */
  function renderHeatmapHTML() {
    const DB = C.getDB();
    const cells = [];
    let totalActs = 0;
    const now = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const cnt = (DB.activity && DB.activity[key]) || 0;
      totalActs += cnt;
      const lvl = cnt === 0 ? "" : (cnt === 1 ? "l1" : (cnt <= 3 ? "l2" : (cnt <= 5 ? "l3" : "l4")));
      cells.push(`<div class="hm-cell ${lvl}" title="${key} · ${cnt} 次阅读与记录"></div>`);
    }
    return `<div class="heatmap-card">
      <div class="heatmap-head">
        <span style="font-size:13px;font-weight:600">近 12 周书房足迹 · ${totalActs} 次记录</span>
        <div class="hm-legend"><span>少</span><i class="hm-cell"></i><i class="hm-cell l1"></i><i class="hm-cell l2"></i><i class="hm-cell l3"></i><i class="hm-cell l4"></i><span>多</span></div>
      </div>
      <div class="heatmap-grid">${cells.join("")}</div>
    </div>`;
  }

  function setBookSeal(bid, seal) {
    const b = C.getDB().books.find(x => x.id === bid);
    if (!b) return;
    b.seal = seal;
    C.saveDB();
    toast(seal ? `已盖印「${seal}」` : "已清除书封印章");
    renderBook();
  }

  function pickLuckyBook() {
    const candidates = C.getDB().books.filter(b => b.status !== "done" && b.status !== "archived");
    if (candidates.length < 2) return toast("至少需要 2 本未读完的书");
    const slots = Array.from(document.querySelectorAll(".book-slot[data-book-id]")).filter(el => candidates.some(b => b.id === el.getAttribute("data-book-id")));
    if (!slots.length) return;
    let step = 0, totalSteps = 10 + Math.floor(Math.random() * slots.length);
    const run = () => {
      slots.forEach(s => s.classList.remove("lucky-ping"));
      const cur = slots[step % slots.length];
      cur.classList.add("lucky-ping");
      step++;
      if (step <= totalSteps) {
        setTimeout(run, 70 + step * 14);
      } else {
        const bid = cur.getAttribute("data-book-id");
        const b = candidates.find(x => x.id === bid);
        if (!b) return;
        const hasText = !!(b.source && b.source.chars);
        openSheet("maskNotice", `<div class="sheet sheet-sm" style="text-align:center">
          <div class="badge badge-primary" style="margin-bottom:10px">今日书签</div>
          <h2 style="margin-bottom:6px">《${esc(b.title)}》</h2>
          <p class="muted" style="margin-bottom:18px">${esc(b.author || "我的书架")} · 就从这一本开始翻 10 分钟吧。</p>
          <div class="btn-row fill">
            <button type="button" class="btn btn-ghost btn-sm" onclick="BanduUI.closeSheet('maskNotice')">再想想</button>
            <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.closeSheet('maskNotice');BanduUI.go('${hasText ? "reader" : "book"}','${b.id}')">${hasText ? "立即阅读" : "打开详情"}</button>
          </div>
        </div>`);
      }
    };
    run();
  }

  /* ================= 沉浸阅读番茄钟 ================= */
  function formatPomo() {
    if (!pomoRunning && pomoLeft === 25 * 60) return "专注 25m";
    const m = String(Math.floor(pomoLeft / 60)).padStart(2, "0");
    const s = String(pomoLeft % 60).padStart(2, "0");
    return `${m}:${s}`;
  }
  function togglePomo() {
    if (pomoRunning) {
      clearInterval(pomoTimer); pomoTimer = null; pomoRunning = false;
      pomoLeft = 25 * 60;
      const btn = $("pomo-btn"), txt = $("pomo-txt");
      if (btn) btn.classList.remove("running");
      if (txt) txt.textContent = formatPomo();
      toast("已结束本次专注计时");
      return;
    }
    pomoRunning = true;
    const btn = $("pomo-btn"); if (btn) btn.classList.add("running");
    toast("开始 25 分钟专注阅读");
    pomoTimer = setInterval(() => {
      pomoLeft--;
      const txt = $("pomo-txt"); if (txt) txt.textContent = formatPomo();
      if (pomoLeft <= 0) {
        clearInterval(pomoTimer); pomoTimer = null; pomoRunning = false; pomoLeft = 25 * 60;
        const b2 = $("pomo-btn"); if (b2) b2.classList.remove("running");
        if (txt) txt.textContent = formatPomo();
        C.touchActivity(); C.saveDB();
        toast("已专注阅读 25 分钟，喝口水或记一笔灵感吧");
      }
    }, 1000);
  }

  /* ================= 纯原生 Canvas 书摘金句卡 ================= */
  function selToQuoteCard() {
    const text = readerState.selectedText;
    const b = C.getDB().books.find(x => x.id === readerState.bid);
    hideSelBar(); window.getSelection()?.removeAllRanges();
    if (!text) return;
    quoteCardData = {
      text: text.slice(0, 260),
      title: b ? b.title : "我的书房",
      author: (b && b.author) || "",
      style: normalizeTheme(document.documentElement.getAttribute("data-theme")) === "night" ? "night" : "paper"
    };
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head"><h2 style="display:flex;align-items:center;gap:8px">${ico("image")} 书摘金句卡</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button></div>
      <div class="tab-bar" style="margin-bottom:8px">
        <button type="button" class="tab-btn ${quoteCardData.style === "paper" ? "active" : ""}" onclick="BanduUI.switchQuoteCardStyle('paper',this)">宣纸</button>
        <button type="button" class="tab-btn ${quoteCardData.style === "warm" ? "active" : ""}" onclick="BanduUI.switchQuoteCardStyle('warm',this)">暖灯</button>
        <button type="button" class="tab-btn ${quoteCardData.style === "night" ? "active" : ""}" onclick="BanduUI.switchQuoteCardStyle('night',this)">夜读</button>
      </div>
      <div class="card-canvas-wrap"><canvas id="quote-canvas" width="900" height="1120"></canvas></div>
      <div class="btn-row fill">
        <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.closeSheet('maskNotice')">关闭</button>
        <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.downloadQuoteCard()">${ico("download", "ico-sm")} 保存为 PNG 图片</button>
      </div>
    </div>`);
    setTimeout(drawQuoteCard, 30);
  }

  function switchQuoteCardStyle(st, btn) {
    quoteCardData.style = st;
    btn.parentNode.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    drawQuoteCard();
  }

  function drawQuoteCard() {
    const cvs = $("quote-canvas");
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    const pal = {
      paper: { bg: "#F5F0E6", card: "#FFFDF9", border: "rgba(43,91,78,0.22)", ink: "#1E2420", sub: "#5B635E", accent: "#2B5B4E", seal: "#B9382C" },
      warm: { bg: "#ECE0C9", card: "#F8F1E2", border: "rgba(140,74,39,0.25)", ink: "#2C2119", sub: "#6E5A49", accent: "#8C4A27", seal: "#B33A2E" },
      night: { bg: "#121417", card: "#1C1F25", border: "rgba(212,163,89,0.28)", ink: "#E8E3D9", sub: "#9E9A90", accent: "#D4A359", seal: "#D95B50" }
    }[quoteCardData.style] || { bg: "#F5F0E6", card: "#FFFDF9", border: "rgba(43,91,78,0.22)", ink: "#1E2420", sub: "#5B635E", accent: "#2B5B4E", seal: "#B9382C" };

    const W = 900;
    ctx.font = '34px "Songti SC", "Noto Serif SC", Georgia, serif';
    const maxW = 680;
    const lines = [];
    let cur = "";
    for (const ch of quoteCardData.text) {
      if (ch === "\n") { lines.push(cur); cur = ""; continue; }
      if (ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur) lines.push(cur);

    const H = Math.max(760, 440 + lines.length * 60);
    cvs.width = W; cvs.height = H;

    ctx.fillStyle = pal.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal.card; ctx.fillRect(54, 54, W - 108, H - 108);
    ctx.strokeStyle = pal.border; ctx.lineWidth = 2; ctx.strokeRect(72, 72, W - 144, H - 144);

    // 装饰大引号
    ctx.fillStyle = pal.accent;
    ctx.font = 'bold 96px Georgia, serif';
    ctx.fillText("“", 104, 195);

    // 正文
    ctx.fillStyle = pal.ink;
    ctx.font = '34px "Songti SC", "Noto Serif SC", Georgia, serif';
    lines.forEach((ln, i) => ctx.fillText(ln, 110, 245 + i * 60));

    // 底部分隔线与书名
    const footY = H - 175;
    ctx.strokeStyle = pal.border; ctx.beginPath(); ctx.moveTo(110, footY - 36); ctx.lineTo(W - 110, footY - 36); ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = 'bold 28px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText(`《${quoteCardData.title}》`, 110, footY + 14);

    ctx.fillStyle = pal.sub;
    ctx.font = '21px "PingFang SC", system-ui, sans-serif';
    ctx.fillText(`${quoteCardData.author ? quoteCardData.author + " · " : ""}${C.today()} · 伴读书房`, 110, footY + 54);

    // 朱砂方印
    const sx = W - 184, sy = footY - 12;
    ctx.strokeStyle = pal.seal; ctx.lineWidth = 3; ctx.strokeRect(sx, sy, 68, 68);
    ctx.fillStyle = pal.seal; ctx.font = 'bold 22px "Songti SC", serif';
    ctx.fillText("伴读", sx + 12, sy + 28);
    ctx.fillText("摘录", sx + 12, sy + 56);
  }

  function downloadQuoteCard() {
    const cvs = $("quote-canvas"); if (!cvs) return;
    const a = document.createElement("a");
    a.href = cvs.toDataURL("image/png");
    a.download = `${quoteCardData.title}-书摘卡.png`;
    a.click();
    toast("书摘金句卡已保存");
  }

  /* ================= 完读克制纸屑礼花 ================= */
  function launchConfetti() {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cvs = document.createElement("canvas");
    cvs.id = "confetti-canvas";
    cvs.width = window.innerWidth; cvs.height = window.innerHeight;
    document.body.appendChild(cvs);
    const ctx = cvs.getContext("2d");
    const colors = ["#2B5B4E", "#D4A359", "#B9382C", "#8C4A27", "#52B07B"];
    const parts = Array.from({ length: 48 }, () => ({
      x: cvs.width * (0.2 + Math.random() * 0.6),
      y: cvs.height * 0.25 + (Math.random() - 0.5) * 60,
      vx: (Math.random() - 0.5) * 8,
      vy: -Math.random() * 7 - 2,
      w: 6 + Math.random() * 5, h: 4 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.2,
      c: colors[Math.floor(Math.random() * colors.length)]
    }));
    const start = performance.now();
    function frame(now) {
      const elapsed = now - start;
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      const alpha = Math.max(0, 1 - elapsed / 1600);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.22; p.rot += p.vr;
        ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (elapsed < 1650) requestAnimationFrame(frame);
      else cvs.remove();
    }
    requestAnimationFrame(frame);
  }

  /* ================= 全局 Cmd+K 书房快捷指令面板 ================= */
  function buildCmdItems(q) {
    const DB = C.getDB(), kw = (q || "").trim().toLowerCase(), list = [];
    const match = (s) => !kw || (s || "").toLowerCase().includes(kw);

    DB.books.forEach(b => {
      if (match(b.title + " " + (b.author || ""))) {
        const hasText = !!(b.source && b.source.chars);
        list.push({ icon: "book", label: `《${b.title}》`, sub: hasText ? "打开阅读器" : "打开书籍详情", run: () => go(hasText ? "reader" : "book", b.id) });
      }
    });
    if (kw) {
      DB.notes.slice(0, 30).forEach(n => {
        if (match(n.content)) {
          const bk = DB.books.find(b => b.id === n.bookId);
          list.push({ icon: "lightbulb", label: n.content.slice(0, 42), sub: bk ? `笔记 · ${bk.title}` : "速记笔记", run: () => bk ? go("book", bk.id) : go("home") });
        }
      });
    }
    const actions = [
      { icon: "globe", label: "书海找书 / AI 画像荐书", sub: "页面", run: () => go("discover") },
      { icon: "plus", label: "添加新书 / 导入原文", sub: "动作", run: () => openAddModal("manual") },
      { icon: "lightbulb", label: "记一笔灵感速记", sub: "动作", run: () => openQuickNote() },
      { icon: "sparkles", label: "书房小精灵：换皮肤 / 护眼喝水提醒", sub: "设置", run: () => openCompanionSettings() },
      { icon: "settings", label: "打开模型与书房设置", sub: "页面", run: () => go("settings") },
      ...THEMES.map(t => ({ icon: "sparkles", label: `切换主题：${t.label}`, sub: "主题", run: () => { applyTheme(t.value); renderNav(); toast(`已切换至「${t.label}」主题`); } }))
    ];
    actions.forEach(a => { if (match(a.label + " " + a.sub)) list.push(a); });
    return list.slice(0, 12);
  }

  function openCmdPalette() {
    cmdActive = 0;
    cmdItems = buildCmdItems("");
    openSheet("maskCmd", `<div class="sheet cmd-sheet">
      <div class="cmd-input-wrap">
        ${ico("search")}
        <input type="text" id="cmd-input" placeholder="搜索书名、笔记，或输入切换主题 / 记灵感…" oninput="BanduUI.onCmdInput(this.value)" onkeydown="BanduUI.onCmdKey(event)">
        <span class="cmd-kbd">ESC</span>
      </div>
      <div class="cmd-list" id="cmd-list">${renderCmdListHTML()}</div>
    </div>`);
    setTimeout(() => $("cmd-input")?.focus(), 20);
  }

  function renderCmdListHTML() {
    if (!cmdItems.length) return `<div class="empty" style="padding:22px">没有匹配结果</div>`;
    return cmdItems.map((it, i) => `<button type="button" class="cmd-item ${i === cmdActive ? "active" : ""}" onclick="BanduUI.execCmd(${i})">
      <span class="cmd-item-left">${ico(it.icon, "ico-sm")}<span>${esc(it.label)}</span></span>
      <span class="hint">${esc(it.sub)}</span>
    </button>`).join("");
  }

  function onCmdInput(q) { cmdItems = buildCmdItems(q); cmdActive = 0; if ($("cmd-list")) $("cmd-list").innerHTML = renderCmdListHTML(); }
  function onCmdKey(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); cmdActive = (cmdActive + 1) % Math.max(1, cmdItems.length); if ($("cmd-list")) $("cmd-list").innerHTML = renderCmdListHTML(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); cmdActive = (cmdActive - 1 + Math.max(1, cmdItems.length)) % Math.max(1, cmdItems.length); if ($("cmd-list")) $("cmd-list").innerHTML = renderCmdListHTML(); }
    else if (e.key === "Enter" && cmdItems[cmdActive]) { e.preventDefault(); execCmd(cmdActive); }
  }
  function execCmd(i) { const it = cmdItems[i]; closeSheet("maskCmd"); if (it && it.run) it.run(); }


  /* ================= 为已有书籍直接关联本地原文 ================= */
  function openAttachText(bid) {
    const b = C.getDB().books.find(x => x.id === bid);
    if (!b) return;
    openSheet("maskAdd", `<div class="sheet">
      <div class="sheet-head"><h2>为《${esc(b.title)}》导入原文</h2><button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskAdd')">${ico("x")}</button></div>
      <p class="muted" style="margin-bottom:14px">把下载好的 .txt / .md 文件选入或粘贴到下方，仅存本机 IndexedDB，不调用 AI。</p>
      <div class="field"><label>选择本地文件</label><input type="file" id="att-file" accept=".txt,.md,.markdown" onchange="BanduUI.readAttachFile(this)" style="font-size:13px"></div>
      <div class="field"><label>或粘贴文本</label><textarea class="textarea" id="att-text" placeholder="粘贴原文内容…" style="min-height:140px"></textarea></div>
      <button type="button" class="btn btn-primary btn-block" onclick="BanduUI.saveAttachText('${bid}')">${ico("upload")} 保存并打开阅读器</button>
    </div>`);
  }
  function readAttachFile(input) {
    const f = input.files && input.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { if ($("att-text")) $("att-text").value = r.result; toast("文件已读入，点「保存并打开阅读器」完成"); };
    r.readAsText(f, "UTF-8");
  }
  async function saveAttachText(bid) {
    const text = gv("att-text");
    if (!text) return toast("先选择文件或粘贴原文");
    if (text.length < 200) return toast("文本太短（少于 200 字）");
    const DB = C.getDB(), b = DB.books.find(x => x.id === bid);
    if (!b) return;
    const chunks = C.chunkText(text);
    try { await C.putText(bid, text); } catch (e) { return toast("存储失败：" + e.message); }
    b.source = { kind: "text", name: b.title, size: text.length, chars: text.length, importedAt: C.today(), readDone: false, chunkCount: chunks.length, chunks };
    C.touchActivity(); C.saveDB(); closeSheet("maskAdd");
    toast(`已为《${b.title}》导入 ${text.length} 字`);
    go("reader", bid);
  }

  /* ================= 找书（书海）：可自由配置书源 + 公版书库 + AI 画像荐书 ================= */
  const SOURCE_TYPE_LABELS = {
    mediawiki: "直拉原文 (MediaWiki)",
    gutendex: "API 搜索 + 下载 TXT",
    openlibrary: "开放书目 API",
    url: "自定义网址跳转"
  };

  function getEnabledSources() {
    return (C.getDB().bookSources || []).filter(s => s.enabled !== false);
  }

  function renderDiscover() {
    const DB = C.getDB(), p = DB.profile || {};
    const painLabels = { unfinished: "容易弃书", understand: "抓不住结构", remember: "读完易忘", distract: "容易走神" };
    const ds = discoverState;
    const enabledSources = getEnabledSources();
    const activeSource = enabledSources.find(s => s.id === ds.tab);
    if (ds.tab !== "catalog" && !activeSource) ds.tab = "catalog";
    const cats = ["全部", "中文经典", "哲学思辨", "历史传记", "世界文学", "科学方法"];

    $("app").innerHTML = `
      <div class="hero-bar">
        <div>
          <div class="hero-title">书海找书</div>
          <div class="hero-sub">自由管理合法公版书源 · 支持维基系直拉原文、古登堡/Open Library 检索、自定义搜索网址与 AI 画像荐书</div>
        </div>
        <div class="btn-row" style="margin-top:0">
          <button type="button" class="btn btn-soft btn-sm" onclick="BanduUI.openSourceManager()">${ico("settings", "ico-sm")} 管理书源 (${enabledSources.length})</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.openAddModal('import')">${ico("upload", "ico-sm")} 导入已下载 TXT</button>
        </div>
      </div>

      <!-- AI 依画像荐书卡片 -->
      <section class="card">
        <div class="card-head">
          <div class="card-title">${ico("sparkles")} 依我的阅读画像荐书</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="badge">偏好：${esc(p.types || "未设定")}</span>
            <span class="badge badge-primary">卡点：${esc(painLabels[p.pain] || "通用")}</span>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
          <input type="text" class="input" id="rec-mood" style="flex:1;min-width:200px" placeholder="想读什么方向？如：最近想看短小精悍的哲学 / 推理小说（可留空）">
          <button type="button" class="btn btn-primary btn-sm" id="rec-btn" onclick="BanduUI.runRecommend()" ${ds.recLoading ? "disabled" : ""}>${ico("bot", "ico-sm")} ${ds.recLoading ? "正在为你选书…" : (isAiReady() ? "AI 定制荐书" : "画像智能匹配")}</button>
        </div>
        <div id="rec-output">${renderRecommendHTML()}</div>
      </section>

      <!-- 可配置书源探索区 -->
      <section class="card">
        <div class="card-head">
          <div class="card-title">${ico("globe")} 公版书源检索</div>
          <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.openSourceManager()">${ico("plus", "ico-sm")} 新增/配置书源</button>
        </div>
        <div class="filter-pills" style="margin-bottom:14px">
          <button type="button" class="pill ${ds.tab === "catalog" ? "active" : ""}" onclick="BanduUI.setDiscoverTab('catalog')">精选公版书单 (${C.CLASSIC_CATALOG.length})</button>
          ${enabledSources.map(s => `<button type="button" class="pill ${ds.tab === s.id ? "active" : ""}" onclick="BanduUI.setDiscoverTab('${esc(s.id)}')">${esc(s.name)}</button>`).join("")}
        </div>
        ${ds.tab === "catalog" ? `
          <div class="shelf-toolbar" style="margin-bottom:10px">
            <div class="filter-pills">${cats.map(c => `<button type="button" class="pill ${ds.cat === c ? "active" : ""}" onclick="BanduUI.setDiscoverCat('${c}')">${c}</button>`).join("")}</div>
            <div class="search-box">${ico("search", "ico-sm")}<input type="text" value="${esc(ds.q)}" placeholder="过滤书名、作者或标签…" oninput="BanduUI.setDiscoverQuery(this.value)"></div>
          </div>
          <div id="catalog-list">${renderCatalogHTML()}</div>
        ` : `
          <p class="muted" style="margin-bottom:12px"><b>${esc(activeSource.name)}</b> · ${esc(SOURCE_TYPE_LABELS[activeSource.type] || activeSource.type)}${activeSource.desc ? " — " + esc(activeSource.desc) : ""}</p>
          <div style="display:flex;gap:8px;margin-bottom:12px">
            <input type="text" class="input" id="src-q" value="${esc(ds.q)}" placeholder="输入书名或作者关键词…" onkeydown="if(event.key==='Enter')BanduUI.doSearchActiveSource()">
            <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.doSearchActiveSource()">${ico("search", "ico-sm")} ${activeSource.type === "url" ? "生成直达链接" : "搜索"}</button>
          </div>
          <div id="src-results">${renderSourceResultsHTML(activeSource)}</div>
        `}
      </section>`;
  }

  function renderSourceResultsHTML(source) {
    const ds = discoverState;
    if (ds.loading) return `<div class="empty">正在连接「${esc(source.name)}」…</div>`;
    if (ds.results === null) {
      return `<div class="empty">${source.type === "url" ? "输入关键词后点击按钮，直接跳转到该书源搜索页面；下载 TXT/MD 后可回到书架导入。" : `输入关键词，在「${esc(source.name)}」中实时检索公版书籍`}</div>`;
    }
    if (!ds.results.length) return `<div class="empty">未找到相关结果，换个关键词或切换其他书源试试</div>`;
    return `<div class="catalog-grid">${ds.results.map(r => `<div class="catalog-card">
      <div class="catalog-title">${esc(r.title)}</div>
      <div class="hint">${esc(r.author || source.name)}${r.meta ? " · " + esc(r.meta) : ""}</div>
      ${r.snippet ? `<p class="muted" style="flex:1">${esc(r.snippet)}</p>` : `<div style="flex:1"></div>`}
      <div class="btn-row" style="margin-top:4px">
        ${r.kind === "mediawiki" ? `<button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.pullWikiAndRead('${esc(r.title)}','${esc(r.author)}','${esc(r.title)}','${esc(r.apiUrl)}')">${ico("download", "ico-sm")} 拉取原文开读</button>` : ""}
        ${r.kind === "download" ? `<a class="btn btn-primary btn-xs" style="text-decoration:none" href="${esc(r.txtUrl)}" target="_blank" rel="noopener">${ico("download", "ico-sm")} 下载 TXT</a>` : ""}
        ${r.kind === "external_search" ? `<a class="btn btn-primary btn-xs" style="text-decoration:none" href="${esc(r.pageUrl)}" target="_blank" rel="noopener">${ico("globe", "ico-sm")} 打开书源搜索</a>` : `<button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.addExternalBook('${esc(r.title)}','${esc(r.author)}')">${ico("plus", "ico-sm")} 加入书架</button>`}
        ${r.kind !== "external_search" && r.pageUrl ? `<a class="btn btn-ghost btn-xs" style="text-decoration:none" href="${esc(r.pageUrl)}" target="_blank" rel="noopener">原网页</a>` : ""}
      </div>
    </div>`).join("")}</div>`;
  }

  async function doSearchActiveSource() {
    const q = gv("src-q"); if (!q) return toast("先输入关键词");
    const source = getEnabledSources().find(s => s.id === discoverState.tab);
    if (!source) return;
    discoverState.q = q;
    discoverState.loading = true;
    if ($("src-results")) $("src-results").innerHTML = renderSourceResultsHTML(source);
    try {
      discoverState.results = await C.searchBookSource(source, q);
    } catch (e) {
      discoverState.results = [];
      toast(e.message || "书源请求失败，请检查网络或切换其他书源");
    }
    discoverState.loading = false;
    if ($("src-results")) $("src-results").innerHTML = renderSourceResultsHTML(source);
  }

  /* 自由配置书源管理弹层 */
  function openSourceManager() {
    const list = C.getDB().bookSources || [];
    openSheet("maskNotice", `<div class="sheet">
      <div class="sheet-head">
        <h2 style="display:flex;align-items:center;gap:8px">${ico("globe")} 书源管理</h2>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.closeSheet('maskNotice')">${ico("x")}</button>
      </div>
      <p class="muted" style="margin-bottom:12px">可自由启用/停用或新增合法公版书源（支持 MediaWiki 直拉、Gutendex、Open Library 或任意含 <code>{q}</code> 的搜索网址模板）。</p>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px">
        ${list.map((s, i) => `<div class="anchor-card" style="margin-bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div style="min-width:0;flex:1">
            <div style="font-weight:600;display:flex;align-items:center;gap:6px;flex-wrap:wrap">${esc(s.name)} <span class="badge" style="font-size:11px">${esc(SOURCE_TYPE_LABELS[s.type] || s.type)}</span></div>
            <div class="hint" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:2px">${esc(s.url)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
            <label class="bd-switch" title="启用/停用">
              <input type="checkbox" ${s.enabled !== false ? "checked" : ""} onchange="BanduUI.toggleBookSource(${i},this.checked)">
              <span class="bd-switch-track"></span>
            </label>
            <button type="button" class="btn btn-danger-ghost btn-xs" onclick="BanduUI.deleteBookSource(${i})">${ico("trash", "ico-sm")}</button>
          </div>
        </div>`).join("")}
      </div>

      <div style="border-top:1px solid var(--line);padding-top:14px">
        <h3 style="margin-bottom:10px">新增自定义书源</h3>
        <div class="field"><label>书源名称</label><input type="text" class="input" id="ns-name" placeholder="如：书格古籍 / 日文维基文库 / 自建书库"></div>
        <div class="field"><label>书源协议类型</label>
          ${renderSelect({
            id: "ns-type",
            value: "url",
            options: [
              { value: "url", label: "通用搜索网址模板（含 {q} 占位符）" },
              { value: "mediawiki", label: "MediaWiki API（支持直拉纯文本）" },
              { value: "gutendex", label: "Gutendex 兼容 JSON API" },
              { value: "openlibrary", label: "Open Library 开放书目 API" }
            ]
          })}
        </div>
        <div class="field"><label>书源地址（URL）</label><input type="text" class="input" id="ns-url" placeholder="如：https://www.shuge.org/?s={q} 或 https://ja.wikisource.org/w/api.php"></div>
        <div class="field"><label>简介说明（可选）</label><input type="text" class="input" id="ns-desc" placeholder="如：高清古籍善本 PDF/文本资源"></div>
        <div class="btn-row fill">
          <button type="button" class="btn btn-outline btn-sm" onclick="BanduUI.resetBookSources()">恢复默认推荐</button>
          <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.addCustomBookSource()">${ico("plus", "ico-sm")} 添加书源</button>
        </div>
      </div>
    </div>`);
  }

  function toggleBookSource(idx, enabled) {
    const list = C.getDB().bookSources;
    if (list && list[idx]) { list[idx].enabled = enabled; C.saveDB(); if (route.view === "discover") renderDiscover(); }
  }

  function deleteBookSource(idx) {
    const DB = C.getDB();
    DB.bookSources.splice(idx, 1);
    C.saveDB();
    toast("已移除书源");
    openSourceManager();
    if (route.view === "discover") renderDiscover();
  }

  function addCustomBookSource() {
    const name = gv("ns-name"), type = gv("ns-type") || "url", url = gv("ns-url"), desc = gv("ns-desc");
    if (!name || !url) return toast("请填写书源名称和地址");
    if (!/^https?:\/\//i.test(url)) return toast("地址请以 http:// 或 https:// 开头");
    const DB = C.getDB();
    DB.bookSources.push({ id: "src_" + C.uid(), name, type, url, desc, enabled: true });
    C.saveDB();
    toast(`已添加书源「${name}」`);
    openSourceManager();
    if (route.view === "discover") renderDiscover();
  }

  function resetBookSources() {
    const DB = C.getDB();
    DB.bookSources = JSON.parse(JSON.stringify(C.DEFAULT_BOOK_SOURCES));
    C.saveDB();
    toast("已恢复默认推荐书源");
    openSourceManager();
    if (route.view === "discover") renderDiscover();
  }

  function renderRecommendHTML() {
    const ds = discoverState;
    if (ds.recLoading) return `<div class="empty"><span class="typing"></span><span class="typing"></span><span class="typing"></span> 正在结合你的画像挑选最适合的公版经典…</div>`;
    if (!ds.recPicks || !ds.recPicks.length) return `<p class="hint" style="margin-top:10px">点击右侧按钮，结合你的阅读习惯与卡点，从公版书库中为你挑选 3 本最匹配的经典并给出阅读策略。</p>`;
    return `<div style="margin-top:12px"><span class="hint">${ds.recMode === "ai" ? "由 AI 结合你的画像与《如何阅读一本书》定制推荐" : "本地画像智能匹配（配置 API Key 后可开启 AI 深度定制）"}</span></div>
      <div class="rec-grid">${ds.recPicks.map(pk => {
        const c = C.CLASSIC_CATALOG.find(x => x.id === pk.id);
        if (!c) return "";
        return `<div class="rec-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div><div class="catalog-title">《${esc(c.title)}》</div><div class="hint">${esc(c.author)} · ${esc(c.cat)}</div></div>
            <span class="badge">${esc(c.diff)}</span>
          </div>
          <p class="muted" style="line-height:1.55">${esc(pk.reason)}</p>
          <div class="rec-strategy">阅读策略：${esc(pk.strategy)}</div>
          <div class="btn-row" style="margin-top:auto">
            ${c.wikiTitle ? `<button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.pullWikiAndRead('${esc(c.title)}','${esc(c.author)}','${esc(c.wikiTitle)}')">${ico("download", "ico-sm")} 拉取原文开读</button>` : ""}
            ${c.gutenbergId ? `<a class="btn btn-outline btn-xs" style="text-decoration:none" href="https://www.gutenberg.org/ebooks/${c.gutenbergId}.txt.utf-8" target="_blank" rel="noopener">下载官方 TXT</a>` : ""}
            <button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.addCatalogBook('${c.id}')">${ico("plus", "ico-sm")} 加入书架</button>
          </div>
        </div>`;
      }).join("")}</div>`;
  }

  async function runRecommend() {
    const mood = gv("rec-mood");
    discoverState.recLoading = true;
    if ($("rec-output")) $("rec-output").innerHTML = renderRecommendHTML();
    if ($("rec-btn")) $("rec-btn").disabled = true;
    if (!isAiReady()) {
      discoverState.recPicks = C.localRecommendBooks(mood);
      discoverState.recMode = "local";
      discoverState.recLoading = false;
      renderDiscover();
      return;
    }
    try {
      const DB = C.getDB();
      const owned = DB.books.map(b => b.title).join("、") || "暂无";
      const catalogText = C.CLASSIC_CATALOG.map(c => `${c.id}|${c.title}|${c.author}|${c.cat}|${c.diff}|${c.tags.join(",")}|${c.blurb}`).join("\n");
      const r = await C.aiCall({
        mode: "recommend",
        bid: currentBookId() || "__discover__",
        userText: `用户书架已有书籍：${owned}\n用户此刻想法：${mood || "无特别指定，请完全按我的阅读画像挑选"}\n\n候选公版书单：\n${catalogText}`,
        extra: { noAnchor: true }
      });
      const j = C.parseSafeJSON(r.full);
      const valid = (j.picks || []).filter(p => C.CLASSIC_CATALOG.some(c => c.id === p.id)).slice(0, 3);
      discoverState.recPicks = valid.length ? valid : C.localRecommendBooks(mood);
      discoverState.recMode = valid.length ? "ai" : "local";
    } catch (e) {
      discoverState.recPicks = C.localRecommendBooks(mood);
      discoverState.recMode = "local";
      toast("AI 荐书暂不可用，已切换为本地画像智能匹配");
    }
    discoverState.recLoading = false;
    renderDiscover();
  }

  function renderCatalogHTML() {
    const ds = discoverState, kw = ds.q.trim().toLowerCase();
    const list = C.CLASSIC_CATALOG.filter(c => {
      if (ds.cat !== "全部" && c.cat !== ds.cat) return false;
      if (kw && !`${c.title} ${c.author} ${c.cat} ${c.tags.join(" ")} ${c.blurb}`.toLowerCase().includes(kw)) return false;
      return true;
    });
    if (!list.length) return `<div class="empty">没有匹配的公版书目</div>`;
    return `<div class="catalog-grid">${list.map(c => `<div class="catalog-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div><div class="catalog-title">《${esc(c.title)}》</div><div class="hint">${esc(c.author)}</div></div>
        <span class="badge">${esc(c.diff)}</span>
      </div>
      <div class="catalog-tags">${c.tags.map(t => `<span class="catalog-tag">${esc(t)}</span>`).join("")}</div>
      <p class="muted" style="line-height:1.55;flex:1">${esc(c.blurb)}</p>
      <div class="btn-row" style="margin-top:4px">
        ${c.wikiTitle ? `<button type="button" class="btn btn-primary btn-xs" onclick="BanduUI.pullWikiAndRead('${esc(c.title)}','${esc(c.author)}','${esc(c.wikiTitle)}')">${ico("download", "ico-sm")} 拉取原文</button>` : ""}
        ${c.gutenbergId ? `<a class="btn btn-outline btn-xs" style="text-decoration:none" href="https://www.gutenberg.org/ebooks/${c.gutenbergId}.txt.utf-8" target="_blank" rel="noopener">下载 TXT</a>` : ""}
        <button type="button" class="btn btn-soft btn-xs" onclick="BanduUI.addCatalogBook('${c.id}')">${ico("plus", "ico-sm")} 加书架</button>
      </div>
    </div>`).join("")}</div>`;
  }

  function setDiscoverTab(tab) { discoverState.tab = tab; discoverState.results = null; renderDiscover(); }
  function setDiscoverCat(cat) { discoverState.cat = cat; renderDiscover(); }
  function setDiscoverQuery(q) { discoverState.q = q; if ($("catalog-list")) $("catalog-list").innerHTML = renderCatalogHTML(); }

  function addCatalogBook(cid) { const c = C.CLASSIC_CATALOG.find(x => x.id === cid); if (c) addExternalBook(c.title, c.author); }

  function addExternalBook(title, author) {
    const DB = C.getDB();
    const exists = DB.books.find(b => C.normalize(b.title) === C.normalize(title));
    if (exists) { toast(`《${title}》已在你的书架上`); return go("book", exists.id); }
    const id = C.uid();
    DB.books.unshift({ id, title, author: author || "", status: "todo", createdAt: C.today(), stepIdx: 0 });
    C.touchActivity(); C.saveDB();
    toast(`《${title}》已加入书架，可下载 TXT 后在详情页导入`);
  }

  async function pullWikiAndRead(title, author, wikiTitle, apiUrl) {
    toast(`正在拉取《${title}》原文…`);
    try {
      const res = await C.fetchMediaWikiText(apiUrl || "https://zh.wikisource.org/w/api.php", wikiTitle);
      if (!res.text || res.text.length < 120) {
        toast("该条目为目录索引页，请点原网页查看分章或下载 TXT 导入");
        window.open(res.url, "_blank", "noopener");
        return;
      }
      const DB = C.getDB();
      let b = DB.books.find(x => C.normalize(b.title) === C.normalize(title));
      const id = b ? b.id : C.uid();
      const chunks = C.chunkText(res.text);
      await C.putText(id, res.text);
      const srcObj = { kind: "text", name: title, size: res.text.length, chars: res.text.length, importedAt: C.today(), readDone: false, chunkCount: chunks.length, chunks };
      if (b) b.source = srcObj;
      else DB.books.unshift({ id, title, author: author || "公版书源", status: "todo", createdAt: C.today(), stepIdx: 0, source: srcObj });
      C.touchActivity(); C.saveDB();
      toast(`已拉取《${title}》（${res.text.length} 字），正在打开阅读器`);
      go("reader", id);
    } catch (e) {
      toast(e.message || "拉取失败（请确认已联网或点击原网页下载）");
    }
  }


  /* ================= 续读记忆横幅 / 阅读器自定义背景 / 随笔直达页码 ================= */
  function renderResumeBannerHTML() {
    const DB = C.getDB();
    const lv = DB.layout && DB.layout.lastView;
    if (!lv || !lv.bookId) return "";
    const b = DB.books.find(x => x.id === lv.bookId);
    if (!b) return "";
    const hasText = !!(b.source && b.source.chars);
    if (lv.view === "reader" && hasText) {
      const p = (typeof lv.page === "number" ? lv.page : ((DB.layout.reader && DB.layout.reader[b.id]) || 0)) + 1;
      return `<div class="resume-banner">
        <div>
          <div style="font-size:14px;font-weight:600">继续上次阅读：《${esc(b.title)}》</div>
          <div class="hint" style="margin-top:2px">上次停在第 ${p} 页 · 所有阅读排版与背景设置已自动恢复</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.go('reader','${b.id}')">${ico("book", "ico-sm")} 回到第 ${p} 页</button>
      </div>`;
    }
    if (lv.view === "guide") {
      return `<div class="resume-banner">
        <div>
          <div style="font-size:14px;font-weight:600">继续上次思考：《${esc(b.title)}》</div>
          <div class="hint" style="margin-top:2px">上次停在方法论第 ${(lv.stepIdx || 0) + 1} 步</div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.go('guide','${b.id}',${lv.stepIdx || 0})">${ico("compass", "ico-sm")} 继续引导</button>
      </div>`;
    }
    return "";
  }

  function setReaderBgPreset(id) {
    const DB = C.getDB();
    DB.settings.readerBgPreset = id;
    C.saveDB();
    applyReaderPrefs();
    drawReaderPage();
    openTypographyPanel();
  }

  function setCustomReaderColor(kind, val) {
    const DB = C.getDB();
    DB.settings.readerBgPreset = "custom";
    if (kind === "bg") DB.settings.readerBgCustom = val;
    else DB.settings.readerTextCustom = val;
    C.saveDB();
    applyReaderPrefs();
    drawReaderPage();
  }

  function uploadReaderBgImage(input) {
    const f = input.files && input.files[0]; if (!f) return;
    if (f.size > 1.8 * 1024 * 1024) return toast("背景图建议小于 1.8MB，避免占满浏览器存储");
    const r = new FileReader();
    r.onload = () => {
      const DB = C.getDB();
      DB.settings.readerBgImage = r.result;
      C.saveDB();
      drawReaderPage();
      openTypographyPanel();
      toast("已设置并记住自定义背景图");
    };
    r.readAsDataURL(f);
  }

  function clearReaderBgImage() {
    const DB = C.getDB();
    DB.settings.readerBgImage = "";
    C.saveDB();
    drawReaderPage();
    openTypographyPanel();
    toast("已清除背景图");
  }

  function jumpToNotePage(bid, pageIdx) {
    const DB = C.getDB();
    const b = DB.books.find(x => x.id === bid);
    if (!b || !(b.source && b.source.chars)) return toast("这本书还没有导入原文");
    DB.layout = DB.layout || {};
    DB.layout.reader = DB.layout.reader || {};
    DB.layout.reader[bid] = pageIdx;
    C.saveDB();
    go("reader", bid);
  }


  /* ================= 新手引导（5 步上手，可随时在顶栏 ? 重看） ================= */
  const TOUR_STEPS = [
    {
      title: "欢迎来到伴读书房",
      desc: "这是一个把《如何阅读一本书》融入阅读过程的纯本地工作台。所有数据保存在你的浏览器里，刷新或下次打开都会自动记忆。",
      tip: "小技巧：随时按 ⌘K / Ctrl+K 可呼出全局快捷指令面板，秒搜书名、笔记和切换 4 套书房主题（宣纸 / 素白 / 暖灯 / 夜读）。"
    },
    {
      title: "书架管理与书封玩法",
      desc: "点击「添加书」可手动建书或导入本地 .txt / .md 原文；点击书封直接进入阅读器，鼠标悬停在书封上可直达「详情」或「引导阅读」。",
      tip: "小技巧：直接拖拽书封可以排序；在书籍详情页还可以给每本书盖上专属的朱砂印章（精读 / 珍藏 / 已归己有）。"
    },
    {
      title: "旗舰阅读器与「纸面背景」自定义",
      desc: "进入阅读器后，顶栏直接提供醒目的「纸面背景」与「Aa 排版」按钮——支持 6 款护眼纸色、自定义背景/文字取色器、上传本地背景图，以及 5 款免费阅读字体切换。",
      tip: "小技巧：选中原文可 3 色划线高亮、生成 PNG 书摘金句卡、或直接问 AI；在阅读器里记随笔会自动记住页码，下次点击随笔即可直达这一页！"
    },
    {
      title: "书海找书与自由配置书源",
      desc: "顶栏「找书」内置 30 本合法公版经典，支持中文维基文库直拉原文、古登堡公版库搜索，以及按你的阅读画像定制荐书。",
      tip: "小技巧：点「找书」右上角的「管理书源」，可以自由开关或添加你自己的合法书源网址模板。"
    },
    {
      title: "会眨眼、能聊书的「书房小精灵」",
      desc: "右下角的手绘小精灵会悄悄跟着你的鼠标转眼珠，也会按科学时间提醒你远眺护眼（20-20-20）、喝水和起身活动。",
      tip: "小技巧：点开小精灵可以换 4 套手绘皮肤（小盒子 / 小灯泡 / 小书灵 / 猫头鹰），还能直接和它聊你正在读的这一页！"
    }
  ];

  function startTour(step = 0) {
    const idx = Math.max(0, Math.min(step, TOUR_STEPS.length - 1));
    const s = TOUR_STEPS[idx];
    const isLast = idx === TOUR_STEPS.length - 1;
    openSheet("maskNotice", `<div class="sheet tour-card">
      <div class="sheet-head" style="margin-bottom:6px">
        <span class="badge badge-primary">新手引导 · ${idx + 1} / ${TOUR_STEPS.length}</span>
        <button type="button" class="btn btn-ghost btn-xs" onclick="BanduUI.finishTour()">跳过</button>
      </div>
      <div class="tour-step-dots">
        ${TOUR_STEPS.map((_, i) => `<span class="tour-dot ${i === idx ? "active" : ""}"></span>`).join("")}
      </div>
      <h2 style="margin-bottom:8px">${esc(s.title)}</h2>
      <p style="font-size:14px;line-height:1.68;color:var(--ink-1)">${esc(s.desc)}</p>
      <div class="tour-highlight-box">${esc(s.tip)}</div>
      <div class="btn-row" style="justify-content:space-between;margin-top:0">
        <button type="button" class="btn btn-ghost btn-sm" ${idx === 0 ? "disabled" : ""} onclick="BanduUI.startTour(${idx - 1})">上一步</button>
        ${isLast
          ? `<button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.finishTour()">开始使用书房</button>`
          : `<button type="button" class="btn btn-primary btn-sm" onclick="BanduUI.startTour(${idx + 1})">下一步</button>`}
      </div>
    </div>`);
  }

  function finishTour() {
    C.getDB().settings.tourSeen = true;
    C.saveDB();
    closeSheet("maskNotice");
  }

  global.BanduUI = {
    go, applyTheme, startTour, finishTour, renderNav, toggleSelect, pickSelect, pickSegment, nextQuote, onCoverMove, setBookSeal, pickLuckyBook, togglePomo, selToQuoteCard, switchQuoteCardStyle, downloadQuoteCard, openCmdPalette, onCmdInput, onCmdKey, execCmd,
    saveOnboarding, loadDemo,
    setShelfFilter, setShelfQuery, onBookDragStart, onBookDragOver, onBookDrop, onBookDragEnd,
    openAddModal, previewCover, addBook, readBookFile, importBookText,
    startGuide, delSource, delBook,
    autoSaveDraft, openStepDrawer, jumpGuideStep, answerStep, decide,
    inlineCoach, stopInlineCoach, continueCoachInChat,
    readerPage, jumpReaderPage, onReaderEdgeClick, onSliderPreview, promptJumpPage, doJumpPageInput, toggleBookmark, openReaderDrawer, jumpToExcerpt, onHighlightClick, openHighlightQuoteCard, removeHighlight, openReaderSearch, runReaderSearch, openTypographyPanel, adjustFont, setReaderFont, setReaderLh, setReaderWidth, toggleReaderIndent, toggleReaderDual, setReaderBgPreset, setCustomReaderColor, uploadReaderBgImage, clearReaderBgImage, jumpToNotePage, toggleImmersive, toggleTts, setTtsRate, stopTts, toggleSplit, setSideTab,
    selToExcerpt, selToNote, selToAskAI,
    openChat, closeChat, onChatKey, sendOrStopChat, doSendChat, copyChatMsg, saveChatAsNote,
    openReview, doReview, openExcerpt, saveExcerpt, delExcerpt, genReport, viewReport, copyReport,
    requestBookRead, confirmBookReadConsent, stopBookRead, viewAnchors,
    applyPreset, toggleKeyVis, saveAI, testAI, toggleHoliday, savePolicies, saveLevel, undoProfile,
    exportData, importData, resetAll,
    openAttachText, readAttachFile, saveAttachText, runRecommend, setDiscoverTab, setDiscoverCat, setDiscoverQuery, doSearchActiveSource, openSourceManager, toggleBookSource, deleteBookSource, addCustomBookSource, resetBookSources, addCatalogBook, addExternalBook, pullWikiAndRead,
    openQuickNote, saveQuickNote, delNote, exportBookMd, copyBookMd,
    hideMascotBubble, pokeMascot, openMascotChat, sendMascotChat, quietMascot, triggerCareReminder, startEyeCountdown, ackCare, snoozeCare, openCompanionSettings, setMascotSkin, toggleEyeFollow, setAutoTalk, toggleCompanionEnabled, toggleCompanionReadingOnly, updateCareRule,
    aiQuick, openCurrentChat, closeSheet
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
