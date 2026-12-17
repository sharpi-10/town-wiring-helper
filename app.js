/*
 * Town Wiring Helper - app.js
 * The UI: routing, pages, diagrams, storage, export and import.
 * Game facts come from data.js; calculations from logic.js.
 */
(function () {
  "use strict";

  const D = window.TWH_DATA;
  const L = window.TWH;
  const view = document.getElementById("view");
  const motionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const reduceMotion = () => motionQuery.matches;

  /* ================================================================== */
  /* Utilities                                                           */
  /* ================================================================== */
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const r1 = (n) => Math.round(n * 10) / 10;

  function rgbOf(name) {
    const c = L.colourInfo(name);
    return c ? "rgb(" + c.rgb.join(",") + ")" : null;
  }

  /* ================================================================== */
  /* Icons (inline SVG, 24x24, stroke)                                   */
  /* ================================================================== */
  const ICONS = {
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    recipes: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 11h6M9 15h4"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.8-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10.5" cy="7" r="1.1"/><circle cx="15" cy="7.5" r="1.1"/>',
    cube: '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12 4 7.5M12 12v9"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M9 7h1.5M13.5 7H15M9 11h1.5M13.5 11H15M9 15h1.5M13.5 15H15M10 21v-3h4v3"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13v4H6a2 2 0 0 1-2-2z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.6 6.6 0 0 0 10 10z"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17.3v.2"/>',
    danger: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 8v5M12 16.3v.2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.2"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
    refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    left: '<path d="M15 18l-6-6 6-6"/>',
    right: '<path d="M9 18l6-6-6-6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7V3M8 21v-7h8v7"/>',
    lockIcon: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    /* builds */
    slide: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><rect x="5.5" y="5.5" width="7" height="15.5"/><path d="M15 12.5h4.5M17.5 10.5l2 2-2 2"/>',
    rise: '<path d="M3 21V3h18v18"/><rect x="7" y="5.5" width="10" height="7"/><path d="M12 20v-4.5M9.8 17.6 12 15.4l2.2 2.2"/>',
    swing: '<path d="M4 3h16v18H4z"/><path d="M4 3l8 3v15H4z"/><circle cx="10" cy="13" r=".9"/>',
    button: '<rect x="4.5" y="4.5" width="15" height="15" rx="3.5"/><circle cx="12" cy="12" r="3.5"/>',
    console: '<path d="M3 20l2.5-5h13L21 20z"/><path d="M11 15l4-8"/><circle cx="15.8" cy="5.6" r="2"/>',
    bar: '<path d="M5 3v18"/><path d="M5 16h3"/><path d="M8 16l6-9"/><circle cx="15" cy="5.4" r="2"/>',
    keypad: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8"/><circle cx="9" cy="11" r=".9"/><circle cx="12" cy="11" r=".9"/><circle cx="15" cy="11" r=".9"/><circle cx="9" cy="14.5" r=".9"/><circle cx="12" cy="14.5" r=".9"/><circle cx="15" cy="14.5" r=".9"/><circle cx="12" cy="18" r=".9"/>',
    lever: '<path d="M4 20h16"/><path d="M7.5 20v-1.5a4.5 4.5 0 0 1 9 0V20"/><path d="M12 15.5l5-10"/><circle cx="17.6" cy="4.4" r="2"/>',
    plate: '<path d="M2.5 18l4-3.5h11l4 3.5h-19z"/><path d="M12 3.5v7M9.3 8 12 10.7 14.7 8"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    lift: '<rect x="5" y="2.5" width="14" height="19" rx="1.5"/><path d="M9 9.5l3-3 3 3M9 14.5l3 3 3-3"/>',
    liftdoors: '<rect x="4" y="2.5" width="16" height="19" rx="1.5"/><path d="M12 2.5v19M9 10l-2 2 2 2M15 10l2 2-2 2"/>',
    shutters: '<rect x="4" y="3.5" width="16" height="17" rx="1"/><path d="M4 8h16M4 12h16M4 16h16"/>',
    camera: '<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="M15.5 11l6-3.5v9l-6-3.5z"/>',
    vault: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="12" cy="12" r="4.2"/><path d="M12 7.8v1.4M12 14.8v1.4M7.8 12h1.4M14.8 12h1.4"/>',
    hatch: '<path d="M2.5 16l5-7h14l-5 7h-14z"/><path d="M8.5 12.5h7"/>',
    /* symptoms */
    freeze: '<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
    broken: '<path d="M10 14l-2 2a3 3 0 0 1-4.2-4.2l2-2M14 10l2-2a3 3 0 0 1 4.2 4.2l-2 2M8 8 6 6M16 16l2 2"/>',
    swap: '<path d="M7 7h13l-3.5-3.5M17 17H4l3.5 3.5"/>',
    ruler: '<rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'
  };
  function icon(name, cls) {
    return '<svg class="icon' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
  }

  /* ================================================================== */
  /* State and storage                                                   */
  /* ================================================================== */
  const STORE_KEY = "twh-state-v1";
  let storageOK = true;

  function defaultPlanner() {
    return { systems: D.sampleProject.channels.map((c) => ({ id: L.uid("sys"), name: c.system, colour: c.colour })) };
  }
  function defaultState() {
    return {
      v: 1,
      theme: "dark",
      recipe: { current: "sliding-door", inputs: {}, ticks: {} },
      planner: defaultPlanner(),
      project: L.projectFromSample()
    };
  }
  const isObj = (o) => o && typeof o === "object" && !Array.isArray(o);

  function loadState() {
    const base = defaultState();
    let raw = null;
    try {
      localStorage.setItem("twh-probe", "1");
      localStorage.removeItem("twh-probe");
      raw = localStorage.getItem(STORE_KEY);
    } catch (e) {
      storageOK = false;
      return base;
    }
    if (!raw) return base;
    try {
      const s = JSON.parse(raw);
      if (!isObj(s)) return base;
      const out = base;
      out.theme = s.theme === "light" ? "light" : "dark";
      if (isObj(s.recipe)) {
        if (L.recipes.some((r) => r.id === s.recipe.current)) out.recipe.current = s.recipe.current;
        if (isObj(s.recipe.inputs)) out.recipe.inputs = s.recipe.inputs;
        if (isObj(s.recipe.ticks)) out.recipe.ticks = s.recipe.ticks;
      }
      if (isObj(s.planner) && Array.isArray(s.planner.systems)) {
        out.planner.systems = s.planner.systems
          .filter((x) => isObj(x))
          .map((x) => ({ id: x.id || L.uid("sys"), name: String(x.name || ""), colour: typeof x.colour === "string" ? x.colour : "" }));
      }
      if (isObj(s.project)) {
        const chk = L.validateImport({ app: "town-wiring-helper", project: s.project });
        if (chk.ok) out.project = chk.data.project;
      }
      return out;
    } catch (e) {
      return base;
    }
  }

  const state = loadState();
  let saveTimer = 0;
  function writeState() {
    saveTimer = 0;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      if (storageOK) {
        storageOK = false;
        showStorageNote();
      }
    }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeState, 120);
  }
  // Don't lose a change made just before a reload or tab close.
  function flushSave() { if (saveTimer) { clearTimeout(saveTimer); writeState(); } }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushSave(); });

  function showStorageNote() {
    const el = document.getElementById("storageNote");
    if (!el || storageOK) return;
    el.innerHTML = '<div class="callout callout--warn storage-note">' + icon("alert") +
      '<div class="callout__body"><span>This browser isn\'t letting the page save. Your ticks and edits will be lost when you close it. Use <a href="#/base">Export</a> on My base to keep a copy.</span></div></div>';
  }

  /* ================================================================== */
  /* Toast and copy                                                      */
  /* ================================================================== */
  let toastTimer = 0;
  function toast(msg, ic) {
    const t = document.getElementById("toast");
    t.innerHTML = icon(ic || "check") + "<span>" + esc(msg) + "</span>";
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
  }

  function bump(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function copyText(text, el, label) {
    const done = () => {
      toast(label || "Copied " + (text.length > 40 ? "to clipboard" : text.trim()));
      bump(el, "copied");
    };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done();
      else toast("Couldn't copy. Select the text and copy it by hand.", "alert");
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-copy]");
    if (!c) return;
    e.preventDefault();
    e.stopPropagation();
    copyText(c.getAttribute("data-copy"), c);
  });

  /* ================================================================== */
  /* Rich text: keybinds, commands, badges, sources                      */
  /* ================================================================== */
  function kbdHTML(k) {
    return k.split(/\s*\+\s*/).map((p) => "<kbd>" + esc(p) + "</kbd>").join('<span class="kbd-plus">+</span>');
  }
  function cmdHTML(c) {
    return '<button type="button" class="cmd" data-copy="' + esc(c) + '" title="Copy ' + esc(c) + '" aria-label="Copy ' + esc(c) + '">' + esc(c) + "</button>";
  }
  function autoRich(t) {
    return esc(t)
      .replace(/(^|[\s(])(![a-z]+)(?=[\s.,;:)]|$)/g, (all, pre, c) => pre + cmdHTML(c))
      .replace(/Shift ?\+ ?(G|U|click)\b/g, (m) => kbdHTML(m));
  }
  function rich(text) {
    const re = /\{\{(key|cmd):([^}]*)\}\}/g;
    let out = "";
    let last = 0;
    let m;
    const s = String(text);
    while ((m = re.exec(s))) {
      out += autoRich(s.slice(last, m.index));
      out += m[1] === "key" ? kbdHTML(m[2]) : cmdHTML(m[2]);
      last = re.lastIndex;
    }
    return out + autoRich(s.slice(last));
  }

  function badge(conf) {
    if (!conf) return "";
    if (Array.isArray(conf)) return conf.map(badge).join(" ");
    const c = D.confidence[conf];
    if (!c) return "";
    const ic = conf === "official" ? "check" : conf === "community" ? "users" : "alert";
    return '<span class="badge badge--' + conf + '" title="' + esc(c.long) + '">' + icon(ic) + esc(c.label) + "</span>";
  }
  function srcLink(key) {
    const s = D.sources[key];
    if (!s) return "";
    if (!s.url) return '<a class="src" href="#/sources">' + esc(s.label) + "</a>";
    return '<a class="src" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + icon("external") + "</a>";
  }
  function calloutHTML(w, isNew) {
    const lvl = w.level || "info";
    const ic = lvl === "danger" ? "danger" : lvl === "warn" ? "alert" : lvl === "ok" ? "check" : "info";
    const cls = lvl === "info" ? "" : " callout--" + lvl;
    return '<div class="callout' + cls + (isNew ? " is-new" : "") + '">' + icon(ic) +
      '<div class="callout__body"><span>' + rich(w.text) + "</span>" + badge(w.confidence) + (w.source ? srcLink(w.source) : "") + "</div></div>";
  }
  function swatchHTML(name, cls) {
    const c = rgbOf(name);
    return c
      ? '<span class="swatch' + (cls ? " " + cls : "") + '" style="--sw:' + c + '" aria-hidden="true"></span>'
      : '<span class="swatch swatch--none' + (cls ? " " + cls : "") + '" aria-hidden="true"></span>';
  }
  function headHTML(eyebrow, title, lead) {
    return '<header class="page-head"><span class="eyebrow">' + esc(eyebrow) + '</span><h1 tabindex="-1">' + title + "</h1>" +
      (lead ? '<p class="lead">' + lead + "</p>" : "") + "</header>";
  }

  /* ================================================================== */
  /* Celebration                                                         */
  /* ================================================================== */
  function celebrate(fromEl) {
    if (reduceMotion() || !fromEl) return;
    const r = fromEl.getBoundingClientRect();
    const colours = ["#3ddbc9", "#8a9dff", "#ffc857", "#ff66cc", "#5ee6a8", "#ffffff"];
    for (let i = 0; i < 28; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      const a = Math.random() * Math.PI * 2;
      const dist = 60 + Math.random() * 110;
      s.style.left = r.left + r.width * Math.random() + "px";
      s.style.top = r.top + r.height / 2 + "px";
      s.style.background = colours[i % colours.length];
      s.style.setProperty("--dx", Math.cos(a) * dist + "px");
      s.style.setProperty("--dy", Math.sin(a) * dist - 40 + "px");
      s.style.setProperty("--rot", Math.random() * 540 + "deg");
      s.style.animationDelay = Math.random() * 80 + "ms";
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1300);
    }
  }

  /* ================================================================== */
  /* Pages and router                                                    */
  /* ================================================================== */
  const PAGES = [
    { id: "start", title: "Start here", icon: "bolt", desc: "The five golden rules and what a wire is.", render: renderStart },
    { id: "recipes", title: "Recipe builder", icon: "recipes", desc: "Pick a build, get a numbered checklist.", render: renderRecipes },
    { id: "colours", title: "Colour planner", icon: "palette", desc: "A unique channel colour for every system.", render: renderColours },
    { id: "types", title: "Wire types", icon: "cube", desc: "Every R1 type and what its R2 does.", render: renderTypes },
    { id: "commands", title: "Commands", icon: "terminal", desc: "Searchable cheat sheet with copy buttons.", render: renderCommands },
    { id: "troubleshoot", title: "Troubleshooter", icon: "wrench", desc: "From symptom to fix, one question at a time.", render: renderTroubleshoot },
    { id: "base", title: "My base", icon: "building", desc: "Track your build, step by step.", render: renderBase },
    { id: "sources", title: "Sources", icon: "book", desc: "Where every fact comes from.", render: renderSources }
  ];

  let currentPage = null;

  function parseHash() {
    const h = (location.hash || "").replace(/^#\/?/, "");
    const parts = h.split("/");
    return { page: parts[0] || "start", arg: parts[1] ? decodeURIComponent(parts[1]) : null };
  }

  function renderNav(active) {
    $("#nav").innerHTML = PAGES.map((p, i) =>
      '<li><a href="#/' + p.id + '"' + (p.id === active ? ' aria-current="page"' : "") + ">" + icon(p.icon) +
      "<span>" + esc(p.title) + '</span><span class="nav__num">' + (i + 1) + "</span></a></li>"
    ).join("");
    const nav = $(".nav");
    const cur = $("#nav a[aria-current]");
    if (nav && cur && nav.scrollWidth > nav.clientWidth + 4) {
      nav.scrollTo({ left: cur.offsetLeft - nav.clientWidth / 2 + cur.offsetWidth / 2, behavior: reduceMotion() ? "auto" : "smooth" });
    }
  }

  function route() {
    const h = parseHash();
    const page = PAGES.find((p) => p.id === h.page) || PAGES[0];
    const samePage = currentPage === page.id;
    currentPage = page.id;
    renderNav(page.id);

    const res = page.render(h.arg) || {};
    const wrap = document.createElement("div");
    wrap.className = "page" + (samePage ? " page--same" : "");
    wrap.innerHTML = res.html || "";
    Array.from(wrap.children).forEach((c, i) => c.style.setProperty("--i", i));
    view.replaceChildren(wrap);
    if (res.mount) res.mount(wrap);

    document.title = page.title + " · Town Wiring Helper";
    if (!samePage) {
      window.scrollTo(0, 0);
      const h1 = $("h1", wrap);
      if (h1) h1.focus({ preventScroll: true });
    }
  }

  /* ================================================================== */
  /* Theme                                                               */
  /* ================================================================== */
  function applyTheme(animate) {
    const light = state.theme === "light";
    document.documentElement.setAttribute("data-theme", state.theme);
    const btn = $("#themeToggle");
    btn.innerHTML = icon(light ? "moon" : "sun");
    btn.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    btn.title = light ? "Dark theme" : "Light theme";
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", light ? "#f2f5fa" : "#090d15");
    if (animate) bump(btn, "spin");
  }

  /* ================================================================== */
  /* START HERE                                                          */
  /* ================================================================== */
  function heroSVG() {
    return '<svg viewBox="0 0 440 300" role="img" aria-label="Animation: a button sends a Royal purple signal to the door\'s receiver, then the door slides open by the distance between wire 1 and wire 2.">' +
      '<defs><linearGradient id="hsDoor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".95"/><stop offset="1" stop-color="var(--accent-2)" stop-opacity=".9"/></linearGradient></defs>' +
      '<rect class="hs-wall" x="24" y="70" width="392" height="190" rx="8"/>' +
      '<rect class="hs-opening" x="160" y="120" width="84" height="140"/>' +
      '<rect class="hs-ghost" x="76" y="120" width="84" height="140" rx="2"/>' +
      '<g class="hs-door-g">' +
      '<rect class="hs-door" x="160" y="120" width="84" height="140" rx="2"/>' +
      '<rect class="hs-handle" x="230" y="184" width="5" height="20" rx="2"/>' +
      '<rect class="hs-recv" x="196" y="125" width="12" height="9" rx="2"/>' +
      "</g>" +
      '<line class="hs-floor" x1="10" y1="260" x2="430" y2="260"/>' +
      '<rect class="hs-wire" x="193" y="84" width="18" height="18" rx="4"/><text class="hs-wire-num" x="202" y="93">1</text>' +
      '<rect class="hs-wire" x="109" y="84" width="18" height="18" rx="4"/><text class="hs-wire-num" x="118" y="93">2</text>' +
      '<path class="hs-offset" d="M189 93 H 134"/><path d="M130 93 l8 -4.5 v9 z" fill="var(--dg-text)"/>' +
      '<text class="hs-label" x="160" y="78" text-anchor="middle">6 studs</text>' +
      '<path class="hs-signal-track" d="M317 176 C 317 124, 252 104, 206 126"/>' +
      '<path class="hs-signal" pathLength="100" d="M317 176 C 317 124, 252 104, 206 126"/>' +
      '<text class="hs-label" x="276" y="150" text-anchor="middle" style="fill:#a57dff">Royal purple</text>' +
      '<rect class="hs-btn-base" x="300" y="166" width="34" height="44" rx="8"/>' +
      '<circle class="hs-btn" cx="317" cy="188" r="10"/>' +
      '<text class="hs-label" x="317" y="228" text-anchor="middle">Button</text>' +
      '<g class="hs-float">' +
      '<rect class="hs-panel" x="300" y="10" width="130" height="98" rx="10"/>' +
      '<text class="hs-panel-title" x="312" y="30">TEXTURE · WIRE 2</text>' +
      '<text class="hs-panel-k" x="312" y="52">Transparency</text><text class="hs-panel-v" x="418" y="52">-500</text>' +
      '<text class="hs-panel-k" x="312" y="72">R1 (type)</text><text class="hs-panel-v" x="418" y="72">2</text>' +
      '<text class="hs-panel-k" x="312" y="92">R2 (seconds)</text><text class="hs-panel-v" x="418" y="92">1</text>' +
      "</g></svg>";
  }

  function factItem(f, ic) {
    return '<li class="fact">' + icon(ic || "check") + '<div class="fact__text">' + rich(f.text) +
      '<div class="fact__meta">' + badge(f.confidence) + srcLink(f.source) + "</div></div></li>";
  }

  function renderStart() {
    const rules = D.goldenRules.map((r, i) =>
      '<article class="card rule" style="--i:' + i + '"><div class="rule__num">' + (i + 1) + "</div><h3>" + esc(r.title) + "</h3><p>" + rich(r.text) + '</p><div class="fact__meta">' + badge(r.confidence) + "</div></article>"
    ).join("");

    const props = [
      { h: "Texture (not a Decal)" },
      { k: "Transparency", v: "<em>-500</em>", n: "Exactly. Community guides say 500 also works.", hot: "texture" },
      { k: "Repeat box 1", v: "R1 = <em>type</em>", n: "1 start, 2 end, 3 sender, 4 receiver...", hot: "r1" },
      { k: "Repeat box 2", v: "R2 = <em>setting</em>", n: "Often seconds, e.g. how long a move takes.", hot: "r2" },
      { k: "Image ID", v: "<em>0</em> or a sound", n: "Avoid 1 to 15: they can glitch wiring.", hot: "glitch" },
      { h: "The part itself" },
      { k: "Colour", v: "<em>channel</em>", n: "For senders, receivers, monitors and cameras.", hot: "colour" },
      { k: "Transparency", v: "<em>1</em> on button wires", n: "So E lands on the button.", hot: "button-hide" }
    ].map((r) => r.h
      ? '<div class="props__head">' + icon(r.h.indexOf("Texture") === 0 ? "cube" : "building", "icon--sm") + esc(r.h) + "</div>"
      : '<div class="props__row" data-hot="' + r.hot + '"><span class="props__k">' + esc(r.k) + '</span><span class="props__v">' + r.v + '</span><span class="props__note">' + esc(r.n) + "</span></div>"
    ).join("");

    const wireFacts = D.wireFacts.map((f) =>
      '<li class="fact" data-fact="' + f.id + '">' + icon("check") + '<div class="fact__text">' + rich(f.text) + '<div class="fact__meta">' + badge(f.confidence) + srcLink(f.source) + "</div></div></li>"
    ).join("");

    const tiles = PAGES.filter((p) => p.id !== "start").map((p, i) =>
      '<a class="tile" href="#/' + p.id + '" style="--i:' + i + '"><span class="tile__icon">' + icon(p.icon) + "</span><strong>" + esc(p.title) + "</strong><span>" + esc(p.desc) + "</span></a>"
    ).join("");

    const html =
      '<section class="hero card card--glow">' +
      '<div class="hero__copy"><span class="eyebrow">For the Roblox game Town</span>' +
      '<h1 tabindex="-1">Wire it right <span class="grad">the first time.</span></h1>' +
      '<p class="lead">Pick a build, type in a few sizes, and get a numbered checklist with the exact R1, R2 and colour for every part. Doors, lifts, buttons, shutters, cameras, vaults and hatches.</p>' +
      '<div class="hero__cta"><a class="btn btn--primary" href="#/recipes">' + icon("recipes") + "Open the recipe builder</a>" +
      '<a class="btn btn--ghost" href="#/troubleshoot">' + icon("wrench") + "Something's not working</a></div></div>" +
      '<div class="hero__art">' + heroSVG() + "</div></section>" +

      '<section class="section"><div class="section-head"><div><span class="eyebrow">The basics</span><h2>Five golden rules</h2></div><p>Get these right and most builds just work.</p></div>' +
      '<div class="grid grid--3 rules stagger">' + rules + "</div></section>" +

      '<section class="section"><div class="section-head"><div><span class="eyebrow">Anatomy</span><h2>What a wire is</h2></div><p>A wire is a normal part with a special texture. Hover a row to find its fact.</p></div>' +
      '<div class="anatomy"><div class="props" aria-label="The settings that make a part a wire">' + props + "</div>" +
      '<ul class="facts">' + wireFacts + "</ul></div></section>" +

      '<section class="section"><div class="section-head"><div><span class="eyebrow">Before you build</span><h2>Getting started</h2></div></div>' +
      '<ul class="facts grid grid--2">' + D.gettingStarted.map((f) => factItem(f, f.confidence === "unverified" ? "alert" : "check")).join("") + "</ul></section>" +

      '<section class="section"><div class="section-head"><div><span class="eyebrow">Everything here</span><h2>Jump to a page</h2></div></div>' +
      '<div class="tiles stagger">' + tiles + "</div></section>";

    return {
      html: html,
      mount(root) {
        $$(".props__row", root).forEach((row) => {
          const hot = row.getAttribute("data-hot");
          const fact = $('[data-fact="' + hot + '"]', root);
          if (!fact) return;
          const on = () => { fact.style.borderColor = "var(--accent)"; fact.style.boxShadow = "0 0 0 3px var(--accent-soft)"; };
          const off = () => { fact.style.borderColor = ""; fact.style.boxShadow = ""; };
          row.addEventListener("mouseenter", on);
          row.addEventListener("mouseleave", off);
        });
      }
    };
  }

  /* ================================================================== */
  /* RECIPE BUILDER                                                      */
  /* ================================================================== */
  const TYPE_NAMES = { 1: "Start", 2: "End", 3: "Sender", 4: "Receiver", 5: "Force gate", 6: "Shoot gate", 7: "Touch gate", 8: "Monitor", 9: "Camera", 10: "Logic gate", 11: "Easing style", 12: "Easing direction" };

  function rawInputs(id) {
    if (!isObj(state.recipe.inputs[id])) state.recipe.inputs[id] = {};
    const raw = state.recipe.inputs[id];
    const def = L.getRecipe(id);
    def.fields.forEach((f) => {
      if (f.type === "list" && !Array.isArray(raw[f.id])) {
        raw[f.id] = clone(L.normaliseInputs(id, {})[f.id]);
      }
    });
    return raw;
  }

  function plannerUse() {
    const m = {};
    state.planner.systems.forEach((s) => {
      if (s.colour) (m[s.colour] = m[s.colour] || []).push(s.name || "unnamed");
    });
    return m;
  }

  function fieldId(path) { return "f-" + path.replace(/[^a-z0-9]+/gi, "-"); }

  function fieldHTML(f, value, path, compact) {
    const id = fieldId(path);
    const help = f.help && !compact ? '<span class="field__help" id="' + id + '-h">' + esc(f.help) + "</span>" : "";
    const desc = f.help && !compact ? ' aria-describedby="' + id + '-h"' : "";
    const label = '<label class="field__label" for="' + id + '">' + esc(f.label) + "</label>";
    const v = value === undefined ? f.def : value;
    switch (f.type) {
      case "number":
        return '<div class="field">' + label + '<span class="field__control"><input class="input' + (f.unit ? " input--unit" : "") + '" id="' + id +
          '" type="number" inputmode="decimal" step="any" data-path="' + path + '" value="' + esc(v) + '"' +
          (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") +
          (f.placeholder ? ' placeholder="' + esc(f.placeholder) + '"' : "") + desc + ">" +
          (f.unit ? '<span class="field__unit">' + esc(f.unit) + "</span>" : "") + "</span>" + help + "</div>";
      case "select":
        return '<div class="field">' + label + '<select class="select" id="' + id + '" data-path="' + path + '"' + desc + ">" +
          f.options.map((o) => '<option value="' + esc(o.v) + '"' + (String(o.v) === String(v) ? " selected" : "") + ">" + esc(o.label) + "</option>").join("") +
          "</select>" + help + "</div>";
      case "colour": {
        const use = plannerUse();
        return '<div class="field field--colour">' + label + '<span class="field__control">' + swatchHTML(v, "swatch--lg") +
          '<select class="select" id="' + id + '" data-path="' + path + '" data-colour="1"' + desc + ">" +
          L.paletteNames().map((n) => '<option value="' + esc(n) + '"' + (n === v ? " selected" : "") + ">" + esc(n) + (use[n] ? " · " + esc(use[n].join(", ")) : "") + "</option>").join("") +
          "</select></span>" + help + "</div>";
      }
      case "choice":
        return '<div class="field"><span class="field__label" id="' + id + '-l">' + esc(f.label) + "</span>" +
          '<div class="choice" role="radiogroup" aria-labelledby="' + id + '-l"' + desc + ">" +
          f.options.map((o) =>
            '<label class="choice__opt"><input type="radio" name="' + id + '" id="' + id + "-" + esc(o.v) + '" value="' + esc(o.v) + '" data-path="' + path + '"' +
            (String(o.v) === String(v) ? " checked" : "") + '><span class="choice__face">' + (ICONS[o.v] ? icon(o.v) : "") + esc(o.label) + "</span></label>"
          ).join("") + "</div>" + help + "</div>";
      case "checkbox":
        return '<label class="switch" for="' + id + '"><input type="checkbox" id="' + id + '" data-path="' + path + '"' + (v ? " checked" : "") + desc +
          '><span class="switch__track"></span><span class="switch__text">' + esc(f.label) + (f.help ? "<small>" + esc(f.help) + "</small>" : "") + "</span></label>";
      case "sound": {
        const chk = L.checkSound(v);
        const msg = chk.warning ? '<span class="field__help" style="color:var(--' + (chk.warning.level === "danger" ? "danger" : "warn") + ')" id="' + id + '-w">' + esc(chk.warning.text) + "</span>" : "";
        return '<div class="field">' + label + '<input class="input" id="' + id + '" type="text" inputmode="numeric" autocomplete="off" data-path="' + path +
          '" value="' + esc(v) + '" placeholder="Blank = no sound"' + desc + ">" + help + msg + "</div>";
      }
      case "text":
        return '<div class="field">' + label + '<input class="input" id="' + id + '" type="text" maxlength="40" data-path="' + path + '" value="' + esc(v) + '">' + "</div>";
      case "list": {
        const items = Array.isArray(v) ? v : f.def;
        const rows = items.map((it, i) =>
          '<div class="listrow" style="--cols:' + (f.itemFields.length - 1) + '">' +
          f.itemFields.map((sf) => fieldHTML(sf, it[sf.id], path + "." + i + "." + sf.id, true)).join("") +
          '<button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-act="list-remove" data-path="' + path + '" data-index="' + i + '"' +
          (items.length <= f.min ? " disabled" : "") + ' aria-label="Remove ' + esc(it.name || "row " + (i + 1)) + '">' + icon("x") + "</button></div>"
        ).join("");
        return '<fieldset class="listfield"><legend>' + esc(f.label) + " (" + items.length + ")</legend>" + rows +
          (items.length < f.max ? '<button type="button" class="btn btn--sm btn--ghost" data-act="list-add" data-path="' + path + '">' + icon("plus") + esc(f.addLabel) + "</button>" : "") +
          "</fieldset>";
      }
      default:
        return "";
    }
  }

  function formHTML(id) {
    const def = L.getRecipe(id);
    const raw = rawInputs(id);
    const inp = L.normaliseInputs(id, raw);
    return def.fields.map((f) => {
      const h = fieldHTML(f, raw[f.id], f.id);
      if (!f.showIf) return h;
      return '<div class="cond' + (f.nested ? " cond--nested" : "") + '" data-showif="' + esc(JSON.stringify(f.showIf)) + '"' +
        (showMatches(f.showIf, inp) ? "" : " hidden") + ">" + h + "</div>";
    }).join("");
  }

  function showMatches(cond, inp) {
    return Object.keys(cond).every((k) => inp[k] === cond[k]);
  }

  /** Shows or hides the fields that depend on a tick box or choice, with a short reveal. */
  function applyShowIf(form, id) {
    const inp = L.normaliseInputs(id, rawInputs(id));
    $$(".cond", form).forEach((el) => {
      const show = showMatches(JSON.parse(el.getAttribute("data-showif")), inp);
      if (show === !el.hidden) return;
      el.hidden = !show;
      if (show) bump(el, "reveal");
    });
  }

  function setPath(obj, path, val) {
    const parts = path.split(".");
    let o = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = /^\d+$/.test(parts[i]) ? Number(parts[i]) : parts[i];
      if (o[k] == null) o[k] = {};
      o = o[k];
    }
    o[parts[parts.length - 1]] = val;
  }

  function pickerHTML(active) {
    const groups = ["Doors", "Lifts", "Security"];
    return groups.map((g) => {
      const items = L.recipes.filter((r) => r.group === g).map((r) =>
        '<a class="pick" href="#/recipes/' + r.id + '"' + (r.id === active ? ' aria-current="page"' : "") + ">" +
        '<span class="pick__icon">' + icon(r.icon) + "</span><span>" + esc(r.title) +
        (r.advanced ? '<span class="pick__adv">Advanced</span>' : "") + "</span>" +
        (r.confidence !== "official" ? '<span class="pick__dot pick__dot--' + r.confidence + '" title="' + esc(D.confidence[r.confidence].label) + '"></span>' : "") +
        "</a>"
      ).join("");
      return '<div class="picker__group"><span class="picker__label">' + g + '</span><div class="picker__grid">' + items + "</div></div>";
    }).join("");
  }

  function renderRecipes(arg) {
    let id = arg && L.recipes.some((r) => r.id === arg) ? arg : state.recipe.current;
    if (!L.recipes.some((r) => r.id === id)) id = "sliding-door";
    state.recipe.current = id;
    save();
    const def = L.getRecipe(id);

    const html =
      headHTML("Recipe builder", "Pick a build, get a checklist", "Fill in the sizes and every value updates live, ready to type into Town. Tick steps off as you go.") +
      '<nav class="picker" aria-label="Builds">' + pickerHTML(id) + "</nav>" +
      '<div class="builder">' +
      '<section class="card builder__form" aria-labelledby="formTitle">' +
      '<div class="row row--between" style="margin-bottom:14px"><h2 id="formTitle" class="h3" style="font-size:1.1rem">Your ' + esc(def.title.toLowerCase()) + "</h2>" +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="reset-form">' + icon("refresh") + "Defaults</button></div>" +
      '<form class="form" id="recipeForm" novalidate>' + formHTML(id) + "</form></section>" +
      '<section class="output" id="output" aria-label="Your checklist"></section></div>';

    return {
      html: html,
      mount(root) { bindRecipe(root, id); }
    };
  }

  function bindRecipe(root, id) {
    const form = $("#recipeForm", root);
    const out = $("#output", root);
    let timer = 0;
    let lastRecipe = null;
    let prevValues = null;
    let prevWarnings = null;

    function renderOut(first) {
      let r;
      try {
        r = L.buildRecipe(id, state.recipe.inputs[id]);
      } catch (err) {
        out.innerHTML = calloutHTML({ level: "danger", text: "Something went wrong building this recipe: " + err.message });
        return;
      }
      lastRecipe = r;
      const warnKeys = r.warnings.map((w) => w.text);
      out.innerHTML = outputHTML(r, prevWarnings);
      if (first) out.classList.add("stagger");
      else out.classList.remove("stagger");
      Array.from(out.children).forEach((c, i) => c.style.setProperty("--i", i));

      if (prevValues) {
        $$(".value", out).forEach((el, i) => {
          if (r.values[i] && prevValues[i] !== r.values[i].value) bump(el, "flash");
        });
      }
      prevValues = r.values.map((v) => v.value);
      prevWarnings = warnKeys;
      mountDiagram($(".diagram", out), r.diagram);
      updateProgress(false);
    }

    function updateProgress(celebrateIfDone) {
      if (!lastRecipe) return;
      const ticks = state.recipe.ticks[id] || {};
      const total = lastRecipe.steps.length;
      const done = lastRecipe.steps.filter((s) => ticks[s.key]).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const bar = $(".progress__bar", out);
      if (bar) bar.style.width = pct + "%";
      const pg = $(".progress", out);
      if (pg) pg.setAttribute("aria-valuenow", String(done));
      const cnt = $(".progress-count", out);
      if (cnt) cnt.textContent = done + " / " + total;
      const banner = $(".done-banner", out);
      if (banner) banner.classList.toggle("show", total > 0 && done === total);
      if (celebrateIfDone && total > 0 && done === total) celebrate(pg);
    }

    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(() => renderOut(false), 160);
    }

    function onInput(e) {
      const el = e.target;
      const path = el.getAttribute("data-path");
      if (!path) return;
      const raw = rawInputs(id);
      const val = el.type === "checkbox" ? el.checked : el.value;
      setPath(raw, path, val);
      if (el.hasAttribute("data-colour")) {
        const sw = el.parentNode.querySelector(".swatch");
        if (sw) { sw.style.setProperty("--sw", rgbOf(val)); bump(sw, "pop"); }
      }
      if (el.getAttribute("inputmode") === "numeric") {
        const fld = el.closest(".field");
        const old = fld && fld.querySelector('[id$="-w"]');
        if (old) old.remove();
        const chk = L.checkSound(val);
        if (chk.warning && fld) {
          const s = document.createElement("span");
          s.className = "field__help";
          s.id = el.id + "-w";
          s.style.color = "var(--" + (chk.warning.level === "danger" ? "danger" : "warn") + ")";
          s.textContent = chk.warning.text;
          fld.appendChild(s);
        }
      }
      save();
      applyShowIf(form, id);
      if (e.type === "change" || el.type === "checkbox" || el.type === "radio" || el.tagName === "SELECT") {
        clearTimeout(timer);
        renderOut(false);
      } else {
        schedule();
      }
    }
    form.addEventListener("input", onInput);
    form.addEventListener("change", onInput);
    form.addEventListener("submit", (e) => e.preventDefault());

    function rerenderForm(focusPath) {
      form.innerHTML = formHTML(id);
      if (focusPath) {
        const el = document.getElementById(fieldId(focusPath));
        if (el) el.focus();
      }
      renderOut(false);
    }

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (btn) {
        const act = btn.getAttribute("data-act");
        const def = L.getRecipe(id);
        if (act === "list-add" || act === "list-remove") {
          const path = btn.getAttribute("data-path");
          const f = def.fields.find((x) => x.id === path);
          const raw = rawInputs(id);
          const list = raw[path];
          if (act === "list-add" && list.length < f.max) {
            list.push(f.newItem(list.length));
            save();
            rerenderForm(path + "." + (list.length - 1) + ".name");
          } else if (act === "list-remove" && list.length > f.min) {
            list.splice(Number(btn.getAttribute("data-index")), 1);
            save();
            rerenderForm(null);
          }
          return;
        }
        if (act === "reset-form") {
          state.recipe.inputs[id] = {};
          save();
          rerenderForm(null);
          toast("Back to the default values", "refresh");
          return;
        }
        if (act === "copy-recipe" && lastRecipe) {
          copyText(L.recipeToText(lastRecipe), btn, "Checklist copied as text");
          return;
        }
        if (act === "print") {
          window.print();
          return;
        }
        if (act === "add-base" && lastRecipe) {
          const same = state.project.features.filter((f) => f.recipe === id).length;
          state.project.features.push({
            id: L.uid("feat"),
            name: lastRecipe.title + (same ? " " + (same + 1) : ""),
            desc: lastRecipe.values.map((v) => v.label + ": " + v.value).join(" · "),
            recipe: id,
            inputs: clone(lastRecipe.inputs),
            status: "planned"
          });
          save();
          toast("Added to My base", "building");
          return;
        }
        if (act === "reset-ticks") {
          state.recipe.ticks[id] = {};
          save();
          $$(".step", out).forEach((li) => {
            li.classList.remove("done");
            const cb = $("input", li);
            if (cb) cb.checked = false;
          });
          updateProgress(false);
          return;
        }
        if (act === "replay" && lastRecipe) {
          mountDiagram($(".diagram", out), lastRecipe.diagram);
          return;
        }
      }
      /* Tick a step by clicking anywhere on its row */
      const li = e.target.closest(".step");
      if (li && out.contains(li) && !e.target.closest("button, a, input")) {
        const cb = $("input", li);
        cb.checked = !cb.checked;
        cb.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

    out.addEventListener("change", (e) => {
      const cb = e.target;
      if (cb.type !== "checkbox") return;
      const li = cb.closest(".step");
      if (!li) return;
      const key = li.getAttribute("data-key");
      const ticks = state.recipe.ticks[id] || (state.recipe.ticks[id] = {});
      if (cb.checked) ticks[key] = true;
      else delete ticks[key];
      li.classList.toggle("done", cb.checked);
      save();
      updateProgress(cb.checked);
    });

    renderOut(true);
  }

  function partsTableHTML(r) {
    let rows = "";
    let lastG = null;
    r.parts.forEach((p) => {
      if (p.group !== lastG) {
        rows += '<tr class="parts__group"><td colspan="6">' + esc(p.group) + "</td></tr>";
        lastG = p.group;
      }
      const dash = '<span class="dash">-</span>';
      const plain = p.r1 == null;
      const col = L.colourInfo(p.colour);
      rows += '<tr' + (plain ? ' class="is-plain"' : "") + ">" +
        '<td class="parts__name" data-label="Part">' + esc(p.name) + (plain ? "<small>Plain part, no texture</small>" : "") + (p.confidence === "unverified" ? " " + badge("unverified") : "") + "</td>" +
        '<td data-label="R1" class="c-num">' + (plain ? dash : '<span class="r1"><b>' + esc(p.r1) + "</b><span>" + esc(TYPE_NAMES[p.r1] || "") + "</span></span>") + "</td>" +
        '<td data-label="R2" class="c-num"><span class="r2">' + (plain ? dash : esc(p.r2)) + "</span></td>" +
        '<td data-label="Image ID" class="mono c-num">' + (plain ? dash : esc(p.imageId)) + "</td>" +
        '<td data-label="Colour" class="parts__colour">' + (col ? '<span class="colourcell">' + swatchHTML(p.colour) + esc(p.colour) + "</span>" : esc(p.colour)) + "</td>" +
        '<td data-label="Place (from wire 1)" class="parts__place">' + esc(p.place) +
        (p.partTransparency != null ? '<div style="margin-top:6px"><span class="chip">Part Transparency ' + esc(p.partTransparency) + "</span></div>" : "") + "</td>" +
        "</tr>";
    });
    return '<div class="table-wrap"><table class="parts"><caption class="sr-only">Parts for ' + esc(r.title) + "</caption>" +
      '<thead><tr><th scope="col">Part</th><th scope="col">R1</th><th scope="col">R2</th><th scope="col">Image ID</th><th scope="col">Colour</th><th scope="col">Place (from wire 1)</th></tr></thead>' +
      "<tbody>" + rows + "</tbody></table></div>";
  }

  function stepsHTML(r) {
    const ticks = state.recipe.ticks[r.id] || {};
    let html = '<ul class="steps" role="list">';
    let lastSec = null;
    r.steps.forEach((s) => {
      if (s.section !== lastSec) {
        html += '<li class="steps__section">' + esc(s.section) + "</li>";
        lastSec = s.section;
      }
      const done = !!ticks[s.key];
      html += '<li class="step' + (done ? " done" : "") + '" data-key="' + esc(s.key) + '">' +
        '<span class="check"><input type="checkbox" id="st-' + esc(s.key) + '" aria-labelledby="stt-' + esc(s.key) + '"' + (done ? " checked" : "") + '>' +
        '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M8.5 15.5l4.5 4.5 8.5-9.5"/></svg></span>' +
        '<div class="step__text" id="stt-' + esc(s.key) + '"><span class="step__n">' + s.n + '.</span><span class="step__body">' + rich(s.text) + "</span></div></li>";
    });
    return html + "</ul>";
  }

  function outputHTML(r, prevWarnings) {
    const values = r.values.map((v) =>
      '<div class="value' + (v.key ? " value--key" : "") + (v.bad ? " value--bad" : "") + '"><div class="value__label">' + esc(v.label) + '</div><div class="value__v">' +
      (v.colour ? swatchHTML(v.colour) : "") + esc(v.value) + "</div></div>"
    ).join("");

    const order = { danger: 0, warn: 1, info: 2 };
    const warnings = r.warnings.slice().sort((a, b) => (order[a.level] || 2) - (order[b.level] || 2))
      .map((w) => calloutHTML(w, prevWarnings ? prevWarnings.indexOf(w.text) === -1 : false)).join("");

    return '<div class="card out-head card--glow">' +
      '<div class="out-head__icon">' + icon(r.icon) + "</div>" +
      '<div><div class="row"><h2>' + esc(r.title) + "</h2>" + badge(r.confidence) + (r.advanced ? '<span class="chip">Advanced</span>' : "") + "</div><p>" + esc(r.blurb) + "</p></div>" +
      '<div class="out-head__actions no-print">' +
      '<button type="button" class="btn btn--primary btn--sm" data-act="copy-recipe">' + icon("copy") + "Copy as text</button>" +
      '<button type="button" class="btn btn--sm" data-act="print">' + icon("print") + "Print</button>" +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="add-base">' + icon("building") + "Add to My base</button>" +
      (r.link ? '<a class="btn btn--sm btn--ghost" href="' + esc(r.link.url) + '" target="_blank" rel="noopener noreferrer">' + icon("external") + esc(r.link.label) + "</a>" : "") +
      "</div></div>" +
      '<div class="values">' + values + "</div>" +
      diagramShellHTML(r.diagram) +
      (warnings ? '<div class="warnings">' + warnings + "</div>" : "") +
      '<section class="card"><div class="card-title">' + icon("cube") + "<h3>Parts</h3></div>" +
      '<p class="small muted" style="margin:-6px 0 12px">Every row with an R1 is a wire: a Texture (not a Decal) with Transparency <b class="mono">' + D.wire.transparency + "</b>. " +
      "Start and end wires are " + esc(D.reservedColour.name) + ". Place is measured from that group's wire 1.</p>" +
      partsTableHTML(r) + "</section>" +
      '<section class="card"><div class="card-title">' + icon("check") + "<h3>Steps</h3><span class=\"spacer\"></span>" +
      '<button type="button" class="btn btn--sm btn--ghost no-print" data-act="reset-ticks">' + icon("refresh") + "Untick all</button></div>" +
      '<div class="progress-row" style="margin-bottom:14px"><div class="progress" role="progressbar" aria-label="Steps done" aria-valuemin="0" aria-valuemax="' + r.steps.length + '" aria-valuenow="0"><div class="progress__bar"></div></div><span class="progress-count">0 / ' + r.steps.length + "</span></div>" +
      stepsHTML(r) +
      '<div class="done-banner" style="margin-top:14px">' + icon("sparkle") + "All done. Nice wiring! Save your plot before you leave.</div></section>";
  }

  /* ------------------------------------------------------------------ */
  /* Diagrams                                                            */
  /* ------------------------------------------------------------------ */
  function diagramShellHTML(d) {
    const hasMotion = d && d.kind !== "flowOnly";
    const cap = d.kind === "lift" ? "Side view" : d.kind === "swing" ? "Top view" : d.view === "top" ? "Top view" : d.kind === "multi" ? "Front view" : "Front view";
    return '<section class="card diagram">' +
      '<div class="card-title" style="margin-bottom:0">' + icon(hasMotion ? "play" : "spark") + "<h3>" + (hasMotion ? "How it moves" : "Signal path") + '</h3><span class="spacer"></span>' +
      (hasMotion ? '<button type="button" class="btn btn--sm btn--ghost no-print" data-act="replay">' + icon("refresh") + "Replay</button>" : "") + "</div>" +
      (hasMotion ? '<div class="diagram__stage" data-stage="motion"><span class="diagram__cap">' + cap + "</span></div>" : "") +
      (d.lever ? '<div class="diagram__stage" data-stage="lever"><span class="diagram__cap">' + (d.lever.style === "console" ? "Your console lever" : "Your lever, from the side") + "</span></div>" : "") +
      (d.keypad ? '<div class="diagram__stage" data-stage="keypad"><span class="diagram__cap">Your keypad</span></div>' : "") +
      (d.flow ? '<div class="diagram__stage" data-stage="flow"><span class="diagram__cap">' + (hasMotion ? "Signal path" : "") + "</span></div>" : "") +
      "</section>";
  }

  function mountDiagram(el, d) {
    if (!el || !d) return;
    const motion = $('[data-stage="motion"]', el);
    const flow = $('[data-stage="flow"]', el);
    if (motion) {
      const cap = $(".diagram__cap", motion).outerHTML;
      let svg = "";
      if (d.kind === "slide") svg = slideSVG(d);
      else if (d.kind === "swing") svg = swingSVG(d);
      else if (d.kind === "lift") svg = liftSVG(d);
      else if (d.kind === "multi") svg = multiSVG(d);
      motion.innerHTML = cap + svg;
      animateMotion(motion, d);
    }
    const lev = $('[data-stage="lever"]', el);
    if (lev && d.lever) {
      const cap = $(".diagram__cap", lev).outerHTML;
      lev.innerHTML = cap + (d.lever.style === "console" ? consoleLeverSVG(d.lever) : barLeverSVG(d.lever));
      animateLever(lev, d);
    }
    const kp = $('[data-stage="keypad"]', el);
    if (kp && d.keypad) {
      const cap = $(".diagram__cap", kp).outerHTML;
      kp.innerHTML = cap + keypadSVG(d.keypad);
      animateLever(kp, d);
    }
    if (flow) {
      const cap = $(".diagram__cap", flow).outerHTML;
      flow.innerHTML = cap + flowSVG(d.flow);
    }
  }

  /** The lever (or real key) goes just before the door moves, and comes back just before it returns. */
  /* data-prop picks what changes: transform (default) or opacity, for the key's glow. */
  function animateLever(stage, d) {
    if (reduceMotion() || typeof Element.prototype.animate !== "function") return;
    const t = cycle(d.openS || d.seconds, d.closeS || d.seconds);
    const k = Math.min(0.45 / t.T, t.a * 0.8);
    const ease = "cubic-bezier(.55,0,.25,1)";
    $$("[data-lever]", stage).forEach((g) => {
      const from = g.getAttribute("data-from");
      const to = g.getAttribute("data-lever");
      const prop = g.getAttribute("data-prop") || "transform";
      if (prop === "transform") {
        g.style.transformBox = "view-box";
        g.style.transformOrigin = g.getAttribute("data-origin");
      }
      const kf = (v, offset, easing) => Object.assign({ [prop]: v, offset: offset }, easing ? { easing: easing } : {});
      g.animate([
        kf(from, 0), kf(from, t.a - k, ease), kf(to, t.a),
        kf(to, t.c - k, ease), kf(from, t.c), kf(from, 1)
      ], { duration: t.T * 1000, iterations: Infinity });
    });
  }

  const brick = (name) => (L.colourInfo(name) || { rgb: [128, 128, 128] }).rgb;
  /** Lighter (f > 0) or darker (f < 0) shade of an rgb triple, for the lit and shadowed faces. */
  const shade = (rgb, f) => "rgb(" + rgb.map((v) => Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))).join(",") + ")";

  /* Console lever: seen from the front-left and a little above. x runs front to back,  */
  /* y is up, z runs left to right along the crossbar (the axis the handle tips on).    */
  function consoleLeverSVG(lv) {
    const C = lv.dims;
    const ang = clamp(Number(lv.angle) || 45, 1, 180);
    const VW = 440, VH = 210, s = 34, cx = 205, gy = 138, DX = 0.5, DY = -0.36;
    const P = (x, y, z) => [cx + (x + z * DX) * s, gy - y * s + z * DY * s];
    const pts = (list) => list.map((q) => { const p = P(q[0], q[1], q[2]); return r1(p[0]) + "," + r1(p[1]); }).join(" ");
    const poly = (list, fill) => '<polygon points="' + pts(list) + '" style="fill:' + fill + ';stroke:rgba(0,0,0,.35);stroke-width:1;stroke-linejoin:round"/>';
    const dark = brick("Dark stone grey"), light = brick("Light stone grey"), red = brick("Really red"), black = brick("Really black");
    const L2 = C.base[2] / 2, W2 = C.base[0] / 2, H = C.base[1], sl = 0.5;
    const A = C.arm[1], bar = C.bar[0] / 2, gap = C.slotGap;

    let g = "";
    const sh = P(0, 0, 0);
    g += '<ellipse cx="' + r1(sh[0] + 6) + '" cy="' + r1(sh[1] + 4) + '" rx="' + r1((L2 + 1.2) * s) + '" ry="' + r1(1.25 * s) + '" style="fill:rgba(0,0,0,.22)"/>';
    // Base with sloped sides (the optional wedges), then the slots and red track on top
    g += poly([[-L2, H, -W2], [L2, H, -W2], [L2 + sl, 0, -W2 - sl], [-L2 - sl, 0, -W2 - sl]], shade(dark, -0.05));
    g += poly([[L2, H, -W2], [L2, H, W2], [L2 + sl, 0, W2 + sl], [L2 + sl, 0, -W2 - sl]], shade(dark, -0.38));
    g += poly([[-L2, H, -W2], [L2, H, -W2], [L2, H, W2], [-L2, H, W2]], shade(dark, 0.14));
    const z1 = -W2 - sl * 0.4, z2 = -W2 - sl * 0.72;
    g += poly([[-L2 + 0.6, 0.6, z1], [L2 - 0.6, 0.6, z1], [L2 - 0.45, 0.28, z2], [-L2 + 0.45, 0.28, z2]], shade(light, -0.42));
    const sx = C.slot[2] / 2, sw = C.slot[0] / 2, tx = C.track[2] / 2, tw = C.track[0] / 2;
    g += poly([[-tx, H, -tw], [tx, H, -tw], [tx, H, tw], [-tx, H, tw]], shade(red, -0.12));
    [gap, -gap].forEach((zc) => { g += poly([[-sx, H, zc - sw], [sx, H, zc - sw], [sx, H, zc + sw], [-sx, H, zc + sw]], shade(black, 0.08)); });

    // Handle: arms turn on the pivot; the crossbar and caps travel round it without turning
    const piv = (z) => P(0, H, z);
    const top = (z) => P(0, H + A, z);
    const Lpx = A * s;
    const orbit = (deg) => "rotate(" + deg + "deg) translate(0px, " + -Lpx + "px) rotate(" + -deg + "deg) translate(0px, " + Lpx + "px)";
    const near = piv(-gap);
    const origin = r1(near[0]) + "px " + r1(near[1]) + "px";
    const arm = (z) => {
      const a = piv(z), b = top(z);
      return '<g data-lever="rotate(' + ang + 'deg)" data-from="rotate(0deg)" data-origin="' + r1(a[0]) + "px " + r1(a[1]) + 'px">' +
        '<line x1="' + r1(a[0]) + '" y1="' + r1(a[1]) + '" x2="' + r1(b[0]) + '" y2="' + r1(b[1]) + '" style="stroke:rgba(0,0,0,.4);stroke-width:' + r1(C.arm[0] * s + 2) + ';stroke-linecap:round"/>' +
        '<line x1="' + r1(a[0]) + '" y1="' + r1(a[1]) + '" x2="' + r1(b[0]) + '" y2="' + r1(b[1]) + '" style="stroke:' + shade(dark, 0.18) + ";stroke-width:" + r1(C.arm[0] * s) + ';stroke-linecap:round"/></g>';
    };
    const cap = (z) => {
      const c = top(z), r = (C.cap / 2) * s;
      return '<circle cx="' + r1(c[0]) + '" cy="' + r1(c[1]) + '" r="' + r1(r) + '" style="fill:' + shade(red, -0.08) + ';stroke:rgba(0,0,0,.4);stroke-width:1"/>' +
        '<circle cx="' + r1(c[0] - r * 0.32) + '" cy="' + r1(c[1] - r * 0.34) + '" r="' + r1(r * 0.3) + '" style="fill:rgba(255,255,255,.55)"/>';
    };
    const moving = (inner) => '<g data-lever="' + orbit(ang) + '" data-from="' + orbit(0) + '" data-origin="' + origin + '">' + inner + "</g>";
    const b1 = top(-bar), b2 = top(bar);
    const crossbar =
      '<line x1="' + r1(b1[0]) + '" y1="' + r1(b1[1]) + '" x2="' + r1(b2[0]) + '" y2="' + r1(b2[1]) + '" style="stroke:rgba(0,0,0,.45);stroke-width:' + r1(C.bar[1] * s + 2) + ';stroke-linecap:round"/>' +
      '<line x1="' + r1(b1[0]) + '" y1="' + r1(b1[1]) + '" x2="' + r1(b2[0]) + '" y2="' + r1(b2[1]) + '" style="stroke:' + shade(light, -0.12) + ";stroke-width:" + r1(C.bar[1] * s) + ';stroke-linecap:round"/>' +
      '<line x1="' + r1(b1[0]) + '" y1="' + r1(b1[1] - C.bar[1] * s * 0.22) + '" x2="' + r1(b2[0]) + '" y2="' + r1(b2[1] - C.bar[1] * s * 0.22) + '" style="stroke:rgba(255,255,255,.6);stroke-width:' + r1(C.bar[1] * s * 0.18) + ';stroke-linecap:round"/>';

    // The throw angle sits in the corner: guides drawn on the handle hide it behind the depth
    const nTop = top(-gap);
    const guide = '<text class="dg-label dg-label--accent" x="' + (VW - 18) + '" y="26" text-anchor="end">Tips ' + ang + "\u00b0 back</text>" +
      '<text class="dg-label" x="' + (VW - 18) + '" y="42" text-anchor="end">along the slots</text>';

    const labels =
      '<circle class="dg-hinge" cx="' + r1(near[0]) + '" cy="' + r1(near[1]) + '" r="4"/>' +
      '<text class="dg-label" x="' + r1(nTop[0] - 22) + '" y="' + r1(nTop[1] - 2) + '" text-anchor="end">Pivot: both lever wires</text>' +
      '<path class="dg-arc" d="M' + r1(nTop[0] - 18) + " " + r1(nTop[1] + 4) + " L" + r1(near[0] - 6) + " " + r1(near[1] - 5) + '"/>' +
      '<text class="dg-label" x="' + r1(P(-L2 - sl, 0, -W2 - sl)[0]) + '" y="' + r1(P(0, 0, -W2 - sl)[1] + 20) + '">Front</text>' +
      '<text class="dg-label" x="' + r1(P(L2 + sl, 0, -W2 - sl)[0]) + '" y="' + r1(P(0, 0, -W2 - sl)[1] + 20) + '" text-anchor="end">Back</text>';

    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="' + esc("Console lever: a dark grey base with two black slots and a red track. The handle, a grey crossbar with red end caps on two arms, tips " + ang + " degrees back along the slots on its pivot.") + '">' +
      g + guide + arm(gap) + moving(crossbar + cap(bar)) + arm(-gap) + moving(cap(-bar)) + labels + "</svg>";
  }

  /* Simple bar lever on a wall, seen from the side: it tips away from the wall, towards you. */
  function barLeverSVG(lv) {
    const ang = clamp(Number(lv.angle) || 45, 1, 180);
    const VW = 440, VH = 200, s = 34, wx = 170, py = 150;
    const dark = brick("Dark stone grey"), red = brick("Really red");
    const px = wx + 12, Lpx = 2 * s, rad = (ang * Math.PI) / 180, R = Lpx * 0.6;
    let g = '<rect class="dg-wall" x="' + (wx - 46) + '" y="20" width="46" height="170" rx="4"/>' +
      '<text class="dg-label" x="' + (wx - 23) + '" y="16" text-anchor="middle">Wall</text>' +
      '<rect x="' + wx + '" y="' + (py - 10) + '" width="8" height="20" rx="2" style="fill:' + shade(dark, -0.2) + '"/>';
    const gx = px + Lpx * Math.sin(rad), gyy = py - Lpx * Math.cos(rad);
    g += '<line class="dg-arc" x1="' + px + '" y1="' + py + '" x2="' + r1(gx) + '" y2="' + r1(gyy) + '"/>' +
      '<path class="dg-arc" d="M' + px + " " + r1(py - R) + " A" + r1(R) + " " + r1(R) + " 0 " + (ang > 180 ? 1 : 0) + " 1 " + r1(px + R * Math.sin(rad)) + " " + r1(py - R * Math.cos(rad)) + '"/>' +
      '<text class="dg-label dg-label--accent" x="' + r1(px + (R + 14) * Math.sin(rad / 2)) + '" y="' + r1(py - (R + 14) * Math.cos(rad / 2) + 4) + '" text-anchor="middle">' + ang + "°</text>";
    g += '<g data-lever="rotate(' + ang + 'deg)" data-from="rotate(0deg)" data-origin="' + px + "px " + py + 'px">' +
      '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="' + (py - Lpx) + '" style="stroke:' + shade(dark, 0.2) + ";stroke-width:" + r1(0.4 * s) + ';stroke-linecap:round"/>' +
      '<circle cx="' + px + '" cy="' + (py - Lpx) + '" r="' + r1(0.32 * s) + '" style="fill:' + shade(red, -0.08) + '"/></g>';
    g += '<circle class="dg-hinge" cx="' + px + '" cy="' + py + '" r="4"/>' +
      '<text class="dg-label" x="' + (px + 14) + '" y="' + (py + 22) + '">Pivot: both lever wires</text>';
    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="' + esc("Side view: the lever bar tips " + ang + " degrees away from the wall on its pivot.") + '">' + g + "</svg>";
  }

  /* Keypad, seen from the front: a dark panel, a black screen strip and a 3 by 4 grid of keys. */
  /* The numbers are for reading the picture: in Town the keys are plain, unmarked parts.      */
  function keypadSVG(kp) {
    const P = kp.dims;
    const VW = 440, VH = 250, s = 48;
    const pw = P.panel[0] * s, ph = P.panel[1] * s, m = 0.25 * s;
    const x0 = 84, y0 = VH - ph - 18; // room above for the stage caption
    const ks = P.key[0] * s, kg = P.gap * s, step = ks + kg;
    const gx = x0 + (pw - (3 * ks + 2 * kg)) / 2;
    const sw = P.screen[0] * s, sh = P.screen[1] * s, sy = y0 + m;
    const ky = sy + sh + m;
    const dark = brick("Dark stone grey"), light = brick("Light stone grey"), black = brick("Really black");
    let row = 0, col = 0;
    kp.rows.forEach((r, ri) => { const ci = r.indexOf(kp.key); if (ci >= 0) { row = ri; col = ci; } });
    const cx = (c) => gx + c * step + ks / 2, cy = (r) => ky + r * step + ks / 2;
    const push = clamp(Number(kp.push) || 0, 0, 0.5);

    let g = '<rect x="' + r1(x0 + 5) + '" y="' + r1(y0 + 6) + '" width="' + r1(pw) + '" height="' + r1(ph) + '" rx="7" style="fill:rgba(0,0,0,.28)"/>' +
      '<rect x="' + r1(x0) + '" y="' + r1(y0) + '" width="' + r1(pw) + '" height="' + r1(ph) + '" rx="7" style="fill:' + shade(dark, 0.04) + ";stroke:" + shade(dark, -0.4) + ';stroke-width:1.2"/>' +
      '<rect x="' + r1(x0 + 3) + '" y="' + r1(y0 + 3) + '" width="' + r1(pw - 6) + '" height="3" rx="1.5" style="fill:rgba(255,255,255,.12)"/>' +
      '<rect x="' + r1(x0 + (pw - sw) / 2) + '" y="' + r1(sy) + '" width="' + r1(sw) + '" height="' + r1(sh) + '" rx="3" style="fill:' + shade(black, 0.06) + '"/>' +
      '<rect x="' + r1(x0 + (pw - sw) / 2 + 4) + '" y="' + r1(sy + 3) + '" width="' + r1(sw * 0.4) + '" height="2" rx="1" style="fill:rgba(255,255,255,.14)"/>';

    const keyFace = (r, c, label) => {
      const x = gx + c * step, y = ky + r * step;
      return '<rect x="' + r1(x) + '" y="' + r1(y + 2.5) + '" width="' + r1(ks) + '" height="' + r1(ks) + '" rx="4" style="fill:' + shade(light, -0.5) + '"/>' +
        '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(ks) + '" height="' + r1(ks) + '" rx="4" style="fill:' + shade(light, -0.04) + '"/>' +
        '<text class="kp-num" x="' + r1(x + ks / 2) + '" y="' + r1(y + ks / 2) + '">' + esc(label) + "</text>";
    };
    kp.rows.forEach((r, ri) => r.forEach((k, ci) => { if (ri !== row || ci !== col) g += keyFace(ri, ci, k); }));

    // The real key: same look as the others, pushed in when it fires. The rings are only for this picture.
    const kx = cx(col), kyc = cy(row);
    const sq = (pad, cls, extra) => '<rect class="' + cls + '" x="' + r1(kx - ks / 2 - pad) + '" y="' + r1(kyc - ks / 2 - pad) + '" width="' + r1(ks + 2 * pad) + '" height="' + r1(ks + 2 * pad) + '" rx="' + r1(4 + pad) + '"' + (extra || "") + "/>";
    const dip = r1(1.5 + push * 6);
    g += sq(7, "kp-pulse", ' data-prop="opacity" data-from="0" data-lever="0.9"') +
      '<g data-lever="translate(0px, ' + dip + 'px) scale(0.92)" data-from="translate(0px, 0px) scale(1)" data-origin="' + r1(kx) + "px " + r1(kyc) + 'px">' +
      keyFace(row, col, kp.key) + "</g>" + sq(4, "kp-ring");

    // Labels on the right, each level with what it names; the "other keys" label avoids the real key's row
    const lx = x0 + pw + 34, edge = x0 + pw + 4;
    const lead = (y, accent) => '<path class="' + (accent ? "kp-lead kp-lead--accent" : "kp-lead") + '" d="M' + r1(edge) + " " + r1(y) + " L" + r1(lx - 6) + " " + r1(y) + '"/>';
    const otherRow = row <= 1 ? 3 : 1;
    const named = kp.key === "*" || kp.key === "#" ? "the " + kp.key + " key" : "key " + kp.key;
    g += lead(sy + sh / 2) +
      '<text class="dg-label" x="' + r1(lx) + '" y="' + r1(sy + sh / 2 + 4) + '">Panel and screen: stay still</text>' +
      lead(kyc, true) +
      '<text class="dg-label dg-label--accent" x="' + r1(lx) + '" y="' + r1(kyc - 2) + '">Real key: ' + esc(kp.key) + "</text>" +
      '<text class="dg-label" x="' + r1(lx) + '" y="' + r1(kyc + 12) + '">Wired: 2 wires and a sender</text>' +
      lead(cy(otherRow)) +
      '<text class="dg-label" x="' + r1(lx) + '" y="' + r1(cy(otherRow) + 4) + '">Other keys: plain parts</text>';

    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="' + esc("Keypad from the front: a dark grey panel with a black screen strip and 12 light grey keys in a 3 by 4 grid. Only " + named + " is wired, and it pushes in to open the door. The other keys are plain parts.") + '">' + g + "</svg>";
  }

  /** Shared timeline: hold, go (openS), hold, return (closeS), hold. */
  function cycle(openS, closeS) {
    const o = clamp(Number(openS) || 1, 0.35, 4);
    const c = clamp(Number(closeS) || 1, 0.35, 4);
    const h1 = 0.9, h2 = 1.3, h3 = 0.5;
    const T = h1 + o + h2 + c + h3;
    return { T: T, a: h1 / T, b: (h1 + o) / T, c: (h1 + o + h2) / T, d: (h1 + o + h2 + c) / T };
  }

  function animateMotion(stage, d) {
    if (reduceMotion() || typeof Element.prototype.animate !== "function") return;
    $$("[data-move]", stage).forEach((g) => {
      const to = g.getAttribute("data-move");
      const from = g.getAttribute("data-from") || "translate(0px, 0px)";
      const t = cycle(d.openS || d.seconds, d.closeS || d.seconds);
      const origin = g.getAttribute("data-origin");
      if (origin) {
        g.style.transformBox = "view-box";
        g.style.transformOrigin = origin;
      }
      g.animate([
        { transform: from, offset: 0 },
        { transform: from, offset: t.a, easing: "cubic-bezier(.45,0,.25,1)" },
        { transform: to, offset: t.b },
        { transform: to, offset: t.c, easing: "cubic-bezier(.45,0,.25,1)" },
        { transform: from, offset: t.d },
        { transform: from, offset: 1 }
      ], { duration: t.T * 1000, iterations: Infinity });
    });
  }

  function arrowHTML(x1, y1, x2, y2, label, cls) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 6) return "";
    const ux = dx / len, uy = dy / len;
    const ex = x2 - ux * 6, ey = y2 - uy * 6;
    const head = "M" + r1(x2) + " " + r1(y2) + " L" + r1(ex - uy * 5) + " " + r1(ey + ux * 5) + " L" + r1(ex + uy * 5) + " " + r1(ey - ux * 5) + "Z";
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const vertical = Math.abs(dy) > Math.abs(dx);
    return '<path class="dg-arrow" d="M' + r1(x1) + " " + r1(y1) + " L" + r1(ex) + " " + r1(ey) + '"/>' +
      '<path class="dg-arrowhead" d="' + head + '"/>' +
      (label ? '<text class="dg-label ' + (cls || "dg-label--accent") + '" x="' + r1(vertical ? mx + 10 : mx) + '" y="' + r1(vertical ? my + 4 : my - 8) + '" text-anchor="' + (vertical ? "start" : "middle") + '">' + esc(label) + "</text>" : "");
  }

  function wireMarker(x, y, size, num) {
    return '<rect class="dg-wire" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(size) + '" height="' + r1(size) + '" rx="3"/>' +
      '<text class="dg-wire-num" x="' + r1(x + size / 2) + '" y="' + r1(y + size / 2) + '">' + num + "</text>";
  }

  /* Sliding / rising doors (front view) and hatches (top view) */
  function slideSVG(d) {
    const VW = 440, VH = 250, pad = 28;
    const w = Number(d.w), h = Number(d.h);
    const mx = d.move.x, my = d.move.y;
    const horizontal = Math.abs(mx) >= Math.abs(my);
    const top = d.view === "top";
    const ws = Math.max(0.9, Math.min(w, h) * 0.2);
    const w1 = horizontal ? { x: w / 2 - ws / 2, y: h + ws * 0.9 } : { x: w + ws * 1.1, y: h / 2 - ws / 2 };
    const w2 = { x: w1.x + mx, y: w1.y + my };
    let minX = Math.min(0, mx, w1.x, w2.x), maxX = Math.max(w, w + mx, w1.x + ws, w2.x + ws);
    let minY = Math.min(0, my, w1.y, w2.y), maxY = Math.max(h, h + my, w1.y + ws, w2.y + ws);
    if (d.ceiling) maxY = Math.max(maxY, d.ceiling);
    const mW = (maxX - minX) * 0.1 + 0.6, mH = (maxY - minY) * 0.08 + 0.6;
    minX -= mW; maxX += mW; maxY += mH;
    if (top) minY -= mH;
    const s = Math.min((VW - pad * 2) / (maxX - minX), (VH - pad * 2) / (maxY - minY));
    const ox = (VW - (maxX - minX) * s) / 2, oy = (VH - (maxY - minY) * s) / 2;
    const X = (x) => ox + (x - minX) * s;
    const Y = (y) => VH - oy - (y - minY) * s;
    const rect = (x0, y0, x1, y1, cls, extra) =>
      '<rect class="' + cls + '" x="' + r1(X(Math.min(x0, x1))) + '" y="' + r1(Y(Math.max(y0, y1))) + '" width="' + r1(Math.abs(x1 - x0) * s) + '" height="' + r1(Math.abs(y1 - y0) * s) + '"' + (extra || "") + "/>";

    let g = "";
    g += rect(minX, top ? minY : 0, maxX, maxY, "dg-wall", ' rx="6"');
    g += rect(0, 0, w, h, "dg-hole");
    const fits = !d.ceiling || h + my <= d.ceiling;
    if (d.ceiling) {
      if (!fits) g += rect(0, d.ceiling, w, h + my, "dg-danger-zone");
      g += '<line class="dg-ceiling' + (fits ? "" : " dg-ceiling--bad") + '" x1="' + r1(X(minX)) + '" x2="' + r1(X(maxX)) + '" y1="' + r1(Y(d.ceiling)) + '" y2="' + r1(Y(d.ceiling)) + '"/>';
      g += '<text class="dg-label' + (fits ? "" : " dg-label--danger") + '" x="' + r1(X(minX) + 8) + '" y="' + r1(Y(d.ceiling) - 6) + '">' + (fits ? "Ceiling" : "Ceiling: door pokes through") + "</text>";
    }
    g += rect(mx, my, w + mx, h + my, "dg-ghost", ' rx="2"');
    const dx = mx * s, dy = -my * s;
    let door = rect(0, 0, w, h, "dg-door", ' rx="2"');
    if (d.target) {
      const cx = X(w / 2), cy = Y(h / 2), rr = Math.min(w, h) * s * 0.36;
      door += '<circle class="dg-target" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr) + '"/><circle class="dg-target" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr * 0.55) + '"/><circle class="dg-target" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(rr * 0.12) + '"/>';
    }
    g += '<g data-move="translate(' + r1(dx) + "px, " + r1(dy) + 'px)">' + door + "</g>";
    if (!top) g += '<line class="dg-floor" x1="' + r1(X(minX) - 6) + '" x2="' + r1(X(maxX) + 6) + '" y1="' + r1(Y(0)) + '" y2="' + r1(Y(0)) + '"/>';
    const sz = ws * s;
    g += wireMarker(X(w1.x), Y(w1.y + ws), sz, 1);
    g += wireMarker(X(w2.x), Y(w2.y + ws), sz, 2);
    const dist = Math.hypot(mx, my);
    g += arrowHTML(X(w1.x + ws / 2) + (horizontal ? Math.sign(mx) * sz * 0.6 : 0), Y(w1.y + ws / 2) - (horizontal ? 0 : Math.sign(my) * sz * 0.6),
      X(w2.x + ws / 2) - (horizontal ? Math.sign(mx) * sz * 0.6 : 0), Y(w2.y + ws / 2) + (horizontal ? 0 : Math.sign(my) * sz * 0.6),
      L.fmt(dist) + " studs");
    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="' + esc((top ? "Top view: " : "Front view: ") + "the part moves " + L.fmt(dist) + " studs, the distance from wire 1 to wire 2.") + '">' + g + "</svg>";
  }

  /* Swinging door (top view) */
  function swingSVG(d) {
    const VW = 440, VH = 250;
    const w = Number(d.w), ang = Number(d.angle);
    const left = d.hinge === "left";
    const span = w * 2.4;
    const s = Math.min((VW - 60) / span, (VH - 60) / (w * 1.25));
    const hx = VW / 2 + (left ? -w * s / 2 : w * s / 2);
    const hy = 70;
    const t = Math.max(6, w * s * 0.08);
    const dir = left ? 1 : -1;
    const wallL = '<rect class="dg-wall" x="' + r1(left ? hx - w * s * 0.75 - 6 : hx - w * s - w * s * 0.75) + '" y="' + r1(hy - 8) + '" width="' + r1(w * s * 0.75) + '" height="16" rx="3"/>';
    const wallR = '<rect class="dg-wall" x="' + r1(left ? hx + w * s + 6 : hx + 6) + '" y="' + r1(hy - 8) + '" width="' + r1(w * s * 0.75) + '" height="16" rx="3"/>';
    const x0 = left ? hx : hx - w * s;
    const door = '<rect class="dg-door" x="' + r1(x0) + '" y="' + r1(hy - t / 2) + '" width="' + r1(w * s) + '" height="' + r1(t) + '" rx="2"/>';
    const rad = (ang * Math.PI) / 180;
    const ex = hx + dir * Math.cos(rad) * w * s, ey = hy + Math.sin(rad) * w * s;
    const sx = hx + dir * w * s, sy = hy;
    const arc = '<path class="dg-arc" d="M' + r1(sx) + " " + r1(sy) + " A" + r1(w * s) + " " + r1(w * s) + " 0 " + (ang > 180 ? 1 : 0) + " " + (left ? 1 : 0) + " " + r1(ex) + " " + r1(ey) + '"/>';
    const ghost = '<g transform="rotate(' + dir * ang + " " + r1(hx) + " " + r1(hy) + ')"><rect class="dg-ghost" x="' + r1(x0) + '" y="' + r1(hy - t / 2) + '" width="' + r1(w * s) + '" height="' + r1(t) + '" rx="2"/></g>';
    const ws = 16;
    const wires = '<g transform="translate(' + r1(hx - ws / 2 - (left ? 22 : -22)) + " " + r1(hy - 34) + ')">' +
      '<rect class="dg-wire" x="0" y="0" width="' + ws + '" height="' + ws + '" rx="3"/><text class="dg-wire-num" x="' + ws / 2 + '" y="' + ws / 2 + '">1</text>' +
      '<g transform="rotate(' + dir * Math.min(ang, 60) + " " + ws / 2 + " " + ws / 2 + ')" opacity=".9"><rect class="dg-wire" x="' + (ws * 0.25) + '" y="' + (ws * 0.25) + '" width="' + ws + '" height="' + ws + '" rx="3" style="fill:var(--accent)"/><text class="dg-wire-num" x="' + (ws * 0.75) + '" y="' + (ws * 0.75) + '">2</text></g></g>';
    const lbl = '<text class="dg-label dg-label--accent" x="' + r1(hx + dir * w * s * 0.42) + '" y="' + r1(hy + w * s * 0.42) + '" text-anchor="middle">' + ang + "°</text>" +
      '<text class="dg-label" x="' + r1(hx) + '" y="' + r1(hy - 44) + '" text-anchor="middle">Both wires on the hinge</text>';
    const hinge = '<circle class="dg-hinge" cx="' + r1(hx) + '" cy="' + r1(hy) + '" r="4"/>';
    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="Top view: the door turns ' + ang + ' degrees on its ' + esc(d.hinge) + ' hinge.">' +
      wallL + wallR + arc + ghost +
      '<g data-move="rotate(' + dir * ang + 'deg)" data-from="rotate(0deg)" data-origin="' + r1(hx) + "px " + r1(hy) + 'px">' + door + "</g>" +
      hinge + wires + lbl + "</svg>";
  }

  /* Two-stop lift (side view) */
  function liftSVG(d) {
    const VW = 440, VH = 270, padY = 30;
    const H = Number(d.levelHeight);
    const lo = Math.min(d.from, d.to), hi = Math.max(d.from, d.to);
    const levels = d.levels.filter((l) => Number(l.v) >= lo && Number(l.v) <= hi);
    const span = (hi - lo) * H + H * 0.85;
    const s = (VH - padY * 2) / Math.max(span, H);
    const shaftW = 64, sx = VW / 2 - shaftW / 2;
    const Y = (lvl) => VH - padY - (lvl - lo) * H * s;
    let g = "";
    g += '<rect class="dg-shaft" x="' + sx + '" y="' + r1(padY - 6) + '" width="' + shaftW + '" height="' + r1(VH - padY * 2 + 6) + '" rx="4"/>';
    levels.forEach((l) => {
      const y = Y(Number(l.v));
      g += '<line class="dg-floor" x1="40" x2="' + (sx - 4) + '" y1="' + r1(y) + '" y2="' + r1(y) + '"/>';
      g += '<line class="dg-floor" x1="' + (sx + shaftW + 4) + '" x2="' + (VW - 90) + '" y1="' + r1(y) + '" y2="' + r1(y) + '"/>';
      g += '<text class="dg-label" x="40" y="' + r1(y - 7) + '">' + esc(l.label) + "</text>";
    });
    const fromY = Y(d.from), toY = Y(d.to);
    const car = '<rect class="dg-door" x="' + (sx + 6) + '" y="' + r1(fromY - 7) + '" width="' + (shaftW - 12) + '" height="7" rx="2"/>' +
      '<circle class="dg-person" cx="' + (VW / 2) + '" cy="' + r1(fromY - 34) + '" r="5.5"/><rect class="dg-person" x="' + (VW / 2 - 6) + '" y="' + r1(fromY - 27) + '" width="12" height="19" rx="4"/>';
    g += '<rect class="dg-ghost" x="' + (sx + 6) + '" y="' + r1(toY - 7) + '" width="' + (shaftW - 12) + '" height="7" rx="2"/>';
    g += '<g data-move="translate(0px, ' + r1(toY - fromY) + 'px)">' + car + "</g>";
    const wx = sx + shaftW + 26;
    g += wireMarker(wx - 8, fromY - 22, 16, 1);
    g += wireMarker(wx - 8, toY - 22, 16, 2);
    const travel = L.liftTravel(d.from, d.to, H);
    if (travel > 0) {
      const up = d.to > d.from;
      g += arrowHTML(wx, fromY - 22 - (up ? 4 : -20), wx, toY - 22 + (up ? 20 : -4), L.fmt(travel) + " studs");
    }
    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="Side view: the lift car travels ' + L.fmt(travel) + ' studs between its two stops.">' + g + "</svg>";
  }

  /* Several shutters (front view) */
  function multiSVG(d) {
    const n = d.items.length;
    const cell = 104;
    const VW = Math.max(440, n * cell + 40), VH = 210;
    const maxD = Math.max.apply(null, d.items.map((it) => Math.hypot(it.move.x, it.move.y)).concat([1]));
    const k = 42 / maxD;
    let g = "";
    d.items.forEach((it, i) => {
      const cx = (VW - n * cell) / 2 + cell * i + cell / 2;
      const cy = 100;
      const S = 44;
      const mvx = it.move.x * k, mvy = -it.move.y * k;
      g += '<rect class="dg-hole" x="' + r1(cx - S / 2) + '" y="' + r1(cy - S / 2) + '" width="' + S + '" height="' + S + '" rx="3"/>';
      g += '<g data-move="translate(' + r1(mvx) + "px, " + r1(mvy) + 'px)"><rect class="dg-door" x="' + r1(cx - S / 2 - mvx) + '" y="' + r1(cy - S / 2 - mvy) + '" width="' + S + '" height="' + S + '" rx="3"/></g>';
      g += '<text class="dg-label" x="' + r1(cx) + '" y="' + (cy + S / 2 + 46) + '" text-anchor="middle">' + esc(it.label) + "</text>";
      const dist = Math.hypot(it.move.x, it.move.y);
      const dirWord = it.move.x < 0 ? "left" : it.move.x > 0 ? "right" : it.move.y > 0 ? "up" : "down";
      g += '<text class="dg-label dg-label--accent" x="' + r1(cx) + '" y="' + (cy + S / 2 + 62) + '" text-anchor="middle">' + L.fmt(dist) + " " + dirWord + "</text>";
    });
    return '<svg viewBox="0 0 ' + VW + " " + VH + '" role="img" aria-label="Front view: every shutter moves at once when the lockdown button is pressed.">' + g + "</svg>";
  }

  /* Signal flow between groups */
  function flowSVG(f) {
    const maxCol = Math.max.apply(null, f.nodes.map((n) => n.col));
    const NW = 132, NH = 50, GX = maxCol >= 2 ? 184 : 250, GY = 84, pad = 26;
    const maxRow = Math.max.apply(null, f.nodes.map((n) => n.row));
    const VW = Math.max(440, pad * 2 + NW + maxCol * GX), VH = pad * 2 + NH + maxRow * GY + 24;
    const offX = (VW - (pad * 2 + NW + maxCol * GX)) / 2;
    const pos = {};
    f.nodes.forEach((n) => { pos[n.id] = { x: offX + pad + n.col * GX, y: pad + 16 + n.row * GY, n: n }; });
    const centre = (p) => ({ x: p.x + NW / 2, y: p.y + NH / 2 });
    function edgePoint(p, toward) {
      const c = centre(p);
      const dx = toward.x - c.x, dy = toward.y - c.y;
      const sx = Math.abs(dx) / (NW / 2 + 6), sy = Math.abs(dy) / (NH / 2 + 6);
      const t = 1 / Math.max(sx, sy, 0.0001);
      return { x: c.x + dx * t, y: c.y + dy * t };
    }
    let edges = "", signals = "", tags = "";
    const tagged = {};
    f.edges.forEach((e, i) => {
      const A = pos[e.from], B = pos[e.to];
      if (!A || !B) return;
      const ca = centre(A), cb = centre(B);
      const p0 = edgePoint(A, cb), p3 = edgePoint(B, ca);
      const horiz = Math.abs(cb.x - ca.x) >= Math.abs(cb.y - ca.y);
      const bend = 0.45;
      const p1 = horiz ? { x: p0.x + (p3.x - p0.x) * bend, y: p0.y } : { x: p0.x, y: p0.y + (p3.y - p0.y) * bend };
      const p2 = horiz ? { x: p3.x - (p3.x - p0.x) * bend, y: p3.y } : { x: p3.x, y: p3.y - (p3.y - p0.y) * bend };
      const path = "M" + r1(p0.x) + " " + r1(p0.y) + " C" + r1(p1.x) + " " + r1(p1.y) + " " + r1(p2.x) + " " + r1(p2.y) + " " + r1(p3.x) + " " + r1(p3.y);
      const col = rgbOf(e.colour) || "var(--accent)";
      const soft = "color-mix(in srgb, " + col + " 72%, white)";
      edges += '<path class="flow-edge' + (e.faint ? " flow-edge--faint" : "") + '" d="' + path + '" style="stroke:' + soft + '"/>';
      const ang = Math.atan2(p3.y - p2.y, p3.x - p2.x);
      const ah = 9;
      edges += '<path d="M' + r1(p3.x) + " " + r1(p3.y) + " L" + r1(p3.x - ah * Math.cos(ang - 0.45)) + " " + r1(p3.y - ah * Math.sin(ang - 0.45)) +
        " L" + r1(p3.x - ah * Math.cos(ang + 0.45)) + " " + r1(p3.y - ah * Math.sin(ang + 0.45)) + 'Z" style="fill:' + soft + '" opacity="' + (e.faint ? 0.35 : 0.85) + '"/>';
      if (!e.faint) {
        signals += '<path class="flow-signal" pathLength="100" d="' + path + '" style="stroke:' + soft + ";filter:drop-shadow(0 0 4px " + col + ");animation-delay:" + (i * 0.6).toFixed(1) + 's"/>';
      }
      if (!tagged[e.colour] && !e.faint) {
        tagged[e.colour] = true;
        const t = 0.5, u = 1 - t;
        const mx = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
        const my = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;
        const label = e.colour + (e.label ? " · " + e.label : "");
        const tw = label.length * 5.6 + 26;
        const tx = horiz ? mx - tw / 2 : mx + 10;
        const ty = horiz ? my - 30 : my - 11;
        tags += '<g class="flow-tag" transform="translate(' + r1(tx) + " " + r1(ty) + ')"><rect width="' + r1(tw) + '" height="22" rx="11"/>' +
          '<circle cx="12" cy="11" r="5" style="fill:' + col + '"/><text x="22" y="14.5">' + esc(label) + "</text></g>";
      }
    });
    const nodes = f.nodes.map((n, i) => {
      const p = pos[n.id];
      return '<g class="flow-node pulse" style="animation-delay:' + i * 0.3 + 's"><rect x="' + r1(p.x) + '" y="' + r1(p.y) + '" width="' + NW + '" height="' + NH + '" rx="13"/>' +
        '<text class="fn-title" x="' + r1(p.x + NW / 2) + '" y="' + r1(p.y + 21) + '">' + esc(n.label) + "</text>" +
        '<text class="fn-sub" x="' + r1(p.x + NW / 2) + '" y="' + r1(p.y + 37) + '">' + esc(n.sub || "") + "</text></g>";
    }).join("");
    const desc = f.edges.filter((e) => !e.faint).map((e) => {
      const a = pos[e.from], b = pos[e.to];
      return (a ? a.n.label : "") + " sends " + e.colour + " to " + (b ? b.n.label : "");
    }).join(". ");
    return '<svg viewBox="0 0 ' + r1(VW) + " " + r1(VH) + '" role="img" aria-label="' + esc("Signal path. " + desc + ".") + '">' + edges + signals + nodes + tags + "</svg>";
  }

  /* ================================================================== */
  /* COLOUR PLANNER                                                      */
  /* ================================================================== */
  function renderColours() {
    const html =
      headHTML("Colour planner", "One colour per system", "A part's colour is its channel: a sender triggers every receiver of the same colour on your plot. Give each system its own colour so buttons never trigger the wrong thing.") +
      '<div class="planner">' +
      '<section class="card" aria-labelledby="sysTitle">' +
      '<div class="card-title">' + icon("palette") + '<h2 id="sysTitle" style="font-size:1.1rem">Your systems</h2><span class="spacer"></span><span class="chip" id="sysCount"></span></div>' +
      '<div id="plannerAlerts" class="stack" style="margin-bottom:12px"></div>' +
      '<ul class="sys-list" id="sysList"></ul>' +
      '<div class="row" style="margin-top:14px">' +
      '<button type="button" class="btn btn--primary btn--sm" data-act="add">' + icon("plus") + "Add a system</button>" +
      '<button type="button" class="btn btn--sm" data-act="auto">' + icon("sparkle") + "Fix clashes and gaps</button>" +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="reassign">' + icon("shuffle") + "Reassign all</button>" +
      "</div>" +
      '<div class="row" style="margin-top:8px">' +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="copy">' + icon("copy") + "Copy as text</button>" +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="from-base">' + icon("building") + "Load from My base</button>" +
      '<button type="button" class="btn btn--sm btn--ghost" data-act="to-base">' + icon("save") + "Save to My base</button>" +
      "</div></section>" +
      '<div class="stack">' +
      '<section class="card" aria-labelledby="palTitle"><div class="card-title">' + icon("spark") + '<h2 id="palTitle" style="font-size:1.1rem">Palette</h2><span class="spacer"></span><span class="chip" id="palFree"></span></div>' +
      '<div class="palette" id="palette"></div>' +
      '<p class="small muted" style="margin-top:12px">Swatches are previews from Roblox\'s BrickColor table. ' + srcLink("brickcolor") + "</p></section>" +
      '<div class="reserved">' + swatchHTML(D.reservedColour.name, "swatch--lg") +
      "<div><strong>" + icon("lockIcon", "icon--sm") + " " + esc(D.reservedColour.name) + '</strong><p class="small muted">Reserved for ' + esc(D.reservedColour.use) + ". Never used as a channel.</p></div></div>" +
      calloutHTML({ level: "warn", text: D.colourReminder }) +
      "</div></div>";
    return { html: html, mount: bindColours };
  }

  function bindColours(root) {
    const list = $("#sysList", root);
    let firstPaint = true;

    function paint(focus) {
      const systems = state.planner.systems;
      const cl = L.colourClashes(systems);
      const clashBy = {};
      cl.clashes.forEach((c) => { clashBy[c.colour] = c.systems; });
      const use = plannerUse();

      list.innerHTML = systems.map((s) => {
        const clash = clashBy[s.colour];
        const others = clash ? clash.filter((n) => n !== s.name) : [];
        return '<li class="sys' + (clash ? " clash" : "") + '" data-id="' + esc(s.id) + '"' + (firstPaint ? "" : ' style="animation:none"') + ">" +
          swatchHTML(s.colour, "swatch--lg") +
          '<label class="sr-only" for="sn-' + esc(s.id) + '">System name</label>' +
          '<input class="input" id="sn-' + esc(s.id) + '" data-field="name" value="' + esc(s.name) + '" placeholder="e.g. Vault door" maxlength="40">' +
          '<label class="sr-only" for="sc-' + esc(s.id) + '">Colour for ' + esc(s.name) + "</label>" +
          '<select class="select" id="sc-' + esc(s.id) + '" data-field="colour"><option value="">No colour yet</option>' +
          L.paletteNames().map((n) => {
            const u = (use[n] || []).filter((x) => x !== s.name);
            return '<option value="' + esc(n) + '"' + (n === s.colour ? " selected" : "") + ">" + esc(n) + (u.length ? " (used by " + esc(u.join(", ")) + ")" : "") + "</option>";
          }).join("") +
          '<option disabled>' + esc(D.reservedColour.name) + " (reserved)</option></select>" +
          '<button type="button" class="icon-btn icon-btn--sm icon-btn--danger sys__remove" data-act="remove" aria-label="Remove ' + esc(s.name || "system") + '">' + icon("x") + "</button>" +
          (clash ? '<div class="sys__err">Shares ' + esc(s.colour) + " with " + esc(others.join(", ") || "another system with the same name") + "</div>" : "") +
          "</li>";
      }).join("") || '<li class="empty">No systems yet. Add one to get a colour.</li>';
      firstPaint = false;

      const alerts = [];
      cl.clashes.forEach((c) => alerts.push(calloutHTML({ level: "danger", text: c.systems.join(" and ") + " share " + c.colour + ". A sender would trigger both. Pick another colour or press \"Fix clashes and gaps\"." })));
      if (cl.reserved.length) alerts.push(calloutHTML({ level: "danger", text: D.reservedColour.name + " is reserved for start and end wires." }));
      const unassigned = systems.filter((s) => !s.colour).length;
      if (systems.length > D.palette.length) alerts.push(calloutHTML({ level: "warn", text: "You have " + systems.length + " systems but only " + D.palette.length + " channel colours. Combine systems that should always fire together." }));
      else if (unassigned) alerts.push(calloutHTML({ level: "info", text: unassigned + (unassigned === 1 ? " system has" : " systems have") + " no colour yet." }));
      if (!cl.clashes.length && !unassigned && systems.length) alerts.push(calloutHTML({ level: "ok", text: "Every system has its own colour." }));
      $("#plannerAlerts", root).innerHTML = alerts.join("");
      $("#sysCount", root).textContent = systems.length + (systems.length === 1 ? " system" : " systems");

      const usedCount = Object.keys(use).filter((n) => L.paletteNames().includes(n)).length;
      $("#palFree", root).textContent = (D.palette.length - usedCount) + " free";
      $("#palette", root).innerHTML = D.palette.map((p) => {
        const u = use[p.name] || [];
        return '<div class="pal' + (u.length > 1 ? " clash" : u.length ? " used" : "") + '"' + (p.note ? ' title="' + esc(p.note) + '"' : "") + ">" +
          swatchHTML(p.name) + "<div><strong>" + esc(p.name) + (p.note ? " *" : "") + "</strong><span>" + (u.length ? esc(u.join(", ")) : "Free") + "</span></div></div>";
      }).join("") + D.palette.filter((p) => p.note).map((p) => '<p class="small muted" style="grid-column:1/-1">* <b>' + esc(p.name) + ":</b> " + esc(p.note) + "</p>").join("");

      if (focus) {
        const el = document.getElementById(focus.id);
        if (el) {
          el.focus();
          if (focus.sel != null && el.setSelectionRange) el.setSelectionRange(focus.sel, focus.sel);
          if (focus.select && el.select) el.select();
        }
      }
    }

    function sysById(id) { return state.planner.systems.find((s) => s.id === id); }

    list.addEventListener("input", (e) => {
      const li = e.target.closest(".sys");
      if (!li || e.target.getAttribute("data-field") !== "name") return;
      const s = sysById(li.getAttribute("data-id"));
      s.name = e.target.value;
      save();
      paint({ id: e.target.id, sel: e.target.selectionStart });
    });
    list.addEventListener("change", (e) => {
      const li = e.target.closest(".sys");
      if (!li || e.target.getAttribute("data-field") !== "colour") return;
      const s = sysById(li.getAttribute("data-id"));
      s.colour = e.target.value;
      save();
      paint({ id: e.target.id });
      const sw = $('.sys[data-id="' + s.id + '"] .swatch', list);
      bump(sw, "pop");
    });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const act = btn.getAttribute("data-act");
      const systems = state.planner.systems;
      if (act === "remove") {
        const li = btn.closest(".sys");
        state.planner.systems = systems.filter((s) => s.id !== li.getAttribute("data-id"));
        save();
        paint();
      } else if (act === "add") {
        const used = new Set(systems.map((s) => s.colour));
        const free = L.paletteNames().find((n) => !used.has(n)) || "";
        const s = { id: L.uid("sys"), name: "New system", colour: free };
        systems.push(s);
        save();
        paint({ id: "sn-" + s.id, select: true });
        bump($('.sys[data-id="' + s.id + '"] .swatch', list), "pop");
        if (!free) toast("No free colours left", "alert");
      } else if (act === "auto" || act === "reassign") {
        const input = act === "reassign" ? systems.map((s) => ({ name: s.name })) : systems;
        const plan = L.planColours(input);
        let changed = 0;
        plan.assignments.forEach((a, i) => {
          const c = a.colour || "";
          if (systems[i].colour !== c) changed++;
          systems[i].colour = c;
        });
        save();
        paint();
        $$(".swatch", list).forEach((sw) => bump(sw, "pop"));
        toast(changed ? changed + (changed === 1 ? " colour changed" : " colours changed") : "Nothing to fix", "sparkle");
      } else if (act === "copy") {
        copyText(systems.map((s) => s.name + ": " + (s.colour || "no colour")).join("\n") + "\nReserved: " + D.reservedColour.name + " for every start and end wire.", btn, "Colour list copied");
      } else if (act === "from-base") {
        if (systems.length && !window.confirm("Replace this list with the colour channels from My base?")) return;
        state.planner.systems = state.project.channels.map((c) => ({ id: L.uid("sys"), name: c.system, colour: c.colour }));
        save();
        firstPaint = true;
        paint();
        toast("Loaded from My base", "building");
      } else if (act === "to-base") {
        state.project.channels = systems.map((s) => ({ system: s.name, colour: s.colour }));
        save();
        toast("Saved to My base", "save");
      }
    });

    paint();
  }

  /* ================================================================== */
  /* WIRE TYPES                                                          */
  /* ================================================================== */
  function renderTypes() {
    const cards = D.wireTypes.map((t, i) => {
      const long = String(t.r1).length > 2;
      const notes = t.notes.map((n) => "<li><span>" + rich(n.text) + "</span>" + badge(n.confidence) + "</li>").join("");
      return '<article class="card wtype" style="--i:' + i + '">' +
        '<div class="wtype__num' + (long ? " wtype__num--long" : "") + '"><span><small>R1</small>' + esc(t.r1) + "</span></div>" +
        '<div><h3>' + esc(t.name) + '</h3><div class="badges" style="margin-top:6px">' + badge(t.confidence) + "</div></div>" +
        '<div class="wtype__body"><div class="wtype__r2"><b>R2</b>' + rich(t.r2) + (t.r2Confidence ? " " + badge(t.r2Confidence) : "") + "</div>" +
        (notes ? '<ul class="wtype__notes">' + notes + "</ul>" : "") +
        (t.mixedNote ? '<p class="small muted">' + esc(t.mixedNote) + "</p>" : "") +
        "<div>" + srcLink(t.source) + "</div></div></article>";
    }).join("");

    const html =
      headHTML("Reference", "Wire types", "R1 (Repeat box 1) picks the type. R2 (Repeat box 2) is that type's setting. Colour is the channel for senders, receivers, monitors and cameras.") +
      '<div class="grid grid--3 stagger">' + cards + "</div>" +
      '<section class="section"><div class="section-head"><div><span class="eyebrow">Combining groups</span><h2>Nested wiring</h2></div>' + badge(D.nested.confidence) + "</div>" +
      '<div class="grid grid--2">' +
      '<div class="card"><ol class="stack" style="padding-left:20px">' + D.nested.points.map((p) => "<li>" + rich(p) + "</li>").join("") + '</ol><div style="margin-top:12px">' + srcLink(D.nested.source) + "</div></div>" +
      '<div class="stack">' + D.wireFacts.filter((f) => ["needs-12", "two-positions", "more-stops", "relative", "pivot"].indexOf(f.id) !== -1)
        .map((f) => calloutHTML({ level: f.confidence === "unverified" ? "warn" : "info", text: f.text, confidence: f.confidence, source: f.source })).join("") + "</div>" +
      "</div></section>";
    return { html: html };
  }

  /* ================================================================== */
  /* COMMANDS                                                            */
  /* ================================================================== */
  function renderCommands() {
    const html =
      headHTML("Cheat sheet", "Commands and keybinds", esc(D.commandWhere) + " Click any command to copy it.") +
      '<div class="row" style="margin-bottom:16px"><div class="search" style="flex:1"><label class="sr-only" for="cmdSearch">Search commands</label>' + icon("search") +
      '<input class="input" id="cmdSearch" type="search" placeholder="Search, e.g. save, trust, wire" autocomplete="off"></div>' +
      '<span class="chip" id="cmdCount"></span></div>' +
      '<div class="table-wrap"><table class="cmds"><caption class="sr-only">Town commands</caption><thead><tr><th scope="col">Command</th><th scope="col">Alias</th><th scope="col">What it does</th></tr></thead><tbody id="cmdBody"></tbody></table></div>' +
      '<p class="small muted" style="margin-top:10px">' + badge("official") + " All commands are from the official wiki. " + srcLink("wiki-commands") + "</p>" +
      '<section class="section"><div class="section-head"><div><span class="eyebrow">Building tools</span><h2>Keybinds</h2></div></div>' +
      '<div class="grid grid--3">' + D.keybinds.map((k) =>
        '<div class="card keybind"><span class="keybind__keys">' + kbdHTML(k.keys) + "</span><strong>" + esc(k.does) + '</strong><div class="fact__meta" style="margin-top:0">' + badge(k.confidence) + "</div></div>"
      ).join("") + "</div></section>" +
      '<section class="section">' + calloutHTML({ level: "info", text: "The usual editing loop: type !uwc, make your change, then type !wc again.", confidence: "official", source: "wiki" }) + "</section>";

    return {
      html: html,
      mount(root) {
        const body = $("#cmdBody", root);
        const input = $("#cmdSearch", root);
        function hl(text, q) {
          const e = esc(text);
          if (!q) return e;
          const i = text.toLowerCase().indexOf(q);
          if (i === -1) return e;
          return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
        }
        function paint() {
          const q = input.value.trim().toLowerCase();
          const rows = D.commands.filter((c) => !q || (c.cmd + " " + c.alias + " " + c.desc).toLowerCase().indexOf(q) !== -1);
          body.innerHTML = rows.map((c) =>
            '<tr class="' + (c.key ? "key-cmd" : "") + '">' +
            '<td><button type="button" class="cmd-big" data-copy="' + esc(c.copy) + '" aria-label="Copy ' + esc(c.copy.trim()) + '">' + icon("copy") + "<span>" + hl(c.cmd, q) + "</span></button></td>" +
            "<td>" + (c.alias ? '<button type="button" class="cmd-big" data-copy="' + esc(c.alias + (/ $/.test(c.copy) ? " " : "")) + '" aria-label="Copy ' + esc(c.alias) + '">' + icon("copy") + "<span>" + hl(c.alias, q) + "</span></button>" : '<span class="dash">-</span>') + "</td>" +
            '<td class="desc">' + hl(c.desc, q) + (c.danger ? ' <span class="badge badge--unverified">' + icon("alert") + "Deletes everything</span>" : "") + "</td></tr>"
          ).join("") || '<tr><td colspan="3" class="empty">No command matches "' + esc(q) + '".</td></tr>';
          $("#cmdCount", root).textContent = rows.length + " of " + D.commands.length;
        }
        input.addEventListener("input", paint);
        paint();
      }
    };
  }

  /* ================================================================== */
  /* TROUBLESHOOTER                                                      */
  /* ================================================================== */
  const ts = { sym: null, idx: 0, fixing: false, log: [], back: false };

  function renderTroubleshoot(arg) {
    if (arg && D.troubleshooter.some((s) => s.id === arg)) {
      if (ts.sym !== arg) { ts.sym = arg; ts.idx = 0; ts.fixing = false; ts.log = []; }
    } else if (!arg) {
      ts.sym = null;
    }
    const html =
      headHTML("Troubleshooter", "What's going wrong?", "Pick the symptom. Answer a few yes or no questions and you'll land on the fix.") +
      '<div id="tsRoot"></div>';
    return { html: html, mount: bindTroubleshoot };
  }

  function bindTroubleshoot(root) {
    const box = $("#tsRoot", root);

    function paint() {
      if (!ts.sym) {
        box.innerHTML = '<div class="symptoms stagger">' + D.troubleshooter.map((s, i) =>
          '<a class="symptom" href="#/troubleshoot/' + s.id + '" style="--i:' + i + ';text-decoration:none"><span class="symptom__icon">' + icon(s.icon) + "</span><span><strong>" + rich(s.title) + "</strong><small>" +
          (s.checks.length ? s.checks.length + (s.checks.length === 1 ? " check" : " checks") : "Straight to the fix") + "</small></span></a>"
        ).join("") + "</div>";
        return;
      }
      const s = D.troubleshooter.find((x) => x.id === ts.sym);
      const n = s.checks.length;
      const dots = s.checks.map((c, i) => {
        const l = ts.log[i];
        const cls = i === ts.idx && !ts.fixing && ts.idx < n ? "now" : l ? (l.a === "yes" ? "done" : "fixed") : i === ts.idx && ts.fixing ? "now" : "";
        return '<span class="ts-dot ' + cls + '"></span>';
      }).join("") + '<span class="ts-dot ' + (ts.idx >= n ? "now" : "") + '"></span>';

      const trail = ts.log.length ? '<ul class="ts-trail">' + ts.log.map((l) =>
        '<li class="' + (l.a === "yes" ? "yes" : "fixed") + '">' + icon(l.a === "yes" ? "check" : "wrench") + "<span>" + rich(l.q) + " <strong>" + (l.a === "yes" ? "Yes" : "Fixed") + "</strong></span></li>"
      ).join("") + "</ul>" : "";

      let card;
      const cls = "card ts-card" + (ts.back ? " back" : "");
      if (ts.idx < n && !ts.fixing) {
        const c = s.checks[ts.idx];
        card = '<div class="' + cls + '"><p class="small muted">Check ' + (ts.idx + 1) + " of " + n + '</p><p class="ts-q" tabindex="-1">' + rich(c.q) + "</p>" +
          '<div class="fact__meta">' + badge(c.confidence) + srcLink(c.source) + "</div>" +
          '<div class="ts-answers"><button type="button" class="btn btn--primary" data-act="yes">' + icon("check") + "Yes</button>" +
          '<button type="button" class="btn" data-act="no">' + icon("x") + "No / not sure</button></div></div>";
      } else if (ts.fixing) {
        const c = s.checks[ts.idx];
        card = '<div class="' + cls + ' ts-fix"><h3 tabindex="-1">' + icon("wrench") + "Here's the fix</h3><p style=\"margin-top:10px;font-size:1.05rem\">" + rich(c.fix) + "</p>" +
          '<div class="fact__meta">' + badge(c.confidence) + srcLink(c.source) + "</div>" +
          '<div class="ts-answers"><button type="button" class="btn btn--primary" data-act="fixed">' + icon("check") + (ts.idx + 1 < n ? "Done, next check" : "Done") + "</button>" +
          '<button type="button" class="btn" data-act="back">' + icon("left") + "Back</button></div></div>";
      } else {
        card = '<div class="' + cls + ' ts-final"><h3 tabindex="-1">' + icon("sparkle") + (n ? "All checks done" : "The fix") + '</h3><p style="margin-top:10px;font-size:1.05rem">' + rich(s.final) + "</p>" +
          (s.confidence ? '<div class="fact__meta">' + badge(s.confidence) + srcLink(s.source) + "</div>" : "") +
          '<div class="row" style="margin-top:16px">' + (s.link ? '<a class="btn btn--primary" href="' + esc(s.link) + '">' + icon("recipes") + "Open the recipe builder</a>" : "") +
          (n ? '<button type="button" class="btn" data-act="restart">' + icon("refresh") + "Start over</button>" : "") +
          '<a class="btn btn--ghost" href="#/troubleshoot">' + icon("left") + "Another problem</a></div></div>";
      }
      box.innerHTML = '<div class="ts">' +
        '<div class="row row--between"><div class="row"><span class="symptom__icon">' + icon(s.icon) + "</span><h2>" + rich(s.title) + "</h2></div>" +
        '<a class="btn btn--sm btn--ghost" href="#/troubleshoot">' + icon("left") + "All symptoms</a></div>" +
        (n ? '<div class="ts-dots" aria-hidden="true">' + dots + "</div>" : "") + card + trail + "</div>";
      ts.back = false;
      const focusEl = $(".ts-card [tabindex='-1']", box);
      if (focusEl) focusEl.focus({ preventScroll: true });
    }

    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b || !ts.sym) return;
      const s = D.troubleshooter.find((x) => x.id === ts.sym);
      const act = b.getAttribute("data-act");
      if (act === "yes") {
        ts.log[ts.idx] = { q: s.checks[ts.idx].q, a: "yes" };
        ts.idx++;
      } else if (act === "no") {
        ts.fixing = true;
      } else if (act === "fixed") {
        ts.log[ts.idx] = { q: s.checks[ts.idx].q, a: "fixed" };
        ts.fixing = false;
        ts.idx++;
      } else if (act === "back") {
        ts.fixing = false;
        ts.back = true;
      } else if (act === "restart") {
        ts.idx = 0; ts.fixing = false; ts.log = []; ts.back = true;
      }
      ts.log = ts.log.slice(0, ts.idx);
      paint();
    });
    paint();
  }

  /* ================================================================== */
  /* MY BASE                                                             */
  /* ================================================================== */
  function renderBase() {
    const html =
      '<div id="baseRoot"></div>' +
      '<input type="file" id="importFile" accept=".json,application/json" class="sr-only" tabindex="-1" aria-hidden="true">';
    return { html: html, mount: bindBase };
  }

  function bindBase(root) {
    const box = $("#baseRoot", root);
    const C = 2 * Math.PI * 40;
    let editing = null;

    function ringHTML(pct) {
      return '<div class="ring" role="img" aria-label="' + pct + ' percent of build steps done"><svg viewBox="0 0 96 96" aria-hidden="true">' +
        '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent-2)"/></linearGradient></defs>' +
        '<circle class="ring__track" cx="48" cy="48" r="40"/><circle class="ring__bar" cx="48" cy="48" r="40" stroke-dasharray="' + r1(C) + '" stroke-dashoffset="' + r1(C) + '"/></svg>' +
        '<div class="ring__num"><span>' + pct + "%<small>done</small></span></div></div>";
    }

    let painted = false;
    function paint() {
      box.classList.toggle("calm", painted);
      painted = true;
      const p = state.project;
      const prog = L.projectProgress(p);
      const stages = p.stages.map((st, i) => {
        const done = st.steps.length > 0 && st.steps.every((x) => x.done);
        const steps = st.steps.map((x) => {
          const isEditing = editing === x.id;
          return '<li class="step' + (x.done ? " done" : "") + '" data-step="' + esc(x.id) + '" data-stage="' + esc(st.id) + '">' +
            '<span class="check"><input type="checkbox" id="bs-' + esc(x.id) + '" aria-labelledby="bst-' + esc(x.id) + '"' + (x.done ? " checked" : "") + '><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M8.5 15.5l4.5 4.5 8.5-9.5"/></svg></span>' +
            (isEditing
              ? '<input class="input" data-edit="' + esc(x.id) + '" value="' + esc(x.text) + '" aria-label="Edit step" maxlength="200">'
              : '<div class="step__text" id="bst-' + esc(x.id) + '"><span class="step__body">' + rich(x.text) + "</span></div>") +
            '<span class="step__tools">' +
            '<button type="button" class="icon-btn icon-btn--sm" data-act="edit-step" aria-label="Edit step">' + icon("edit", "icon--sm") + "</button>" +
            '<button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-act="del-step" aria-label="Delete step">' + icon("trash", "icon--sm") + "</button></span></li>";
        }).join("");
        return '<li class="stage' + (done ? " complete" : "") + '" data-stage="' + esc(st.id) + '" style="--i:' + i + '">' +
          '<div class="stage__node">' + (done ? icon("check") : i + 1) + "</div>" +
          '<div class="card stage__card"><div class="stage__head"><h3>' + esc(st.title) + '</h3><div class="stage__save">' +
          cmdHTML("!nsave " + st.save) + cmdHTML("!nload " + st.save) + "</div></div>" +
          '<ul class="steps" role="list">' + steps + "</ul>" +
          '<form class="add-step" data-stage="' + esc(st.id) + '"><label class="sr-only" for="add-' + esc(st.id) + '">Add a step to ' + esc(st.title) + "</label>" +
          '<input class="input" id="add-' + esc(st.id) + '" placeholder="Add a step" maxlength="200">' +
          '<button class="btn btn--sm" type="submit">' + icon("plus") + "Add</button></form></div></li>";
      }).join("");

      const features = p.features.map((f) => {
        const r = f.recipe ? L.recipes.find((x) => x.id === f.recipe) : null;
        return '<article class="card feature" data-feat="' + esc(f.id) + '">' +
          '<div class="feature__head"><span class="feature__icon">' + icon(r ? r.icon : "cube") + '</span><div style="flex:1"><h3>' + esc(f.name) + "</h3><p>" + esc(f.desc) + "</p></div>" +
          '<button type="button" class="icon-btn icon-btn--sm icon-btn--danger" data-act="del-feat" aria-label="Remove ' + esc(f.name) + '">' + icon("x", "icon--sm") + "</button></div>" +
          '<div class="seg" role="group" aria-label="Status of ' + esc(f.name) + '">' + L.FEATURE_STATUSES.map((st) =>
            '<button type="button" data-act="status" data-status="' + st + '" aria-pressed="' + (f.status === st) + '">' + st.charAt(0).toUpperCase() + st.slice(1) + "</button>"
          ).join("") + "</div>" +
          (r ? '<button type="button" class="btn btn--sm btn--ghost" data-act="open-recipe">' + icon("recipes") + "Open in recipe builder</button>" : "") +
          "</article>";
      }).join("");

      const cl = L.colourClashes(p.channels.map((c) => ({ name: c.system, colour: c.colour })));
      const channels = p.channels.map((c) => "<li>" + swatchHTML(c.colour) + "<span>" + esc(c.system) + '</span><span class="small muted">' + esc(c.colour || "No colour") + "</span></li>").join("");
      const questions = p.questions.map((q) =>
        '<li class="question' + (q.done ? " done" : "") + '" data-q="' + esc(q.id) + '"><span class="check"><input type="checkbox" id="q-' + esc(q.id) + '"' + (q.done ? " checked" : "") + '><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M8.5 15.5l4.5 4.5 8.5-9.5"/></svg></span>' +
        '<label for="q-' + esc(q.id) + '">' + esc(q.text) + "</label>" +
        '<input class="input" data-answer="' + esc(q.id) + '" value="' + esc(q.answer || "") + '" placeholder="What did you find in game?" aria-label="Answer: ' + esc(q.text) + '" maxlength="200"></li>'
      ).join("");

      box.innerHTML =
        '<section class="card card--glow base-hero" style="--i:0">' + ringHTML(prog.pct) +
        '<div><span class="eyebrow">My base</span><h1 class="sr-only" tabindex="-1">My base: ' + esc(p.name) + "</h1>" +
        '<label class="sr-only" for="pName">Project name</label><input class="input input--inline title-input" id="pName" data-p="name" value="' + esc(p.name) + '" maxlength="60">' +
        '<label class="sr-only" for="pSummary">Summary</label><textarea class="input input--inline input--grow" id="pSummary" data-p="summary" rows="1" maxlength="200" style="color:var(--muted)">' + esc(p.summary) + "</textarea>" +
        '<p class="small muted" style="padding-left:10px">' + prog.done + " of " + prog.total + " build steps done</p></div>" +
        '<div class="base-hero__actions">' +
        '<button type="button" class="btn btn--sm" data-act="export">' + icon("download") + "Export</button>" +
        '<button type="button" class="btn btn--sm" data-act="import">' + icon("upload") + "Import</button>" +
        '<button type="button" class="btn btn--sm btn--danger" data-act="reset">' + icon("refresh") + "Reset to sample</button></div></section>" +

        '<section class="section"><div class="section-head"><div><span class="eyebrow">The plan</span><h2>Specs</h2></div></div>' +
        '<div class="specs">' + p.specs.map((x, i) =>
          '<div class="spec"><label class="spec__k" for="spec-' + i + '">' + esc(x.k) + '</label><textarea class="input input--inline input--grow" id="spec-' + i + '" data-spec="' + i + '" rows="1" maxlength="200">' + esc(x.v) + "</textarea></div>"
        ).join("") + "</div></section>" +

        '<section class="section"><div class="section-head"><div><span class="eyebrow">Build order</span><h2>Stages</h2></div><p>Save after each stage. Click a save name to copy the command.</p></div>' +
        '<ol class="timeline stagger">' + stages + "</ol></section>" +

        '<section class="section"><div class="section-head"><div><span class="eyebrow">Wired features</span><h2>What you\'re wiring</h2></div><p>Open any feature in the recipe builder with its values filled in.</p></div>' +
        '<div class="grid grid--3 stagger">' + (features || '<p class="muted">No features yet. Use "Add to My base" in the recipe builder.</p>') + "</div></section>" +

        '<section class="section grid grid--2">' +
        '<div class="card"><div class="card-title">' + icon("palette") + "<h3>Colour channels</h3></div>" +
        (cl.clashes.length ? calloutHTML({ level: "danger", text: cl.clashes.map((c) => c.systems.join(" and ") + " share " + c.colour).join(". ") + "." }) : "") +
        '<ul class="channels" style="margin-top:10px">' + channels + "</ul>" +
        '<button type="button" class="btn btn--sm btn--ghost" data-act="to-planner" style="margin-top:12px">' + icon("palette") + "Edit in colour planner</button></div>" +
        '<div class="card"><div class="card-title">' + icon("alert") + "<h3>Not yet checked</h3>" + badge("unverified") + "</div>" +
        '<p class="small muted" style="margin:-6px 0 10px">Test these in game and note what you find.</p>' +
        '<ul class="questions">' + questions + "</ul></div></section>" +

        '<section class="section"><div class="card"><div class="card-title">' + icon("edit") + '<h3><label for="pNotes">Notes</label></h3></div>' +
        '<textarea class="textarea" id="pNotes" data-p="notes" placeholder="Anything to remember for next time" maxlength="4000">' + esc(p.notes || "") + "</textarea></div></section>";

      $$(".input--grow", box).forEach(grow);
      requestAnimationFrame(() => {
        const bar = $(".ring__bar", box);
        if (bar) bar.style.strokeDashoffset = r1(C * (1 - prog.pct / 100));
      });
      const ed = $("[data-edit]", box);
      if (ed) { ed.focus(); ed.select(); }
    }

    function updateRing() {
      const prog = L.projectProgress(state.project);
      const bar = $(".ring__bar", box);
      if (bar) bar.style.strokeDashoffset = r1(C * (1 - prog.pct / 100));
      const num = $(".ring__num span", box);
      if (num) num.innerHTML = prog.pct + "%<small>done</small>";
      const ring = $(".ring", box);
      if (ring) ring.setAttribute("aria-label", prog.pct + " percent of build steps done");
      const txt = $(".base-hero .small.muted", box);
      if (txt) txt.textContent = prog.done + " of " + prog.total + " build steps done";
    }

    const findStage = (id) => state.project.stages.find((s) => s.id === id);

    function grow(el) { el.style.height = "auto"; el.style.height = el.scrollHeight + 2 + "px"; }

    box.addEventListener("input", (e) => {
      const t = e.target;
      const p = state.project;
      if (t.classList && t.classList.contains("input--grow")) grow(t);
      if (t.hasAttribute("data-p")) { p[t.getAttribute("data-p")] = t.value; save(); }
      else if (t.hasAttribute("data-spec")) { p.specs[Number(t.getAttribute("data-spec"))].v = t.value; save(); }
      else if (t.hasAttribute("data-answer")) {
        const q = p.questions.find((x) => x.id === t.getAttribute("data-answer"));
        if (q) { q.answer = t.value; save(); }
      }
    });

    box.addEventListener("change", (e) => {
      const t = e.target;
      if (t.type !== "checkbox") return;
      const stepLi = t.closest("[data-step]");
      if (stepLi) {
        const st = findStage(stepLi.getAttribute("data-stage"));
        const x = st.steps.find((s) => s.id === stepLi.getAttribute("data-step"));
        x.done = t.checked;
        stepLi.classList.toggle("done", t.checked);
        save();
        const stageLi = stepLi.closest(".stage");
        const complete = st.steps.length > 0 && st.steps.every((s) => s.done);
        const was = stageLi.classList.contains("complete");
        stageLi.classList.toggle("complete", complete);
        $(".stage__node", stageLi).innerHTML = complete ? icon("check") : String(state.project.stages.indexOf(st) + 1);
        if (complete && !was) { celebrate($(".stage__node", stageLi)); toast("Stage done. Save it: !nsave " + st.save, "sparkle"); }
        updateRing();
        return;
      }
      const qLi = t.closest("[data-q]");
      if (qLi) {
        const q = state.project.questions.find((x) => x.id === qLi.getAttribute("data-q"));
        q.done = t.checked;
        qLi.classList.toggle("done", t.checked);
        save();
      }
    });

    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) {
        const li = e.target.closest(".step");
        if (li && !e.target.closest("button, a, input, label")) {
          const cb = $("input[type=checkbox]", li);
          cb.checked = !cb.checked;
          cb.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return;
      }
      const act = b.getAttribute("data-act");
      const p = state.project;
      if (act === "edit-step") {
        editing = b.closest("[data-step]").getAttribute("data-step");
        paint();
      } else if (act === "del-step") {
        const li = b.closest("[data-step]");
        const st = findStage(li.getAttribute("data-stage"));
        st.steps = st.steps.filter((x) => x.id !== li.getAttribute("data-step"));
        save();
        paint();
        toast("Step deleted", "trash");
      } else if (act === "status") {
        const f = p.features.find((x) => x.id === b.closest("[data-feat]").getAttribute("data-feat"));
        f.status = b.getAttribute("data-status");
        save();
        $$("button[data-status]", b.parentNode).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        if (f.status === "tested") celebrate(b);
      } else if (act === "open-recipe") {
        const f = p.features.find((x) => x.id === b.closest("[data-feat]").getAttribute("data-feat"));
        state.recipe.inputs[f.recipe] = clone(f.inputs || {});
        save();
        location.hash = "#/recipes/" + f.recipe;
      } else if (act === "del-feat") {
        const f = p.features.find((x) => x.id === b.closest("[data-feat]").getAttribute("data-feat"));
        if (!window.confirm("Remove \"" + f.name + "\" from My base?")) return;
        p.features = p.features.filter((x) => x !== f);
        save();
        paint();
      } else if (act === "to-planner") {
        state.planner.systems = p.channels.map((c) => ({ id: L.uid("sys"), name: c.system, colour: c.colour }));
        save();
        location.hash = "#/colours";
      } else if (act === "export") {
        exportData();
      } else if (act === "import") {
        $("#importFile", root).click();
      } else if (act === "reset") {
        if (!window.confirm("Reset My base to the Security HQ sample? Your edits and ticks here will be replaced. Export first if you want to keep them.")) return;
        state.project = L.projectFromSample();
        save();
        paint();
        toast("Reset to the sample project", "refresh");
      }
    });

    box.addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target.closest(".add-step");
      if (!form) return;
      const input = $("input", form);
      const text = input.value.trim();
      if (!text) return;
      const st = findStage(form.getAttribute("data-stage"));
      st.steps.push({ id: L.uid("st"), text: text, done: false });
      save();
      paint();
      const again = document.getElementById("add-" + st.id);
      if (again) again.focus();
    });

    function commitEdit(input, keep) {
      if (!editing) return;
      const id = editing;
      editing = null;
      if (keep) {
        const text = input.value.trim();
        state.project.stages.forEach((st) => st.steps.forEach((x) => { if (x.id === id && text) x.text = text; }));
        save();
      }
      paint();
    }
    box.addEventListener("keydown", (e) => {
      const t = e.target;
      if (t.classList && t.classList.contains("input--grow") && e.key === "Enter") { e.preventDefault(); t.blur(); return; }
      if (!t.hasAttribute || !t.hasAttribute("data-edit")) return;
      if (e.key === "Enter") { e.preventDefault(); commitEdit(t, true); }
      else if (e.key === "Escape") { e.preventDefault(); commitEdit(t, false); }
    });
    box.addEventListener("focusout", (e) => {
      const t = e.target;
      if (t.hasAttribute && t.hasAttribute("data-edit") && editing) commitEdit(t, true);
    });

    $("#importFile", root).addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { toast("That file is too big to be an export", "alert"); return; }
      const reader = new FileReader();
      reader.onload = () => {
        let obj;
        try { obj = JSON.parse(String(reader.result)); } catch (err) { toast("That file isn't valid JSON", "alert"); return; }
        const res = L.validateImport(obj);
        if (!res.ok) { toast(res.error, "alert"); return; }
        if (!window.confirm("Replace your current data with this file?")) return;
        const data = res.data;
        if (data.project) state.project = data.project;
        if (data.planner && Array.isArray(data.planner.systems)) {
          state.planner.systems = data.planner.systems.filter(isObj).map((x) => ({ id: x.id || L.uid("sys"), name: String(x.name || ""), colour: typeof x.colour === "string" ? x.colour : "" }));
        }
        if (isObj(data.recipe)) {
          if (isObj(data.recipe.inputs)) state.recipe.inputs = data.recipe.inputs;
          if (isObj(data.recipe.ticks)) state.recipe.ticks = data.recipe.ticks;
        }
        save();
        paint();
        toast("Imported " + (data.project ? data.project.name : "your data"), "upload");
      };
      reader.onerror = () => toast("Couldn't read that file", "alert");
      reader.readAsText(file);
    });

    paint();
  }

  function exportData() {
    const payload = {
      app: "town-wiring-helper",
      version: 1,
      exported: new Date().toISOString(),
      project: state.project,
      planner: state.planner,
      recipe: { inputs: state.recipe.inputs, ticks: state.recipe.ticks }
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "town-wiring-helper-" + L.slug(state.project.name) + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Exported your data as a JSON file", "download");
  }

  /* ================================================================== */
  /* SOURCES                                                             */
  /* ================================================================== */
  function renderSources() {
    const group = (kind, title, ic) => {
      const items = D.sourceOrder.filter((k) => D.sources[k].kind === kind).map((k) => {
        const s = D.sources[k];
        return '<li><a class="source" href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + icon(ic) +
          "<span><strong>" + esc(s.label) + '</strong><span class="source__url">' + esc(s.url) + "</span></span>" + icon("external") + "</a></li>";
      }).join("");
      return '<section class="card"><div class="card-title">' + icon(ic) + "<h2 style=\"font-size:1.1rem\">" + esc(title) + "</h2></div><ul class=\"sources\">" + items + "</ul></section>";
    };
    const html =
      headHTML("Sources", "Where the facts come from", "Facts checked " + esc(D.checked) + ". Every fact on this site carries a badge that says how sure we are.") +
      '<div class="card legend" style="margin-bottom:18px">' +
      ["official", "community", "unverified"].map((k) => "<div>" + badge(k) + '<span class="muted">' + esc(D.confidence[k].long) + "</span></div>").join("") + "</div>" +
      '<div class="grid grid--2">' +
      group("official", "Official Town Wiki", "check") +
      '<div class="stack">' + group("community", "Community guides", "users") + group("roblox", "Roblox", "palette") + "</div></div>" +
      '<section class="section stack">' +
      calloutHTML({ level: "info", text: "The official wiki at hapless.studio/wiki renders with JavaScript, so a plain download of a page often comes back empty. Open it in a browser to read it." }) +
      calloutHTML({ level: "info", text: "When Town changes, update data.js. The README explains how, and tests.html checks the maths still works." }) +
      calloutHTML({ level: "warn", text: "Town Wiring Helper is fan-made. It isn't made by or affiliated with Hapless Studios or Roblox. It only shows information and never runs anything inside Roblox." }) +
      "</section>";
    return { html: html };
  }

  /* ================================================================== */
  /* Boot                                                                */
  /* ================================================================== */
  function boot() {
    const cd = document.getElementById("checkedDate");
    if (cd) cd.textContent = D.checked;
    applyTheme(false);
    $("#themeToggle").addEventListener("click", () => {
      state.theme = state.theme === "light" ? "dark" : "light";
      applyTheme(true);
      save();
    });
    if (!storageOK) showStorageNote();
    window.addEventListener("hashchange", route);
    route();
  }

  boot();
})();
