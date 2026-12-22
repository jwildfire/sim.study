import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, calendar, tier, status } from '../vendor/study.machine/portfolio/index.js';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { roster, summarize } from '../portfolio-feed.js';

test('placement is deterministic, proportional and connected through row turns', () => {
  const cities = Array.from({ length: 47 }, (_, i) => ({ id: String(i), country: String(i % 5) }));
  const map = layout(cities);
  assert.deepEqual(layout(cities.reverse()), map);
  assert.equal(new Set(map.blocks.map(b => [b.x, b.y].join())).size, cities.length);
  assert.equal(map.blocks.filter(b => b.banner).length, 5);
  for (const color of new Set(map.blocks.map(b => b.color))) {
    const tiles = map.tiles.filter(t => t.color === color);
    const left = new Map(tiles.map(t => [[t.x,t.y].join(), t]));
    const queue = [tiles[0]];
    for (const {x,y} of queue) {
      for (const [dx,dy] of [[12,-21],[24,0],[12,21],[-12,21],[-24,0],[-12,-21]]) {
        const k = [x+dx,y+dy].join();
        if (left.has(k)) { queue.push(left.get(k)); left.delete(k); }
      }
    }
    assert.equal(left.size, 0);
  }
});
test('calendar includes leap day and the last analysis, skips plans', () => {
  const cal = calendar([{ id: 'a', series: { start: Date.parse('2024-03-01'), analysis: 21 } },
    { id: 'b', series: { start: Date.parse('2024-02-28'), analysis: 20 } }, { id: 'c' }]);
  assert.deepEqual([...cal.offsets], [['a', 2], ['b', 0]]);
  assert.equal(cal.end, 23);
});
test('status changes at the right end-of-day boundary', () => {
  const dates = { first: 0, lastEnroll: 3, lock: 6, analysis: 10 };
  assert.deepEqual([-1, 0, 3, 4, 6, 10].map(d => status(d, dates)),
    ['Startup', 'Enrolling', 'Enrolling', 'Follow-up', 'Data lock', 'Analysis done']);
});
test('tier uses the plan, never the eventual total', () => {
  assert.deepEqual([0, 25, 50, 89, 90, 105].map(n => tier(n, 100)), [0, 1, 2, 2, 3, 3]);
  assert.equal(tier(100, null), 0);
});
test('the copied study wins, missing area stays unassigned', () => {
  const cities = roster([{ id: 'p' }, { id: 'a', args: { therapeutic_area: 'CNS' } }, { id: 'b' }], { id: 'p', build: {} });
  assert.deepEqual(cities.map(c => c.country), ['Neurology/CNS', 'CNS', 'Unassigned']);
  assert.equal(cities[0].planned, false);
});

// A small made-up built study run through the real clock in built.js, so the portfolio's flags are compared with
// what the study panels apply. The site opens on 1 Jan 2024 (day 0); the file's last day is 31 Jan (day 30); the lock
// is day 37 and the analysis day 46. Review 1 is inside the file, the later one after its last day.
let csv;
async function builtStudy(laterReview) {
  const context = vm.createContext({ window: {} });
  vm.runInContext(await readFile(new URL('../built.js', import.meta.url), 'utf8'), context);
  const results = flag => `GroupLevel,GroupID,MetricID,Flag,Score,Numerator,Denominator\nSite,S1,kri0001,${flag},3,1,10\n`;
  const raw = {
    STUDY: 'studyid,num_plan_subj,phase\nTINY,2,P2\n',
    SITE: 'invid,site_active_dt,City,Country\nS1,2024-01-01,Here,There\n',
    SUBJ: 'subjid,invid,arm\nP1,S1,A\nP2,S1,B\n',
    ENROLL: 'subjid,invid,enroll_dt,enrollyn\nP1,S1,2024-01-03,Y\nP2,S1,2024-01-05,Y\n'
  };
  const snaps = { '2024-01-15': results(1), [laterReview]: results(2) };
  const study = {
    snapshotDate: '2024-01-31',
    history: [{ date: '2024-01-15', number: 1 }, { date: laterReview, number: 2 }],
    layers: [{ id: 'raw', tables: Object.keys(raw).map(id => ({ id })) }],
    table: (layer, id) => (layer === 'raw' && raw[id] ? { text: raw[id] } : null),
    at: date => snaps[date] && { table: (layer, id) => (layer === 'reporting' && id === 'Results' ? { text: snaps[date] } : null) }
  };
  csv = context.window.SimStudy.csv;
  return context.window.SimStudy.fromBuilt(study, {});
}
for (const [when, laterReview] of [['after the file\'s last day', '2024-02-10'], ['past the analysis', '2024-03-15']]) {
  test(`flags follow a review dated ${when} on the day the panels apply it`, async () => {
    const series = summarize(await builtStudy(laterReview), csv);
    assert.equal(series.days[14].flags.amber, 1);
    assert.equal(series.days[29].flags.red, 0);
    // built.js applies the later review on the file's last day, day 30
    for (const d of [30, 39, series.analysis]) assert.deepEqual([series.days[d].flags.red, series.days[d].flags.amber], [1, 0], `day ${d}`);
    assert.deepEqual(series.reviews.map(r => r.day), [14, 30]);
  });
}
test('each review is applied once: on its own day inside the file, on the last day if dated after it', async () => {
  const engine = await builtStudy('2024-02-10'), applied = [];
  while (!engine.done) { engine.step(); if (engine.reviews.length > applied.length) applied.push(engine.day); }
  assert.deepEqual(Array.from(engine.reviews, r => r.number), [1, 2]); // the engine's arrays are of the vm realm
  assert.deepEqual(applied, [14, 30]);
  assert.equal(engine.deliverables.find(x => x.key === 'reviews').count, 2);
  assert.equal(engine.news.filter(n => /^Risk review 2 /.test(n.text)).length, 1);
  // The study panels read the sites' flags; the portfolio's flags must match them on every day.
  const panels = await builtStudy('2024-02-10'), series = summarize(await builtStudy('2024-02-10'), csv);
  while (!panels.done) {
    panels.step();
    const flags = series.days[panels.day].flags;
    if (flags) assert.deepEqual([flags.red, flags.amber], [2, 1].map(f => panels.sites.filter(s => s.flag === f).length), `day ${panels.day}`);
  }
});
