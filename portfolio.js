import { createDom, clear } from './vendor/study.machine/core/dom.js';
import { createEmitter } from './vendor/study.machine/core/emitter.js';
import { CONTRACT_VERSION } from './vendor/study.machine/core/contract.js';
import { layout, seed, snapshot, tier } from './portfolio-data.js';

/** A calendar view of the studies supplied by the host. */
export const meta = Object.freeze({ id: 'portfolio', name: 'Portfolio map', pixel: false, version: CONTRACT_VERSION });

const colors = ['#ffbd76', '#78dfbd', '#ceb2ff', '#83cbff', '#f69ba3', '#d6db83'];
const marks = { Planned: '◇', Startup: '○', Enrolling: '▲', 'Follow-up': '◐', 'Data lock': '▣', 'Analysis done': '✓' };
const corners = [[0,-14],[12,-7],[12,7],[0,14],[-12,7],[-12,-7]];
const steps = [[12,-21],[24,0],[12,21],[-12,21],[-24,0],[-12,-21]];
const W = 192, H = 147;

function terrain(svg, map, width, height) {
  const land = svg('svg', { viewBox: '0 0 ' + width + ' ' + height, 'aria-hidden': 'true' });
  const tiles = new Map(), edges = [];
  const landBlocks = new Set(map.blocks.map(b => b.x + ',' + b.y));
  for (const block of map.blocks) {
    // Trim the coastline only. Preserve full shared edges between neighbors.
    const beside = (dx, dy) => landBlocks.has([block.x + dx, block.y + dy].join());
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) {
      const outerX = !beside(i < 4 ? -1 : 1, 0), outerY = !beside(0, j < 3 ? -1 : 1);
      const rim = Math.min(i, 7-i) + Math.min(j, 6-j);
      if (outerX && outerY && rim < 1 + seed(block.id + i + j) % 2) continue;
      const row = block.y * 7 + j;
      const x = block.x * W + 24 * i + 20 + row % 2 * 12, y = row * 21 + 20;
      tiles.set([x,y].join(), { x, y, block, i, j });
    }
  }
  for (const { x, y, block, i, j } of tiles.values()) {
    const color = colors[block.color % colors.length], n = seed(block.id + ':' + i + ',' + j);
    const points = corners.map(([dx,dy]) => [x+dx,y+dy].join());
    land.appendChild(svg('polygon', { points: points.join(' '), fill: color, 'fill-opacity': .21 + (n % 6) * .025,
      stroke: '#192c30', 'stroke-width': .8 }));
    steps.forEach(([dx,dy], k) => {
      const other = tiles.get([x+dx,y+dy].join());
      if (other?.block.country === block.country) return;
      edges.push(svg('path', { d: 'M' + points[k] + 'L' + points[(k+1)%6], stroke: color,
        'stroke-width': 2, transform: 'translate(' + -dx/16 + ' ' + -dy/16 + ')' }));
    });
    if (n % 5 < 2 && (i < 2 || i > 5 || j === 0 || j === 6)) {
      const tree = n % 4;
      land.appendChild(svg('path', { transform: 'translate(' + x + ' ' + y + ')',
        d: tree ? 'M-7 5l4-11 4 11zM0 6l4-9 4 9z' : 'M-10 6L-2 -7L3 0L6 -3L11 6Z',
        fill: tree ? '#1f4a40' : '#8b9394', stroke: '#162f32', 'stroke-width': 1.4 }));
      land.appendChild(svg('path', { transform: 'translate(' + x + ' ' + y + ')',
        d: tree ? 'M-6 1l3-7 1 5z' : 'M-6 -1L-2 -7L2 -1L-2 -3Z', fill: tree ? '#85b579' : '#f0e9d4' }));
    }
  }
  for (const edge of edges) land.appendChild(edge);
  return land;
}

// A keep, cottages and two watchtowers. Each tier adds a silhouette.
function settlement(svg) {
  const sprite = svg('svg', { class: 'pf-sprite', viewBox: '0 0 100 54', 'aria-hidden': 'true' },
    svg('ellipse', { cx: 50, cy: 43, rx: 37, ry: 8, fill: '#12262b', opacity: .65 }));
  const groups = [];
  for (const [x, y, size] of [[50,43,1],[32,45,.72],[68,45,.83],[45,37,1.38]]) {
    const group = svg('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + size + ')', stroke: '#202737', 'stroke-width': 1.5 },
      svg('path', { d: 'M-10 0V-17H10V0Z', fill: '#f8dea1' }),
      svg('path', { d: 'M4 0V-17H10V0Z', fill: '#be8654' }),
      svg('path', { d: 'M-13 -16L-4 -27H5L13 -16Z', fill: '#ee7947' }),
      svg('path', { d: 'M4 -16L-4 -27H5L13 -16Z', fill: '#aa4637' }),
      svg('path', { d: 'M-6 0V-8H-1V0M6 -11H8', fill: '#493746' }));
    groups.push(group);
    sprite.appendChild(group);
  }
  sprite.appendChild(svg('path', { d: 'M50 16V3H63L59 7L63 10H50', fill: '#ffdd61', stroke: '#223142', 'stroke-width': 1.5 }));
  // Worked fields around the keep show the first six site activations.
  const fields = [[16,25],[84,25],[7,35],[93,35],[8,15],[92,15]].map(([x,y]) => {
    const farm = svg('g', { transform: 'translate(' + x + ' ' + y + ')' },
      svg('path', { d: 'M-7 0L0 -4L7 0L7 5L0 9L-7 5Z', fill: '#d6a553', stroke: '#202737' }),
      svg('path', { d: 'M-5 4L3 -1M-2 6L6 1', stroke: '#84512f', 'stroke-width': 1.5 }));
    sprite.appendChild(farm);
    return farm;
  });
  return { sprite, groups, fields };
}

