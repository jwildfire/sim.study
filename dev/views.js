/* Sim Study: study.machine's views, each at its own address, #<id>-view (for example #tree-view).

   The views are study.machine's own code, copied unchanged into vendor/study.machine/. This file and
   views-stage.js only choose a view, link its stylesheets, hand it a study and move its clock. They draw nothing of a
   view themselves.

   Where a view draws, and which study:
   - A study that study.builder built (the CDISC pilot study, and every study on study.builder's list): in the left
     stage, in the city's place, on the page's own clock (views-stage.js). Classic city is shown when the address names
     no view; the View menu on the line over the stage switches between the six views, and the choice is kept when
     another study opens. Sim Study's own city drawing is shown only where the views cannot draw the study.
   - The made-up trial has no dated tables for the views to read. For it a view opens in a panel over the whole page,
     on sim.data's example study (DS-001, seed 1, simulated, copied unchanged into vendor/sim.data/), on the panel's
     own clock, and the panel says that this is an example study.
   The address names what is shown: #<id>-view for a view; no view address for the default (Classic city for a built
   study, the page's own city for the made-up trial), so it can be shared.

   What it loads, all from this page's own site: this file and the study.machine modules it imports, on every page
   load; a view's stylesheets the first time it is shown; vendor/sim.data/prebuilt.json only the first time the panel
   opens. Nothing is stored in the browser. A view address is bare (#tree-view), so it never matches the page's own
   settings (study=, seed=, scenario=, about=, #training), and they never match it. */

import { VIEW_IDS, listViews, mountView } from './vendor/study.machine/views/index.js';
import { fromDatasimPrebuilt } from './vendor/study.machine/adapter/datasim.js';
import { createStage } from './views-stage.js?v=0.11.0';

const VIEW_HASH = /^#([a-z][a-z-]*)-view$/;
const STUDY_URL = new URL('vendor/sim.data/prebuilt.json?v=0.2.0', import.meta.url);
const DAYS_A_SECOND = 7;

