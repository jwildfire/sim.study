/* Sim Study: scenarios. A scenario is a short guided case: one study, stopped on one day, one chart, and a few
   questions about what the chart shows. Each scenario is a file in scenarios/ that hands one object to
   SimStudy.scenario(). Every word the player reads about the case is in that file; this engine holds only the
   buttons' labels. It knows a short list of actions (select, clear, set, call, open, ring, wait, and moving the clock on to a later review) and nothing about medicine.
   A course (scenarios/course.js) puts the cases in order and links each topic to where it is written up.
   docs/writing-a-scenario.md says how to write one. */
(function () {
  "use strict";
  const FORMAT = "sim.study/scenario/1";
  const list = [];
  let page = null, run = null, courseDef = null;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const read = (from, path) => String(path).split(".").reduce((at, k) => (at === null || at === undefined ? undefined : k === "length" && Array.isArray(at) ? at.length : at instanceof Set ? at.has(k) : at instanceof Map ? at.get(k) : at[k]), from);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  function scenario(def) {
    if (!def || def.format !== FORMAT || !def.id || !Array.isArray(def.steps)) throw new Error("Not a " + FORMAT + " scenario.");
    if (!list.some((x) => x.id === def.id)) list.push(def);
  }

  // The course: the order the cases are taught in, and where each topic is written up. One file hands it over.
  function course(def) {
    if (!def || def.format !== "sim.study/course/1" || !Array.isArray(def.sections)) throw new Error("Not a sim.study/course/1 course.");
    courseDef = def;
  }
  // Which cases this browser has finished, and how many questions were right on the first try. Kept in the
  // browser only; where there is no storage, nothing is kept and nothing breaks.
  const DONE = "simstudy.scenarios.done";
  function progress() { try { return JSON.parse(localStorage.getItem(DONE) || "{}") || {}; } catch (e) { return {}; } }
  function mark(id, first, of) { try { const all = progress(); all[id] = { first, of }; localStorage.setItem(DONE, JSON.stringify(all)); } catch (e) { /* no storage here */ } }
  // A link out to where a step's subject is written up: { text, href }, or a list of them.
  function guide(into, links) {
    [].concat(links || []).forEach((l) => {
      if (!l || !/^https:\/\//.test(l.href || "")) return;
      const p = el("p", "scn-guide"), a = el("a", "", l.text || l.href); a.href = l.href; a.target = "_blank"; a.rel = "noopener";
      p.appendChild(document.createTextNode("Read more: ")); p.appendChild(a); p.appendChild(el("span", "sr", " (opens in a new tab)")); into.appendChild(p);
    });
  }

  // ---------- the chart, through the few calls a scenario may make ----------
  const point = (id) => ((run.chart && run.chart.points) || []).find((p) => p.id === id);
  // A ring is drawn over the plot in the plot's own units: a region ({x:[from,to], y:[from,to]}, null for the edge) or one participant's point.
  function drawRings() {
    if (!run) return;
    document.querySelectorAll(".scn-ring").forEach((n) => n.remove());
    if (!run.rings.length) return;
    // A ring round a row of a table: the row (or the element) whose own text starts with the words given.
    const body = document.getElementById("vizBody");
    run.rings.filter((r) => r.text).forEach((r) => {
      if (!body || body.offsetParent === null) return;
      let hit = null;
      body.querySelectorAll("td, th, button, span, div, label").forEach((n) => { if (!hit && n.children.length < 3 && n.textContent.replace(/^[+−\-\s]+/, "").trim().indexOf(r.text) === 0) hit = n; });
      const row = hit && (hit.closest("tr") || hit); if (!row) return;
      if (getComputedStyle(body).position === "static") body.style.position = "relative";
      const a = row.getBoundingClientRect(), b = body.getBoundingClientRect(), ring = el("div", "scn-ring");
      ring.style.cssText = "left:" + (a.left - b.left + body.scrollLeft - 3) + "px;top:" + (a.top - b.top + body.scrollTop - 2) + "px;width:" + (a.width + 6) + "px;height:" + (a.height + 4) + "px";
      body.appendChild(ring);
    });
    const sc = run.chart && run.chart.scatterChart, canvas = sc && sc.canvas;
    if (!canvas || !canvas.isConnected || canvas.offsetParent === null) return;
    const host = canvas.parentNode, area = sc.chartArea, X = sc.scales.x, Y = sc.scales.y;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const ox = canvas.offsetLeft, oy = canvas.offsetTop;
    run.rings.forEach((r) => {
      let box = null;
      if (r.participant) { const p = point(r.participant); if (p) { const cx = X.getPixelForValue(p.x), cy = Y.getPixelForValue(p.y); box = [cx - 13, cy - 13, 26, 26]; } }
      else if (r.x || r.y) {
        const px = (S, v, edge) => (v === null || v === undefined ? edge : Math.max(Math.min(S.getPixelForValue(v), Math.max(area.right, area.bottom)), 0));
        const x0 = px(X, r.x && r.x[0], area.left), x1 = px(X, r.x && r.x[1], area.right), y0 = px(Y, r.y && r.y[0], area.bottom), y1 = px(Y, r.y && r.y[1], area.top);
        box = [Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)];
      }
      if (!box) return;
      const ring = el("div", "scn-ring" + (r.participant ? " dot" : ""));
      ring.style.cssText = "left:" + (ox + box[0]) + "px;top:" + (oy + box[1]) + "px;width:" + box[2] + "px;height:" + box[3] + "px";
      host.appendChild(ring);
    });
  }
  function act(actions) {
    (actions || []).forEach((a) => {
      // A step may put another chart in the first one's place: `open` takes what the scenario's own `chart` takes.
      if (a.open) { run.rings = []; run.chart = page.chart(a.open.kind, a.open.settings, a.open.metric) || run.chart; return; }
      const c = run.chart; if (!c) return;
      try {
        if (a.select) c.selectParticipant(a.select);
        else if (a.clear) { if (c.closeDrillDown) c.closeDrillDown(); if (c.clearSelection) c.clearSelection(); }
        else if (a.set) c.setSettings(a.set);
        else if (a.call) c[a.call[0]].apply(c, a.call.slice(1));
        else if (a.ring) run.rings = [].concat(a.ring);
        else if (a.unring) run.rings = [];
      } catch (e) { /* the chart could not do it: the step still reads on its own */ }
    });
    setTimeout(drawRings, 120);
  }
  function failed(check) {
    const from = check.point ? point(check.point) : run.chart, got = from ? read(from, check.read) : undefined;
    return got === check.is ? null : (check.point ? check.point + " " : "") + check.read + " is " + JSON.stringify(got) + ", and the scenario was written for " + JSON.stringify(check.is);
  }

  // ---------- the step panel ----------
  const box = () => document.getElementById("scen");
  function frame(def, heading) {
    const b = box(); b.textContent = "";
    b.appendChild(el("p", "scn-notice", def.notice || ""));
    if (def.status) b.appendChild(el("p", "scn-status", def.status));
    b.appendChild(el("h2", "", def.title));
    if (heading) b.appendChild(el("h3", "", heading));
    const body = el("div", "scn-body"); b.appendChild(body);
    const foot = el("p", "scn-foot"), leave = el("button", "lnk", "Leave the scenario"); leave.id = "scnLeave"; leave.addEventListener("click", () => { end(); if (courseDef && page.course) page.course(); }); foot.appendChild(leave); b.appendChild(foot);
    b.scrollTop = 0;
    return body;
  }
  const paras = (into, text) => [].concat(text || []).forEach((t) => into.appendChild(el("p", "", t)));
  function stop(def, why) { const body = frame(def, "This scenario cannot start"); body.appendChild(el("div", "note", why)); }

  function intro(def) {
    const body = frame(def, "About " + def.minutes + " minutes · " + def.steps.length + " steps");
    paras(body, def.story);
    const go = el("button", "primary", "Start"); go.id = "scnGo"; go.disabled = true; go.textContent = "Getting the study ready…";
    body.appendChild(go);
    return go;
  }

  function ask(def, step, body, next) {
    const q = step.ask; if (!q) { body.appendChild(next); return; }
    body.appendChild(el("p", "scn-q", q.question));
    const answers = el("div", "scn-choices"), says = el("div", "scn-says"); says.setAttribute("aria-live", "polite");
    let tried = 0;
    q.choices.forEach((ch, i) => {
      const b = el("button", "scn-choice", ch.text); b.dataset.choice = i; if (ch.right) b.dataset.right = "1";
      b.addEventListener("click", () => {
        tried++; says.textContent = ""; says.className = "scn-says " + (ch.right ? "right" : "wrong");
        says.appendChild(el("b", "", ch.right ? "Yes. " : "Not quite. ")); says.appendChild(document.createTextNode(ch.feedback || ""));
        b.classList.add(ch.right ? "right" : "wrong"); b.disabled = true;
        if (ch.right) { answers.querySelectorAll("button").forEach((x) => { x.disabled = true; }); if (tried === 1) run.first++; body.appendChild(next); next.focus(); }
      });
      answers.appendChild(b);
    });
    body.appendChild(answers); body.appendChild(says);
  }

  function show(def, i) {
    run.at = i; run.onSelect = null;
    if (i >= def.steps.length) return summary(def);
    const step = def.steps[i];
    // A step may move the clock on to a later review before it opens: the chart is closed, the study runs, and the step's own `do` opens what it needs.
    if (step.advance && run.S && run.S.gsm && run.S.gsm.date !== step.advance.date) return advance(def, i, step.advance);
    const body = frame(def, "Step " + (i + 1) + " of " + def.steps.length + " · " + step.title);
    body.dataset.step = step.id;
    act(step.do);
    // A step may lean on numbers the chart only has once the step has changed it: they are tested here.
    if (!run.chart) { stop(def, "The chart this step uses could not be drawn here."); return; }
    const bad = (step.checks || []).map(failed).filter(Boolean);
    if (bad.length) { page.closeChart(); stop(def, "The study's numbers are not the ones this scenario was written for (" + bad[0] + "), so it stops here."); return; }
    paras(body, step.say);
    guide(body, step.guide);
    const next = el("button", "primary", i + 1 < def.steps.length ? "Next ▸" : "Finish ▸"); next.id = "scnNext"; next.addEventListener("click", () => show(def, i + 1));
    if (step.wait) {
      const help = el("p", "scn-wait"), me = el("button", "", "Show me"), said = el("span", "soft"); me.id = "scnShow";
      help.appendChild(me); help.appendChild(document.createTextNode(" ")); help.appendChild(said); body.appendChild(help);
      const rest = el("div", ""); body.appendChild(rest);
      const mine = run, done = () => { run.onSelect = null; clearInterval(look); help.remove(); ask(def, step, rest, next); };
      // Either the player opens one participant, or the chart comes to say what the step waits for (`read` and `is`).
      let look = null;
      if (step.wait.selected) run.onSelect = (ids) => { if (ids.indexOf(step.wait.selected) >= 0) done(); else if (ids.length) said.textContent = step.wait.other || ""; };
      else look = setInterval(() => { if (run !== mine || run.at !== i) clearInterval(look); else if (read(run.chart, step.wait.read) === step.wait.is) done(); }, 250);
      me.addEventListener("click", () => { act(step.show_me || [{ select: step.wait.selected }]); });
    } else ask(def, step, body, next);
  }

  async function advance(def, i, to) {
    const mine = run, S = run.S, body = frame(def, "The clock runs on");
    body.dataset.step = "advance";
    body.appendChild(el("p", "", "The study runs to the review of " + to.date + "."));
    run.rings = []; run.chart = null; page.closeChart();
    const reached = () => S.gsm && S.gsm.date === to.date;
    let n = 0, after = 0;
    while (run === mine && !S.done && n++ < 4000 && !(reached() && after >= (to.after_days || 0))) { if (reached()) after++; page.tick(); if (n % 3 === 0) await wait(to.quick ? 0 : 30); }
    if (run !== mine) return;
    page.render();
    if (!reached()) { stop(def, "The study never reaches " + to.date + ", the day this step is set on."); return; }
    show(def, i);
  }

  function summary(def) {
    act([{ clear: true }, { unring: true }]);
    const sum = def.summary || {}, body = frame(def, "Summary");
    body.dataset.step = "summary";
    paras(body, sum.say);
    if (sum.points) { const ul = el("ul", "scn-points"); sum.points.forEach((t) => ul.appendChild(el("li", "", t))); body.appendChild(ul); }
    const score = el("p", "scn-score", "You got " + run.first + " of " + def.steps.filter((s) => s.ask).length + " on the first try."); score.id = "scnScore"; body.appendChild(score);
    (sum.links || []).forEach((l) => { const p = el("p", ""), a = el("a", "", l.text); a.href = l.href; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); body.appendChild(p); });
    mark(def.id, run.first, def.steps.filter((s) => s.ask).length);
    const on = el("button", "primary", "Carry on playing"); on.id = "scnOn"; on.addEventListener("click", end); body.appendChild(on);
    if (courseDef && page.course) { const back = el("button", "", "Back to training"); back.id = "scnCourse"; back.addEventListener("click", () => { end(); page.course(); }); body.appendChild(document.createTextNode(" ")); body.appendChild(back); }
    if (def.notice) body.appendChild(el("p", "scn-notice", def.notice));
  }

  // ---------- starting and leaving ----------
  async function start(id) {
    const def = list.find((x) => x.id === id);
    if (!def || !page) return false;
    if (run) end();
    const mine = (run = { def, chart: null, rings: [], first: 0, at: -1, onSelect: null, timer: null });
    page.lock(true); document.body.classList.add("scen"); box().hidden = false;
    const go = intro(def);
    const S = await page.open(def.study.id);
    if (run !== mine) return false;
    if (!S) { stop(def, "The study this scenario uses could not be opened here."); return false; }
    mine.S = S;
    if (def.study.key && S.key !== def.study.key) { stop(def, "This scenario was written for one exact copy of the study, and this page holds a different one. Its numbers would not match the chart, so it does not start."); return false; }
    // The clock runs fast to the stop day, so the player sees the study fill.
    const reached = () => S.gsm && S.gsm.date === def.stop.date;
    let n = 0, after = 0;
    while (run === mine && !S.done && n++ < 4000 && !(reached() && after >= (def.stop.after_days || 0))) { if (reached()) after++; page.tick(); if (n % 3 === 0) await wait(def.stop.quick ? 0 : 30); }
    if (run !== mine) return false;
    page.render();
    if (!reached()) { stop(def, "The study never reaches " + def.stop.date + ", the day this scenario is set on."); return false; }
    go.disabled = false; go.textContent = "Start ▸";
    go.addEventListener("click", () => {
      run.chart = page.chart(def.chart.kind, def.chart.settings, def.chart.metric);
      if (!run.chart) { stop(def, "The chart this scenario uses could not be drawn here."); return; }
      if (def.chart.fold_controls) { const t = document.querySelector("#vizBody .sv-sidebar-toggle"); if (t && t.getAttribute("aria-expanded") !== "false") t.click(); }
      const bad = (def.checks || []).map(failed).filter(Boolean);
      if (bad.length) { page.closeChart(); stop(def, "The study's numbers are not the ones this scenario was written for (" + bad[0] + "), so it does not start."); return; }
      run.timer = setInterval(drawRings, 500);
      show(def, 0);
    });
    go.focus();
    return true;
  }
  function end() {
    if (!run) return;
    clearInterval(run.timer); run = null;
    document.querySelectorAll(".scn-ring").forEach((n) => n.remove());
    document.body.classList.remove("scen"); box().hidden = true; box().textContent = "";
    page.closeChart(); page.lock(false); page.render();
  }

  document.addEventListener("participantsSelected", (e) => { if (run && run.onSelect) run.onSelect((e.detail && e.detail.data) || []); });
  window.addEventListener("resize", () => setTimeout(drawRings, 150));

  window.SimStudy = window.SimStudy || {};
  window.SimStudy.scenario = scenario;
  window.SimStudy.course = course;
  window.SimStudy.scenarios = { list, start, end, progress, get course() { return courseDef; }, attach: (p) => { page = p; }, get on() { return run ? run.def.id : null; }, get state() { return run ? { id: run.def.id, at: run.at, first: run.first, rings: run.rings.length, chart: !!run.chart } : null; } };
})();
