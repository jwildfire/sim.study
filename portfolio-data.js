// Whole UTC days, so daylight saving never shifts a city.
const DAY = 86400000;

/** Calendar bounds and local day zero for each reachable study. */
export function calendar(cities) {
  const ready = cities.filter(c => c.series);
  if (!ready.length) return { start: null, end: 0, offsets: new Map() };
  const start = Math.min(...ready.map(c => c.series.start));
  const offsets = new Map(ready.map(c => [c.id, (c.series.start - start) / DAY]));
  const end = Math.max(...ready.map(c => offsets.get(c.id) + c.series.analysis));
  return { start, end, offsets };
}

/** Four sizes at 0, 25, 50 and 90 percent. Missing targets stay small. */
export function tier(enrolled, target) {
  const share = target > 0 ? enrolled / target : 0;
  return share >= .9 ? 3 : share >= .5 ? 2 : share >= .25 ? 1 : 0;
}

/** The last enrollment still belongs to the enrolling period. */
export function status(day, { first, lastEnroll, lock, analysis }) {
  if (day >= analysis) return 'Analysis done';
  if (day >= lock) return 'Data lock';
  if (day < first) return 'Startup';
  return lastEnroll != null && day > lastEnroll ? 'Follow-up' : 'Enrolling';
}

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
  let latest = null, lastEnroll = null;
  while (!engine.done) {
    engine.step();
    const d = engine.day;
    if (engine.nRand > (days[d - 1]?.enrolled || 0)) lastEnroll = d;
    if (engine.gsm?.day === d) {
      reviews.push({ day: d });
      const r = engine.reviews.at(-1);
      latest = engine.sites.some(s => s.kri) ? {
        red: r.red, amber: r.amber,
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

/** A future city has no activity yet. Completed studies hold their final counts. */
export function snapshot(series, day) {
  return day < 0 ? { enrolled: 0, sites: 0, status: 'Startup', flags: null, ae: 0, pd: 0, withdrawals: 0 }
    : series.days[Math.min(day, series.analysis)];
}

/** A stable seed for terrain and placement, independent of network completion order. */
export function seed(key) {
  let n = 2166136261;
  for (const c of key) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}

/** Stagger the settlements along alternating bands, then flood the hex mesh
 * from a connected spine through each country. The jitter is tied to study IDs. */
export function layout(cities) {
  const columns = Math.max(1, Math.round(Math.sqrt(cities.length * 1.42)));
  const rows = Math.ceil(cities.length / columns);
  const width = columns*252 + 108, height = rows*230 + 84;
  const groups = new Map(), blocks = [];
  const order = (a,b) => seed(a)-seed(b) || (a < b ? -1 : a > b ? 1 : 0);
  for (const city of cities) {
    if (!groups.has(city.country)) groups.set(city.country, []);
    groups.get(city.country).push(city);
  }
  let index = 0;
  [...groups.keys()].sort(order).forEach((country,color) => {
    groups.get(country).sort((a,b) => order(a.id,b.id)).forEach(({ id },i) => {
      const band = Math.floor(index/columns), k = index++ % columns;
      const n = Math.min(columns,cities.length-band*columns);
      const slot = band%2 ? n-1-k : k;
      const x = width/2 + (slot-(n-1)/2)*252 + (columns===1 ? 0 : (band%2 ? 32 : -32) + seed(id+'x')%42-21);
      const y = band*230 + 150 + (rows===1 ? 0 : 30*Math.sin(slot*2.5+band*1.8) + seed(id+'y')%23-11);
      blocks.push({ id, country, color, banner:i===0, x, y });
    });
  });
  const mesh = new Map(), queue = [];
  for (let j=1; j*21<height-8; j++) {
    for (let i=1; i*24<width-12; i++) {
      const x=i*24+(j%2)*12, y=j*21;
      mesh.set(x+','+y, { x,y, noise:seed(x+':'+y)%100 });
    }
  }
  function claim(tile,b,distance) {
    if (!tile || tile.block) return;
    tile.block=b;
    tile.distance=distance;
    queue.push(tile);
  }
  blocks.forEach((b,i) => {
    const a = b.banner ? b : blocks[i-1];
    const steps = Math.max(1, Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/6));
    for (let k=0;k<=steps;k++) {
      const x=a.x+(b.x-a.x)*k/steps, y=a.y+(b.y-a.y)*k/steps;
      const j=Math.round(y/21), dx=(j%2)*12;
      claim(mesh.get((Math.round((x-dx)/24)*24+dx)+','+j*21),b,0);
    }
  });
  for (const tile of queue) {
    tile.neighbors = [[12,-21],[24,0],[12,21],[-12,21],[-24,0],[-12,-21]].map(([dx,dy]) => {
      const near=mesh.get((tile.x+dx)+','+(tile.y+dy));
      if (near && (tile.distance < 3 + near.noise/32 || (tile.distance < 5 && Math.sin(near.x/60+near.y/87) > .45))) claim(near,tile.block,tile.distance+1);
      return near;
    });
  }
  const tiles = queue.map(t => ({
    x:t.x, y:t.y, color:t.block.color, noise:t.noise,
    edges:t.neighbors.map(n => n?.block?.color ?? -1)
  }));
  return { width,height,blocks,tiles };
}
