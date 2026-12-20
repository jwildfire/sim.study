/*
 * The swimmer view: one horizontal lane per enrolled participant, from the
 * day they enrolled to their last day on study, colored by treatment arm,
 * with each adverse event as a dot on its participant's lane.
 *
 * The worked example of Sim Study's sim.study.viz skill. It lives in the
 * playground as views/swimmer/, so its imports reach the playground's own
 * core/ folder, a copy of Study Machine's.
 *
 * - Lanes are in enrollment order, top to bottom. Screen failures and anyone
 *   never enrolled have no lane.
 * - A lane grows with the day: it ends at the day shown, or at the
 *   participant's last day once that has passed.
 * - Adverse events come from the Raw_AE table (each row's event gives the day
 *   and the participant), or, with no such table, from events of type `ae` or
 *   `adverse_event`. A dot's fill is the AE's grade when the table has a
 *   grade column; a white ring marks a serious AE when it has a seriousness
 *   column.
 * - `select({ kind: 'site', id })` from the host marks the lanes of that
 *   site's participants; any other target clears the mark.
 * - Everything shown is worked out from the day alone, so days may come in
 *   any order.
 */

import { CONTRACT_VERSION } from '../../core/contract.js';
import { createStage } from '../../core/stage.js';
import { createReplay } from '../../core/replay.js';
import { createEmitter } from '../../core/emitter.js';
import { createDom, toggleClass } from '../../core/dom.js';
import { eventById } from '../../core/study.js';

/**
 * The view's description, as the contract asks.
 * @type {Readonly<{id: string, name: string, pixel: boolean, version: number}>}
 */
export const meta = Object.freeze({ id: 'swimmer', name: 'Swimmer plot', pixel: false, version: CONTRACT_VERSION });

/** The plot area inside the 960 x 600 stage. */
const PLOT = Object.freeze({ left: 60, right: 935, top: 92, bottom: 556 });
/** Lane colors, one per arm in name order; cool colors, so the warm AE dots stand out. */
const ARM_COLORS = ['#5aa9f0', '#9b8cf0', '#4cc3b0', '#8fa3b8', '#d58ae0', '#7fd1e8'];
/** The lane color of an enrolled participant with no arm yet. */
const NO_ARM_COLOR = '#6b7078';
/** AE dot fill by grade, 1 to 5 (pale to deep), and for an AE with no grade. */
const GRADE_COLORS = Object.freeze({ 1: '#fff1b8', 2: '#ffd166', 3: '#ff9f40', 4: '#f25c3b', 5: '#c81d3a' });
const UNGRADED_COLOR = '#ffd166';
/** The table, columns and event types adverse events are read from. */
const AE_TABLE = 'Raw_AE';
const AE_EVENT_TYPES = ['ae', 'adverse_event'];
const GRADE_COLUMNS = ['aetoxgr', 'aesev', 'grade'];
const SERIOUS_COLUMNS = ['aeser', 'serious'];

/** True for a cell that means yes: Y, Yes, true or 1. */
function isYes(v) {
  return v === true || v === 1 || (typeof v === 'string' && /^(?:y|yes|true|1)$/i.test(v.trim()));
}

/** A grade from 1 to 5, or null. */
function gradeOf(v) {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
}

/** A tick step in days that gives at most about ten ticks. */
function tickStep(lastDay) {
  for (const step of [7, 14, 30, 60, 90, 180, 365, 730]) if (lastDay / step <= 10) return step;
  return Math.ceil(lastDay / 10);
}

/**
 * Work out everything the view draws that does not depend on the day: the
 * lanes, the arms and the adverse events. Pure, so it can be tested.
 *
 * @param {object} study  A valid study.
 * @returns {{lanes: Array<{id: string, site: string, arm: ?string, enrollDay: number, endDay: ?number, aes: Array<{day: number, grade: ?number, serious: boolean}>}>,
 *   arms: Array<{arm: ?string, color: string, label: string}>, hasGrade: boolean, hasSerious: boolean}}
 */