/** The view id an address names (#tree-view gives "tree"), or null. An id that is not a view is still returned. */
export function parseViewHash(hash) {
  if (/^#portfolio-view\/[^/]+$/.test(hash)) return 'portfolio';
  const m = VIEW_HASH.exec(hash || '');
  return m ? m[1] : null;
}

/** The address of one view, on this copy of the page (the released copy, /dev/, or a local one). */
function shareUrl(id) { return location.href.split('#')[0] + '#' + id + '-view'; }

const views = listViews();
const menu = [...views, { id: 'portfolio', name: 'Portfolio map', stylesheets: [...views.find(v => v.id === 'classic').stylesheets, 'vendor/study.machine/portfolio/portfolio.css?v=0.3.4'] }];
const byId = new Map(menu.map((v) => [v.id, v]));
const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---- the study: fetched once, from this site, and turned into study.machine's shape -----------------------
let studyPromise = null;
function loadStudy() {
  if (!studyPromise) {
    studyPromise = fetch(STUDY_URL, { credentials: 'omit' })
      .then((r) => { if (!r.ok) throw new Error('the file vendor/sim.data/prebuilt.json answered ' + r.status); return r.json(); })
      .then((file) => {
        const p = file.params || {};
        const study = fromDatasimPrebuilt(file, { title: 'sim.data example study ' + (p.study_id || '') + ' (v' + file.version + ', seed ' + file.seed + ')' });
        return { study, studyId: p.study_id || 'the example study' };
      });
    studyPromise.catch(() => { studyPromise = null; }); // a later open tries again
  }
  return studyPromise;
}

/** What the views are drawing, in words, from the study itself. */
function studyLabel({ study, studyId }) {
  const info = study.meta.sourceInfo || {};
  const cut = Object.entries(info.tables || {}).filter(([, t]) => t.trimmed).map(([name, t]) => name + ' keeps ' + t.rows + ' of ' + t.rowsTotal + ' rows');
  if (info.eventLog && info.eventLog.trimmed) cut.push('the event log keeps ' + info.eventLog.records + ' of ' + info.eventLog.rowsTotal + ' events');
  return 'Simulated example study from sim.data ' + info.version + ' (' + studyId + ', seed ' + info.seed + '): ' +
    study.sites.length + ' sites, ' + study.participants.length + ' participants, days 0 to ' + study.meta.endDay +
    ' (' + study.meta.startDate + ' to ' + info.asOf + '). Nothing in it comes from the trial on the page. ' +
    (cut.length ? 'Trimmed in the file: ' + cut.join('; ') + '. ' : '') +
    'Nothing in it comes from a real study, site or person.';
}

// ---- stylesheets: one <link> each, once ---------------------------------------------------------------------
const linked = new Map();
function ensureStyles(urls) {
  return Promise.all(urls.map((href) => {
    if (!linked.has(href)) {
      linked.set(href, new Promise((resolve) => {
        const l = document.createElement('link');
        l.rel = 'stylesheet'; l.href = href;
        l.addEventListener('load', resolve); l.addEventListener('error', resolve);
        document.head.appendChild(l);
      }));
    }
    return linked.get(href);
  }));
}

// ---- the panel ----------------------------------------------------------------------------------------------
let panel = null, host = null, handle = null, mountedId = null, token = 0, opener = null, stilled = [];
let clock = { day: 0, end: 0, playing: false, raf: 0, lastT: 0, acc: 0 };
const el = (tag, props, ...kids) => { const n = document.createElement(tag); Object.assign(n, props || {}); kids.forEach((k) => n.append(k)); return n; };
let parts = {};

function viewLinks(current) {
  const nav = el('nav', { className: 'smv-links', ariaLabel: 'Views' });
  views.forEach((v) => {
    const a = el('a', { href: '#' + v.id + '-view', textContent: v.name });
    if (v.id === current) a.setAttribute('aria-current', 'page');
    nav.append(a);
  });
  return nav;
}

function buildPanel() {
  if (panel) return;
  opener = document.activeElement;
  // Not "ss": the page's ".ss button" look would land on the buttons the views draw. Only the panel's own head and
  // foot take it.
  panel = el('div', { className: 'smv', tabIndex: -1 });
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'smvTitle');
  const title = el('h2', { id: 'smvTitle' });
  const label = el('p', { className: 'smv-label' });
  const notice = el('p', { className: 'smv-notice', textContent: 'This is an example study, because the made-up trial cannot feed the views yet.' });
  const close = el('button', { className: 'smv-close', type: 'button', textContent: 'Close ✕', title: 'Back to the page (Escape)' });
  const share = el('input', { className: 'smv-share', type: 'text', readOnly: true, ariaLabel: 'Link to this view' });
  const copy = el('button', { className: 'smv-copy', type: 'button', textContent: 'Copy link' });
  const shareRow = el('div', { className: 'smv-sharerow' }, share, copy);
  const links = el('div', { className: 'smv-nav' });
  const head = el('div', { className: 'smv-head bevel ss' }, el('div', { className: 'smv-top' }, title, close), notice, label, links, shareRow);
  host = el('div', { className: 'smv-stage' });
  const play = el('button', { className: 'smv-play', type: 'button', textContent: '▶ Play' });
  const range = el('input', { className: 'smv-day', type: 'range', min: 0, max: 0, value: 0, ariaLabel: 'Study day' });
  const readout = el('span', { className: 'smv-readout lcd', textContent: 'Day 0' });
  const picked = el('span', { className: 'smv-picked', textContent: 'Click something in the view to pick it.' });
  const foot = el('div', { className: 'smv-foot bevel ss' }, play, range, readout, picked);
  panel.append(head, host, foot);
  parts = { title, notice, label, links, share, shareRow, copy, play, range, readout, picked, foot };

  close.addEventListener('click', leave);
  copy.addEventListener('click', () => {
    const done = () => { copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy link'; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(share.value).then(done, () => { share.select(); });
    else share.select();
  });
  share.addEventListener('focus', () => share.select());
  play.addEventListener('click', togglePlay);
  range.addEventListener('input', () => { stopPlay(); setDay(+range.value); });
  // Keys pressed in the panel stay in it: the page's Space-to-play never fires behind it. Escape leaves, unless the
  // view used it (to put down a card it had pinned).
  panel.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); leave(); } });
  document.body.append(panel);
  // The page behind is inert while the panel is open: Tab stays in the panel, and no key or click reaches the page.
  stilled = [...document.body.children].filter((n) => n !== panel && !n.inert);
  stilled.forEach((n) => { n.inert = true; });
  panel.focus({ preventScroll: true });
}

