import { mount as classic } from './vendor/study.machine/views/classic/index.js';
import { createDom } from './vendor/study.machine/core/dom.js';
import { snapshot } from './portfolio-data.js';

/** Wrap Classic without covering the canvas or changing its hit tests. */
export function mount(el, city, { clock, back }) {
  const { h } = createDom(el.ownerDocument);
  const series = city.series;
  const readout = h('span'), stats = h('div', { class: 'pf-stats' });
  const field = h('div', { class: 'pf-field' }), notice = h('span', { class: 'pf-start' });
  const queue = h('div', { class: 'pf-queue' });
  const root = h('div', { class: 'pf-screen' },
    h('div', { class: 'pf-head' }, h('button', { type: 'button', on: { click: back } }, '‹ Back to the map'),
      h('strong', { text: city.name + ' · ' + city.country }), readout),
    h('div', { class: 'pf-land' }, field, notice),
    h('div', { class: 'pf-bottom' }, stats, queue));
  el.appendChild(root);
  const view = classic(field, city.study, { day: 0, reducedMotion: true, banner: '' });
  const lines = ['Growth', 'Worked tiles', 'Unrest', 'Alerts'].map(title => {
    const value = h('span');
    stats.appendChild(h('div', {}, h('b', {}, title), value));
    return value;
  });
  const tasks = ['Site', 'Review', 'Lock', 'Analysis'].map(title => {
    const label = h('span'), bar = h('progress', { max: 1, 'aria-label': title });
    queue.appendChild(h('div', {}, label, bar));
    return (day, events, start = 0) => {
      const index = events.findIndex(e => e.day > day);
      const next = events[index];
      if (index > 0) start = events[index - 1].day;
      const due = next || events.at(-1);
      const date = due ? new Date(series.start + due.day * 864e5).toISOString().slice(0, 10) : '?';
      const text = next ? (next.name || title) + ' ' + date : title + (due ? ' ✓' : ' ?');
      label.textContent = text;
      bar.setAttribute('value', due && !next ? 1 : due ? Math.max(0, Math.min(1, (day-start) / Math.max(1, due.day-start))) : 0);
    };
  });
  let destroyed = false;
  function setDay(turn) {
    if (destroyed) return;
    const day = turn - clock.offsets.get(city.id), row = snapshot(series, day);
    readout.textContent = '♟ ' + row.enrolled + ' · Turn ' + turn + ' · ' + (day < 0 ? 'Startup' : 'Day ' + day);
    field.style.setProperty('visibility', day < 0 ? 'hidden' : 'visible');
    notice.textContent = day < 0 ? 'First site opens ' + new Date(series.start).toISOString().slice(0, 10) : '';
    view.setDay(Math.max(0, day));
    lines[0].textContent = row.enrolled + ' / ' + (city.target ?? '?') + ' enrolled';
    lines[1].textContent = row.sites + ' / ' + series.sites.length + ' sites';
    lines[2].textContent = (row.ae ?? '?') + ' AEs · ' + (row.pd ?? '?') + ' deviations · ' + (row.withdrawals ?? '?') + ' withdrawals';
    lines[3].textContent = row.flags ? row.flags.red + ' red · ' + row.flags.amber + ' amber' : 'No review data';
    tasks[0](day, series.sites);
    tasks[1](day, series.reviews);
    tasks[2](day, [{ day: series.lock }]);
    tasks[3](day, [{ day: series.analysis }], series.lock);
  }
  setDay(clock.turn);
  return { ...view, setDay, destroy() {
    if (destroyed) return;
    destroyed = true;
    view.destroy();
    if (root.parentNode) root.parentNode.removeChild(root);
  } };
}
