import test from 'node:test';
import assert from 'node:assert/strict';
import { layout, calendar, tier, status, roster } from '../portfolio-data.js';

test('placement is deterministic, proportional and connected through row turns', () => {
  const cities = Array.from({ length: 47 }, (_, i) => ({ id: String(i), country: String(i % 5) }));
  const map = layout(cities);
  assert.deepEqual(layout(cities.reverse()), map);
  assert.equal(new Set(map.blocks.map(b => [b.x, b.y].join())).size, cities.length);
  assert.equal(map.blocks.filter(b => b.banner).length, 5);
  map.blocks.forEach((b, i) => {
    if (b.banner) return;
    const a = map.blocks[i - 1];
    assert.equal(a.country, b.country);
    assert.equal(Math.abs(a.x - b.x) + Math.abs(a.y - b.y), 1);
  });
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