function setDay(day) {
  clock.day = Math.max(0, Math.min(clock.end, Math.round(day)));
  parts.range.value = String(clock.day);
  parts.readout.textContent = 'Day ' + clock.day;
  if (handle) handle.setDay(clock.day);
}
function stopPlay() { clock.playing = false; cancelAnimationFrame(clock.raf); if (parts.play) parts.play.textContent = '▶ Play'; }
function togglePlay() {
  if (!handle) return;
  if (clock.playing) { stopPlay(); return; }
  if (clock.day >= clock.end) setDay(0);
  if (still) { setDay(clock.day + 7); return; } // reduced motion: one week a press, nothing runs by itself
  clock.playing = true; clock.lastT = 0; clock.acc = 0; parts.play.textContent = '❚❚ Pause';
  const step = (t) => {
    if (!clock.playing) return;
    if (clock.lastT) { clock.acc += ((t - clock.lastT) / 1000) * DAYS_A_SECOND; const n = Math.floor(clock.acc); if (n > 0) { clock.acc -= n; setDay(clock.day + n); } }
    clock.lastT = t;
    if (clock.day >= clock.end) { stopPlay(); return; }
    clock.raf = requestAnimationFrame(step);
  };
  clock.raf = requestAnimationFrame(step);
}

function unmount() {
  stopPlay();
  mountedId = null;
  if (handle) { const h = handle; handle = null; try { h.destroy(); } catch (e) { /* already gone */ } }
  if (host) host.replaceChildren();
}

function say(text) { host.replaceChildren(el('p', { className: 'smv-msg', textContent: text })); }

/** Open (or switch to) the view with this id. An id that is not a view opens the panel with the list of views. */
async function openView(id) {
  const mine = ++token;
  buildPanel();
  unmount();
  panel.dataset.view = id;
  const v = byId.get(id);
  parts.links.replaceChildren(viewLinks(id));
  if (!v) {
    parts.title.textContent = 'No such view';
    parts.label.textContent = '';
    parts.shareRow.hidden = true; parts.foot.hidden = true; parts.notice.hidden = true;
    host.replaceChildren(el('p', { className: 'smv-msg', textContent: 'No view called ' + id + '. The views are: ' + views.map((x) => x.name + ' (#' + x.id + '-view)').join(', ') + '.' }));
    return;
  }
  parts.title.textContent = v.name + ' · study.machine';
  parts.shareRow.hidden = false; parts.foot.hidden = false; parts.notice.hidden = false;
  parts.share.value = shareUrl(id);
  parts.picked.textContent = 'Click something in the view to pick it.';
  if (!parts.label.textContent) parts.label.textContent = 'Simulated example study from sim.data: loading…';
  say('Opening the example study…');
  try {
    const [loaded] = await Promise.all([loadStudy(), ensureStyles(v.stylesheets)]);
    if (mine !== token || !panel) return;
    parts.label.textContent = studyLabel(loaded);
    host.replaceChildren();
    const { study } = loaded;
    clock.end = study.meta.endDay; parts.range.max = String(clock.end);
    clock.day = clock.end;
    handle = mountView(host, study, { view: id, day: clock.end, reducedMotion: still });
    setDay(clock.end);
    handle.on('select', (s) => { if (s && parts.picked) parts.picked.textContent = 'Selected: ' + s.kind + ' ' + s.id; });
    mountedId = id;
  } catch (e) {
    if (mine !== token || !panel) return;
    unmount();
    say('The view could not be drawn: ' + (e && e.message ? e.message : String(e)) + '.');
  }
}

/** Take the panel away. The page under it is as it was. */
function closeView() {
  token++;
  unmount();
  if (panel) { panel.remove(); panel = null; host = null; parts = {}; }
  stilled.forEach((n) => { n.inert = false; });
  stilled = [];
  const back = opener && opener.isConnected ? opener : document.getElementById('viewPick');
  opener = null;
  if (back && back.focus) back.focus({ preventScroll: true });
}

/** Close from the panel: a new history entry with no view, so Back opens the view again. */
function leave() {
  history.pushState(null, '', location.pathname + location.search);
  closeView();
  syncPicker(null);
}

// ---- which view, where: the address decides ------------------------------------------------------------------
const sim = window.__sim;
const DEFAULT_VIEW = 'classic';
const stage = createStage({ sim, wrap: document.getElementById('stageArea'), caption: document.getElementById('stageCap'), ensureStyles, views: menu, still, navigate, toCity: () => choose('city') });