/** Mount twice without sharing a drawing, selection or clock listener. */
export function mount(el, cities, options = {}) {
  const { h, svg } = createDom(el.ownerDocument), emitter = createEmitter();
  const bar = h('div', { class: 'pf-bar' });
  const totals = ['Turn', 'Active', 'Enrolled', 'Sites open', 'Flags'].map(name => {
    const count = h('b');
    bar.appendChild(h('span', {}, name, count));
    return count;
  });
  const ocean = h('div', { class: 'pf-ocean' }), note = h('span');
  const legend = h('div', { class: 'pf-legend' }, Object.entries(marks).map(([name, icon]) => h('span', {}, icon + ' ' + name)),
    h('span', { class: 'pf-amber' }, '! Amber'), h('span', { class: 'pf-red' }, '!! Red'), note);
  const root = h('div', { class: 'pf-map' }, bar, ocean, legend);
  el.appendChild(root);
  const nodes = new Map();
  let key, destroyed = false;
  function refresh(list, message) {
    if (destroyed) return;
    cities = list;
    note.textContent = message;
    const signature = JSON.stringify(list.map(c => [c.id, c.country]));
    if (key === signature) return;
    key = signature;
    clear(ocean);
    nodes.clear();
    const map = layout(list), width = W * map.columns + 28, height = H * map.rows + 19;
    const board = h('div', { class: 'pf-board', style: { aspectRatio: width + '/' + height,
      minWidth: width * .89 + 'px', width: 'min(100%, ' + (100*width/height) + 'cqh, ' + width*1.9 + 'px)' } },
      terrain(svg, map, width, height));
    ocean.appendChild(board);
    for (const b of map.blocks) {
      const { sprite, groups, fields } = settlement(svg);
      const name = h('strong'), phase = h('small'), pop = h('b'), state = h('span'), flag = h('i');
      const label = h('span', { class: 'pf-label' }, name, h('span', { class: 'pf-row' }, phase, pop, state, flag));
      const button = h('button', { type: 'button', class: 'pf-city', on: { click: () => { if (!destroyed) options.navigate?.(b.id); } } }, sprite, label);
      const block = h('div', { class: 'pf-block', style: { left: (b.x*W+14)*100/width + '%', top: (b.y*H+10)*100/height + '%',
        width: W*100/width + '%', height: H*100/height + '%', '--country': colors[b.color % colors.length] } },
        b.banner ? h('div', { class: 'pf-banner', text: b.country }) : null, button);
      board.appendChild(block);
      nodes.set(b.id, { button, groups, fields, name, phase, pop, state, flag });
    }
  }
  function setDay(turn) {
    if (destroyed) return;
    let active = 0, enrolled = 0, sites = 0, flags = 0, reviewed = false, loaded = false;
    for (const city of cities) {
      const node = nodes.get(city.id);
      const day = turn - (options.clock?.offsets.get(city.id) ?? 0);
      const row = city.series && snapshot(city.series, day);
      const status = row?.status || (city.planned ? 'Planned' : city.error ? 'Unreachable' : 'Loading…');
      if (row) {
        loaded = true;
        if (day >= 0 && day < city.series.analysis) active++;
        enrolled += row.enrolled;
        sites += row.sites;
        if (row.flags) { reviewed = true; flags += row.flags.red + row.flags.amber; }
      }
      const red = row?.flags?.red, amber = row?.flags?.amber;
      const size = tier(row?.enrolled, city.target);
      // A new day often brings no visible change. Avoid invalidating every label and tile.
      const level = red ? 'red' : amber ? 'amber' : '';
      if (node.status === status && node.level === level &&
          node.enrolled === row?.enrolled && node.sites === row?.sites) continue;
      node.level = level;
      node.enrolled = row?.enrolled;
      node.sites = row?.sites;
      node.status = status;
      node.name.textContent = city.name;
      node.phase.textContent = city.phase || '?';
      node.pop.textContent = row ? '♟ ' + row.enrolled : '–';
      node.state.textContent = (marks[status] || '') + ' ' + status;
      node.flag.textContent = red ? '!!' : amber ? '!' : '';
      node.flag.setAttribute('class', red ? 'pf-red' : 'pf-amber');
      node.groups.forEach((g, i) => g.setAttribute('visibility', i <= size ? 'visible' : 'hidden'));
      node.fields.forEach((field, i) => field.setAttribute('visibility', i < row?.sites ? 'visible' : 'hidden'));
      node.button.disabled = !row;
      const detail = city.planned ? [city.sites ?? '?', 'sites ·', city.target ?? '?', 'people ·', city.months ?? '?', 'mo'].join(' ')
        : city.error || '';
      const siteInfo = row ? ' · ' + row.sites + ' sites open (first six shown as fields)' : '';
      if (!node.info) {
        node.info = h('span', { class: 'pf-info' });
        node.button.appendChild(node.info);
      }
      node.info.textContent = [city.entry.name, city.country, detail || status].join(' · ') + siteInfo;
      if (detail && !node.detail) {
        node.detail = h('span', { class: 'pf-detail', text: detail });
        node.button.appendChild(node.detail);
      }
    }
    const values = loaded ? [turn, active, enrolled, sites, reviewed ? flags : '–'] : [turn, '–', '–', '–', '–'];
    values.forEach((n, i) => {
      if (totals[i].textContent !== String(n)) totals[i].textContent = n;
    });
  }
  refresh(cities, '');
  setDay(options.day || 0);
  return { setDay, refresh, follow() {}, select() {}, on: emitter.on,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      emitter.clear();
      nodes.clear();
      if (root.parentNode) root.parentNode.removeChild(root);
    } };
}
