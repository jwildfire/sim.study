/* Sim Study: the clock, the city and the panels.
   Two engines give it a study: built.js plays one that study.builder built; sim.js makes one up.
   One call to another site, for study.builder's list of ready-made studies and a study picked from it, when the Study menu or the portfolio opens.
   study.machine's views (views.js) take the city's place through `stage` below, and may fetch files from this page's own site. One thing is stored in the browser: that the About panel has been seen. */
(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const hash = (k, d) => { const m = new RegExp(k + "=([\\w-]+)").exec(location.hash); return m ? m[1] : d; };
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canBuild = !!(window.StudyBuilder && window.SIM_STUDY_FILE && window.DecompressionStream);

  let held = false, S, mode = "arcade", opened = null, speed = 7, playing = false, autoOn = true, remake = null, acts = [], lastRewind = null, acc = 0, sel = null, tab = "over", vans = [], widget = null, lastT = 0, dirty = true, lastRender = 0, newsN = -1, trainHtml = null;
  // The day bar (the readout): `aim` is a day it shows that the clock has not been moved to yet, `drag` the pointer
  // holding its handle, `cost` how long the last seek each way took, `lastSeek` the last one, for the checks.
  let aim = null, drag = null, aimRaf = 0, lastSeek = null;
  const cost = { fwd: 0, back: 0 };
  // a tab a department, each named for its building in the city: [tab, name, building]
  const TABS = [["over", "HQ", "hq"], ["today", "Data hub", "hub"], ["clean", "Data cleaning", "dm"], ["week", "Monitoring", "rbqm"], ["safety", "Safety", "safety"], ["csr", "Statistics", "stats"], ["sub", "Regulatory", "reg"]];
  const FORMS = [["DM", "Demographics"], ["VS", "Vital signs"], ["LB", "Laboratory"], ["EX", "Dosing"], ["AE", "Adverse events"], ["DS", "Disposition"], ["DV", "Protocol deviations"]];
  const ARMC = ["#888888", "#d0661f", "#1f3a6e", "#4f9c94", "#8a6bb0"];
  const VIZ = [["aeExplorer", "ADAE", "Adverse Event Explorer"], ["aeTimelines", "ADAE", "Adverse Event Timelines"], ["hepExplorer", "ADLB", "Hepatic Safety Explorer"], ["resultsOverTime", "ADLB", "Results Over Time"], ["histogram", "ADLB", "Safety Histogram"]];

  const built = () => S.kind === "built";
  const date = (d, short) => S.dateOf(d).toLocaleDateString("en-GB", Object.assign({ timeZone: S.utc ? "UTC" : undefined }, short ? { day: "numeric", month: "short", year: "numeric" } : { weekday: "short", day: "numeric", month: "short", year: "numeric" }));
  const iso = (d) => S.dateOf(d + (S.utc ? 0 : 0.5)).toISOString().slice(0, 10);
  const n1 = (x, k) => (x === null || x === undefined || isNaN(x) ? "–" : (+x).toFixed(k === undefined ? 1 : k));
  const pct = (a, b) => (b ? Math.round((100 * a) / b) + "%" : "–");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const esc = (s) => String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const locked = () => S.phase === "analysis" || S.phase === "reporting" || S.done;
  // study.machine's views can take the city's place (views.js, a module, fills this in). While `on` is true the city is
  // not drawn and `frame` is called each frame instead; `study` is called each time a study opens.
  const stage = { on: false, frame: null, study: null };

  // ---------- the city ----------
  const G = 18, RING = [[2, 2], [6, 1], [11, 1], [15, 2], [16, 6], [16, 11], [15, 15], [11, 16], [6, 16], [2, 15], [1, 11], [1, 6]];
  const CAMPUS = [
    { k: "hq", name: "HQ", x: 9.05, y: 9.8, w: 1.15, d: 1.1, h: 36, col: "#3d4a5c" },
    { k: "hub", name: "Data hub", x: 8.25, y: 7.75, w: 1.5, d: 1.5, h: 64, col: "#5c7fb8" },
    { k: "dm", name: "Data cleaning", x: 6.4, y: 7.2, w: 1.2, d: 1.2, h: 24, col: "#b8865c" },
    { k: "rbqm", name: "Monitoring", x: 6.4, y: 9.3, w: 1.2, d: 1.2, h: 40, col: "#8a6bb0" },
    { k: "safety", name: "Safety", x: 10.4, y: 7.2, w: 1.2, d: 1.2, h: 44, col: "#b85c5c" },
    { k: "stats", name: "Statistics", x: 10.4, y: 9.3, w: 1.2, d: 1.2, h: 28, col: "#4f9c94" },
    { k: "reg", name: "Regulatory", x: 7.7, y: 9.8, w: 1.15, d: 1.1, h: 52, col: "#c9a23a" },
  ];
  const ROOF = ["#4fae49", "#e0a526", "#d2443a"];
  let SPOT = [], roads = new Set(), trees = [];
  function layout(n) {
    if (n <= 12) SPOT = Array.from({ length: n }, (_, i) => RING[Math.floor((i * 12) / n)]);
    else {
      const edge = [];
      for (let x = 1; x <= 16; x++) if (x < 8 || x > 10) edge.push([x, 1]);
      for (let y = 2; y <= 15; y++) if (y < 7 || y > 10) edge.push([16, y]);
      for (let x = 16; x >= 1; x--) if (x < 8 || x > 10) edge.push([x, 16]);
      for (let y = 15; y >= 2; y--) if (y < 7 || y > 10) edge.push([1, y]);
      SPOT = Array.from({ length: Math.min(n, edge.length) }, (_, i) => edge[Math.floor((i * edge.length) / Math.min(n, edge.length))]);
    }
    roads = new Set(); trees = [];
    SPOT.forEach(([sx, sy]) => {
      for (let x = Math.min(sx, 9); x <= Math.max(sx, 9); x++) roads.add(x + "," + sy);
      for (let y = Math.min(sy, 9); y <= Math.max(sy, 9); y++) roads.add("9," + y);
    });
    let a = 9; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) { const x = Math.floor(r() * G), y = Math.floor(r() * G);
      if (!roads.has(x + "," + y) && !(x > 5 && x < 12 && y > 5 && y < 12) && !SPOT.some((s) => s[0] === x && s[1] === y)) trees.push([x + 0.2 + r() * 0.6, y + 0.2 + r() * 0.6, 0.7 + r() * 0.6]); }
  }

  let TW = 40, TH = 20, ox = 0, oy = 0, c, placed = [];
  const P = (gx, gy, z) => [ox + ((gx - gy) * TW) / 2, oy + ((gx + gy) * TH) / 2 - (z || 0)];
  const shade = (hex, f) => "rgb(" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * f)))).join(",") + ")";
  function poly(pts, fill, stroke) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.stroke(); } }
  function box(x, y, w, d, h, col, roof) {
    const k = TW / 40; h *= k;
    const a = P(x, y, h), b = P(x + w, y, h), cc = P(x + w, y + d, h), dd = P(x, y + d, h), b0 = P(x + w, y), c0 = P(x + w, y + d), d0 = P(x, y + d);
    c.lineWidth = 1;
    poly([dd, cc, c0, d0], shade(col, 0.8), "rgba(0,0,0,.35)");
    poly([b, cc, c0, b0], shade(col, 0.58), "rgba(0,0,0,.35)");
    poly([a, b, cc, dd], roof || shade(col, 1.15), "rgba(0,0,0,.35)");
    c.strokeStyle = "rgba(0,0,0,.22)"; c.beginPath();
    for (let z = 8 * k; z < h - 2; z += 8 * k) { const l = P(x, y + d, z), m = P(x + w, y + d, z), r = P(x + w, y, z); c.moveTo(l[0], l[1]); c.lineTo(m[0], m[1]); c.lineTo(r[0], r[1]); }
    c.stroke();
    return h;
  }
  function label(p, text, bg, fg) {
    c.font = "600 " + Math.max(9, Math.round(TW * 0.27)) + "px ui-monospace,Menlo,monospace";
    const w = c.measureText(text).width + 8, h = Math.max(13, TW * 0.36), x = p[0] - w / 2; let y = p[1] - h;
    for (let n = 0; n < 6 && placed.some((q) => x < q[0] + q[2] && q[0] < x + w && y < q[1] + q[3] && q[1] < y + h); n++) y -= h + 1;
    placed.push([x, y, w, h]);
    c.fillStyle = bg || "rgba(21,23,26,.82)"; c.fillRect(x, y, w, h);
    c.fillStyle = fg || "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, p[0], y + h / 2 + 0.5);
  }
  const perFloor = () => Math.max(2, Math.ceil(S.cfg.target / S.sites.length / 4));
  const siteH = (s) => (s.active ? 12 + (1 + Math.floor(s.rand / perFloor())) * 8 : 0);
  function pathPoint(i, u) {
    const [sx, sy] = SPOT[i], l1 = Math.abs(9 - sx), l2 = Math.abs(8 - sy), at = u * (l1 + l2);
    if (at <= l1) return [sx + 0.5 + (9 - sx) * (l1 ? at / l1 : 1), sy + 0.5];
    return [9.5, sy + 0.5 + (8 - sy) * (l2 ? (at - l1) / l2 : 1)];
  }
  function campusOn(k) {
    const ph = S.phase, running = ph === "enrolling" || ph === "treatment" || ph === "cleaning";
    if (k === "hq") return true;
    if (k === "hub") return ph !== "start-up";
    if (k === "dm") return running && (built() ? S.forms.some(([f]) => /^(QUERY|DATAENT|DATACHG)$/.test(f)) : S.openQ > 0 || S.pending > 0);
    if (k === "rbqm") return running && (built() ? !!S.gsm : S.snapshots.length > 0);
    if (k === "safety") return running && S.aes.length > 0;
    if (k === "stats") return ph === "analysis" || ph === "reporting" || S.done;
    return built() ? false : ph === "reporting" || S.done;
  }

  function draw(t) {
    const cv = $("city"), r = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H || !S) return;
    if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    c = cv.getContext("2d"); c.setTransform(r, 0, 0, r, 0, 0);
    c.fillStyle = "#3b5a3a"; c.fillRect(0, 0, W, H);
    TW = Math.min(W / (G + 1), (H - 60) / (G / 2 + 1.2)); TH = TW / 2; ox = W / 2; oy = (H - G * TH) / 2 + 22;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const road = roads.has(x + "," + y), plaza = x > 5 && x < 12 && y > 5 && y < 12;
      poly([P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], road ? "#8b8f94" : plaza ? ((x + y) % 2 ? "#bdb8a8" : "#b5b0a0") : (x + y) % 2 ? "#5c9b4f" : "#569348");
    }
    const list = [], labels = [];
    trees.forEach(([x, y, s]) => list.push({ z: x + y, f: () => { const b = P(x, y), k = (TW / 40) * s; c.fillStyle = "#5b3d22"; c.fillRect(b[0] - k, b[1] - 5 * k, 2 * k, 5 * k); poly([[b[0] - 6 * k, b[1] - 4 * k], [b[0] + 6 * k, b[1] - 4 * k], [b[0], b[1] - 20 * k]], "#2f6d2c"); poly([[b[0] - 5 * k, b[1] - 10 * k], [b[0] + 5 * k, b[1] - 10 * k], [b[0], b[1] - 23 * k]], "#3a8136"); } }));
    CAMPUS.forEach((b) => list.push({ z: b.x + b.w / 2 + b.y + b.d / 2, f: () => {
      const on = campusOn(b.k), h = box(b.x, b.y, b.w, b.d, b.h, on ? b.col : "#8f949a");
      if (b.k === "hub") { const top = P(b.x + b.w / 2, b.y + b.d / 2, h); c.strokeStyle = "#222"; c.lineWidth = 2; c.beginPath(); c.moveTo(top[0], top[1]); c.lineTo(top[0], top[1] - TW * 0.5); c.stroke(); if (on && Math.floor(t / 500) % 2) { c.fillStyle = "#ff4b3e"; c.beginPath(); c.arc(top[0], top[1] - TW * 0.5, 2.5, 0, 7); c.fill(); } }
      let text = b.name;
      if (b.k === "dm" && S.openQ) text += " · " + S.openQ + " open";
      const open = TABS.some((x) => x[0] === tab && x[2] === b.k);
      b.at = P(b.x + b.w / 2, b.y + b.d / 2, h / 2); b.reach = Math.max(TW * 0.75, h * 0.6);
      labels.push([P(b.x + b.w / 2, b.y + b.d / 2, h + TW * 0.12), text, open ? "#fff" : on ? "rgba(31,58,110,.9)" : "rgba(60,62,66,.75)", open ? "#15171a" : null]);
    } }));
    S.sites.forEach((s, i) => { if (!SPOT[i]) return; const [sx, sy] = SPOT[i]; list.push({ z: sx + sy + 1, f: () => {
      if (sel === i) { c.lineWidth = 3; poly([P(sx, sy), P(sx + 1, sy), P(sx + 1, sy + 1), P(sx, sy + 1)], "rgba(255,255,255,.25)", "#fff"); }
      if (!s.active) { poly([P(sx + 0.1, sy + 0.1), P(sx + 0.9, sy + 0.1), P(sx + 0.9, sy + 0.9), P(sx + 0.1, sy + 0.9)], "#a68a5b", "#6e5a38"); labels.push([P(sx + 0.5, sy + 0.5, TW * 0.1), s.no + " opens day " + s.actDay, "rgba(60,62,66,.7)"]); return; }
      const h = box(sx + 0.12, sy + 0.12, 0.76, 0.76, siteH(s), "#e6dfcb", s.kri ? ROOF[s.flag] : "#cfcfcf");
      const top = P(sx + 0.5, sy + 0.5, h);
      c.fillStyle = "#fff"; c.fillRect(top[0] - TW * 0.09, top[1] - TW * 0.03, TW * 0.18, TW * 0.06); c.fillRect(top[0] - TW * 0.03, top[1] - TW * 0.09, TW * 0.06, TW * 0.18);
      labels.push([P(sx + 0.5, sy + 0.5, h + TW * 0.14), s.no + " · " + s.rand, sel === i ? "#fff" : null, sel === i ? "#15171a" : null]);
      if (s.flag === 2 || s.monitor !== null) { const bob = still ? 0 : Math.sin(t / 220 + i) * 3; labels.push([P(sx + 0.5, sy + 0.5, h + TW * 0.55 + bob), s.monitor !== null ? "monitor on the way" : "!", s.monitor !== null ? "#1f3a6e" : "#c23b32"]); }
    } }); });
    vans = vans.filter((v) => t - v.t0 < v.dur && SPOT[v.site]);
    vans.forEach((v) => { const u = Math.max(0, (t - v.t0) / v.dur), [x, y] = pathPoint(v.site, v.mon ? 1 - u : u); list.push({ z: x + y + 0.3, f: () => box(x - 0.14, y - 0.09, 0.28, 0.18, 6, v.mon ? "#2f5fd0" : "#ffffff") }); });
    list.sort((a, b) => a.z - b.z).forEach((o) => o.f());
    placed = []; labels.forEach((l) => label(l[0], l[1], l[2], l[3]));
    if (S.done) { c.font = "700 " + Math.round(TW * 0.7) + "px ui-monospace,Menlo,monospace"; c.textAlign = "center"; c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(0, H - TW * 2.6, W, TW * 1.3); c.fillStyle = "#ffe36b"; c.textBaseline = "middle"; c.fillText(S.banner || "READY TO SUBMIT", W / 2, H - TW * 1.95); }
  }

  // ---------- small charts of the page's own ----------
  function chart(cv, o) {
    const r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    cv.width = w * r; cv.height = h * r; const g = cv.getContext("2d"); g.scale(r, r);
    const L = 34, Rt = 8, T = 16, B = 18, x0 = o.xmin || 0, y0 = o.ymin || 0, x1 = Math.max(o.xmax, x0 + 1), y1 = Math.max(o.ymax, y0 + 1);
    const X = (x) => L + ((x - x0) / (x1 - x0)) * (w - L - Rt), Y = (y) => h - B - ((y - y0) / (y1 - y0)) * (h - T - B);
    g.font = "10px ui-monospace,Menlo,monospace"; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = y0 + ((y1 - y0) * i) / 4; g.strokeStyle = "#e7e3d7"; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(w - Rt, Y(y)); g.stroke(); g.fillStyle = "#666"; g.textAlign = "right"; g.textBaseline = "middle"; g.fillText(Math.abs(y1 - y0) < 12 ? y.toFixed(1) : Math.round(y), L - 4, Y(y)); }
    g.textAlign = "center"; g.textBaseline = "top"; (o.xl || []).forEach(([x, t]) => g.fillText(t, X(x), h - B + 4));
    let lx = L;
    o.series.forEach((s) => {
      g.strokeStyle = g.fillStyle = s.color; g.lineWidth = s.width || 2; g.setLineDash(s.dash || []);
      if (s.bars) { const bw = Math.max(1, (w - L - Rt) / (x1 - x0) - 1); s.pts.forEach(([x, y]) => g.fillRect(X(x) - bw / 2, Y(y), bw, Y(y0) - Y(y))); }
      else { g.beginPath(); let pen = false; s.pts.forEach(([x, y]) => { if (y === null) { pen = false; return; } pen ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)); pen = true; }); g.stroke(); if (s.dots) s.pts.forEach(([x, y]) => { if (y !== null) { g.beginPath(); g.arc(X(x), Y(y), 3, 0, 7); g.fill(); } }); }
      g.setLineDash([]); g.textAlign = "left"; g.textBaseline = "top"; g.fillRect(lx, 4, 10, 3); g.fillStyle = "#333"; g.fillText(s.name, lx + 14, 1); lx += 22 + g.measureText(s.name).width;
    });
  }
  const weekTicks = (maxDay) => { const out = [], step = maxDay > 200 ? 56 : maxDay > 90 ? 28 : 14; for (let d = 0; d <= maxDay; d += step) out.push([d, "wk " + d / 7]); return out; };

  // ---------- the other projects' charts, opened over the city ----------
  const SB_BASE = "https://jwildfire.github.io/study.builder/";
  const SCN = window.SimStudy.scenarios || null;
  // The overlay remembers what opened it (a key in the panel, the info button) and gives the keyboard back to it when
  // it closes: always for Close and Escape, and otherwise only when the keyboard was inside the overlay.
  let opener = null;
  function clearViz() { if (widget && widget.destroy) { try { widget.destroy(); } catch (e) { /* the widget is gone already */ } } widget = null; $("viz").hidden = true; $("viz").classList.remove("ss-study"); $("vizBody").textContent = ""; }
  function closeViz(back) {
    const inside = $("viz").contains(document.activeElement), was = opener; opener = null; clearViz();
    if (!was || !(back === true || inside)) return;
    // The panel draws its keys again, so the one that opened the overlay may be gone: its twin by the same name stands in.
    let to = was.el.isConnected ? was.el : null;
    if (!to && was.attr) to = [...document.querySelectorAll("[" + was.attr + "]")].find((n) => n.getAttribute(was.attr) === was.val) || null;
    if (to) to.focus({ preventScroll: true });
  }
  function overlay(title, sub, cls) {
    const a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement && !$("viz").contains(a)) { const attr = ["id", "data-view", "data-viz", "data-kri", "data-tab"].find((k) => a.hasAttribute(k)); opener = { el: a, attr, val: attr ? a.getAttribute(attr) : null }; }
    clearViz(); playing = false; const body = $("vizBody"); body.className = cls || ""; $("viz").hidden = false; $("vizTitle").textContent = title; $("vizSub").textContent = sub;
    $("vizClose").focus({ preventScroll: true });
    return body;
  }

  // The studies to play, a line each: study.builder's picker over its studies feed.
  // Every study in the feed is listed. Only one with its data ready can be played; the others say so when picked.
  const PILOT = "preset:cdisc-pilot-protocol";
  const COPIED = { id: PILOT, kind: "settings", build: {}, name: "CDISC pilot protocol study", line: "Phase 2 · 120 participants · 12 sites · 7 months", mark: "Copied here" };
  const MADE_UP = { id: "sim:made-up", kind: "game", name: "Made-up trial", line: "Phase 3 · invented in this page · you can send monitors", mark: "Game" };
  // The study on the page, by its id in the list, and the cases written for it. A case names one study, so Training
  // and the cases beside a study in the list show only where there are some.
  const nowId = () => (mode === "arcade" ? MADE_UP.id : (S && S.cfg && S.cfg.listed) || PILOT);
  // The host is the only place that reads the feed. Share in-flight requests with the Study menu.
  let listing;
  const builds = new Map();
  function feedFile(path) {
    const url = new URL(path, location.href);
    if (url.origin !== location.origin && !url.href.startsWith(SB_BASE)) throw Error("Outside the studies feed");
    return fetch(url, { credentials: "omit", redirect: "error" });
  }
  function listStudies() {
    if (!navigator.onLine) return Promise.reject(Error("Offline"));
    if (!listing) listing = window.StudyBuilder.listStudies(SB_BASE + "studies/index.json", { fetch: feedFile })
      .catch(e => { listing = null; throw e; });
    return listing;
  }
  function openListed(entry) {
    if (!builds.has(entry.id)) builds.set(entry.id, window.StudyBuilder.openListed(entry, { fetch: feedFile })
      .catch(e => { builds.delete(entry.id); throw e; }));
    return builds.get(entry.id);
  }
  async function pilotStudy() {
    if (!opened) opened = await window.SimStudy.openFile(window.SIM_STUDY_FILE);
    return opened;
  }

  const casesOn = (id) => (SCN ? SCN.list.filter((def) => def.study && def.study.id === id) : []);
  const trainHere = () => !!(SCN && SCN.course && casesOn(nowId()).length);
  // The menus that drop from the bar and the stage line (Study, Speed, View) are one element, #pickMenu, opened by one
  // function: one is open at a time, a click outside or Escape closes it, and the arrow keys move along its rows.
  let menuFrom = null;
  function closeMenu(refocus) {
    const m = $("pickMenu"), from = menuFrom; menuFrom = null;
    m.hidden = true; m.textContent = "";
    if (from) { from.setAttribute("aria-expanded", "false"); from.classList.remove("on"); if (refocus) from.focus(); }
  }
  const closeChooser = () => closeMenu(false);
  // Opens the empty menu under `btn` (`width` wide, its right edge on the button's when `right`), or closes it if `btn` opened it.
  function dropMenu(btn, width, right) {
    const menu = $("pickMenu");
    if (menuFrom === btn && !menu.hidden) { closeMenu(false); return null; }
    closeMenu(false);
    const at = btn.getBoundingClientRect(), wide = Math.min(width, window.innerWidth - 16);
    menu.style.width = wide + "px"; menu.style.top = Math.round(at.bottom + 2) + "px";
    menu.style.left = Math.max(8, Math.min(right ? at.right - wide : at.left, window.innerWidth - wide - 8)) + "px";
    menu.style.maxHeight = Math.max(160, window.innerHeight - at.bottom - 14) + "px";
    menu.textContent = ""; menu.hidden = false; menuFrom = btn; btn.setAttribute("aria-expanded", "true"); btn.classList.add("on");
    return menu;
  }
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  // One row of a menu, in the Study menu's look: a name, a mark at the right, a line under it.
  function menuRow(name, mark, line, on) {
    const row = el("button", "prow" + (on ? " on" : "")); row.type = "button";
    row.append(el("b", "", name), el("i", "", mark || ""), el("span", "", line || ""));
    return row;
  }
  // A short menu of choices: a heading, one row each with a check mark on the current one, and what picking does.
  function listMenu(btn, o) {
    const menu = dropMenu(btn, o.width, o.right); if (!menu) return;
    menu.appendChild(el("p", "pick-head", o.head));
    const host = el("div", "pick-host"); host.setAttribute("role", "listbox"); host.setAttribute("aria-label", o.label); menu.appendChild(host);
    o.rows.forEach((r) => {
      const row = menuRow(r.name, r.on ? o.mark : "", r.line, r.on); row.setAttribute("role", "option"); row.setAttribute("aria-selected", String(!!r.on));
      Object.keys(r.data || {}).forEach((k) => { row.dataset[k] = r.data[k]; });
      row.addEventListener("click", () => { closeMenu(true); o.pick(r.key); }); host.appendChild(row);
    });
    if (o.note) menu.appendChild(el("p", "pick-note", o.note));
    const first = host.querySelector(".on") || host.firstChild; if (first) first.focus();
  }
  // Up and down move along the rows of the open menu (in the cases beside a study when focus is there), Home and End to the ends.
  $("pickMenu").addEventListener("keydown", (e) => {
    if (!/^(ArrowDown|ArrowUp|Home|End)$/.test(e.key)) return;
    const side = $("pickSide"), inSide = !!(side && side.contains(document.activeElement));
    const rows = [...$("pickMenu").querySelectorAll("button.prow")].filter((b) => b.offsetParent !== null && (inSide ? side.contains(b) : !(side && side.contains(b))));
    if (!rows.length) return;
    const i = rows.indexOf(document.activeElement), n = rows.length;
    const to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : i < 0 ? 0 : (i + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    rows[to].focus(); e.preventDefault();
  });
  // The list drops down from the Study button in the bar. The clock keeps its state while it is open.
  async function openChooser() {
    if (timeline) return listMenu($("pick"), timeline.choices());
    const btn = $("pick"), menu = dropMenu(btn, 440, false);
    if (!menu) return;
    const host = document.createElement("div"); host.className = "pick-host"; menu.appendChild(host);
    const note = document.createElement("p"); note.className = "pick-note"; note.setAttribute("aria-live", "polite"); menu.appendChild(note);
    // The made-up trial's own controls, under the list while it is the study on the page: a new trial, and Autopilot.
    if (mode === "arcade") {
      const extra = el("div", "pick-extra"), group = el("div", "pick-host"); group.setAttribute("role", "group"); group.setAttribute("aria-label", "Made-up trial");
      extra.append(el("p", "pick-head", "Made-up trial"), group);
      const fresh = menuRow("New trial", "", "Start again with a different made-up trial"); fresh.id = "fresh"; fresh.title = "Start again with a different made-up trial";
      fresh.addEventListener("click", () => { closeMenu(true); start("arcade", 1 + Math.floor(Math.random() * 99999)); });
      const auto = menuRow("Autopilot", autoOn ? "✓ On" : "Off", "Send a monitor by itself when a site stays red for two weeks", autoOn); auto.id = "auto"; auto.setAttribute("aria-pressed", String(autoOn)); auto.title = "Send a monitor by itself when a site stays red for two weeks";
      auto.addEventListener("click", () => { setAuto(!autoOn); auto.setAttribute("aria-pressed", String(autoOn)); auto.classList.toggle("on", autoOn); auto.querySelector("i").textContent = autoOn ? "✓ On" : "Off"; });
      group.append(fresh, auto); menu.appendChild(extra);
    }
    let listed = [];
    try { listed = await listStudies(); }
    catch (e) { note.textContent = "The rest of study.builder's studies need the network, and this page cannot reach it from here. These two work without it."; }
    if (menu.hidden || menuFrom !== btn) return;
    if (!listed.some((one) => one.id === PILOT)) listed = [COPIED].concat(listed);
    const waiting = listed.filter((one) => !one.build && one.id !== PILOT).length;
    if (waiting) note.textContent = waiting + " not built yet. They play here once study.builder has built them.";
    const now = nowId();
    // study.builder gives the list, each study's facts line and its mark; the rows are drawn here, in this page's style.
    const SBL = window.StudyBuilder, pick = async (entry) => {
      if (entry.id === MADE_UP.id) { closeChooser(); return start("arcade"); }
      // The pilot is copied into this page: it opens with no fetch.
      if (entry.id === PILOT && canBuild) { closeChooser(); return start("built"); }
      if (!entry.build) { note.textContent = entry.name + ": no data built yet, so there is nothing to play."; return; }
      note.textContent = "Fetching " + entry.name + "…";
      try { const got = await openListed(entry); closeChooser(); closeViz(); start("built", null, got.study, entry.id, false, entry.name); }
      catch (e) { note.textContent = String(e && e.message ? e.message : e); }
    };
    host.setAttribute("role", "listbox"); host.setAttribute("aria-label", "Studies to play");
    const isReady = (entry) => !!entry.build || entry.id === PILOT || entry.id === MADE_UP.id, all = listed.concat([MADE_UP]);
    // The cases written for a study open beside its row: when the pointer is on the row, on the right arrow key, or
    // when its "cases" mark is pressed. One list is open at a time, and it stays until another study is pointed at.
    // Keyboard focus alone does not open it, so Tab goes from study to study and the left arrow key can close it.
    const side = document.createElement("div"); side.id = "pickSide"; side.className = "bevel"; side.hidden = true; side.setAttribute("role", "group");
    const showSide = (row, entry, cases) => {
      if (side.dataset.study === entry.id && !side.hidden) return;
      side.textContent = ""; side.dataset.study = entry.id; side.setAttribute("aria-label", "Cases on " + entry.name);
      const head = document.createElement("p"); head.className = "pick-head"; head.textContent = "Guided cases on this study"; side.appendChild(head);
      const group = document.createElement("div"); group.className = "pick-host"; side.appendChild(group);
      cases.forEach((def) => {
        const one = document.createElement("button"); one.type = "button"; one.className = "prow" + (SCN.on === def.id ? " on" : ""); one.dataset.scenario = def.id;
        const name = document.createElement("b"); name.textContent = def.title;
        const facts = document.createElement("span"); facts.textContent = def.line || "";
        const mark = document.createElement("i"); mark.textContent = def.minutes + " min";
        one.title = def.title; one.append(name, mark, facts); one.addEventListener("click", () => { closeChooser(); SCN.start(def.id); }); group.appendChild(one);
      });
      row.after(side); side.hidden = false;
      // To the right of the list where there is room, else to its left, else under the row.
      const m = menu.getBoundingClientRect(), r = row.getBoundingClientRect(), w = Math.min(330, window.innerWidth - 16); side.style.width = w + "px";
      let left = m.right + 2, top = r.top;
      // Under the row it laps the row by two pixels: with a gap, the pointer would cross the next study on its way down and close the list.
      if (left + w > window.innerWidth - 8) { left = m.left - w - 2; if (left < 8) { left = Math.max(8, Math.min(r.left + 12, window.innerWidth - w - 8)); top = r.bottom - 2; } }
      side.style.left = Math.round(left) + "px"; side.style.top = Math.round(Math.max(8, Math.min(top, window.innerHeight - side.offsetHeight - 8))) + "px";
    };
    const hideSide = () => { side.hidden = true; side.dataset.study = ""; };
    host.addEventListener("scroll", hideSide); menu.addEventListener("scroll", hideSide);
    all.filter(isReady).concat(all.filter((entry) => !isReady(entry))).forEach((entry) => {
      const ready = isReady(entry), cases = ready ? casesOn(entry.id) : [], row = document.createElement("button");
      row.type = "button"; row.className = "prow" + (entry.id === now ? " on" : "") + (ready ? "" : " wait"); row.dataset.study = entry.id; row.setAttribute("role", "option"); row.setAttribute("aria-selected", String(entry.id === now));
      const name = document.createElement("b"); name.textContent = entry.name;
      const facts = document.createElement("span"); facts.textContent = entry.line || SBL.factsLine(entry) || "";
      const mark = document.createElement("i"); mark.textContent = entry.id === now ? "✓ Shown" : entry.id === MADE_UP.id ? "Game" : ready ? "Ready" : "Not built";
      row.title = entry.name; row.append(name, mark, facts);
      if (cases.length) {
        const more = document.createElement("u"); more.className = "pcases"; more.textContent = cases.length + (cases.length === 1 ? " case ▸" : " cases ▸"); row.append(more); row.setAttribute("aria-haspopup", "true"); row.setAttribute("aria-keyshortcuts", "ArrowRight"); row.title = entry.name + " · right arrow key for its cases";
        row.addEventListener("mouseenter", () => showSide(row, entry, cases));
        row.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { showSide(row, entry, cases); const one = side.querySelector("button"); if (one) one.focus(); e.preventDefault(); } });
        row.addEventListener("click", (e) => { if (e.target === more) { showSide(row, entry, cases); e.stopImmediatePropagation(); } });
      } else { row.addEventListener("mouseenter", hideSide); row.addEventListener("focus", hideSide); }
      row.addEventListener("click", () => pick(entry)); host.appendChild(row);
    });
    side.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { const row = side.previousElementSibling; hideSide(); if (row) row.focus(); e.preventDefault(); } });
    const first = host.querySelector(".on") || host.firstChild; if (first) first.focus();
  }
  document.addEventListener("click", (e) => { const m = $("pickMenu"); if (!m.hidden && !m.contains(e.target) && !(menuFrom && menuFrom.contains(e.target))) closeMenu(false); });
  // The speed key's menu, right under the key.
  const SPEEDS = [[1, "1 day/s", "one study day a second"], [7, "1 wk/s", "one week a second"], [30, "1 mo/s", "one month a second"]];
  const speedName = () => (SPEEDS.find((x) => x[0] === speed) || SPEEDS[1])[1];
  function openSpeed() {
    listMenu($("speedBtn"), { width: 210, right: true, head: "Speed", label: "Speed", mark: "✓ Now",
      rows: SPEEDS.map(([k, name, line]) => ({ key: k, name, line, on: k === speed, data: { speed: String(k) } })),
      pick: (k) => { speed = k; if (!held && S && !finished()) playing = true; closeViz(); render(); } });
  }
  // The View menu on the line over the stage. views.js tells the page which views there are and does the choosing
  // (`views` below); without it (a page opened from a folder on disk) the stage is the city and the menu says why.
  const views = { list: [], current: () => null, choose: null, drawsHere: () => false };
  function openViews() {
    const cur = views.current(), here = views.drawsHere();
    listMenu($("viewPick"), { width: 300, head: "Views", label: "Views", mark: "✓ Shown",
      rows: views.list.map((v) => ({ key: v.id, name: v.name, line: (v.id === "classic" && here ? "the default · " : "") + "#" + v.id + "-view", on: v.id === cur, data: { view: v.id } })),
      note: !views.choose ? "The views need this page served from a web site; opened from a folder, the stage shows Sim Study's own city." :
        here ? "" : mode === "arcade" ? "The made-up trial: the stage shows Sim Study's own city. The six study views open on an example study. Portfolio map shows the feed." : "The views cannot draw this study, so the stage shows Sim Study's own city.",
      pick: (id) => { if (views.choose) views.choose(id); } });
  }
  // What the View button says: the view on the stage, or the city.
  function viewLabel(id) {
    const v = views.list.find((x) => x.id === id), name = v ? v.name : "City", b = $("viewPick");
    $("viewName").textContent = name; b.dataset.view = v ? v.id : "city"; b.setAttribute("aria-label", "View: " + name);
  }
  // Full screen: a class on the body that hides the sidebar and the footer (index.html). The stage's own size watching
  // (a resize of the view's host, and the city's canvas read every frame) does the re-fit; nothing is stored or put in the address.
  function setFull(on) {
    document.body.classList.toggle("full", on); const b = $("full"), say = on ? "Exit full screen" : "Full screen";
    b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", say); b.title = on ? "Exit full screen (Esc)" : "Full screen: hide the side panel and the news (Escape to leave)";
    b.querySelector("use").setAttribute("href", on ? "#i-exitfull" : "#i-full"); dirty = true;
  }
  $("full").addEventListener("click", () => setFull(!document.body.classList.contains("full")));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("pickMenu").hidden) { closeMenu(true); return; }
    // An open chart, About or study view closes, unless a guided case holds it (its Close key is hidden then) or the
    // view inside used the key already.
    // A search box inside it with words in it (study.builder's "Find a table", the AE explorer's search) is cleared by
    // the browser first; the next Escape closes.
    const t = e.target;
    if (!$("viz").hidden && t && t.tagName === "INPUT" && t.type === "search" && t.value && $("viz").contains(t)) return;
    if (!$("viz").hidden) { if (!e.defaultPrevented && !document.body.classList.contains("scen")) { e.preventDefault(); closeViz(true); } return; }
    // Then full screen ends, unless the made-up trial's views panel (views.js) is up: Escape is its own there.
    if (document.body.classList.contains("full") && !document.querySelector(".smv") && $("viz").hidden && !e.defaultPrevented) setFull(false);
  });
  window.addEventListener("resize", () => { if (!$("pickMenu").hidden) closeMenu(false); });
  // What the project is. Opens by itself on a first visit, and from the info button after that.
  const SEEN = "simstudy.about.seen";
  // Its chart of the packages is four steps, left to right (one under another when the panel is narrow). The table is what
  // works now against what does not yet, a row for each department.
  function openAbout() {
    const body = overlay("What is Sim Study?", "A clinical trial simulator you can play", "sb about");
    const link = (href, text) => "<a href='" + href + "' target='_blank' rel='noopener'>" + text + "</a>", site = "https://jwildfire.github.io/";
    const steps = [
      ["sim", "Simulate", "Raw trial data", [["https://github.com/jwildfire/gsm.datasim/tree/safety-results-2.1", "gsm.datasim"]]],
      ["build", "Build", "Analysis data and site risk scores", [[site + "study.builder/", "study.builder"]]],
      ["draw", "Draw", "Charts and views", [[site + "safety.viz/", "safety.viz"], ["https://github.com/Gilead-Public/gsm.viz", "gsm.viz"], [site + "study.machine/", "study.machine"]]],
      ["play", "Play", "One clock for all of it", [["https://github.com/jwildfire/sim.study#readme", "Sim Study"]]]];
    const works = [
      ["Data", "Daily raw data cuts and weekly operational snapshots, for any study built with study.builder", "Open and close data queries"],
      ["Monitoring", "Monthly risk review of every site, with amber and red flags", ""],
      ["Safety", "Blinded review as adverse events arrive", ""],
      ["Statistics", "Database lock, then results by arm", "Submission-grade tables, listings and figures"],
      ["Regulatory", "A checklist of what a submission needs", "SDTM datasets, define.xml and the clinical study report"]];
    body.innerHTML =
      "<p class='lead'>Watch a clinical trial run, from first site to final analysis</p>" +
      "<p>Press Play and the days of a simulated study go by: sites open, participants enroll, data arrives, and each month every site gets a risk review.</p>" +
      "<p class='ss about-go'><button id='aboutGo' class='primary'>▶ Play</button>" + (trainHere() ? "<button id='aboutCases'>Try a guided case</button>" : "") + " <span class='soft'>Every row is synthetic.</span></p>" +
      "<h3>How it is made</h3>" +
      "<ol class='made'>" + steps.map(([id, name, what, by]) => "<li class='made-" + id + "'><b>" + name + "</b><span>" + what + "</span>" + by.map((x) => link(x[0], x[1])).join("") + "</li>").join("") + "</ol>" +
      "<h3>What works so far</h3>" +
      "<table class='works'><thead><tr><td></td><th scope='col'>Works now</th><th scope='col'>Not yet</th></tr></thead><tbody>" +
      works.map(([dept, now, not]) => "<tr><th scope='row'>" + dept + "</th><td>" + now + "</td><td class='not'>" + not + "</td></tr>").join("") + "</tbody></table>" +
      "<p>Sim Study is an experiment. The " + link("https://github.com/jwildfire/sim.study#readme", "readme") + " has the details.</p>";
    $("aboutGo").addEventListener("click", () => { closeViz(); playing = true; render(); });
    if ($("aboutCases")) $("aboutCases").addEventListener("click", openCourse);
    try { localStorage.setItem(SEEN, "1"); } catch (e) { /* no storage here: the panel opens again next visit */ }
  }
  // Training: a tab of the side panel. The cases in the order they are taught, which of them this browser has finished,
  // and a link from each topic to where it is written up. Every word is the course file's (scenarios/course.js), but
  // the line that says which study a case opens.
  function openCourse() {
    if (!trainHere()) return;
    if (SCN.on) SCN.end();
    closeViz(); tab = "train"; $("panel").scrollTop = 0; render();
  }
  // What the tab shows of the course. By default: the cases, numbered in the order they are taught, and little else.
  // The topics that have no case yet, and the paragraphs about how a case works, are each behind a button.
  const trainOpen = { all: false, about: false };
  function pTrain() {
    const C = SCN && SCN.course; if (!C) return "";
    const done = SCN.progress(), mine = casesOn(nowId()), items = C.sections.flatMap((s) => s.items);
    const out = (text, href, label) => (/^https:\/\//.test(href || "") ? "<a href='" + esc(href) + "' target='_blank' rel='noopener'" + (label ? " aria-label='" + esc(label) + "' title='" + esc(label) + "'" : "") + ">" + esc(text) + "</a>" : esc(text));
    const caseOf = (item) => (item.scenario && mine.find((x) => x.id === item.scenario)) || null;
    const cases = [...new Set(items.map(caseOf).filter(Boolean).map((def) => def.id))], empty = items.filter((i) => !caseOf(i)).length;
    const next = cases.find((id) => !done[id]);
    let h = "<div class='course'><div class='course-top'><h2>" + esc(C.title || "Training") + "</h2><span id='courseTally' class='course-tally' title='Cases finished in this browser'>" + cases.filter((id) => done[id]).length + " of " + cases.length + " done</span></div>";
    if (C.notice || C.status) h += "<p class='course-flags'>" + esc(C.notice || "") + (C.status ? " <b>" + esc(C.status) + "</b>" : "") + "</p>";
    const guide = (item, short) => (item.guide ? "<span class='course-guide'>" + out(short ? "Guide ↗" : item.guide_text || "Read it in the guide ↗", item.guide, "The {gsm} Guide: " + (item.title || "this topic") + " (opens in a new tab)") + "</span>" : "");
    const row = (item) => {
      const def = caseOf(item);
      if (!def) return "<li class='none'><span class='course-n' aria-hidden='true'>·</span><span class='course-what'><span class='course-name'><span class='sr'>No case yet: </span>" + esc(item.title || "") + "</span></span><span class='course-meta'>" + guide(item, true) + "</span></li>";
      const d = done[def.id], n = cases.indexOf(def.id) + 1;
      return "<li class='" + (d ? "done" : "todo") + "'><span class='course-n'>" + (d ? "✓" : n) + "</span><span class='course-what'><b>" + esc(def.title) + "</b>" +
        "<span class='course-sub'" + (d || !def.line ? "" : " title='" + esc(def.line) + "'") + ">" + (d ? "Finished · " + esc(d.first) + " of " + esc(d.of) + " on the first try" : esc(def.line || "")) + "</span></span>" +
        "<span class='course-meta'>" + esc(def.minutes) + " min" + guide(item, true) + "</span>" +
        "<button data-scenario='" + esc(def.id) + "'" + (def.id === next ? " class='primary'" : "") + " aria-label='" + esc((d ? "Play again: " : "Start: ") + def.title) + "'>" + (d ? "Again" : "Start ▸") + "</button></li>";
    };
    if (!trainOpen.all) h += "<ol class='course-list'>" + items.filter(caseOf).map(row).join("") + "</ol>";
    else C.sections.forEach((sec) => { h += "<h3>" + esc(sec.title) + "</h3><ol class='course-list'>" + sec.items.map(row).join("") + "</ol>"; });
    h += "<p class='course-more'>" + (empty ? "<button class='lnk' data-train='all' aria-expanded='" + trainOpen.all + "'>" + (trainOpen.all ? "Show the cases only" : "Show " + empty + " topics with no case yet") + "</button>" : "") +
      "<button class='lnk' data-train='about' aria-expanded='" + trainOpen.about + "'>About these cases " + (trainOpen.about ? "▴" : "▾") + "</button></p>";
    if (trainOpen.about) {
      h += "<div id='courseAbout' class='course-about'>";
      [].concat(C.say || []).forEach((t) => { h += "<p>" + esc(t) + "</p>"; });
      // The tab shows only on a study that has cases, and only that study's cases can be started from it.
      h += "<p id='courseStudy'>These cases are written for this study, " + esc(S.cfg.id) + ". Starting one sets its clock back to the first day.</p></div>";
    }
    if (C.source && items.some((i) => i.guide)) h += "<p class='course-foot'>" + esc(C.source.before || "") + out(C.source.text, C.source.href) + esc(C.source.after || "") + "</p>";
    return h + "</div>";
  }
  function firstVisit() { try { return !localStorage.getItem(SEEN); } catch (e) { return false; } }

  function openStudyView() {
    const body = overlay(S.cfg.id + " · study view", "study.builder " + window.StudyBuilder.version + " · the whole study, every layer and every snapshot · not limited to the clock's date", "sb");
    $("viz").classList.add("ss-study"); // on a phone the study view takes the whole screen (index.html)
    const host = document.createElement("div"); body.appendChild(host);
    try { widget = window.StudyBuilder.mountStudy(host, { study: S.study, theme: "light" }); } catch (e) { host.textContent = "The study view could not be drawn here: " + e.message; }
  }

  // The hepatic chart looks its four tests up by name, and its own defaults are one lab's wording ("Aminotransferase,
  // alanine (ALT)"). A study names its tests its own way ("Alanine Aminotransferase"), so the names are found in the rows.
  const HEP = { ALT: /alanine|\bALT\b|\bSGPT\b/i, AST: /aspartate|\bAST\b|\bSGOT\b/i, TB: /^(total )?bilirubin$|\(TB\)|\bTBILI?\b/i, ALP: /alkaline phosphatase|\bALP\b/i };
  function hepMeasures(rows) {
    const names = [...new Set(rows.map((r) => r.TEST))].filter(Boolean), found = {};
    Object.keys(HEP).forEach((k) => { const n = names.find((x) => HEP[k].test(x)); if (n) found[k] = n; });
    return found;
  }

  // gsm.viz reads an empty number as 0 and draws it there. A missing value goes to it as "NA", as gsm's own R widgets send it, and is not drawn.
  const RESULT_NUMBERS = ["Numerator", "Denominator", "Metric", "Score", "Flag"];
  const forGsmViz = (rows) => rows.map((r) => { const x = Object.assign({}, r); RESULT_NUMBERS.forEach((k) => { if (x[k] === null || x[k] === "") x[k] = "NA"; }); return x; });

  // Opens a chart over the city and returns it (null when it could not be drawn). For gsm.viz's chart of a metric, what is returned is the review's numbers for that metric.
  function openViz(kind, arg, settings) {
    let made = null;
    const body = overlay("", "");
    const head = (t, s) => { $("vizTitle").textContent = t; $("vizSub").textContent = s; };
    try {
      if (kind === "kri") {
        const csv = window.SimStudy.csv, snap = S.gsm.snap, nation = (S.gsm.countryMetrics || []).find((x) => x.MetricID === arg), m = nation || S.gsm.metrics.find((x) => x.MetricID === arg);
        head(m.Metric + (nation ? " by country" : " by site"), "gsm.viz 2.4.1 · gsm's risk review " + S.gsm.number + " of " + S.gsm.date + " · scores from gsm.kri, run by workr");
        const wrap = document.createElement("div"); wrap.style.cssText = "height:min(520px,70vh);position:relative"; const cv = document.createElement("canvas"); wrap.appendChild(cv); body.appendChild(wrap);
        const mine = S.gsm.results.filter((r) => r.MetricID === arg && (!nation || r.GroupLevel === "Country"));
        const drawn = window.gsmViz.default.scatterPlot(cv, forGsmViz(mine), m, csv(snap.table("reporting", "Bounds").text).filter((r) => r.MetricID === arg), csv(snap.table("reporting", "Groups").text));
        // What a scenario may read of the review: each site's numbers as gsm gave them, and how many reviews in a row have flagged it.
        const num = (v) => (v === "" || v === null || v === undefined ? null : +v), sum = (k) => mine.reduce((t, r) => t + (+r[k] || 0), 0);
        const r2 = (v) => Math.round(+v * 100) / 100, flagged = (i, site) => (S.reviews[i].flags || []).find((f) => f[0] === arg && f[1] === site);
        // The run of reviews, ending with this one, that flagged a site on this metric: its score at each, oldest first.
        const run = (site) => { const out = []; for (let i = S.reviews.length - 1; i >= 0 && flagged(i, site); i--) out.unshift(r2(flagged(i, site)[3])); return out; };
        // Every site's count on every metric at this review, so a case can lean on a second metric without opening its chart.
        const sites = {}; S.gsm.results.forEach((r) => { if (r.GroupLevel === "Site") (sites[r.GroupID] = sites[r.GroupID] || {})[r.MetricID] = { y: +r.Numerator, x: +r.Denominator, flag: num(r.Flag) }; });
        made = { kind: "kri", metric: m.Metric, review: S.gsm.number, scatterChart: drawn && drawn.scales ? drawn : null, numerator: sum("Numerator"), denominator: sum("Denominator"),
          low: mine.filter((r) => +r.Flag < 0).length, high: mine.filter((r) => +r.Flag > 0).length, scored: mine.filter((r) => num(r.Flag) !== null).length,
          points: mine.map((r) => ({ id: r.GroupID, x: +r.Denominator, y: +r.Numerator, flag: num(r.Flag), score: num(r.Score) === null ? null : r2(r.Score), in_a_row: nation ? null : run(r.GroupID).length, scores: run(r.GroupID) })), sites };
      } else if (kind === "trend") {
        // One metric at every review so far, with one site picked out: gsm.viz's time series. `settings.site` is the site's id.
        const csv = window.SimStudy.csv, m = S.gsm.metrics.find((x) => x.MetricID === arg), site = (settings && settings.site) || null, at = S.sites.find((s) => s.id === site);
        head(m.Metric + " over time" + (at ? " · site " + at.no : ""), "gsm.viz 2.4.1 · gsm's risk reviews 1 to " + S.gsm.number + ", through " + S.gsm.date + " · the boxes are all sites" + (at ? ", site " + at.no + " is picked out" : ""));
        const wrap = document.createElement("div"); wrap.style.cssText = "height:min(520px,70vh);position:relative"; const cv = document.createElement("canvas"); wrap.appendChild(cv); body.appendChild(wrap);
        let rows = []; S.reviews.forEach((r) => { const snap = S.study.at(r.date); if (snap) rows = rows.concat(csv(snap.table("reporting", "Results").text).filter((x) => x.MetricID === arg && x.GroupLevel === "Site")); });
        const drawn = window.gsmViz.default.timeSeries(cv, forGsmViz(rows), Object.assign({}, m, { selectedGroupIDs: site ? [site] : [], y: "Score" }), null, null, csv(S.gsm.snap.table("reporting", "Groups").text));
        const num = (v) => (v === "" || v === null || v === undefined ? null : +v), r2 = (v) => Math.round(+v * 100) / 100;
        // What a scenario may read: the picked site's numbers at each review that has them, oldest first, and how many reviews in a row, ending with the last, flagged it.
        const mine = rows.filter((x) => x.GroupID === site).map((x) => ({ date: x.SnapshotDate, y: +x.Numerator, x: +x.Denominator, score: num(x.Score) === null ? null : r2(x.Score), flag: num(x.Flag) })).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
        let streak = 0; for (let i = mine.length - 1; i >= 0 && mine[i].flag; i--) streak++;
        made = { kind: "trend", metric: m.Metric, site, review: S.gsm.number, through: S.gsm.date, timeSeries: drawn || null, reviews: mine, last: mine[mine.length - 1] || null, flagged: mine.filter((x) => x.flag).length, in_a_row: streak };
      } else {
        const v = VIZ.find((x) => x[0] === kind), rows = S.rows("adam", v[1]);
        head(v[2], "safety.viz 1.14.0 · " + v[1] + " as the study stood on " + S.gsm.date + " · " + rows.length + " rows" + (S.unblinded ? "" : " · arms blinded"));
        // The Adverse Event Explorer counts its participants from the rows it is given, and reads a row with no event as a
        // participant who had none. ADAE has only events, so each participant in ADSL without one is handed over as such a row.
        if (kind === "aeExplorer" && rows.length) { const had = new Set(rows.map((r) => r.USUBJID)), blank = Object.fromEntries(Object.keys(rows[0]).map((k) => [k, ""])); S.rows("adam", "ADSL").forEach((p) => { if (!had.has(p.USUBJID)) rows.push(Object.assign({}, blank, { USUBJID: p.USUBJID, ARM: p.ARM })); }); }
        const el = document.createElement("div"); body.appendChild(el);
        const hep = kind === "hepExplorer" ? hepMeasures(rows) : null, missing = hep ? [["ALT", "alanine aminotransferase (ALT)"], ["TB", "total bilirubin"]].filter((x) => !hep[x[0]]).map((x) => x[1]) : [];
        // The hepatic chart plots ALT against bilirubin. A study whose lab list lacks either gets a plain line, not an empty chart.
        if (missing.length) { el.className = "note"; el.id = "vizNone"; el.textContent = "This study has no " + missing.join(" or ") + " results, so the hepatic chart has nothing to plot. Its lab tests come from its protocol's schedule."; }
        else { made = window.SafetyViz[kind](el, Object.assign(hep ? { measure_values: hep } : {}, settings || {})); made.init(rows); }
      }
    } catch (e) { const p = document.createElement("p"); p.textContent = "This chart could not be drawn here: " + e.message; body.appendChild(p); }
    render();
    return made;
  }

  // ---------- panels ----------
  const charts = [];
  const cv = (id, fn) => { charts.push([id, fn]); return '<canvas class="chart" id="' + id + '"></canvas>'; };
  const stat = (v, l) => '<div class="stat"><b>' + v + "</b><span>" + l + "</span></div>";
  const dayCharts = (withQ) => { const xm = Math.max(28, S.day);
    return (withQ ? cv("cq", (el) => chart(el, { xmax: xm, ymax: Math.max(10, ...S.cuts.map((x) => x.open)) * 1.1, xl: weekTicks(xm), series: [{ name: "open queries", color: "#b8865c", pts: S.cuts.map((x) => [x.day, x.open]) }] })) : "") +
      cv("cn", (el) => chart(el, { xmax: xm, ymax: Math.max(10, ...S.cuts.map((x) => x.n)) * 1.1, xl: weekTicks(xm), series: [{ name: "records per day", color: "#5c7fb8", bars: true, pts: S.cuts.map((x) => [x.day, x.n]) }] })); };

  // what a count gained in each week: a bar a week across the whole study, on one scale, so the bars fill in as the clock runs
  function weekBars(key, color) {
    const W = 150, H = 20, D = S.daily || [], n = D.length, weeks = Math.floor((S.last || 0) / 7) + 1, bw = (W - 2) / weeks, ym = Math.max(1, (S.weekMax || {})[key] || 0);
    let out = "<svg class='spark' viewBox='0 0 " + W + " " + H + "' role='img' aria-label='New each week'><line x1='0' y1='" + (H - 0.5) + "' x2='" + W + "' y2='" + (H - 0.5) + "' stroke='#d0cab8'/>";
    if (n) for (let w = 0; w * 7 < n; w++) {
      const end = D[Math.min(n - 1, w * 7 + 6)][key], start = w ? D[w * 7 - 1][key] : 0, gain = end - start; if (gain <= 0) continue;
      const h = Math.max(1, (Math.min(gain, ym) / ym) * (H - 2)), partial = w * 7 + 6 > n - 1 && S.day <= S.last;
      out += "<rect x='" + (1 + w * bw).toFixed(1) + "' y='" + (H - 1 - h).toFixed(1) + "' width='" + Math.max(1, bw - 0.8).toFixed(1) + "' height='" + h.toFixed(1) + "' fill='" + color + "'" + (partial ? " opacity='.5'" : "") + "><title>Week " + (w + 1) + ": " + gain + "</title></rect>";
    }
    return out + "</svg>";
  }
  function metrics() {
    // a browser holding an older built.js for a few minutes after a release has no daily counts: say so, do not break
    const D = S.daily || [], now = D[D.length - 1], was = D[Math.max(0, D.length - 8)];
    if (!now) return "<h3>As the clock stands</h3><p class='soft'>Press Play. The counts start with the first day's data.</p>";
    const has = (id) => S.forms.some((f) => f[0] === id);
    const rows = [["screened", "Participants screened", "#5c7fb8", true], ["enrolled", "Enrolled", "#5c7fb8", true, "of " + S.cfg.target + " planned"], ["sites", "Sites open", "#6a8f5c", true, "of " + S.sites.length],
      ["visits", "Visits", "#5c7fb8", has("VISIT")], ["ae", "Adverse events", "#b8865c", has("AE")], ["sae", "Serious adverse events", "#b85c5c", has("AE")],
      ["pd", "Protocol deviations", "#b8865c", has("PD")], ["left", "Left the study", "#888", has("STUDCOMP")], ["stopped", "Stopped treatment", "#888", has("SDRGCOMP")]].filter((r) => r[3]);
    const over = S.day > S.last;
    return "<h3>As the clock stands · " + (over ? "all data in, day " + S.last : "day " + now.day) + "</h3><table class='metrics'><tr><th>Count</th><th class='num'>To date</th><th class='num'>Last 7 days</th><th>New each week</th></tr>" +
      rows.map((r) => { const gain = over ? 0 : now[r[0]] - (D.length > 1 ? was[r[0]] : 0);
        return "<tr><td>" + r[1] + (r[4] ? " <span class='soft'>" + esc(r[4]) + "</span>" : "") + "</td><td class='num'><b>" + now[r[0]].toLocaleString("en-GB") + "</b></td><td class='num'>" + (gain > 0 ? "+" + gain.toLocaleString("en-GB") : "<span class='soft'>0</span>") + "</td><td>" + weekBars(r[0], r[2]) + "</td></tr>"; }).join("") + "</table>";
  }

  // The clock in full, at the top of the HQ tab: the readout in the bar keeps only the day of N and the phase (its tooltip has the date).
  function clockLine() {
    const d = Math.max(0, S.day);
    return "<p id='clockLine' class='soft'>" + date(d) + " · day " + d + " · week " + (Math.floor(d / 7) + 1) + " · " + (built() ? S.nRand + " of " + S.cfg.target + " enrolled" : "$" + (S.spent / 1e6).toFixed(1) + "M spent so far") + "</p>";
  }
  // The protocol part of the HQ tab: what the study file's protocol says (built.js reads it as text and numbers), each text escaped.
  function protocolPart() {
    const P = S.protocolFacts; if (!P) return "";
    const win = (v) => (v.before || v.after ? (v.before === v.after ? "±" + v.before : "−" + v.before + " / +" + v.after) + " days" : "–");
    let h = "<h3>Protocol</h3><p><b>Title.</b> " + esc(P.title) + "</p>";
    if (P.visits.length) {
      const t = "<table><tr><th>Visit</th><th class='num'>Day</th><th class='num'>Window</th></tr>" + P.visits.map((v) => "<tr><td>" + esc(v.n) + "</td><td class='num'>" + v.d + "</td><td class='num'>" + win(v) + "</td></tr>").join("") + "</table>";
      h += P.visits.length > 6 ? "<details><summary>Visit schedule · " + P.visits.length + " visits</summary>" + t + "</details>" : "<p><b>Visit schedule.</b></p>" + t;
    }
    if (P.objectives.length) h += "<details><summary>Objectives and endpoints · " + P.objectives.length + (P.objectives.length === 1 ? " objective" : " objectives") + "</summary>" + P.objectives.map((o) => "<p><b>" + esc(o.level || "Objective") + ".</b> " + esc(o.text) + "</p>" + o.endpoints.map((e) => "<p class='soft'>" + esc(e.level || "Endpoint") + ": " + esc(e.text) + "</p>").join("")).join("") + "</details>";
    return h;
  }

  function pOver() {
    if (!built()) {
      const C = S.cfg;
      return "<h2>" + esc(C.id) + " · made-up trial</h2><p>" + esc(C.title) + ".</p>" + clockLine() + "<div class='facts'><span>Phase 3</span><span>" + C.target + " patients</span><span>" + S.sites.length + " sites</span><span>2 arms</span><span>Seed " + S.seed + "</span></div>" +
        "<p><b>Primary endpoint.</b> " + esc(C.primary) + ".</p><h3>Visits</h3><table>" + S.visits.map((v) => "<tr><td>" + esc(v.n) + "</td><td>day " + v.d + "</td></tr>").join("") + "</table>" +
        "<div class='note'>Invented in this page. Three sites have a hidden problem: watch Monitoring, pick a site and send a monitor. Press <b>Study</b> to play a study from study.builder instead; its menu also starts a new trial and turns Autopilot on or off.</div>";
    }
    const snap = S.asOf(), O = window.StudyBuilder.overviewOf(snap || S.study), W = window.StudyBuilder.overviewOf(S.study);
    let h = "<h2>" + esc(O.id) + (S.cfg.nick ? " · " + esc(S.cfg.nick) : "") + "</h2><p>" + esc(S.cfg.title) + "</p>" + clockLine();
    h += "<div class='facts'>" + W.facts.filter((f) => !/^(Study|Snapshot|Status)$/.test(f.label)).map((f) => "<span>" + esc(f.label) + ": " + esc(f.value) + "</span>").join("") + "<span>" + S.cfg.target + " planned</span><span>" + S.arms.length + " arms</span></div>";
    h += "<p><button data-view='study'>Open the full study view</button></p>";
    h += metrics();
    if (snap) {
      h += "<h3>By country · as of " + esc(S.gsm.date) + ", snapshot " + S.gsm.number + "</h3><table><tr><th>Country</th><th>Sites</th><th>Participants</th></tr>" + O.countries.map((c) => "<tr><td>" + esc(c.country) + "</td><td>" + c.sites + "</td><td>" + c.participants + "</td></tr>").join("") + "</table>";
    }
    if (S.arms.length) h += "<h3>Arms</h3><p>" + S.arms.map(esc).join(" · ") + (S.unblinded ? "" : " <span class='soft'>(blinded in the safety review until lock)</span>") + "</p>";
    h += "<h3>What the study holds, in all</h3><table><tr><th>Layer</th><th>Tables</th><th>Rows</th></tr>" + W.layers.map((l) => "<tr><td>" + esc(l.label) + "</td><td>" + l.tables + "</td><td>" + Number(l.rows).toLocaleString("en-GB") + "</td></tr>").join("") + "</table>";
    if (W.growth && W.growth.length > 1) h += "<h3>How it grows, snapshot by snapshot</h3><table><tr><th>Date</th><th>Participants</th><th>Sites</th><th>Visits</th><th>Events</th></tr>" + W.growth.map((g) => "<tr" + (S.gsm && g.number === S.gsm.number ? " class='sel'" : "") + "><td>" + esc(g.date) + "</td><td>" + g.participants + "</td><td>" + g.sites + "</td><td>" + g.visits + "</td><td>" + g.events + "</td></tr>").join("") + "</table>";
    else h += "<div class='note'>This study file keeps only its last snapshot, so there is one risk review, at the end. Studies built with every snapshot have one a month.</div>";
    h += "<p class='soft'>The counts by day are rows of the study, each placed on its own date. The facts, countries and layers are study.builder's own overview.</p>";
    return h;
  }

  function pToday() {
    const cut = S.cuts[S.cuts.length - 1];
    if (!cut) return "<h2>Daily raw data cut</h2><p class='soft'>Press Play. The first cut arrives when the first site opens.</p>";
    const forms = built() ? S.forms : FORMS;
    let h = "<h2>Daily raw data cut · " + date(cut.day) + "</h2><p class='soft'>" + (locked() ? "The database is locked. This was the last of " + S.cuts.length + " cuts." : "Cut " + S.cuts.length + ". " + (built() ? "Rows of the study's raw tables dated today." : "What reached the database today, by form.")) + "</p>";
    h += "<table><tr><th>" + (built() ? "Raw table" : "Form") + "</th><th>File</th><th>New today</th><th>To date</th></tr>" + forms.map(([k, n]) => "<tr><td>" + n + "</td><td class='soft'>" + (built() ? k : k.toLowerCase()) + ".csv</td><td>" + cut[k] + "</td><td>" + S.total[k] + "</td></tr>").join("") + "</table>";
    h += "<p class='soft'>Archived as raw/" + iso(cut.day) + "/ · " + cut.senders.length + " site" + (cut.senders.length === 1 ? "" : "s") + " sent data</p>";
    if (built()) {
      h += dayCharts(false) + "<div class='note'><b>Where this comes from.</b> gsm.datasim made every row, inside study.builder. Sim Study only places each row on its own date.</div>";
    } else {
      h += dayCharts(false);
    }
    return h;
  }

  function pClean() {
    const cut = S.cuts[S.cuts.length - 1];
    let h = "<h2>Data cleaning</h2>";
    if (built()) {
      const mine = S.forms.filter(([k]) => /^(QUERY|DATAENT|DATACHG)$/.test(k));
      if (!mine.length) return h + "<p class='soft'>Queries raised and answered, data entry and data changes.</p><div class='note'><b>Nothing to clean in this study file.</b> It was built without the query, data-entry and data-change tables, which gsm.datasim can make. A study built with them fills this department.</div>";
      if (!cut) return h + "<p class='soft'>Press Play. The first rows arrive when the first site opens.</p>";
      return h + "<p class='soft'>Rows of the study's query, data-entry and data-change tables, each on its own date. A data-entry row is dated on the day it was entered, and a data-change row counts once the field has changed.</p>" + (S.queryStatus ? "<div class='stats'>" + stat(S.total.QUERY, "queries raised") + stat(S.qClosed, "queries closed") + stat(S.openQ, "open now") + "</div>" + cv("cq", (el) => { const xm = Math.max(28, S.day); chart(el, { xmax: xm, ymax: Math.max(10, ...S.cuts.map((x) => x.open)) * 1.1, xl: weekTicks(xm), series: [{ name: "open queries", color: "#b8865c", pts: S.cuts.map((x) => [x.day, x.open]) }] }); }) : "") + "<table><tr><th>Raw table</th><th>File</th><th>New today</th><th>To date</th></tr>" + mine.map(([k, n]) => "<tr><td>" + n + "</td><td class='soft'>" + k + ".csv</td><td>" + cut[k] + "</td><td>" + S.total[k] + "</td></tr>").join("") + "</table>";
    }
    if (!cut) return h + "<p class='soft'>Press Play. Queries start with the first day's data.</p>";
    return h + "<p class='soft'>Queries on what the sites sent, and records still to be entered, as of " + date(cut.day) + ".</p><div class='stats'>" + stat(cut.qo, "queries raised") + stat(cut.qc, "queries closed") + stat(S.openQ, "open now") + stat(S.pending, "records not yet entered") + "</div>" +
      cv("cq", (el) => { const xm = Math.max(28, S.day); chart(el, { xmax: xm, ymax: Math.max(10, ...S.cuts.map((x) => x.open)) * 1.1, xl: weekTicks(xm), series: [{ name: "open queries", color: "#b8865c", pts: S.cuts.map((x) => [x.day, x.open]) }] }); });
  }

  function siteCard(s) {
    const h = "<div class='note'><b>Site " + esc(s.no) + " · " + esc(s.city) + ", " + esc(s.country) + "</b> <span class='dot " + (s.kri ? "f" + s.flag : "fx") + "'></span><br>";
    if (!s.active) return h + "Opens on day " + s.actDay + "</div>";
    if (built()) return h + s.screened + " screened · " + s.rand + " enrolled · " + s.completed + " completed · " + s.dropped + " discontinued<br>" + s.aeN + " adverse events · " + s.pdN + " protocol deviations<br><span class='soft'>This study was simulated ahead of time, so a monitor cannot change it yet. The made-up trial lets you send one.</span></div>";
    const can = s.monitor === null && !locked();
    return h + s.screened + " screened · " + s.rand + " randomized · " + s.on + " on study · " + s.completed + " completed · " + s.dropped + " discontinued" +
      "<br>Monitoring visits: " + s.visitsBy + (s.found ? " · last finding: " + ({ underreport: "adverse events under-reported", slow: "slow data entry", sloppy: "careless data entry" })[s.found] : "") +
      "<br><button data-monitor='" + s.i + "'" + (can ? "" : " disabled") + " style='margin-top:6px'>" + (s.monitor !== null ? "Monitor on the way" : "Send a monitor · $15k") + "</button></div>";
  }

  const RISK_SCORE = "gsm's site risk score: the weights of a site's flags, as a share of the most they could be (0 to 100, higher is more risk)";
  // gsm's results by country and for the whole study, under the site table. A study file without them shows nothing here
  // (nor does a browser that holds an older built.js for a few minutes after a release).
  function countryRisk(kriCells) {
    const M = S.gsm.countryMetrics || [], C = S.gsm.countries || []; if (!M.length || !C.length) return "";
    // gsm scores most metrics by how far a country is from the others, and no such score can pass the square root of the number
    // of countries: red on the high side is 3. The rest (gsm's "identity" metrics) hold a country's own rate or count to a fixed limit.
    const fixed = M.filter((m) => /^identity/i.test(m.AnalysisType || m.Model || "")), names = fixed.map((m) => esc(m.Abbreviation)).join(", ").replace(/, ([^,]*)$/, " and $1");
    const few = C.length >= 10 || fixed.length === M.length ? "" : (fixed.length ? " The columns other than " + names + " compare" : " The columns compare") + " countries with each other, so with this few countries their scores stay small and seldom reach red." +
      (fixed.length ? " " + names + (fixed.length > 1 ? " hold" : " holds") + " each country to a fixed limit instead." : "");
    return "<h3>Country risk</h3><table class='kri'><tr><th>Country</th>" + M.map((m) => "<th><button class='lnk' data-kri='" + esc(m.MetricID) + "' title='" + esc(m.Metric) + " by country: open gsm.viz chart'>" + esc(m.Abbreviation) + "</button></th>").join("") + "</tr>" +
      C.map((c) => "<tr><td>" + esc(c.name) + "</td>" + kriCells(c.kri, M) + "</tr>").join("") +
      "</table><p class='soft'>The same review by country, from gsm.kri's country metrics." + few + "</p>";
  }
  function studyLimits() {
    const L = S.gsm.limits || [], rate = (x) => (x === null ? "–" : (100 * x).toFixed(1) + "%"); if (!L.length) return "";
    return "<h3>Study limits</h3>" + L.map((q) => { return "<p><span class='dot " + (q.crossed === null ? "fx" : q.crossed ? "f2" : q.over ? "f1" : "f0") + "'></span> <b>" + esc(q.name) + ".</b> " + rate(q.rate) + " (" + esc(q.n) + " of " + esc(q.of) + "), " + (q.limit === null ? "no limit in the file" : "limit " + rate(q.limit)) + ": " + (q.crossed === null ? "not known if crossed" : q.crossed ? "crossed" : "not crossed" + (q.over ? ", but over the expected " + (q.expected === null ? "rate" : rate(q.expected)) : "")) + ".</p>"; }).join("") +
      "<p class='soft'>The same review for the whole study, from gsm.qtl. The limit is worked out here with gsm.qtl's formula, from the expected rate in the file and the number of participants.</p>";
  }

  function pWeek() {
    const sn = S.snapshots[S.snapshots.length - 1], word = built() ? "enrolled" : "randomized";
    let h = sel !== null && S.sites[sel] ? siteCard(S.sites[sel]) : "";
    if (!sn) return h + "<h2>Weekly operational snapshot</h2><p class='soft'>The first snapshot is taken on day 7.</p>";
    h += "<h2>Weekly snapshot " + sn.n + " · " + date(sn.day) + "</h2><p class='soft'>Enrollment against plan, and each site's risk indicators.</p>";
    h += "<div class='stats'>" + stat(sn.rand + "/" + S.cfg.target, word) + stat(sn.plan, "planned by now") + stat(sn.screened, "screened") + stat(Math.round(sn.dropRate * 100) + "%", "discontinued") + "</div>";
    if (sn.qtl) h += "<div class='note'>Quality tolerance limit crossed: more than " + S.cfg.qtl * 100 + "% of randomized patients have discontinued.</div>";
    const xm = Math.max(S.cfg.planTo, S.day);
    h += cv("ce", (el) => chart(el, { xmax: xm, ymax: S.cfg.target * 1.05, xl: weekTicks(xm), series: [{ name: "plan", color: "#888", dash: [4, 3], width: 1.5, pts: [[0, 0], [S.cfg.planFrom, 0], [S.cfg.planTo, S.cfg.target], [xm, S.cfg.target]] }, { name: word, color: "#1f3a6e", pts: S.snapshots.map((x) => [x.day, x.rand]) }] }));
    if (built()) {
      if (!S.gsm) return h + "<h3>Site risk</h3><p class='soft'>gsm reviews the sites at each month's end. The first review has not happened yet.</p>";
      const M = S.gsm.metrics, risk = S.gsm.risk;
      const kriCells = (kri, list) => list.map((m) => { const k = kri && kri[m.MetricID]; return k ? "<td class='c" + Math.min(2, Math.abs(+k.flag || 0)) + "' title='" + esc(m.Metric) + ": " + esc(k.num) + " / " + esc(k.den) + "'>" + n1(k.score) + "</td>" : "<td>–</td>"; }).join("");
      h += "<h3>Site risk · gsm's review " + S.gsm.number + ", " + esc(S.gsm.date) + "</h3><table class='kri'><tr><th>Site</th><th>Enr.</th>" + M.map((m) => "<th><button class='lnk' data-kri='" + esc(m.MetricID) + "' title='" + esc(m.Metric) + ": open gsm.viz chart'>" + esc(m.Abbreviation) + "</button></th>").join("") +
        (risk ? "<th title='" + esc(RISK_SCORE) + "'>" + esc(risk.Abbreviation) + "</th>" : "") + "</tr>";
      S.sites.forEach((s) => { h += "<tr class='pick" + (sel === s.i ? " sel" : "") + "' data-site='" + s.i + "'><td><span class='dot " + (s.kri ? "f" + s.flag : "fx") + "'></span> " + esc(s.no) + "</td><td>" + s.rand + "</td>" + kriCells(s.kri, M) +
        (!risk ? "" : s.risk ? "<td title='" + esc(risk.Metric) + ": " + esc(s.risk.num) + " / " + esc(s.risk.den) + "'>" + n1(s.risk.score) + "</td>" : "<td>–</td>") + "</tr>"; });
      h += "</table><p class='soft'>Scores and flags are gsm's own: its " + M.length + " site metrics, worked out by gsm.kri workflows that workr runs inside study.builder, once a month. Press a column head for gsm.viz's chart of that metric." + (risk ? " The last column is " + RISK_SCORE + "." : "") + "</p>";
      return h + countryRisk(kriCells) + studyLimits();
    }
    h += "<h3>Site risk · since each site's last monitoring visit</h3><table><tr><th>Site</th><th>Rand.</th><th title='Adverse events per patient-week'>AE /pt-wk</th><th title='Queries per 100 records'>Queries /100</th><th title='Days from visit to data entry'>Entry days</th><th></th></tr>";
    S.sites.forEach((s) => { const k = s.kri;
      h += "<tr class='pick" + (sel === s.i ? " sel" : "") + "' data-site='" + s.i + "'><td>" + s.no + " " + s.city + "</td><td>" + s.rand + "</td>" + (k ? "<td class='c" + k.fA + "'>" + n1(k.ae, 2) + "</td><td class='c" + k.fQ + "'>" + n1(k.q) + "</td><td class='c" + k.fL + "'>" + n1(k.lag) + "</td>" : "<td>–</td><td>–</td><td>–</td>") + "<td><span class='dot " + (k ? "f" + s.flag : "fx") + "'></span>" + (s.monitor !== null ? " M" : "") + "</td></tr>"; });
    h += "</table><p class='soft'>Amber: more than two standard errors from the study's own rate. Red: more than three, or entry slower than seven days. Click a row to pick a site.</p>";
    return h;
  }

  function pSafety() {
    const ids = new Set(S.aes.map((a) => a.id)), ub = S.unblinded;
    let h = "<h2>Safety review</h2>" + (ub ? "<p class='soft'>Unblinded after database lock.</p>" : "<div class='blind'>Blinded. The arms are pooled until the database is locked.</div>");
    h += "<div class='stats'>" + stat(S.aes.length, "adverse events") + stat(ids.size, built() ? "participants" : "patients with one") + stat(S.aes.filter((a) => a.ser).length, "serious") + stat(S.aes.filter((a) => a.sev === 2).length, built() ? "grade 3 or more" : "severe") + "</div>";
    const wk = []; S.aes.forEach((a) => { const w = Math.floor(a.day / 7); wk[w] = (wk[w] || 0) + 1; });
    const maxW = Math.max(8, Math.ceil(S.day / 7));
    h += cv("ca", (el) => chart(el, { xmax: maxW, ymax: Math.max(5, ...wk.filter(Boolean)) * 1.15, xl: weekTicks(maxW * 7).map(([d, t]) => [d / 7, t]), series: [{ name: "adverse events by week of onset", color: "#b85c5c", bars: true, pts: Array.from({ length: maxW + 1 }, (_, i) => [i, wk[i] || 0]) }] }));
    if (built()) {
      h += "<h3>Open in safety.viz</h3>" + (S.gsm ? "<p>" + VIZ.map((v) => "<button data-viz='" + v[0] + "' style='margin:0 4px 4px 0'>" + v[2] + "</button>").join("") + "</p><p class='soft'>Each opens over the city on the study's ADaM tables as they stood on " + esc(S.gsm.date) + ", the last month study.builder rebuilt every layer. " + (ub ? "" : "Arms show as Blinded until lock. ") + "The clock pauses while a chart is open.</p>" : "<p class='soft'>The charts open after the first month's snapshot.</p>");
      return h;
    }
    const liver = S.subjects.filter((p) => p.altMax > 3 * S.cfg.uln);
    h += "<h3>Liver signal · ALT above three times the upper limit</h3>" + (liver.length ? "<table><tr><th>Patient</th><th>Peak, × upper limit</th>" + (ub ? "<th>Arm</th>" : "") + "</tr>" + liver.map((p) => "<tr><td>" + p.id + "</td><td>" + n1(p.altMax / S.cfg.uln) + "</td>" + (ub ? "<td>" + (p.arm ? "Orangeril" : "Placebo") + "</td>" : "") + "</tr>").join("") + "</table>" : "<p class='soft'>None so far.</p>");
    const mean = (f) => S.visits.map((v, i) => { const xs = S.subjects.filter((p) => p.sbp[i] !== undefined && f(p)).map((p) => p.sbp[i]); return [v.d / 7, xs.length > 2 ? xs.reduce((a, b) => a + b, 0) / xs.length : null]; }).slice(1);
    h += "<h3>Mean systolic blood pressure by visit, mm Hg</h3>" + cv("cs", (el) => chart(el, { xmax: 14, ymin: 130, ymax: 165, xl: [[0, "base"], [2, "wk 2"], [4, "wk 4"], [8, "wk 8"], [12, "wk 12"], [14, "f/u"]], series: ub ? [{ name: "placebo", color: "#888", dots: true, pts: mean((p) => p.arm === 0) }, { name: "orangeril", color: "#d0661f", dots: true, pts: mean((p) => p.arm === 1) }] : [{ name: "all patients, pooled", color: "#555", dots: true, pts: mean((p) => p.arm !== null) }] }));
    return h;
  }

  function pSub() {
    const C = S.cfg;
    let h = "<h2>Road to submission</h2><p class='soft'>" + esc(C.id) + " · " + esc(C.title) + (built() ? " · " + esc(C.phase) + ", " + esc(C.indication) : "") + ".</p><h3>What a submission needs</h3>";
    h += S.deliverables.map((x) => "<div class='ck " + x.status + "'><i>" + ({ done: "✓", running: "…", missing: "✗" }[x.status] || "·") + "</i><span>" + esc(x.name) + (x.count ? " (" + x.count + ")" : "") + (x.gap ? "<br><small>Not built: " + esc(x.gap) + ".</small>" : "") + "</span><em>" + (x.status === "done" ? date(x.day, true) : x.status === "running" ? "running" : "") + "</em></div>").join("");
    h += "<h3>Milestones</h3>" + (S.milestones.length ? "<table>" + S.milestones.map((m) => "<tr><td>" + esc(m.name) + "</td><td>" + date(m.day, true) + "</td><td>day " + m.day + "</td></tr>").join("") + "</table>" : "<p class='soft'>None yet.</p>");
    if (built()) {
      const why = { "gsm.datasim": "simulated every raw row", "gsm.mapping": "mapped raw for monitoring", "gsm.core": "gsm's shared functions", "gsm.reporting": "shaped results for charts", workr: "ran every workflow", R: "in the browser, by webR" };
      const rows = [["study.builder", window.StudyBuilder.version, "built the study and every layer"]].concat(Object.keys(S.packages).map((k) => [k, S.packages[k], why[k] || ""]), [["safety.viz", "1.14.0", "safety charts"], ["gsm.viz", "2.4.1", "site risk charts"]]);
      h += "<h3>Building blocks in this run</h3><table>" + rows.map((r) => "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td><td style='text-align:left;white-space:normal'>" + esc(r[2]) + "</td></tr>").join("") + "</table>";
      h += "<p class='soft' style='word-break:break-all'>Study key " + esc(S.key) + "</p><div class='note'>Every row is synthetic. The rows marked ✗ are real gaps: nothing here is a submission yet.</div>";
    } else h += "<div class='note'>Made-up trial. Every number is invented in this page from seed " + S.seed + ", and the datasets, tables and report are ticked off on a timer, not built. Switch to the pilot study to see real building blocks at work.</div>";
    return h;
  }

  function pCsrBuilt() {
    const R = S.results;
    if (!R) return "<h2>Analysis results</h2><div class='blind'>Sealed until the database is locked and analyzed. The study is in: " + esc(S.phase) + ".</div>";
    const short = (n) => esc(String(n).replace("Xanomeline", "Xan."));
    const hd = "<tr><th></th>" + R.arms.map((a) => "<th>" + short(a.name) + "</th>").join("") + "</tr>", row = (l, f) => "<tr><td>" + l + "</td>" + R.arms.map((a) => "<td>" + f(a) + "</td>").join("") + "</tr>";
    let h = "<div class='csr'><h2>" + esc(S.cfg.id) + " · Analysis results</h2><p><i>" + esc(S.cfg.title) + ".</i></p><p>From study.builder's ADaM and analysis layers, as the study stood at its last snapshot. The study file holds " + Math.round(S.last / 30.4) + " months, so late visits have few participants.</p>";
    h += "<b>Participants and adverse events, by arm</b><table>" + hd + row("Enrolled", (a) => a.n) + row("Discontinued", (a) => a.disc + " (" + pct(a.disc, a.n) + ")") + row("Any adverse event", (a) => a.anyAE + " (" + pct(a.anyAE, a.n) + ")") + row("Serious", (a) => a.sae + " (" + pct(a.sae, a.n) + ")") + row("Severe", (a) => a.severe + " (" + pct(a.severe, a.n) + ")") + row("Events", (a) => a.events) + "</table>";
    if (R.top.length) h += "<b>Commonest adverse events, participants</b><table>" + hd + R.top.map((t) => "<tr><td>" + esc(t.term) + "</td>" + t.by.map((x) => "<td>" + (x ? x.PARTICIPANTS + " (" + n1(x.PERCENT, 0) + "%)" : "0") + "</td>").join("") + "</tr>").join("") + "</table>";
    if (R.eff) { const E = R.eff, er = (l, f) => "<tr><td>" + l + "</td>" + E.arms.map((a) => "<td>" + f(a) + "</td>").join("") + "</tr>";
      h += "<b>" + esc(E.param) + ": change from baseline at " + esc(E.lastV) + "</b><table>" + hd + er("Participants", (a) => n1(a.n, 0)) + er("Mean change (SD)", (a) => n1(a.mean) + " (" + n1(a.sd) + ")") + er("Adjusted difference from " + esc(E.ref), (a) => (a.diff === null ? "" : n1(a.diff))) + er("95% interval", (a) => (a.lo === null ? "" : n1(a.lo) + ", " + n1(a.hi))) + er("p-value", (a) => (a.p === null ? "" : n1(a.p, 3))) + "</table>";
      const ys = [].concat.apply([], E.arms.map((a) => a.curve)).filter((y) => y !== null);
      h += cv("cf", (el) => chart(el, { xmax: E.visits.length - 1, ymin: Math.floor(Math.min(0, ...ys) - 1), ymax: Math.ceil(Math.max(1, ...ys) + 1), xl: E.visits.map((v, i) => [i, v]), series: E.arms.map((a, i) => ({ name: String(a.name).replace("Xanomeline", "Xan.").toLowerCase(), color: ARMC[i % ARMC.length], dots: true, pts: a.curve.map((y, j) => [j, y]) })) })); }
    h += "<p style='font-size:12px;color:#555'>The analysis of covariance is study.builder's analysis workflow, run in R. There is no study report here yet: tables, listings, figures and the report itself are the next blocks (pharmaverse and open.csr).</p></div>";
    return h;
  }

  function pCsr() {
    if (built()) return pCsrBuilt();
    const R = S.results;
    if (!R) return "<h2>Clinical study report</h2><div class='blind'>Sealed until topline. The study is in: " + S.phase + ".</div><h3>Planned tables and figures</h3><p>14.1.1 Patient disposition<br>14.2.1 Primary endpoint<br>14.3.1 Overview of adverse events<br>Figure 1 Mean systolic blood pressure by visit</p>";
    const [a, b] = R.arms, pv = R.p < 0.001 ? "&lt;0.001" : R.p.toFixed(3), win = R.hi < 0;
    let h = "<div class='csr'><h2>" + S.cfg.id + " · Clinical study report" + (S.done ? "" : " (draft)") + "</h2><p><i>" + S.cfg.title + ".</i></p>";
    h += "<p><b>Synopsis.</b> " + R.screened + " patients were screened at 12 sites and " + (a.n + b.n) + " were randomized. At week 12, systolic blood pressure had changed by " + n1(b.mean) + " mm Hg on orangeril and " + n1(a.mean) + " mm Hg on placebo: a difference of " + n1(R.diff) + " mm Hg (95% interval " + n1(R.lo) + " to " + n1(R.hi) + "; p " + pv + "). " + (win ? "The study met its primary endpoint." : "The study did not meet its primary endpoint.") + "</p>";
    const row = (l, f) => "<tr><td>" + l + "</td><td>" + f(a) + "</td><td>" + f(b) + "</td></tr>", hd = "<tr><th></th><th>Placebo</th><th>Orangeril</th></tr>";
    h += "<b>Table 14.1.1 Patient disposition</b><table>" + hd + row("Randomized", (x) => x.n) + row("Completed", (x) => x.completed + " (" + pct(x.completed, x.n) + ")") + row("Discontinued", (x) => x.dropped + " (" + pct(x.dropped, x.n) + ")") + "</table>";
    h += "<b>Table 14.2.1 " + S.cfg.primary + "</b><table>" + hd + row("Patients analyzed", (x) => x.nPrim) + row("Baseline, mean", (x) => n1(x.base)) + row("Change, mean (SD)", (x) => n1(x.mean) + " (" + n1(x.sd) + ")") + "<tr><td>Difference (95% interval)</td><td colspan='2'>" + n1(R.diff) + " (" + n1(R.lo) + ", " + n1(R.hi) + ")</td></tr><tr><td>p-value</td><td colspan='2'>" + pv + "</td></tr></table>";
    h += "<b>Table 14.3.1 Overview of adverse events, patients (%)</b><table>" + hd + row("Any adverse event", (x) => x.anyAE + " (" + pct(x.anyAE, x.n) + ")") + row("Serious", (x) => x.sae + " (" + pct(x.sae, x.n) + ")") + row("Severe", (x) => x.severe + " (" + pct(x.severe, x.n) + ")") + row("ALT above 3 × upper limit", (x) => x.alt3 + " (" + pct(x.alt3, x.n) + ")") + row("Events", (x) => x.events) + "</table>";
    h += "<b>Figure 1 Mean systolic blood pressure by visit, mm Hg</b>" + cv("cf", (el) => chart(el, { xmax: 14, ymin: 130, ymax: 165, xl: [[0, "base"], [2, "wk 2"], [4, "wk 4"], [8, "wk 8"], [12, "wk 12"], [14, "f/u"]], series: R.arms.map((x, i) => ({ name: x.name.toLowerCase(), color: i ? "#d0661f" : "#888", dots: true, pts: x.curve.map((y, j) => [S.visits[j].d / 7, y]).slice(1) })) }));
    h += "<p style='font-size:12px;color:#555'>Method in the made-up trial: patients with a week 12 value, two-sample comparison of means, normal approximation.</p></div>";
    return h;
  }

  const PANELS = { over: pOver, today: pToday, clean: pClean, week: pWeek, safety: pSafety, sub: pSub, csr: pCsr, train: pTrain };
  function render() {
    dirty = false; if (!S) return;
    showBar();
    $("phase").textContent = cap(S.phase);
    const done = finished();
    const pl = $("play"), say = done ? "Finished (use Restart)" : playing ? "Pause" : "Play";
    pl.setAttribute("aria-label", say); pl.title = say; pl.querySelector("use").setAttribute("href", done ? "#i-stop" : playing ? "#i-pause" : "#i-play");
    pl.disabled = done || held; pl.classList.toggle("on", playing && !done);
    $("stepBtn").disabled = done || held;
    const fixed = clockFixed();
    $("back").disabled = fixed || deckDay() <= 0; $("restart").disabled = fixed || deckDay() < 0;
    const sp = $("speedBtn"); sp.disabled = held; sp.setAttribute("aria-label", "Speed: " + speedName()); sp.title = "Speed: " + speedName();
    // The study's name: its id, then its name on study.builder's list (or its title, for the copied pilot study).
    const long = built() ? S.cfg.listedName || S.cfg.title : "made-up trial", name = S.cfg.id + (long && long !== S.cfg.id ? ": " + long : "");
    const map = timeline && !timeline.city;
    $("pickLabel").textContent = timeline ? (map ? "MAP" : "CITY") : "STUDY";
    $("pickName").textContent = map ? "Find study" : name;
    $("pick").setAttribute("aria-label", map ? "Find study on map" : (timeline ? "Switch city: " : "Study: ") + name);
    $("pick").title = map ? "Highlight a study on the map" : timeline ? "Switch city at the same turn" : name + " · choose another study, or the made-up trial";
    $("panelStudy").hidden = !timeline;
    $("panelStudy").textContent = !timeline ? "" : built() ? S.cfg.id + " · " +
      (S.day < 0 ? "Not started" : "Study day " + S.day) : "Made-up trial · outside the portfolio";
    if (!stage.on) $("stageCap").textContent = caption();
    TABS.forEach(([k, , b]) => { const el = $("tab-" + k); if (el) el.classList.toggle("lit", campusOn(b)); });
    const tt = $("tab-train"); if (tt) { tt.hidden = !trainHere(); if (tt.hidden && tab === "train") tab = "over"; }
    document.querySelectorAll("[data-tab]").forEach((b) => { b.classList.toggle("on", b.dataset.tab === tab); b.setAttribute("aria-selected", b.dataset.tab === tab); });
    const p = $("panel"), top = p.scrollTop, protoAt = panelProto.hidden ? null : panelProto.offsetTop;
    charts.length = 0; // before the panel is built: building it lists the charts to draw below
    const html = PANELS[tab]();
    // The Training tab is left alone while nothing on it has changed, so a link under the pointer stays put while the clock runs.
    if (tab !== "train" || html !== trainHtml || !panelMain.firstChild) { panelMain.innerHTML = html; p.scrollTop = top; }
    // The protocol part is built once for a study, in its own element after the rest of the panel, so the browser keeps it open and focused while the clock runs; it shows on HQ only.
    const protoWant = built() ? S.study : null;
    if (protoFor !== protoWant) { protoFor = protoWant; panelProto.innerHTML = built() && S.protocolFacts ? protocolPart() : ""; }
    panelProto.hidden = tab !== "over" || !panelProto.firstChild;
    // when what is above the protocol grows or shrinks, a visitor reading the protocol stays where they were
    if (protoAt !== null && !panelProto.hidden && protoAt - p.offsetTop <= top) p.scrollTop = top + panelProto.offsetTop - protoAt;
    trainHtml = tab === "train" ? html : null;
    charts.forEach(([id, fn]) => { const el = $(id); if (el) fn(el); });
    if (S.news.length !== newsN) { newsN = S.news.length; const ul = $("news"); ul.textContent = "";
      S.news.slice(-80).reverse().forEach((n) => { const li = document.createElement("li"), tm = document.createElement("time"); li.className = n.kind; tm.textContent = date(Math.max(0, n.day), true); li.appendChild(tm); li.appendChild(document.createTextNode(n.text)); ul.appendChild(li); }); }
  }

  // The line over the stage: the study, its phase, the day, and how far enrollment (or the money) has got.
  function caption() {
    const d = Math.max(0, S.day);
    return S.cfg.id + " · " + cap(S.phase) + " · day " + d + " · " + (built() ? S.nRand + " of " + S.cfg.target + " enrolled" : "$" + (S.spent / 1e6).toFixed(1) + "M spent");
  }

  // ---------- the clock ----------
  // The tape deck owns the portfolio turn. Only the selected engine needs to step for the panels.
  let timeline = null;
  const deckDay = () => timeline ? timeline.turn : S.day;
  const finished = () => timeline ? timeline.ready && timeline.turn >= timeline.end : S.done;
  function align() {
    if (!timeline || !built()) return;
    const offset = timeline.offsets.get(nowId());
    if (offset == null) return;
    const local = Math.max(-1, timeline.turn - offset);
    if (S.day > local) { S = fresh(); newsN = -1; vans = []; }
    while (S.day < local && !S.done) S.step();
  }
  function setTimeline(value) {
    timeline = value;
    align();
    if (finished()) playing = false;
    render();
  }
  function tick() {
    if (timeline) {
      if (finished()) return;
      timeline.turn++;
      align();
      if (finished()) playing = false;
      dirty = true;
      return;
    }
    const cut = S.step(); if (!cut) return;
    const now = performance.now();
    if (!still) {
      cut.senders.forEach((i) => { if (vans.length < 40) vans.push({ site: i, t0: now + Math.random() * 200, dur: 900 }); });
      S.sites.forEach((s) => { if (s.monitor !== null && !s._van) { s._van = true; vans.push({ site: s.i, t0: now, dur: 1800, mon: true }); } if (s.monitor === null) s._van = false; });
    }
    if (S.done) { playing = false; tab = "csr"; }
    dirty = true;
  }
  function frame(t) {
    const dt = Math.min(100, t - lastT); lastT = t;
    if (S && playing && !finished()) { acc += (dt / 1000) * speed; let n = 0; while (acc >= 1 && n < 4) { acc -= 1; tick(); n++; } if (acc > 3) acc = 0; }
    if (stage.on && stage.frame) stage.frame(t); else draw(t);
    if (dirty && t - lastRender > 220) { lastRender = t; render(); }
    requestAnimationFrame(frame);
  }
  async function start(m, seed, picked, listedId, forScenario, listedName, fromMap = false) {
    const resume = playing, previous = S;
    if (!fromMap) timeline = null;
    if (!forScenario && SCN && SCN.on) SCN.end();
    playing = false; closeViz(); let made = null, problem = null, make = null;
    // `make` makes the study afresh, at its day 0, exactly as it is made here: Back and Restart replay it from there.
    if (m === "built" && picked) {
      make = () => { const x = window.SimStudy.fromBuilt(picked, {}); if (!x.sites.length) throw new Error("the study has no sites"); x.cfg.listed = listedId || null; x.cfg.listedName = listedName || null; x.news.push({ day: 0, kind: "info", text: "Opened " + x.cfg.id + " from study.builder's portfolio. Every row is synthetic." }); return x; };
    } else if (m === "built" && canBuild) {
      try {
        if (!opened) { $("phase").textContent = "Opening the study…"; await pilotStudy(); }
        make = () => { const x = window.SimStudy.fromBuilt(opened, window.SIM_STUDY_FILE);
          x.news.push({ day: 0, kind: "info", text: "Opened " + x.cfg.id + " (" + (x.cfg.protocol || x.cfg.title) + "), built by study.builder " + window.StudyBuilder.version + " with gsm.datasim " + (x.packages["gsm.datasim"] || "") + ". Every row is synthetic." }); return x; };
      } catch (e) { problem = String(e); }
    }
    if (make) { try { made = make(); } catch (e) { problem = String(e); made = null; make = null; } }
    if (made) mode = "built";
    else {
      mode = "arcade"; seed = seed || +hash("seed", 301);
      const auto0 = autoOn, why = problem, at = seed;
      make = () => { const x = window.SimStudy.Sim(at); x.auto = auto0;
        x.news.push({ day: 0, kind: "info", text: "Protocol " + x.cfg.id + " approved. Twelve sites are being set up. Seed " + at + "." });
        if (why) x.news.push({ day: 0, kind: "safety", text: "The study.builder study could not be opened here, so this is the made-up trial. " + why }); return x; };
      made = make();
    }
    remake = make; acts = []; spare = null; aim = null;
    S = made; protoFor = undefined; layout(S.sites.length); sel = null; vans = []; acc = 0; newsN = -1; tab = "over"; dirty = true;
    if (fromMap) { align(); playing = resume && !finished(); }
    render();
    if (!fromMap && stage.study) stage.study(!!previous);
  }
  // Back one day and Restart. Both engines are deterministic: a built study replays its own dated rows, and the made-up
  // trial draws every number from its seed. So the study is made afresh and stepped, out of sight, to the day wanted,
  // with what the player did on the way (monitors sent, Autopilot turned on or off) done again on the same days.
  // What is shown is then exactly what stepping forward to that day gives. Paused afterwards.
  // Making a large built study afresh takes most of the time (about half a second for the largest on study.builder's
  // list; stepping it to its last day takes milliseconds), so after a Back one fresh copy is made ahead, when the page
  // is idle, for the next press.
  let spare = null;
  const fresh = () => { const x = spare; spare = null; return x && x.make === remake ? x.S : remake(); };
  function makeSpare() {
    const mk = remake, later = window.requestIdleCallback || ((f) => setTimeout(f, 300));
    later(() => { if (!spare && mk && mk === remake) { try { spare = { make: mk, S: mk() }; } catch (e) { spare = null; } } });
  }
  const redo = (T, a) => { if (a.kind === "auto") T.auto = a.on; else if (a.kind === "monitor") T.dispatch(a.site, "You"); };
  // Steps study T, out of sight, to day `to` (or to its end), doing again on each day what the player did on it.
  function replay(T, to) {
    const at = (d) => acts.forEach((a) => { if (a.day === d) redo(T, a); });
    at(T.day);
    for (let n = 0; T.day < to && !T.done && n < 100000; n++) { T.step(); at(T.day); }
    return T;
  }
  // `live`: a seek while the day bar's handle is dragged; an open chart stays until the drag ends (settle below).
  function rewind(to, live) {
    if (!S || clockFixed()) return false;
    if (timeline) {
      const before = performance.now();
      timeline.turn = Math.max(0, Math.min(to, timeline.turn));
      playing = false; acc = 0;
      align();
      lastRewind = { to: timeline.turn, ms: performance.now() - before };
      if (!live) closeViz();
      render();
      return true;
    }
    to = Math.max(-1, Math.min(to, S.day));
    const t0 = performance.now(), next = replay(fresh(), to);
    acts = acts.filter((a) => a.day <= to);
    S = next; vans = []; acc = 0; newsN = -1; playing = false; dirty = true;
    lastRewind = { to, ms: performance.now() - t0 };
    if (!live) closeViz();
    render(); makeSpare();
    return true;
  }
  function setAuto(on) { autoOn = on; if (S && !built()) { S.auto = on; acts.push({ day: S.day, kind: "auto", on }); } }

  // ---------- the day bar ----------
  // The readout is a slider over the whole run, day 0 to the last day the clock can reach (N). Back, Restart and the
  // bar move the clock the same way and are held by the same things: a guided case, a scenario's lock, or no way to
  // make the study afresh.
  const clockFixed = () => held || !remake || !!(SCN && SCN.on);
  // N. A built study knows its end without stepping (built.js: nine days after the lock). The made-up trial's end
  // depends on its seed, on Autopilot and on the monitors sent: a fresh copy is stepped to its end, out of sight, with
  // what the player has done so far (a few milliseconds), and again whenever that changes.
  let endMemo = { make: null, acts: null, n: -1, day: 0 };
  function endDay() {
    if (!S) return 0;
    if (timeline) return Math.max(timeline.turn, timeline.end);
    let N = S.day;
    if (built()) N = S.end || S.day;
    else if (remake) {
      if (endMemo.make !== remake || endMemo.acts !== acts || endMemo.n !== acts.length) {
        let day = S.day; try { day = replay(remake(), Infinity).day; } catch (e) { /* keep the day shown */ }
        endMemo = { make: remake, acts, n: acts.length, day };
      }
      N = endMemo.day;
    }
    return Math.max(0, S.day, N);
  }
  const barPhase = () => timeline ? "Portfolio" : cap(S.phase);
  const barDate = d => timeline ? (timeline.start == null ? "Loading dates" :
    new Date(timeline.start + d * 864e5).toISOString().slice(0, 10)) : date(d);
  const sayDay = (d, N) => "Day " + d + " of " + N + ", " + barPhase();
  // Draws the bar, its words, its tooltip and its slider state, for `aim` while one is pending, else for the clock's day.
  // While a day is aimed at and the clock is not there yet, the phase is left out: the clock's phase is still the old day's.
  function showBar() {
    if (!S) return;
    const N = endDay(), d = aim !== null ? aim : Math.max(0, deckDay()), u = N ? Math.min(1, d / N) : 0, tr = $("rdTrack"), off = clockFixed();
    const ph = aim !== null && aim !== Math.max(0, deckDay()) ? "" : barPhase();
    $("readout").classList.toggle("mu", !timeline && !built());
    tr.setAttribute("aria-label", timeline ? "Day of the portfolio" : "Day of the study");
    $("rdDay").textContent = "Day " + d + " of " + N; $("rdSep").textContent = ph ? " · " : ""; $("rdPhase").textContent = ph;
    $("rdFill").style.width = "calc((100% - 4px) * " + u.toFixed(5) + " + 2px)";
    $("rdGrip").style.left = "calc((100% - 4px) * " + u.toFixed(5) + ")";
    // The date left the readout's words; the tooltip keeps it, with the week and the phase.
    $("readout").title = barDate(d) + " · day " + d + " of " + N + " · week " + (Math.floor(d / 7) + 1) + (ph ? " · " + ph : "") + (off ? "" : " · drag the bar, or use the arrow keys, to go to another day");
    tr.setAttribute("aria-valuemax", String(N)); tr.setAttribute("aria-valuenow", String(d)); tr.setAttribute("aria-valuetext", ph ? sayDay(d, N) : "Day " + d + " of " + N);
    tr.setAttribute("aria-disabled", String(off)); tr.tabIndex = off ? -1 : 0; tr.classList.toggle("off", off);
  }
  // Moves the clock to day `to`, paused. Back in time, the study is made afresh and replayed (rewind); forward, the
  // study on the page is stepped on, out of sight and without the vans. Either way what is shown is exactly what
  // playing or stepping to that day gives. The day the bar shows for the clock is Math.max(0, deckDay()): asked for that
  // day (or less, from day -1), nothing moves. `live`: a seek during a drag, which leaves the tab and any open chart to
  // the seek that settles it (land, below).
  function seek(to, live) {
    if (!S || clockFixed()) return false;
    to = Math.max(0, Math.min(Math.round(to), endDay()));
    const from = deckDay(), t0 = performance.now();
    if (to === Math.max(0, from)) { playing = false; render(); return true; }
    if (to < from) { if (!rewind(to, live)) return false; cost.back = performance.now() - t0; }
    else {
      if (timeline) { timeline.turn = to; align(); }
      else for (let n = 0; S.day < to && !S.done && n < 100000; n++) S.step();
      vans = []; acc = 0; playing = false; newsN = -1; dirty = true;
      render();
      cost.fwd = performance.now() - t0;
    }
    lastSeek = { from: Math.max(0, from), to: Math.max(0, deckDay()), ms: performance.now() - t0, back: to < from };
    return true;
  }
  // The end of a move of the clock that began on day `from` (a key, a click, or a drag from its press to its release):
  // if the day changed, an open chart closes, as Back closes it, and on the study's last day the results tab opens, as
  // tick() opens it there.
  function land(from) {
    if (!S || deckDay() === from) return;
    closeViz();
    if (!timeline && S.done) tab = "csr";
    render();
  }
  // Asks for day `to`: the bar shows it at once, and the clock follows on the next frame. While the handle is dragged
  // and a seek that way has been slow (a large study made afresh), the clock waits for the release.
  function aimAt(to) {
    if (!S || clockFixed()) return;
    playing = false;
    aim = Math.max(0, Math.min(Math.round(to), endDay()));
    showBar();
    if (drag && (aim < deckDay() ? cost.back : cost.fwd) > 50) return;
    if (!aimRaf) aimRaf = requestAnimationFrame(() => {
      aimRaf = 0;
      if (aim === null) return;
      if (!drag) { settle(false); return; }
      // A live seek under a dragged handle: the clock follows, and the tab and charts wait for the release.
      if ((aim < deckDay() ? cost.back : cost.fwd) > 50) return;
      const to = aim; aim = null;
      if (!seek(to, true)) showBar();
    });
  }
  // Moves the clock to the day aimed at. `tell`: say the day to a screen reader (after a drag or a click; a key press
  // is told by the slider's own value).
  function settle(tell, from) {
    if (aimRaf) { cancelAnimationFrame(aimRaf); aimRaf = 0; }
    const to = aim; aim = null;
    if (!S) return;
    if (from === undefined) from = deckDay();
    if (to !== null && !seek(to)) showBar();
    land(from);
    if (tell) { const say = $("rdSay"); say.textContent = ""; say.textContent = sayDay(Math.max(0, deckDay()), endDay()); }
  }
  {
    const tr = $("rdTrack");
    // The day under a point on the bar; the fill's edge runs from 2 pixels in to 2 pixels short of the end. A drag uses
    // the bar's place as it was when pressed, so nothing that moves under the pointer can turn it round.
    const dayAt = (x, at) => { const r = at || tr.getBoundingClientRect(), u = (x - r.left - 2) / Math.max(1, r.width - 4); return Math.round(Math.max(0, Math.min(1, u)) * endDay()); };
    // Pressing the handle holds the day where it is and drags from there; pressing anywhere else on the bar jumps there.
    tr.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !S || clockFixed()) return;
      // The press itself gives the bar focus (it is in the tab order), so the keys work next; the ring shows for the keyboard only.
      const g = $("rdGrip").getBoundingClientRect(), mid = g.left + g.width / 2;
      drag = { id: e.pointerId, off: Math.abs(e.clientX - mid) <= 9 ? e.clientX - mid : 0, rect: tr.getBoundingClientRect(), from: deckDay() };
      try { tr.setPointerCapture(e.pointerId); } catch (err) { /* the pointer is gone already */ }
      tr.classList.add("drag");
      aimAt(dayAt(e.clientX - drag.off, drag.rect));
    });
    tr.addEventListener("pointermove", (e) => { if (drag && e.pointerId === drag.id) aimAt(dayAt(e.clientX - drag.off, drag.rect)); });
    const drop = (e) => { if (!drag || e.pointerId !== drag.id) return; const from = drag.from; drag = null; tr.classList.remove("drag"); settle(true, from); };
    tr.addEventListener("pointerup", drop); tr.addEventListener("pointercancel", drop);
    // The keys of a slider: a day with the arrows, a week with Page Up and Page Down, the ends with Home and End.
    // Space is left to the page (Play and Pause), as it is on every other key of the deck.
    const STEP = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 };
    tr.addEventListener("keydown", (e) => {
      if (!S || e.altKey || e.ctrlKey || e.metaKey) return;
      const base = aim !== null ? aim : Math.max(0, deckDay());
      const to = e.key === "Home" ? 0 : e.key === "End" ? endDay() : e.key in STEP ? base + STEP[e.key] : null;
      if (to === null) return;
      e.preventDefault();
      aimAt(to);
    });
  }

  // Picking a site, or a department by its building, from the city or from a view in its place.
  function pickSite(i) { sel = i; if (i !== null) tab = "week"; render(); }
  function openDept(k) { const t = TABS.find((x) => x[2] === k); if (!t) return false; tab = t[0]; $("panel").scrollTop = 0; render(); return true; }

  // The panel holds two elements: the tab (built afresh on every render) and the protocol part (built once for a study).
  const panelMain = document.createElement("div"), panelProto = document.createElement("div"); panelProto.hidden = true; $("panel").append(panelMain, panelProto);
  let protoFor = null;
  $("tabs").innerHTML = TABS.map(([k, n, b]) => "<button role='tab' id='tab-" + k + "' data-tab='" + k + "'><i style='background:" + CAMPUS.find((x) => x.k === b).col + "'></i>" + n + "</button>").join("") +
    (SCN && SCN.course ? "<button role='tab' id='tab-train' data-tab='train' title='Guided cases, in order, with links to the guide'>" + esc(SCN.course.title || "Training") + "</button>" : "");
  $("tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { tab = b.dataset.tab; $("panel").scrollTop = 0; render(); } });
  $("play").addEventListener("click", () => { if (held) return; playing = !playing; if (playing) closeViz(); render(); });
  $("speedBtn").addEventListener("click", openSpeed);
  $("viewPick").addEventListener("click", openViews);
  $("pick").addEventListener("click", openChooser);
  $("info").addEventListener("click", openAbout);
  $("stepBtn").addEventListener("click", () => { if (held) return; playing = false; tick(); render(); });
  $("back").addEventListener("click", () => { if (S) rewind(deckDay() - 1); });
  $("restart").addEventListener("click", () => rewind(-1));
  $("vizClose").addEventListener("click", () => closeViz(true));
  $("panel").addEventListener("click", (e) => {
    const c = e.target.closest("[data-scenario]"); if (c && SCN) { closeViz(); SCN.start(c.dataset.scenario); return; }
    const more = e.target.closest("[data-train]");
    if (more) { const k = more.dataset.train; trainOpen[k] = !trainOpen[k]; if (k === "all") $("panel").scrollTop = 0; render(); const again = $("panel").querySelector("[data-train='" + k + "']"); if (again) again.focus({ preventScroll: k === "all" }); return; }
    const m = e.target.closest("[data-monitor]"), k = e.target.closest("[data-kri]"), v = e.target.closest("[data-viz]"), r = e.target.closest("[data-site]");
    if (e.target.closest("[data-view]")) openStudyView(); else if (m) { const i = +m.dataset.monitor; if (S.dispatch(i, "You")) acts.push({ day: S.day, kind: "monitor", site: i }); render(); } else if (k) openViz("kri", k.dataset.kri); else if (v) openViz(v.dataset.viz); else if (r) { sel = +r.dataset.site; render(); }
  });
  $("city").addEventListener("click", (e) => {
    if (!S) return;
    const b = e.target.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = TW * 0.9;
    S.sites.forEach((s, i) => { if (!SPOT[i]) return; const p = P(SPOT[i][0] + 0.5, SPOT[i][1] + 0.5, (siteH(s) * TW) / 80), d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
    let dept = null, dd = Infinity;
    if (best === null) CAMPUS.forEach((b) => { if (!b.at) return; const d = Math.hypot(b.at[0] - x, b.at[1] - y); if (d < b.reach && d < dd) { dd = d; dept = b.k; } });
    if (dept) { openDept(dept); return; }
    pickSite(best);
  });
  // Space plays and pauses, but not from a key or a field, and not inside the overlay, where it scrolls or works the view.
  document.addEventListener("keydown", (e) => { if (e.code === "Space" && !/^(BUTTON|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(e.target.tagName) && !(e.target.closest && e.target.closest("#viz"))) { e.preventDefault(); if (!held) { playing = !playing; render(); } } });
  window.addEventListener("resize", () => { dirty = true; });

  // What a scenario may do to the page: open its study, move the clock, open and close a chart, and hold Play.
  if (SCN) SCN.attach({
    open: async (id) => { if (id !== PILOT || !canBuild) return null; await start("built", null, null, null, true); return mode === "built" ? S : null; },
    tick, render, chart: (kind, settings, arg) => openViz(kind, arg || null, settings), closeChart: closeViz,
    lock: (on) => { held = !!on; if (on) playing = false; render(); },
    course: openCourse
  });
  const wanted = hash("scenario", "");
  start(hash("study", "pilot") === "made-up" ? "arcade" : "built").then(() => {
    requestAnimationFrame(frame);
    if (wanted && SCN && SCN.list.some((x) => x.id === wanted)) SCN.start(wanted);
    else if (/#training\b/.test(location.hash) && SCN && SCN.course) openCourse();
    else if (firstVisit() && !/about=off/.test(location.hash) && !/^#[a-z][a-z-]*-view$/.test(location.hash) && !location.hash.startsWith("#portfolio-view/")) openAbout();
  });
  window.__sim = { get S() { return S; }, tick, render, openViz, openChooser, openAbout, openCourse, openStudyView, start, set tab(v) { tab = v; }, get sel() { return sel; }, set sel(v) { sel = v; },
    back: () => rewind(deckDay() - 1), restart: () => rewind(-1), get lastRewind() { return lastRewind; }, seek: (to) => { const from = deckDay(), ok = seek(to); land(from); return ok; }, get end() { return endDay(); }, get lastSeek() { return lastSeek; }, get aim() { return aim; }, get speed() { return speed; }, caption, views, viewLabel,
    send: (i) => { const ok = S.dispatch(i, "You"); if (ok) acts.push({ day: S.day, kind: "monitor", site: i }); render(); return ok; }, setAuto,
    portfolio: { pilot: COPIED, listStudies, openListed, pilotStudy, setTimeline, nowId,
      enter: (city) => city.id === PILOT ? start("built", null, null, null, false, null, true)
        : start("built", null, city.raw, city.id, false, city.entry.name, true) },
    stage, pickSite: (id) => { const i = S ? S.sites.findIndex((s) => s.id === id) : -1; if (i >= 0) pickSite(i); return i >= 0; }, openDept };
})();
