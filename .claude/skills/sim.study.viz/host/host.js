// The playground's host page. It loads a study, mounts one view (one of
// yours, or one of Study Machine's own to compare with), and gives it a day
// slider, play and pause, a follow picker, a site picker that calls
// handle.select, and a panel that shows the last select event. When a view
// does not keep the contract, does not load or throws, the page says so in red
// above the stage.
//
// Two studies, picked in the Study menu (?study=pilot in the address):
// - sim.data's example study (or the reader's own sim.data file), fetched from
//   this site (connect-src 'self') and read by Study Machine's datasim adapter;
// - the CDISC pilot study, from Sim Study's data/ (copied to pilot/ by init),
//   opened as Sim Study's page opens it: study.builder's openStudy (built.js),
//   then Study Machine's study.builder adapter (views-stage.js). The two
//   classic scripts in index.html set window.StudyBuilder and
//   window.SIM_STUDY_FILE; nothing is fetched for it.
//
// Owned by Sim Study's sim.study.viz skill; `init` copies it into the
// playground. Your views are listed in reader-views.js, which the helper
// writes (`add <id>`).

import { listViews, findView } from '../views/index.js';
import { checkView, checkHandle, checkSelect } from '../core/contract.js';
import { fromDatasimPrebuilt } from '../adapter/datasim.js';
import { fromStudyBuilder } from '../adapter/studybuilder.js';
import { DATA, READER_VIEWS } from './reader-views.js';

const ID = /^[a-z][a-z0-9-]*$/;
const DAYS_PER_SECOND = 30;
const PILOT_LABEL = "The CDISC pilot study (Sim Study's data/, built by study.builder; synthetic)";
const $ = (sel) => document.querySelector(sel);
const ui = {
  view: $('.pg-view'),
  study: $('.pg-study'),
  site: $('.pg-site'),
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
let studyKey = 'example';
const studies = new Map(); // study key -> a promise of the study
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

/** The view the address asks for (?view=<id>), or the first of yours, with a note when the address names none here; and the study (?study=pilot). */
function wanted() {
  const params = new URLSearchParams(location.search);
  const key = params.get('study') === 'pilot' ? 'pilot' : 'example';
  const fallback = READER_VIEWS.length ? READER_VIEWS[0].id : builtIns[0].id;
  const asked = params.get('view');
  if (asked === null) return { id: fallback, note: null, key };
  if (ID.test(asked) && (READER_VIEWS.some((v) => v.id === asked) || findView(asked))) return { id: asked, note: null, key };
  return { id: fallback, note: `No view called "${asked.slice(0, 40)}" is registered here. Register it with the helper's add command, then reload.`, key };
}

/** Keep the address a link to what is shown. */
function remember() {
  history.replaceState(null, '', `?view=${ui.view.value}${studyKey === 'pilot' ? '&study=pilot' : ''}`);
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
  return { setDay: call('setDay'), follow: call('follow'), select: call('select'), on: call('on'), destroy: call('destroy') };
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
  if (ui.site.value) handle.select({ kind: 'site', id: ui.site.value });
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
    // as Sim Study's page does: a site picked in the view is selected back with handle.select
    if ([...ui.site.options].some((o) => o.value === s.id)) {
      ui.site.value = s.id;
      if (handle) handle.select({ kind: 'site', id: s.id });
      lines.push(`Selected site ${s.id} (handle.select).`);
    }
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

// --- the studies -----------------------------------------------------------------------

/** sim.data's example study (or the reader's file), from this site. */
async function loadExample() {
  const res = await fetch(new URL(DATA.url, import.meta.url), { credentials: 'omit' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return fromDatasimPrebuilt(await res.json(), { title: DATA.label });
}

/** The pilot study, opened as Sim Study's page opens it (built.js, then views-stage.js). No fetch. */
async function openPilot() {
  const file = window.SIM_STUDY_FILE;
  const builder = window.StudyBuilder;
  if (!file || typeof file.gz !== 'string' || !builder || typeof builder.openStudy !== 'function') {
    throw new Error('pilot/study.builder.js or pilot/cdisc-pilot-protocol.study.js did not load');
  }
  const bin = atob(file.gz);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const opened = await builder.openStudy(JSON.parse(text));
  const title = (opened.protocol && (opened.protocol.name || opened.protocol.title)) || opened.id || 'pilot';
  return fromStudyBuilder(opened, { title: String(title) });
}

const LOADERS = { example: { label: () => DATA.label, load: loadExample }, pilot: { label: () => PILOT_LABEL, load: openPilot } };

/** Load a study once (kept for the next switch), then fill the pickers from it. False when it could not be loaded. */
async function useStudy(key) {
  const mine = ++token;
  stop();
  if (handle) handle.destroy();
  handle = null;
  ui.stage.replaceChildren();
  ui.data.textContent = 'Loading the study...';
  for (const el of [ui.day, ui.play, ui.follow, ui.site]) el.disabled = true;
  if (!studies.has(key)) studies.set(key, LOADERS[key].load());
  let got;
  try {
    got = await studies.get(key);
  } catch (err) {
    studies.delete(key);
    if (mine !== token) return false;
    console.error(err);
    say(`Could not load ${key === 'pilot' ? 'the pilot study' : 'the sim.data study'} (${message(err)}). Run the helper's init again.`);
    ui.data.textContent = 'No study loaded.';
    study = null;
    return false;
  }
  if (mine !== token) return false;
  study = got;
  studyKey = key;
  ui.study.value = key;
  const enrolled = study.participants.filter((p) => p.enrollDay != null).length;
  ui.data.textContent = `${LOADERS[key].label()}: ${study.sites.length} sites, ${study.participants.length} participants (${enrolled} enrolled), days 0 to ${study.meta.endDay} from ${study.meta.startDate}. Simulated: nothing here comes from a real study, site or person.`;
  ui.follow.replaceChildren(option('', 'No one'));
  for (const p of [...study.participants].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    ui.follow.appendChild(option(p.id, p.enrollDay == null ? `${p.id} (not enrolled)` : `${p.id} (${p.site})`));
  }
  ui.site.replaceChildren(option('', 'None'));
  for (const site of study.sites) ui.site.appendChild(option(site.id, site.id));
  ui.day.max = String(study.meta.endDay);
  for (const el of [ui.day, ui.play, ui.follow, ui.site]) el.disabled = false;
  setDay(study.meta.endDay);
  return true;
}

// --- start -------------------------------------------------------------------------------

async function start() {
  const first = wanted();
  if (READER_VIEWS.length) ui.view.appendChild(group('Yours', READER_VIEWS.map((v) => [v.id, v.id])));
  ui.view.appendChild(group("Study Machine's own", builtIns.map((v) => [v.id, v.name])));
  ui.view.value = first.id;
  ui.study.value = first.key;
  ui.view.addEventListener('change', () => {
    remember();
    if (study) show(ui.view.value);
  });
  ui.study.addEventListener('change', async () => {
    const key = ui.study.value === 'pilot' ? 'pilot' : 'example';
    clearProblems();
    if (await useStudy(key)) {
      remember();
      await show(ui.view.value);
    }
  });
  ui.day.addEventListener('input', () => {
    stop();
    setDay(ui.day.value);
  });
  ui.play.addEventListener('click', play);
  ui.follow.addEventListener('change', () => {
    if (handle) handle.follow(ui.follow.value || null);
  });
  ui.site.addEventListener('change', () => {
    if (handle) handle.select(ui.site.value ? { kind: 'site', id: ui.site.value } : null);
  });
  if (await useStudy(first.key)) await show(first.id, first.note);
}

start();
