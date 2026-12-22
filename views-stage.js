/* Sim Study: study.machine's views on the page's own stage, in the city's place.

   For a study that study.builder built (the CDISC pilot study copied into this page, and every study on
   study.builder's list), the chosen view draws that study in the left stage, on the page's own clock: the day the
   page shows is the day the view shows. study.machine's adapter (vendor/study.machine/adapter/studybuilder.js) turns
   the opened study into the views' shape; nothing is made up here. The page keeps counting days after the data end,
   up to the lock and the analysis; the view holds still on the last day of the data.

   The page (ui.js, a classic script) and this module meet only through window.__sim: `stage` (on, frame, study),
   `S`, `sel`, `pickSite(id)`, `openDept(building)` and `caption()`. views.js decides when a view is shown here. The line
   over the stage (its caption, the View menu, Full screen) is the page's; this module writes the caption while a view
   is up. */

import { createPortfolio } from './portfolio-host.js?v=0.10.3';
import { mountView } from './vendor/study.machine/views/index.js';
import { createStage as createViewStage, computeFit, STAGE_WIDTH, STAGE_HEIGHT } from './vendor/study.machine/core/stage.js';
import { fromStudyBuilder } from './vendor/study.machine/adapter/studybuilder.js';

// A view's department ids, as the page's buildings (ui.js, TABS). A department with no building here does nothing.
const BUILDING = {
  headquarters: 'hq', hq: 'hq', sponsor: 'hq', 'data-hub': 'hub', 'data-cleaning': 'dm', dm: 'dm', 'data-management': 'dm',
  monitoring: 'rbqm', safety: 'safety', statistics: 'stats', regulatory: 'reg'
};

const el = (tag, props, ...kids) => { const n = document.createElement(tag); Object.assign(n, props || {}); kids.forEach((k) => n.append(k)); return n; };
const cap = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);

/** The study key a converted study is kept under: the study's id on study.builder's list, or the copied pilot's. */
export function studyKey(S) { return 'study:' + ((S.cfg && S.cfg.listed) || 'pilot:' + (S.cfg && S.cfg.id)); }

/**
 * The stage. `sim` is window.__sim, `wrap` the element the city is in (#cityWrap), `ensureStyles(urls)` links a
 * view's stylesheets once, `views` is study.machine's list, `toCity()` is what "Show the city" in a message does,
 * `caption` the page's caption element over the stage (one is made in the view's box when none is given).
 */
