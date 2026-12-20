// The playground's host page. It loads the study, mounts one view (one of
// yours, or one of Study Machine's own to compare with), and gives it a day
// slider, play and pause, a follow picker and a panel that shows the last
// select event. When a view does not keep the contract, does not load or
// throws, the page says so in red above the stage.
//
// Owned by Sim Study's sim.study.viz skill; `init` copies it into the
// playground. Your views are listed in reader-views.js, which the helper
// writes (`add <id>`). The study is fetched from this site (connect-src 'self').

import { listViews, findView } from '../views/index.js';
import { checkView, checkHandle, checkSelect } from '../core/contract.js';
import { fromDatasimPrebuilt } from '../adapter/datasim.js';
import { DATA, READER_VIEWS } from './reader-views.js';

const ID = /^[a-z][a-z0-9-]*$/;
const DAYS_PER_SECOND = 30;
const $ = (sel) => document.querySelector(sel);
const ui = {
  view: $('.pg-view'),
  play: $('.pg-play'),
  day: $('.pg-day'),
  dayOut: $('.pg-day-out'),
  follow: $('.pg-follow'),
  problem: $('.pg-problem'),
  stage: $('.pg-stage'),
  select: $('.pg-select'),
  data: $('.pg-data'),
};
const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const builtIns = listViews();
const linked = new Set([new URL('../core/stage.css', import.meta.url).href]);
const problems = [];

let study = null;
let day = 0;
let handle = null;
let token = 0; // a slow load that finishes after another pick is dropped
let timer = 0;

// --- what the page says ----------------------------------------------------------

/** Show a problem in red above the stage (the last four are kept). */
function say(text) {
  problems.push(text);
  if (problems.length > 4) problems.shift();
  ui.problem.textContent = problems.join('\n');
  ui.problem.hidden = false;
}

function clearProblems() {
  problems.length = 0;
  ui.problem.textContent = '';
  ui.problem.hidden = true;
}

const message = (err) => (err && err.message ? err.message : String(err));
window.addEventListener('error', (ev) => say(`Error: ${ev.message}. The browser console has the details.`));
window.addEventListener('unhandledrejection', (ev) => say(`Error: ${message(ev.reason)}. The browser console has the details.`));

// --- the view picker ----------------------------------------------------------------

function option(value, text) {
  const o = document.createElement('option');
  o.value = value;
  o.textContent = text;
  return o;
}

function group(label, items) {
  const g = document.createElement('optgroup');
  g.label = label;
  for (const [value, text] of items) g.appendChild(option(value, text));
  return g;
}

/** The view the address asks for (?view=<id>), or the first of yours, with a note when the address names none here. */
function wanted() {
  const fallback = READER_VIEWS.length ? READER_VIEWS[0].id : builtIns[0].id;
  const asked = new URLSearchParams(location.search).get('view');
  if (asked === null) return { id: fallback, note: null };
  if (ID.test(asked) && (READER_VIEWS.some((v) => v.id === asked) || findView(asked))) return { id: asked, note: null };
  return { id: fallback, note: `No view called "${asked.slice(0, 40)}" is registered here. Register it with the helper's add command, then reload.` };
}

/** Link a stylesheet once (same origin, so style-src 'self' allows it). */
function link(href) {
  if (linked.has(href)) return;
  linked.add(href);
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = href;
  document.head.appendChild(l);
}

/** The module of a view, with its stylesheets linked: yours by its own import, Study Machine's from views/index.js. */
async function moduleFor(id) {
  const mine = READER_VIEWS.find((v) => v.id === id);
  if (mine) {
    if (mine.css) link(new URL(`../views/${mine.css}`, import.meta.url).href);
    try {
      return await mine.load();
    } catch (err) {
      console.error(err);
      throw new Error(`views/${id}/index.js did not load: ${message(err)}. The browser console names the line.`);
    }
  }
  for (const href of builtIns.find((v) => v.id === id).stylesheets) link(href);
  return findView(id).view;
}

/** A handle whose throws are shown on the page instead of stopping it. */
function guarded(id, h) {
  const call = (name) => (...args) => {
    try {
      return h[name](...args);
    } catch (err) {
      console.error(err);
      say(`${id}: ${name} threw: ${message(err)}. The browser console has the details.`);
      return name === 'on' ? () => {} : undefined;
    }
  };
  return { setDay: call('setDay'), follow: call('follow'), on: call('on'), destroy: call('destroy') };
}

// --- mounting ------------------------------------------------------------------------