// The View menu on the line over the stage is the page's (ui.js); it lists the views and calls `choose`. Its button
// always names what the stage shows. `cityPinned`: "Show the city" was pressed after a view failed, for this study.
let cityPinned = false, shownId = null;
function syncPicker(id) { shownId = id && byId.has(id) ? id : null; if (sim && sim.viewLabel) sim.viewLabel(shownId); }
const drawsHere = () => !!(sim && sim.S && sim.S.kind === 'built' && stage.canDraw());
if (sim && sim.views) Object.assign(sim.views, { list: menu, current: () => shownId, choose, drawsHere });

/** Show a view and put it in the address, so the address is a link to what is shown; "city" gives the stage back to the page's own city. */
function choose(id) {
  if (id === 'city' || !byId.has(id)) { cityPinned = true; if (parseViewHash(location.hash)) history.pushState(null, '', location.pathname + location.search); route(); }
  else { cityPinned = false; if (location.hash !== '#' + id + '-view') location.hash = id + '-view'; else route(); } // hashchange routes
}

/** Do what the address says, for the study on the page. Called on load, on hashchange and when a study opens. */
function route() {
  const id = parseViewHash(location.hash);
  if (id && !byId.has(id)) { stage.hide(); syncPicker(null); openView(id); return; }
  const S = sim && sim.S;
  if (!S) { syncPicker(id); return; } // the study is still opening; the page calls route again when it is open
  if (id === 'portfolio') {
    if (panel) closeView();
    syncPicker(id);
    let city = null;
    try { city = decodeURIComponent(location.hash.split('/')[1] || '') || null; } catch { /* show the map */ }
    stage.show(id, city);
    return;
  }
  if (S.kind === 'built') {
    if (panel) closeView();
    // No view in the address: Classic city, unless the views cannot read this study or the city was asked for.
    const want = id || (cityPinned || !stage.canDraw() ? null : DEFAULT_VIEW);
    syncPicker(want);
    if (!want) { stage.hide(); return; }
    if (stage.mounted !== want || stage.error) stage.show(want);
  } else {
    // The made-up trial: the page's own city on the stage; a view in the address opens in the panel over the page.
    stage.hide(); syncPicker(id);
    if (id) openView(id); else if (panel) closeView();
  }
}

function navigate(id, replace = false) {
  if (id && replace) history.replaceState({ portfolioCity:true }, '', '#portfolio-view/' + encodeURIComponent(id));
  else if (id) history.pushState({ portfolioCity: true }, '', '#portfolio-view/' + encodeURIComponent(id));
  else if (history.state?.portfolioCity) { history.back(); return; }
  else history.replaceState(null, '', '#portfolio-view');
  route();
}

// A direct city link also gets a map immediately behind it in browser history.
if (location.hash.startsWith('#portfolio-view/') && !history.state?.portfolioCity) {
  const target = location.hash;
  history.replaceState(null, '', '#portfolio-view');
  history.pushState({ portfolioCity: true }, '', target);
}
window.addEventListener('hashchange', route);
// A study opened on the page: a view that is up is taken down and drawn again for the new study (or, for the made-up
// trial, opened in the panel).
if (sim && sim.stage) sim.stage.study = (changed) => {
  if (changed && location.hash.startsWith('#portfolio-view/')) history.replaceState(null, '', '#portfolio-view');
  if (window.SimStudy.scenarios?.on && parseViewHash(location.hash) === 'portfolio') history.replaceState(null, '', location.pathname + location.search);
  cityPinned = false; if (stage.on) stage.hide(); route(); };
// A key pressed with nothing focused (the page body) while the panel is open does not reach the page behind it.
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && location.hash.startsWith('#portfolio-view/') && document.getElementById('viz').hidden && document.getElementById('pickMenu').hidden) {
    e.preventDefault(); navigate(null); return;
  }
  if (!panel || (e.target !== document.body && e.target !== document.documentElement)) return;
  e.stopPropagation();
  if (e.key === 'Escape') { e.preventDefault(); leave(); }
}, true);

window.SimStudy = window.SimStudy || {};
// For the checks in test/browser.mjs: `mounted` is the view in the panel, `stage` the view in the city's place.
window.SimStudy.views = { ids: VIEW_IDS, open: openView, close: closeView, choose, get mounted() { return mountedId; }, stage };

route();