export function createStage({ sim, wrap, ensureStyles, views, still, toCity, navigate, caption: pageCaption }) {
  const byId = new Map(views.map((v) => [v.id, v]));
  const cache = new Map(); // study key -> { study, ms } or { error }
  let box = null, caption = null, host = null, handle = null, viewId = null, token = 0, error = null;
  // A vector view (classic, flow) draws on a canvas of 960 by 600 times the screen's pixel ratio. A stage larger than
  // that would blur it, so the page makes that canvas itself, sharp enough for the stage's size, and makes it again
  // (redrawing the view) when the stage grows past it. Pixel views are drawn at 480 by 300 and scaled crisply as they are.
  let own = null, ownRatio = 0, observer = null, regrow = 0;
  let shown = { day: null, sel: undefined, text: '' };
  const timing = { convert: null, mount: null, setDay: [] };

  function convert(S) {
    const k = studyKey(S);
    if (!cache.has(k)) {
      const t0 = performance.now();
      try { cache.set(k, { study: fromStudyBuilder(S.study, { title: S.cfg.title || S.cfg.id }), ms: performance.now() - t0 }); }
      catch (e) { cache.set(k, { error: e }); }
    }
    return cache.get(k);
  }

  const portfolio = createPortfolio({ sim, convert, onSelect, navigate });

  function build() {
    if (box) return;
    box = el('section', { className: 'ss-view' });
    box.setAttribute('role', 'region');
    caption = pageCaption || el('p', { className: 'ss-view-cap' });
    caption.setAttribute('aria-live', 'off');
    host = el('div', { className: 'ss-view-host' });
    if (pageCaption) box.append(host); else box.append(caption, host);
    wrap.append(box);
  }

  const neededRatio = () => {
    const r = host.getBoundingClientRect(), fit = computeFit(r.width, r.height, STAGE_WIDTH, STAGE_HEIGHT);
    return (window.devicePixelRatio || 1) * Math.max(1, Math.ceil(fit.scale * 4) / 4);
  };

  function unmountView() {
    portfolio.hide();
    if (handle) { const h = handle; handle = null; try { h.destroy(); } catch (e) { /* already gone */ } }
    if (own) { try { own.destroy(); } catch (e) { /* already gone */ } own = null; }
    if (host) host.replaceChildren();
    viewId = null;
  }

  /** A short message in the stage in place of a view, with a way back to the city. */
  function say(text) {
    unmountView();
    error = text;
    const back = el('button', { type: 'button', textContent: 'Show the city' });
    back.addEventListener('click', () => toCity());
    host.replaceChildren(el('p', { className: 'ss-view-msg' }, text + ' ', back));
    caption.textContent = 'Views · ' + ((sim.S && sim.S.cfg && sim.S.cfg.id) || '');
  }

  // What a person picked in the view, on the page: a site as a click on it in the city does; a department opens its tab.
  function onSelect(s) {
    if (!s) return;
    if (s.kind === 'site') { shown.sel = s.id; if (!sim.pickSite(s.id)) shown.sel = undefined; }
    else if (s.kind === 'department' && BUILDING[s.id]) sim.openDept(BUILDING[s.id]);
  }

  /** Show view `id` for the study on the page (a built one), in place of the city. */
  async function show(id, city = null) {
    const mine = ++token, S = sim.S, v = byId.get(id);
    if (!S || !v) return;
    if (id === 'portfolio' && viewId === id) {
      portfolio.show(host, city);
      return;
    }
    build();
    unmountView();
    error = null;
    wrap.classList.add('staged');
    sim.stage.frame = frame; sim.stage.on = true;
    box.dataset.view = id;
    box.setAttribute('aria-label', v.name + ' view of ' + S.cfg.id + ', in place of the city');
    caption.textContent = v.name + ' · ' + S.cfg.id + ' · opening…';
    shown = { day: null, sel: undefined, text: '' };
    await ensureStyles(v.stylesheets);
    if (mine !== token) return;
    if (id === 'portfolio') {
      viewId = id;
      caption.textContent = 'Portfolio · one turn per calendar day';
      box.setAttribute('aria-label', 'Portfolio map and study cities');
      portfolio.show(host, city);
      return;
    }
    const got = convert(S);
    if (got.error) { say('The views cannot draw ' + S.cfg.id + ': ' + (got.error.message || String(got.error)) + '.'); return; }
    timing.convert = got.ms;
    try {
      const t0 = performance.now();
      const options = { view: id, day: Math.max(0, S.day), reducedMotion: still };
      if (!v.pixel) { ownRatio = neededRatio(); own = createViewStage(host, { pixel: false, devicePixelRatio: ownRatio }); options.stage = own; }
      handle = mountView(host, got.study, options);
      timing.mount = performance.now() - t0;
    } catch (e) { say('The ' + v.name + ' view could not be drawn for ' + S.cfg.id + ': ' + (e && e.message ? e.message : String(e)) + '.'); return; }
    handle.on('select', onSelect);
    viewId = id;
    if (!observer && typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        clearTimeout(regrow);
        regrow = setTimeout(() => { if (own && viewId && neededRatio() > ownRatio) show(viewId); }, 250);
      });
      observer.observe(host);
    }
    frame();
  }

  /** Take the view away and give the stage back to the city. */
  function hide() {
    token++;
    unmountView();
    if (observer) { observer.disconnect(); observer = null; clearTimeout(regrow); }
    if (box) { box.remove(); box = null; caption = null; host = null; }
    if (pageCaption && sim.caption && sim.S) pageCaption.textContent = sim.caption();
    error = null;
    wrap.classList.remove('staged');
    sim.stage.on = false;
  }

  // Called by the page every frame while a view is up: move the view to the page's day, pass on the page's
  // selection, and keep the caption true. Each only when it changed.
  function frame() {
    if (viewId === 'portfolio') return portfolio.frame();
    const S = sim.S;
    if (!handle || !S) return;
    try {
      const day = Math.max(0, S.day), end = handle && S ? cache.get(studyKey(S)).study.meta.endDay : 0;
      if (day !== shown.day) {
        shown.day = day;
        const t0 = performance.now(); handle.setDay(day); const ms = performance.now() - t0;
        if (timing.setDay.length < 2000) timing.setDay.push(ms);
      }
      const i = sim.sel, site = i === null || i === undefined ? null : (S.sites[i] || {}).id || null;
      if (site !== shown.sel) { shown.sel = site; handle.select(site ? { kind: 'site', id: site } : null); }
      const text = (sim.caption ? sim.caption() : byId.get(viewId).name + ' · ' + S.cfg.id + ' · ' + cap(S.phase) + ' · day ' + day) +
        (day > end ? ' · the data end on day ' + end + ', so the view holds there' : '');
      if (text !== shown.text) { shown.text = text; caption.textContent = text; }
    } catch (e) {
      say('The view stopped: ' + (e && e.message ? e.message : String(e)) + '.');
    }
  }

  /** Whether the views can read the study on the page (it is converted, once, to find out). */
  function canDraw() { const S = sim.S; return !!S && S.kind === 'built' && !convert(S).error; }

  return {
    show, hide, canDraw,
    get mounted() { return viewId; },
    get day() { return viewId === 'portfolio' ? portfolio.day : handle ? shown.day : null; },
    get error() { return error; },
    get on() { return !!box; },
    timing
  };
}