export function buildSwimmer(study) {
  const lanes = study.participants
    .filter((p) => p.enrollDay != null)
    .map((p) => ({ id: p.id, site: p.site, arm: p.arm ?? null, enrollDay: p.enrollDay, endDay: p.endDay, aes: [] }))
    .sort((a, b) => a.enrollDay - b.enrollDay || (a.id < b.id ? -1 : 1));
  const byId = new Map(lanes.map((l) => [l.id, l]));

  let hasGrade = false;
  let hasSerious = false;
  const table = study.tables[AE_TABLE];
  if (table) {
    const col = (names) => names.map((n) => table.columns.indexOf(n)).find((i) => i >= 0) ?? -1;
    const eventCol = table.columns.indexOf(table.eventIdColumn);
    const gradeCol = col(GRADE_COLUMNS);
    const seriousCol = col(SERIOUS_COLUMNS);
    hasGrade = gradeCol >= 0;
    hasSerious = seriousCol >= 0;
    for (const row of table.rows) {
      const e = eventById(study, row[eventCol]);
      const lane = e && byId.get(e.participant);
      if (!lane) continue;
      lane.aes.push({
        day: e.day,
        grade: hasGrade ? gradeOf(row[gradeCol]) : null,
        serious: hasSerious ? isYes(row[seriousCol]) : false,
      });
    }
  } else {
    for (const e of study.events) {
      const lane = AE_EVENT_TYPES.includes(e.type) ? byId.get(e.participant) : null;
      if (lane) lane.aes.push({ day: e.day, grade: null, serious: false });
    }
  }
  for (const l of lanes) l.aes.sort((a, b) => a.day - b.day);

  const names = [...new Set(lanes.map((l) => l.arm).filter((a) => a != null))].sort();
  const arms = names.map((arm, i) => ({ arm, color: ARM_COLORS[i % ARM_COLORS.length], label: arm }));
  if (lanes.some((l) => l.arm == null)) arms.push({ arm: null, color: NO_ARM_COLOR, label: 'No arm yet' });
  return { lanes, arms, hasGrade, hasSerious };
}

/**
 * The last day a lane reaches on a day: the day itself, or the participant's
 * last day once it has passed. Null before they enrolled.
 *
 * @param {{enrollDay: number, endDay: ?number}} lane
 * @param {number} day
 * @returns {?number}
 */
export function laneEnd(lane, day) {
  if (day < lane.enrollDay) return null;
  return lane.endDay != null ? Math.min(day, lane.endDay) : day;
}

/** True when `node` is `el` or inside it. */
function within(el, node) {
  for (let n = node; n; n = n.parentNode) if (n === el) return true;
  return false;
}

/**
 * Mount the swimmer view in `el`.
 *
 * @param {HTMLElement} el      The host element.
 * @param {object} study        A valid study (checked here; throws if not valid).
 * @param {object} [options]
 * @param {object} [options.stage]   A vector stage from `core/stage.js` inside `el`. Default: the view makes its own.
 * @param {number} [options.day]     First day shown. Default: 0.
 * @returns {{setDay: (day: number) => void, follow: (participantId: ?string) => void,
 *   on: (type: string, fn: Function) => (() => void), destroy: () => void}}
 */
