import { status } from './vendor/study.machine/portfolio/index.js';

/** Normalize both feed formats. The copied pilot wins over its online twin. */
export function roster(entries, pilot) {
  const all = new Map(entries.map(entry => [entry.id, entry]));
  all.set(pilot.id, pilot);
  return Array.from(all.values(), entry => {
    const a = { ...entry.settings, ...entry.facts, ...entry.args };
    return {
      entry, id: entry.id, name: a.study || a.name || entry.name || entry.id,
      country: entry === pilot ? 'Neurology/CNS' : a.therapeutic_area || a.area || 'Unassigned',
      phase: a.phase, target: a.participants ?? a.num_plan_subj ?? a.n_participants,
      sites: a.sites ?? a.num_sites ?? a.n_sites, months: a.months ?? a.n_months,
      planned: !entry.build
    };
  });
}

/** Step an independent copy of the page replay once. Keep only scalar counts and dates. */
export function summarize(engine, csv) {
  const start = engine.dateOf(0).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(engine.last)) throw Error('Missing study dates');
  const plan = csv(engine.study.table('raw', 'STUDY')?.text || '')[0] || {};
  const sites = engine.sites.map(s => ({ day: s.actDay, name: s.id }));
  const has = name => engine.study.layers.some(l => l.id === 'raw' && l.tables.some(t => t.id === name));
  const [ae, pd, comp] = ['AE', 'PD', 'STUDCOMP'].map(has);
  const days = [], reviews = [];
  let latest = null, lastEnroll = null, applied = engine.reviews.length;
  while (!engine.done) {
    engine.step();
    const d = engine.day;
    if (engine.nRand > (days[d - 1]?.enrolled || 0)) lastEnroll = d;
    // A review the engine appended today. Its own date can be later: one dated after the file's last day is applied then.
    if (engine.reviews.length > applied) {
      applied = engine.reviews.length;
      reviews.push({ day: d });
      const r = engine.reviews.at(-1);
      latest = engine.sites.some(s => s.kri) ? {
        red: r.red, amber: r.amber, reviewed: engine.sites.filter(s => s.kri).length,
        bySite: new Map(engine.sites.filter(s => s.flag).map(s => [s.id, s.flag]))
      } : null;
    }
    const daily = engine.daily.at(-1);
    days.push({
      enrolled: engine.nRand, sites: daily.sites, flags: latest,
      ae: ae ? daily.ae : null, pd: pd ? daily.pd : null,
      withdrawals: comp ? engine.sites.reduce((n, s) => n + s.dropped, 0) : null
    });
  }
  const lock = engine.deliverables.find(x => x.key === 'lock').day;
  const dates = { first: sites[0].day, lastEnroll, lock, analysis: engine.day };
  days.forEach((row, d) => { row.status = status(d, dates); });
  return { ...dates, days, sites, reviews, start, target: +plan.num_plan_subj || null, phase: engine.cfg.phase };
}
