/* Sim Study: the clock over a study that study.builder built.
   Nothing is invented here. Every count is a row of the study, placed on the day its own date says.
   The monthly risk reviews are gsm's own results, read from the study's snapshot for that month. */
(function () {
  "use strict";

  function csv(text) {
    const rows = []; let row = [], f = "", q = false, wasQ = false;
    const push = () => { row.push(wasQ ? f : f === "" || f === "NA" ? null : isNaN(f) ? f : +f); f = ""; wasQ = false; };
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') { q = true; wasQ = true; } else if (ch === ",") push(); else if (ch === "\n") { push(); rows.push(row); row = []; } else if (ch !== "\r") f += ch;
    }
    if (f !== "" || row.length) { push(); rows.push(row); }
    const h = rows.shift() || [];
    return rows.filter((r) => r.length === h.length).map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; });
  }

  // the study file travels as a script (base64 of the gzipped file), so the page needs no fetch
  async function openFile(file) {
    const bin = atob(file.gz), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    return window.StudyBuilder.openStudy(JSON.parse(text));
  }

  const DOMS = [
    ["ENROLL", "Screening and enrollment", "enroll_dt"], ["VISIT", "Visits", "visit_dt"], ["VS", "Vital signs", "vs_dt"], ["LB", "Laboratory", "lb_dt"],
    ["EG", "ECG", "eg_dt"], ["QS", "Questionnaires", "qs_dt"], ["AE", "Adverse events", "aest_dt"], ["PD", "Protocol deviations", "dvdtm"],
    ["STUDCOMP", "Study completion", "mincreated_dts"], ["SDRGCOMP", "Treatment completion", "mincreated_dts"],
    ["QUERY", "Queries", null], ["DATAENT", "Data entry", null], ["DATACHG", "Data changes", null],
  ];

  // What a study.builder protocol says, as plain text and numbers: its title, visit
  // schedule (name, study day, window), and objectives with their endpoints. The file is not trusted: anything that is not
  // text or a finite number is left out, and long texts and long lists are cut. Returns null for a study with no protocol.
  function protocolFacts(p) {
    if (!p || typeof p !== "object") return null;
    const text = (x, n) => (typeof x === "string" || typeof x === "number" ? String(x).trim().slice(0, n || 1000) : "");
    const num = (x) => (typeof x === "number" && isFinite(x) ? x : null);
    const list = (x) => (Array.isArray(x) ? x.slice(0, 200) : []);
    const design = p.design && typeof p.design === "object" ? p.design : {};
    const visits = list(p.visits).map((v) => (v && typeof v === "object" && num(v.day) !== null && text(v.name) ? { n: text(v.name, 120), d: v.day, before: num(v.before) || 0, after: num(v.after) || 0, epoch: text(v.epoch, 120) } : null)).filter(Boolean);
    const objectives = list(design.objectives).map((o) => (o && typeof o === "object" && text(o.text) ? { level: text(o.level, 80), text: text(o.text), endpoints: list(o.endpoints).map((e) => ({ level: text(e && e.level, 80), text: text(e && e.text) })).filter((e) => e.text) } : null)).filter(Boolean);
    const title = text(p.title, 200), name = text(p.name, 200);
    if (!title && !name && !visits.length && !objectives.length) return null;
    return { title: title || name, name, visits, objectives };
  }

  function fromBuilt(study, file) {
    const table = (l, id, s) => { try { const t = (s || study).table(l, id); return t ? csv(t.text) : []; } catch (e) { return []; } };
    const has = (l, id) => { const L = study.layers.find((x) => x.id === l); return !!(L && L.tables.some((t) => t.id === id)); };
    const STUDY = table("raw", "STUDY")[0] || {}, SITE = table("raw", "SITE"), SUBJ = table("raw", "SUBJ");
    const ms = (s) => (typeof s === "string" && /^\d{4}-\d\d-\d\d/.test(s) ? Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) : null);
    const lastMs = ms(study.snapshotDate);
    let t0 = Math.min.apply(null, SITE.map((r) => ms(r.site_active_dt)).filter(Boolean));
    const D = (s) => { const m = ms(s); return m === null ? null : Math.max(0, Math.round((m - t0) / 864e5)); };
    const last = D(study.snapshotDate);
    // the one place a day index is made: a whole number from 0 to the last day (a missing or odd date counts on the last day)
    const clamp = (d) => (d === null || !isFinite(d) ? last : Math.max(0, Math.min(Math.floor(d), last)));
    // a lag or an age is a number of days from 0 up; anything else counts as 0
    const span = (x) => { const n = +x; return isFinite(n) && n > 0 ? n : 0; };

    const S = {
      kind: "built", study, day: -1, phase: "start-up", done: false, unblinded: false, auto: false, last,
      sites: [], subjects: [], aes: [], cuts: [], snapshots: [], news: [], milestones: [], reviews: [], gsm: null,
      openQ: 0, qClosed: 0, queryStatus: false, pending: 0, nRand: 0, nScreened: 0, results: null, total: {}, forms: [], spent: 0,
      packages: study.packages || {}, key: (study.manifest && study.manifest.key) || file.key || "",
      visits: [], protocolFacts: null, cfg: {
        id: STUDY.studyid || "study", nick: STUDY.nickname || "", phase: STUDY.phase || "", indication: STUDY.protocol_indication || "",
        title: (study.protocol && (study.protocol.name || study.protocol.title)) || STUDY.protocol_title || "", protocol: study.protocol ? study.protocol.name : null,
        target: +STUDY.num_plan_subj || SUBJ.length, planFrom: D(STUDY.est_fpfv || STUDY.act_fpfv) || 0, planTo: D(STUDY.est_lpfv) || last, qtl: 0.15,
      },
    };
    // The protocol's visits go where the engine keeps visits ({n: name, d: day}, as the made-up trial has them). Only the made-up
    // trial's own pages read them, so a built study's pages and clock are the same with them filled.
    S.protocolFacts = protocolFacts(study.protocol); if (S.protocolFacts) S.visits = S.protocolFacts.visits.slice();
    const say = (text, kind) => S.news.push({ day: S.day, text, kind: kind || "info" });
    const mile = (name) => { S.milestones.push({ name, day: S.day }); say(name + ".", "mile"); };

    const siteIx = Object.create(null);
    SITE.slice().sort((a, b) => (D(a.site_active_dt) || 0) - (D(b.site_active_dt) || 0)).forEach((r, i) => {
      siteIx[r.invid] = i;
      S.sites.push({ i, id: r.invid, no: String(r.invid).replace(/^SITE/, ""), city: r.City || "", country: r.Country || "", pi: r.InvestigatorLastName || "",
        actDay: D(r.site_active_dt) || 0, active: false, screened: 0, rand: 0, completed: 0, dropped: 0, aeN: 0, pdN: 0, on: 0, flag: 0, kri: null, risk: null, monitor: null, visitsBy: 0 });
    });
    const subjSite = Object.create(null), subjArm = Object.create(null), nsvSite = Object.create(null);
    SUBJ.forEach((r) => { subjSite[r.subjid] = siteIx[r.invid]; subjArm[r.subjid] = r.arm; if (r.subject_nsv) nsvSite[r.subject_nsv] = siteIx[r.invid]; });
    S.arms = Array.from(new Set(SUBJ.map((r) => r.arm).filter(Boolean))).sort((a, b) => (/placebo/i.test(a) ? -1 : /placebo/i.test(b) ? 1 : a < b ? -1 : 1));

    // every dated row, on its day
    const days = Array.from({ length: last + 1 }, () => ({ n: {}, senders: new Set(), ev: [], qc: 0 }));
    // The query, data-entry and data-change tables have no date column that says when a row first existed, so each is
    // placed on the day its row could first be in the database. A row never appears before that day.
    //  - QUERY: the day it was raised (`created`). A query with status Closed is closed `queryage` days later (the file's own
    //    age for it). Open and Answered queries are not closed. A close dated past the file's last day is counted on the
    //    last day, as any row dated past the end is.
    //  - DATAENT: the day the entry was made, the visit day plus `data_entry_lag`, not the visit day (a form is entered
    //    after the visit). Past the file's last day it counts on the last day.
    //  - DATACHG: a change happens to a form after it is entered, so the entry day of the same form (the same subject,
    //    visit, form and visit date in DATAENT, which matches every row of the monitoring study). With no such entry:
    //    the visit day, the earliest it can be. A row with `n_changes` of 0 is a field kept as entered, not a change,
    //    and is not counted.
    const DM = { QUERY: ["created", "querystatus", "queryage"], DATAENT: ["visit_date", "data_entry_lag"], DATACHG: ["visit_date", "n_changes"] };
    const entered = new Map(), entryKey = (r) => r.subject_nsv + "|" + r.visnam + "|" + r.form + "|" + r.visit_date;
    const dayOfRow = (id, r) => {
      if (id === "QUERY") return D(r.created);
      const visit = D(r.visit_date), lag = id === "DATAENT" ? span(r.data_entry_lag) : 0;
      if (id === "DATAENT") { const at = visit === null ? null : visit + lag; entered.set(entryKey(r), at); return at; }
      return entered.has(entryKey(r)) ? entered.get(entryKey(r)) : visit;
    };
    DOMS.forEach(([id, label, col]) => {
      if (!has("raw", id)) return;
      const rows = table("raw", id); if (!rows.length) return;
      const dm = DM[id] && DM[id].every((k) => k in rows[0]);
      const c = dm ? id : col && col in rows[0] ? col : Object.keys(rows[0]).find((k) => /(_dt|dtm|dts)$/i.test(k));
      if (!c) return;
      if (id === "QUERY" && dm) S.queryStatus = true; // closed and open counts need both columns; a QUERY table read by another date column has row counts only
      S.forms.push([id, label]); S.total[id] = 0;
      rows.forEach((r) => {
        if (dm && id === "DATACHG" && !(+r.n_changes > 0)) return;
        const di = clamp(dm ? dayOfRow(id, r) : D(r[c])), d = days[di], si = r.invid in siteIx ? siteIx[r.invid] : r.subjid in subjSite ? subjSite[r.subjid] : nsvSite[r.subject_nsv];
        d.n[id] = (d.n[id] || 0) + 1; if (si !== undefined && id !== "QUERY") d.senders.add(si); // a query is raised to a site, not sent by it
        if (dm && id === "QUERY" && r.querystatus === "Closed") { const created = D(r.created); days[clamp(created === null ? null : created + span(r.queryage))].qc++; }
        if (id === "ENROLL") d.ev.push(["enroll", si, r.enrollyn === "Y", r.subjid]);
        if (id === "AE") d.ev.push(["ae", si, { id: r.subjid, arm: subjArm[r.subjid], ser: r.aeser === "Y", sev: +r.aetoxgr >= 3 ? 2 : +r.aetoxgr === 2 ? 1 : 0 }]);
        if (id === "PD") d.ev.push(["pd", si]);
        if (id === "STUDCOMP" && r.compyn) d.ev.push(["comp", si, r.compyn === "Y"]);
      });
    });
    S.hasQueries = has("raw", "QUERY");
    // the most any count gains in one week of the file, so the weekly bars keep one scale as the clock runs
    S.weekMax = {};
    { const wk = [], add = (d, k, n) => { const w = Math.floor(d / 7); wk[w] = wk[w] || {}; wk[w][k] = (wk[w][k] || 0) + n; };
      days.forEach((d, i) => {
        add(i, "visits", d.n.VISIT || 0); add(i, "left", d.n.STUDCOMP || 0); add(i, "stopped", d.n.SDRGCOMP || 0);
        d.ev.forEach((e) => { if (e[0] === "enroll") { add(i, "screened", 1); if (e[2]) add(i, "enrolled", 1); } if (e[0] === "ae") { add(i, "ae", 1); if (e[2].ser) add(i, "sae", 1); } if (e[0] === "pd") add(i, "pd", 1); });
      });
      S.sites.forEach((x) => add(Math.min(x.actDay, last), "sites", 1));
      // rows dated after the file's last day are counted on that day, so the last week is left out of the scale and its bar is cut at the top
      wk.forEach((w, i) => { if (i === wk.length - 1 && wk.length > 2) return; Object.keys(w || {}).forEach((k) => { S.weekMax[k] = Math.max(S.weekMax[k] || 0, w[k]); }); }); }
    S.daily = [];
    const lastEnroll = days.reduce((a, d, i) => (d.ev.some((e) => e[0] === "enroll" && e[2]) ? i : a), 0);
    const history = (study.history || []).filter((h) => !h.problem).map((h) => ({ date: h.date, number: h.number, day: D(h.date) }));
    const lockDay = Math.max(D(STUDY.db_lock_dt) || 0, last + 7);
    // The clock's last day: the analysis comes out nine days after the lock, and the study is done. The page's day bar
    // reads it as the end of its track.
    const endDay = lockDay + 9;

    const miss = (key, name, gap) => ({ key, name, status: "missing", day: null, count: 0, gap });
    const item = (key, name, status, day) => ({ key, name, status, day: day === undefined ? null : day, count: 0 });
    const adam = (study.layers.find((l) => l.id === "adam") || { tables: [] }).tables.map((t) => t.id).join(", ");
    S.deliverables = [
      S.cfg.protocol ? item("protocol", "Protocol schedule of activities, read from CDISC USDM by study.builder", "done", 0) : miss("protocol", "Protocol", "this study was built from a size and a phase, not a protocol"),
      item("cuts", "Daily raw data cuts: " + S.forms.length + " tables from gsm.datasim", "running"),
      item("snaps", "Weekly operational snapshots", "running"),
      item("reviews", "Monthly risk reviews: gsm's site metrics, run by workr", "running"),
      item("lock", "Database lock", "pending"),
      miss("sdtm", "SDTM datasets and define.xml", "Sim Study reads no SDTM layer yet, and there is no define.xml"),
      item("adam", "ADaM datasets, light form: " + adam, "pending"),
      item("analysis", "Analysis results: adverse events by arm" + (has("analysis", "EfficacySummary") ? ", efficacy by arm" : ""), "pending"),
      miss("tlf", "Tables, listings and figures", "planned through pharmaverse and open.csr"),
      miss("csr", "Clinical study report", "planned through open.csr"),
      miss("package", "Submission package, module 5", "needs the four rows above"),
    ];
    const deliv = (k) => S.deliverables.find((x) => x.key === k);
    const finish = (k) => { const x = deliv(k); x.status = "done"; x.day = S.day; say(x.name + ": done.", "mile"); };
    const timers = [];

    // A study file can also carry metrics by country, by participant and for the whole study, and a site risk score; an older
    // file has a site's metrics only. A site's flag, the news and the counts of red and amber sites come from the site metrics
    // alone. The country metrics, the risk score and the study limits are kept beside them; the participant metric is left out.
    const isRisk = (x) => /^(Analysis_)?srs/i.test(x.MetricID || x.ID || "");
    const siteMetric = (m) => (!m.GroupLevel || m.GroupLevel === "Site") && !isRisk(m);
    const number = (v) => (v === null || v === undefined || v === "" || isNaN(v) ? null : +v);
    const cell = (r) => ({ score: r.Score, flag: r.Flag, num: r.Numerator, den: r.Denominator });
    // a row for each country the study has a site in, in the order they open, and then any other country gsm gives a result for
    function countriesOf(results) {
      const by = new Map(S.sites.filter((s) => s.country).map((s) => [String(s.country), Object.create(null)]));
      results.filter((r) => r.GroupLevel === "Country").forEach((r) => { const k = String(r.GroupID); if (!by.has(k)) by.set(k, Object.create(null)); by.get(k)[r.MetricID] = cell(r); });
      return Array.from(by, ([name, kri]) => ({ name, kri }));
    }
    // A study limit (gsm.qtl). The file gives the expected rate and how many standard deviations over it are too many, not the
    // limit; the Bounds rows of these metrics do not hold it either. This is gsm.qtl's own formula (Analyze_OneSideProp).
    // Whether it is crossed is gsm's own flag: 2 crossed, 1 over the expected rate, 0 under it. The file rounds the rate, so a sum
    // made here could differ on the line itself; it stands in only for a flag the file does not have.
    function limitOf(m, results) {
      const r = results.find((x) => x.GroupLevel === "Study" && x.MetricID === m.MetricID); if (!r) return null;
      const n = number(r.Numerator), of = number(r.Denominator), rate = number(r.Metric), expected = number(m.nPropRate), k = number(m.nNumDeviations), flag = number(r.Flag);
      const limit = expected > 0 && expected < 1 && k !== null && of > 0 ? expected + k * Math.sqrt((expected * (1 - expected)) / of) : null;
      const crossed = flag !== null ? Math.abs(flag) >= 2 : limit !== null && rate !== null ? rate >= limit : null;
      const over = !crossed && (flag !== null ? Math.abs(flag) === 1 : expected !== null && rate !== null && rate >= expected);
      return { id: m.MetricID, name: m.Metric, n, of, rate, expected, limit, crossed, over };
    }
    function review(h) {
      const snap = study.at(h.date); if (!snap) return;
      const results = table("reporting", "Results", snap), every = table("reporting", "Metrics", snap), metrics = every.filter(siteMetric);
      const countryMetrics = every.filter((m) => m.GroupLevel === "Country"), siteRows = results.filter((r) => r.GroupLevel === "Site" && !isRisk(r));
      const risk = every.find((m) => m.GroupLevel === "Site" && isRisk(m)) || null, riskRows = risk ? results.filter((r) => r.GroupLevel === "Site" && r.MetricID === risk.MetricID) : [];
      S.gsm = { date: h.date, number: h.number, day: h.day, snap, results, metrics, countryMetrics, countries: countryMetrics.length ? countriesOf(results) : [],
        risk, limits: every.filter((m) => m.GroupLevel === "Study").map((m) => limitOf(m, results)).filter(Boolean) };
      S.sites.forEach((s) => {
        const mine = siteRows.filter((r) => r.GroupID === s.id), scored = riskRows.find((r) => r.GroupID === s.id);
        s.risk = scored ? cell(scored) : null;
        if (!mine.length) { s.kri = null; s.flag = 0; return; }
        const was = s.flag; s.kri = {}; let worst = 0;
        mine.forEach((r) => { s.kri[r.MetricID] = cell(r); worst = Math.max(worst, Math.abs(+r.Flag || 0)); });
        s.flag = Math.min(2, worst);
        if (s.flag === 2 && was < 2) say("Risk signal: site " + s.no + " (" + s.city + ") is red in gsm's review.", "rbqm");
      });
      const red = S.sites.filter((s) => s.flag === 2).length, amber = S.sites.filter((s) => s.flag === 1).length;
      // `flags` keeps which site was flagged on which metric, so a later review can say how long a flag has stood.
      S.reviews.push({ number: h.number, date: h.date, day: h.day, red, amber, flags: siteRows.filter((r) => +r.Flag).map((r) => [r.MetricID, r.GroupID, +r.Flag, +r.Score]) });
      deliv("reviews").count++;
      say("Risk review " + h.number + " (gsm, " + metrics.length + " metrics): " + red + " red, " + amber + " amber of " + S.sites.filter((s) => s.kri).length + " sites.", "rbqm");
    }

    function analyze() {
      const snap = study, adsl = table("adam", "ADSL", snap), adae = table("adam", "ADAE", snap), eff = table("analysis", "EfficacySummary", snap), top = table("analysis", "AESummaryByArm", snap);
      const comp = table("raw", "STUDCOMP"), out = {};
      const arms = S.arms.map((name) => {
        const mine = adsl.filter((r) => r.ARM === name), ids = new Set(mine.map((r) => r.USUBJID)), ae = adae.filter((r) => ids.has(r.USUBJID));
        const subj = (f) => new Set(ae.filter(f).map((r) => r.USUBJID)).size;
        return { name, n: mine.length, disc: comp.filter((r) => r.compyn === "N" && ids.has(r.subjid)).length, anyAE: subj(() => true), events: ae.length, sae: subj((r) => r.AESER === "Y"), severe: subj((r) => r.AESEV === "SEVERE") };
      });
      out.arms = arms;
      out.top = Array.from(new Set(top.slice().sort((a, b) => b.PARTICIPANTS - a.PARTICIPANTS).map((r) => r.AEDECOD))).slice(0, 6).map((term) => ({ term, by: S.arms.map((a) => top.find((r) => r.ARM === a && r.AEDECOD === term) || null) }));
      if (eff.length) {
        const visits = Array.from(new Set(eff.filter((r) => /Change/.test(r.ANALYSIS)).sort((a, b) => a.VISITNUM - b.VISITNUM).map((r) => r.VISIT)));
        const val = (an, arm, visit, stat) => { const r = eff.find((x) => an.test(x.ANALYSIS) && x.ARM === arm && (!visit || x.VISIT === visit) && x.STATISTIC === stat); return r ? +r.VALUE : null; };
        const lastV = visits[visits.length - 1];
        out.eff = { param: eff[0].PARAM, visits, lastV, ref: eff[0].REFARM,
          arms: S.arms.map((a) => ({ name: a, n: val(/Change/, a, lastV, "n"), mean: val(/Change/, a, lastV, "mean"), sd: val(/Change/, a, lastV, "sd"),
            diff: val(/covariance/, a, null, "adjusted difference"), lo: val(/covariance/, a, null, "lower 95% limit"), hi: val(/covariance/, a, null, "upper 95% limit"), p: val(/covariance/, a, null, "p-value"),
            curve: visits.map((v) => val(/Change/, a, v, "mean")) })) };
      }
      return out;
    }

    function step() {
      if (S.done) return null;
      S.day++;
      const d = S.day, src = d <= last ? days[d] : { n: {}, senders: new Set(), ev: [], qc: 0 };
      const cut = { day: d, n: 0, senders: Array.from(src.senders), qo: 0, qc: 0, open: 0, pd: 0 };
      S.forms.forEach(([id]) => { cut[id] = src.n[id] || 0; cut.n += cut[id]; S.total[id] += cut[id]; });
      // queries: raised and closed today, and what is still open (Open and Answered, until closed) as the clock stands
      if (S.queryStatus) { cut.qo = cut["QUERY"]; cut.qc = src.qc; S.qClosed += cut.qc; cut.open = S.openQ = S.total.QUERY - S.qClosed; }
      S.sites.forEach((s) => { if (!s.active && d >= s.actDay) { s.active = true; say("Site " + s.no + " (" + s.city + ", " + s.country + ") is open.", "site"); if (S.phase === "start-up") S.phase = "enrolling"; } });
      src.ev.forEach((e) => {
        const s = S.sites[e[1]]; if (!s) return;
        if (e[0] === "enroll") { s.screened++; S.nScreened++; if (e[2]) { s.rand++; s.on++; S.nRand++; if (S.nRand === 1) mile("First participant enrolled"); } }
        if (e[0] === "ae") { S.aes.push(Object.assign({ day: d }, e[2])); s.aeN++; if (e[2].ser) say("Serious adverse event at site " + s.no + " (" + s.city + "). Treatment stays blinded.", "safety"); }
        if (e[0] === "pd") { s.pdN++; cut.pd++; }
        if (e[0] === "comp") { s.on = Math.max(0, s.on - 1); if (e[2]) s.completed++; else s.dropped++; }
      });
      // the counts as the clock stands today: every one is rows of the study dated up to now
      if (d <= last) S.daily.push({ day: d, screened: S.nScreened, enrolled: S.nRand, sites: S.sites.filter((x) => x.active).length, ae: S.aes.length, sae: S.aes.filter((x) => x.ser).length,
        pd: S.sites.reduce((n, x) => n + x.pdN, 0), visits: S.total.VISIT || 0, left: S.total.STUDCOMP || 0, stopped: S.total.SDRGCOMP || 0 });
      S.pending = d <= last ? cut.n : 0;
      if (d <= lockDay) {
        S.cuts.push(cut); deliv("cuts").count++;
        if (d > 0 && d % 7 === 0) {
          const plan = Math.round(S.cfg.target * Math.min(1, Math.max(0, (d - S.cfg.planFrom) / Math.max(1, S.cfg.planTo - S.cfg.planFrom))));
          const dropped = S.sites.reduce((a, s) => a + s.dropped, 0);
          S.snapshots.push({ n: S.snapshots.length + 1, day: d, rand: S.nRand, plan, screened: S.nScreened, aes: S.aes.length, sae: S.aes.filter((a) => a.ser).length, dropRate: S.nRand ? dropped / S.nRand : 0 });
          deliv("snaps").count++;
        }
      }
      // each snapshot once: on its own day, or on the file's last day if it is dated after it
      history.forEach((h) => { if (!h.seen && (h.day === d || (d === last && h.day > last))) { h.seen = true; review(h); } });
      if (S.phase === "enrolling" && d > lastEnroll) { S.phase = "treatment"; mile("Last participant enrolled (" + S.nRand + " of " + S.cfg.target + " planned)"); }
      if (d === last) { S.phase = "cleaning"; mile("Last data in this study file"); }
      if (d === lockDay) {
        S.phase = "analysis"; mile("Database lock"); const x = deliv("lock"); x.status = "done"; x.day = d;
        ["cuts", "snaps", "reviews"].forEach((k) => { deliv(k).status = "done"; deliv(k).day = d; });
        timers.push([d + 1, () => { S.unblinded = true; say("Treatment codes released to the statisticians.", "mile"); }], [d + 3, () => finish("adam")], [d + 7, () => finish("analysis")],
          [endDay, () => { S.results = analyze(); mile("Analysis results"); S.done = true; S.phase = "analyzed"; S.banner = "LOCKED AND ANALYZED"; }]);
      }
      for (let k = timers.length - 1; k >= 0; k--) if (d >= timers[k][0]) { const f = timers[k][1]; timers.splice(k, 1); f(); }
      return cut;
    }

    // rows for a chart, as the study stood at the latest monthly snapshot the clock has passed
    S.asOf = () => (S.gsm ? S.gsm.snap : null);
    S.rows = (layer, id) => { const snap = S.asOf(); if (!snap) return []; const rows = table(layer, id, snap); if (!S.unblinded) rows.forEach((r) => { if ("ARM" in r) r.ARM = "Blinded"; }); return rows; };
    S.step = step; S.dispatch = () => false; S.end = endDay;
    S.dateOf = (d) => new Date(t0 + d * 864e5);
    S.utc = true;
    return S;
  }

  window.SimStudy = window.SimStudy || {};
  window.SimStudy.csv = csv; window.SimStudy.openFile = openFile; window.SimStudy.fromBuilt = fromBuilt;
})();