export function mount(el, study, options = {}) {
  if (!el || typeof el.appendChild !== 'function') throw new TypeError('swimmer.mount: needs an element');
  const replay = createReplay(study);
  const doc = el.ownerDocument;
  const { h, svg } = createDom(doc);
  const emitter = createEmitter();

  if (options.stage) {
    if (!(options.stage.root && within(el, options.stage.root))) throw new TypeError('swimmer.mount: options.stage must sit inside el');
    if (options.stage.pixel) throw new TypeError('swimmer.mount: options.stage must be a vector stage');
  }
  const ownStage = !options.stage;
  const stage = options.stage || createStage(el, { pixel: false });

  const model = buildSwimmer(study);
  const colorOf = new Map(model.arms.map((a) => [a.arm, a.color]));
  const last = replay.lastDay;
  const x = (d) => PLOT.left + (Math.max(0, Math.min(last, d)) / Math.max(1, last)) * (PLOT.right - PLOT.left);
  const n = Math.max(1, model.lanes.length);
  const pitch = (PLOT.bottom - PLOT.top) / n;
  const barH = Math.max(1.5, Math.min(14, pitch * 0.7));
  const dotR = Math.max(2, Math.min(5, pitch * 0.5));
  const yOf = (i) => PLOT.top + pitch * (i + 0.5);
  const r1 = (v) => String(Math.round(v * 10) / 10);

  // --- the parts that never change: frame, axis, legend
  const root = svg('svg', { class: 'sm-swimmer-svg', viewBox: '0 0 960 600', width: '960', height: '600', role: 'group', 'aria-label': 'Swimmer plot' });
  const title = svg('text', { class: 'sm-swimmer-title', x: PLOT.left, y: 34 }, 'Swimmer plot');
  const subtitle = svg('text', { class: 'sm-swimmer-sub', x: PLOT.left, y: 56 });
  root.appendChild(title);
  root.appendChild(subtitle);

  const axis = svg('g', { class: 'sm-swimmer-axis' });
  const step = tickStep(last);
  for (let d = 0; d <= last; d += step) {
    axis.appendChild(svg('line', { class: 'sm-swimmer-grid', x1: r1(x(d)), x2: r1(x(d)), y1: PLOT.top - 4, y2: PLOT.bottom }));
    axis.appendChild(svg('text', { class: 'sm-swimmer-tick', x: r1(x(d)), y: PLOT.bottom + 18 }, String(d)));
  }
  axis.appendChild(svg('text', { class: 'sm-swimmer-axis-label', x: PLOT.right, y: PLOT.bottom + 36 }, 'Study day'));
  axis.appendChild(
    svg('text', { class: 'sm-swimmer-axis-label sm-swimmer-axis-y', x: PLOT.left, y: PLOT.bottom + 36 }, 'One lane per enrolled participant, in enrollment order'),
  );
  root.appendChild(axis);

  const legend = svg('g', { class: 'sm-swimmer-legend' });
  const LEGEND_X = 580;
  let lx = LEGEND_X;
  for (const a of model.arms) {
    legend.appendChild(svg('rect', { x: lx, y: 26, width: 18, height: 8, rx: 2, fill: a.color }));
    const label = svg('text', { class: 'sm-swimmer-legend-text', x: lx + 24, y: 34 }, a.label);
    legend.appendChild(label);
    lx += 34 + a.label.length * 7;
  }
  lx = LEGEND_X;
  const grades = model.hasGrade ? [1, 2, 3, 4, 5] : [];
  legend.appendChild(svg('text', { class: 'sm-swimmer-legend-text', x: lx, y: 60 }, model.hasGrade ? 'AE grade' : 'Adverse event'));
  lx += model.hasGrade ? 66 : 96;
  if (!model.hasGrade) legend.appendChild(svg('circle', { cx: lx - 8, cy: 56, r: 5, fill: UNGRADED_COLOR, class: 'sm-swimmer-ae' }));
  for (const g of grades) {
    legend.appendChild(svg('circle', { cx: lx, cy: 56, r: 5, fill: GRADE_COLORS[g], class: 'sm-swimmer-ae' }));
    legend.appendChild(svg('text', { class: 'sm-swimmer-legend-text', x: lx + 8, y: 60 }, String(g)));
    lx += 30;
  }
  if (model.hasSerious) {
    lx += 10;
    legend.appendChild(svg('circle', { cx: lx, cy: 56, r: 5, fill: UNGRADED_COLOR, class: 'sm-swimmer-ae sm-swimmer-ae-serious' }));
    legend.appendChild(svg('text', { class: 'sm-swimmer-legend-text', x: lx + 9, y: 60 }, 'serious'));
  }
  root.appendChild(legend);

  // --- one lane per participant: a highlight row, a hit area, a bar and its dots
  const lanesG = svg('g', { class: 'sm-swimmer-lanes' });
  const laneOf = new Map(); // element -> lane id, for clicks and keys
  const parts = model.lanes.map((lane, i) => {
    const y = yOf(i);
    const row = svg('rect', { class: 'sm-swimmer-row', x: PLOT.left, y: r1(y - pitch / 2), width: PLOT.right - PLOT.left, height: r1(pitch) });
    const bar = svg('rect', { class: 'sm-swimmer-bar', y: r1(y - barH / 2), height: r1(barH), rx: Math.min(3, barH / 2), fill: colorOf.get(lane.arm) });
    const hit = svg('rect', { class: 'sm-swimmer-hit', y: r1(y - pitch / 2), height: r1(Math.max(pitch, 4)), role: 'button' });
    const label = svg('text', { class: 'sm-swimmer-label', x: PLOT.left - 6, y: r1(y + 4) }, lane.id);
    const dots = lane.aes.map((ae) =>
      svg('circle', {
        class: ae.serious ? 'sm-swimmer-ae sm-swimmer-ae-serious' : 'sm-swimmer-ae',
        cx: r1(x(ae.day)),
        cy: r1(y),
        r: r1(dotR),
        fill: ae.grade != null ? GRADE_COLORS[ae.grade] : UNGRADED_COLOR,
      }),
    );
    const g = svg('g', { class: 'sm-swimmer-lane' }, row, bar, ...dots, hit, label);
    laneOf.set(hit, lane.id);
    laneOf.set(bar, lane.id);
    lanesG.appendChild(g);
    return { lane, g, bar, hit, label, dots };
  });
  root.appendChild(lanesG);

  const today = svg('line', { class: 'sm-swimmer-today', y1: PLOT.top - 4, y2: PLOT.bottom });
  const todayText = svg('text', { class: 'sm-swimmer-today-text', y: PLOT.top - 8 });
  root.appendChild(today);
  root.appendChild(todayText);

  if (model.lanes.length === 0) {
    root.appendChild(svg('text', { class: 'sm-swimmer-sub', x: 480, y: 320, 'text-anchor': 'middle' }, 'No one has enrolled in this study.'));
  }

  const status = h('p', { class: 'sm-swimmer-status' });
  const layer = h('div', { class: 'sm-swimmer-layer' }, root, status);
  stage.root.appendChild(layer);

  // --- state, and the one function that draws it
  let day = replay.clampDay(options.day ?? replay.firstDay);
  let followId = null;
  let siteId = null; // the site the host selected (handle.select)
  let destroyed = false;

  function render() {
    let onStudy = 0;
    let shownAes = 0;
    for (const { lane, g, bar, hit, label, dots } of parts) {
      const end = laneEnd(lane, day);
      const shown = end != null;
      const x0 = x(lane.enrollDay);
      const w = shown ? Math.max(2, x(end) - x0) : 0;
      bar.setAttribute('x', r1(x0));
      bar.setAttribute('width', r1(w));
      bar.setAttribute('visibility', shown ? 'visible' : 'hidden');
      hit.setAttribute('x', r1(x0 - 2));
      hit.setAttribute('width', r1(w + 4));
      hit.setAttribute('visibility', shown ? 'visible' : 'hidden');
      if (shown) hit.setAttribute('tabindex', '0');
      else hit.removeAttribute('tabindex');
      let count = 0;
      lane.aes.forEach((ae, k) => {
        const on = ae.day <= day;
        if (on) count += 1;
        dots[k].setAttribute('visibility', on ? 'visible' : 'hidden');
      });
      shownAes += count;
      if (shown && (lane.endDay == null || day < lane.endDay)) onStudy += 1;
      hit.setAttribute('aria-label', `${lane.id}, ${lane.arm ?? 'no arm yet'}, ${count} adverse event${count === 1 ? '' : 's'} by day ${day}`);
      toggleClass(g, 'sm-swimmer-followed', lane.id === followId);
      toggleClass(g, 'sm-swimmer-at-site', siteId !== null && lane.site === siteId);
      label.setAttribute('visibility', lane.id === followId ? 'visible' : 'hidden');
    }
    toggleClass(root, 'sm-swimmer-dim', followId !== null && parts.some((p) => p.lane.id === followId));
    today.setAttribute('x1', r1(x(day)));
    today.setAttribute('x2', r1(x(day)));
    todayText.setAttribute('x', r1(Math.max(PLOT.left + 22, Math.min(PLOT.right - 22, x(day)))));
    todayText.textContent = `Day ${day}`;
    const atSite = siteId === null ? 0 : parts.filter((p) => p.lane.site === siteId).length;
    subtitle.textContent = `Day ${day}: ${onStudy} of ${model.lanes.length} enrolled on study, ${shownAes} adverse events`;
    status.textContent = `Day ${day}: ${onStudy} of ${model.lanes.length} enrolled participants on study, ${shownAes} adverse events so far.${siteId === null ? '' : ` Site ${siteId} is marked: ${atSite} lanes.`}`;
  }

  // --- what a person does: a click or Enter on a lane selects its participant
  function laneAt(target) {
    for (let node = target; node && node !== root; node = node.parentNode) {
      if (laneOf.has(node)) return laneOf.get(node);
    }
    return null;
  }
  function onClick(ev) {
    if (destroyed) return;
    const id = laneAt(ev.target);
    if (id) emitter.emit('select', { kind: 'participant', id });
  }
  function onKey(ev) {
    if (destroyed || (ev.key !== 'Enter' && ev.key !== ' ')) return;
    const id = laneAt(ev.target);
    if (!id) return;
    if (typeof ev.preventDefault === 'function') ev.preventDefault();
    emitter.emit('select', { kind: 'participant', id });
  }
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);

  render();

  return {
    setDay(d) {
      if (destroyed) return;
      day = replay.clampDay(d);
      render();
    },
    follow(participantId) {
      if (destroyed) return;
      followId = participantId == null ? null : String(participantId);
      render();
    },
    select(target) {
      if (destroyed) return;
      siteId = target && target.kind === 'site' && typeof target.id === 'string' ? target.id : null;
      render();
    },
    on(type, fn) {
      return emitter.on(type, fn);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      emitter.clear();
      root.removeEventListener('click', onClick);
      root.removeEventListener('keydown', onKey);
      if (layer.parentNode) layer.parentNode.removeChild(layer);
      if (ownStage) stage.destroy();
    },
  };
}