async function show(id, note = null) {
  const mine = ++token;
  stop();
  if (handle) handle.destroy();
  handle = null;
  ui.stage.replaceChildren();
  ui.stage.removeAttribute('data-view');
  clearProblems();
  if (note) say(note);
  ui.select.textContent = 'None yet. Click a mark in the view.';
  let mod;
  try {
    mod = await moduleFor(id);
  } catch (err) {
    if (mine === token) say(message(err));
    return;
  }
  if (mine !== token) return;
  const shape = checkView(mod);
  if (shape.length) {
    say(`${id} does not keep the view contract (core/contract.js, checkView): ${shape.join('; ')}.`);
    return;
  }
  if (mod.meta.id !== id) say(`meta.id is "${mod.meta.id}", but the view is registered as ${id}.`);
  let made;
  try {
    made = mod.mount(ui.stage, study, { day, reducedMotion });
  } catch (err) {
    console.error(err);
    say(`${id}: mount threw: ${message(err)}. The browser console has the details.`);
    return;
  }
  const bad = checkHandle(made);
  if (bad.length) {
    say(`${id}: mount returned a handle that does not keep the contract (checkHandle): ${bad.join('; ')}.`);
    return;
  }
  handle = guarded(id, made);
  handle.on('select', onSelect);
  handle.setDay(day);
  if (ui.follow.value) handle.follow(ui.follow.value);
  ui.stage.setAttribute('data-view', id);
  document.title = `${mod.meta.name} - Study Machine playground`;
}

/** What a click in the view sent: shown in the panel; a participant (or a site's first) is followed. */
function onSelect(s) {
  const bad = checkSelect(s);
  const lines = [`kind: ${s && s.kind}`, `id: ${s && s.id}`, `on day ${day}`];
  let who = null;
  if (bad.length) lines.push(`Not a well-formed select (checkSelect): ${bad.join('; ')}`);
  else if (s.kind === 'participant') who = s.id;
  else if (s.kind === 'site') {
    const first = study.participants.filter((p) => p.site === s.id && p.screenDay <= day).sort((a, b) => a.screenDay - b.screenDay)[0];
    if (first) {
      who = first.id;
      lines.push(`Following ${first.id}, the first participant screened at ${s.id}.`);
    } else lines.push(`No one had been screened at ${s.id} by day ${day}.`);
  }
  ui.select.textContent = lines.join('\n');
  if (who && handle) {
    if ([...ui.follow.options].some((o) => o.value === who)) ui.follow.value = who;
    handle.follow(who);
  }
}

// --- the clock -----------------------------------------------------------------------

function setDay(d) {
  day = Math.max(0, Math.min(study.meta.endDay, Math.round(Number(d) || 0)));
  ui.day.value = String(day);
  ui.dayOut.textContent = String(day);
  if (handle) handle.setDay(day);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = 0;
  ui.play.textContent = 'Play';
}

function play() {
  if (timer) return stop();
  if (day >= study.meta.endDay) setDay(0);
  ui.play.textContent = 'Pause';
  let last = performance.now();
  let carry = 0;
  timer = setInterval(() => {
    const now = performance.now();
    carry += ((now - last) / 1000) * DAYS_PER_SECOND;
    last = now;
    const step = Math.floor(carry);
    if (!step) return;
    carry -= step;
    setDay(day + step);
    if (day >= study.meta.endDay) stop();
  }, 50);
}

// --- start -------------------------------------------------------------------------------

async function start() {
  const first = wanted();
  if (READER_VIEWS.length) ui.view.appendChild(group('Yours', READER_VIEWS.map((v) => [v.id, v.id])));
  ui.view.appendChild(group("Study Machine's own", builtIns.map((v) => [v.id, v.name])));
  ui.view.value = first.id;
  try {
    const res = await fetch(new URL(DATA.url, import.meta.url), { credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    study = fromDatasimPrebuilt(await res.json(), { title: DATA.label });
  } catch (err) {
    say(`Could not load the sim.data study (${message(err)}). Run the helper's init again.`);
    ui.data.textContent = 'No study loaded.';
    return;
  }
  const enrolled = study.participants.filter((p) => p.enrollDay != null).length;
  ui.data.textContent = `${DATA.label}: ${study.sites.length} sites, ${study.participants.length} participants (${enrolled} enrolled), days 0 to ${study.meta.endDay} from ${study.meta.startDate}. Simulated: nothing here comes from a real study, site or person.`;
  for (const p of [...study.participants].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    ui.follow.appendChild(option(p.id, p.enrollDay == null ? `${p.id} (not enrolled)` : `${p.id} (${p.site})`));
  }
  ui.day.max = String(study.meta.endDay);
  for (const el of [ui.day, ui.play, ui.follow]) el.disabled = false;
  setDay(study.meta.endDay);
  ui.view.addEventListener('change', () => {
    history.replaceState(null, '', `?view=${ui.view.value}`);
    show(ui.view.value);
  });
  ui.day.addEventListener('input', () => {
    stop();
    setDay(ui.day.value);
  });
  ui.play.addEventListener('click', play);
  ui.follow.addEventListener('change', () => {
    if (handle) handle.follow(ui.follow.value || null);
  });
  await show(first.id, first.note);
}

start();
