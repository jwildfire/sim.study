// Host glue only. The two drawing modules receive plain data and navigation callbacks.
import { calendar } from './portfolio-data.js';
import { roster, summarize } from './portfolio-feed.js';
import { mount as mountMap } from './portfolio.js';
import { mount as mountCity } from './portfolio-city.js';

/** One session cache shared across map, city, and ordinary study views. */
export function createPortfolio({ sim, convert, onSelect, navigate }) {
  const api = sim.portfolio, view = {};
  let cities = roster([], api.pilot), listed = false, note = '', loading;
  let clock, host, handle, wanted, shown, lastDay, lastSite;

  async function load(city) {
    try {
      const pilot = city.id === api.pilot.id;
      city.raw = pilot ? await api.pilotStudy() : (await api.openListed(city.entry)).study;
      const engine = window.SimStudy.fromBuilt(city.raw, pilot ? window.SIM_STUDY_FILE : {});
      if (!engine.sites.length) throw Error('No sites');
      engine.cfg.listed = pilot ? null : city.id;
      const converted = convert(engine);
      if (converted.error) throw converted.error;
      city.study = converted.study;
      city.series = summarize(engine, window.SimStudy.csv);
      if (pilot) city.name = engine.cfg.id;
      city.phase = city.series.phase || city.phase;
      city.target = city.series.target ?? city.target;
    } catch (error) {
      city.error = String(error.message || error).replace(city.entry.name || city.id, '').trim() || 'Cannot open study';
    }
    update();
  }

  async function loadAll() {
    const pilot = cities[0];
    const local = load(pilot);
    try {
      cities = roster(await api.listStudies(), api.pilot).map(c => c.id === pilot.id ? pilot : c);
    } catch {
      note = 'Feed unavailable · copied pilot only';
    }
    listed = true;
    update();
    await local;
    // Limit concurrent decompressions. Give a linked city priority.
    const queue = cities.filter(c => c !== pilot && !c.planned);
    async function next() {
      while (queue.length) {
        const i = queue.findIndex(c => c.id === wanted);
        await load(queue.splice(Math.max(0, i), 1)[0]);
      }
    }
    await Promise.all([next(), next()]);
  }

  // Keep the map mounted under a city, including its camera, scope and terrain.
  let map, finish;
  function travel(city, screen, entering) {
    const point = map.anchor(city.id);
    const rect = host.getBoundingClientRect();
    const animations = [];
    map.root.inert = entering;
    screen.root.inert = !entering;
    function done() {
      if (finish !== done) return;
      finish = null;
      if (entering) map.root.hidden = true;
      else screen.destroy();
      for (const a of animations) a.cancel();
    }
    finish = done;
    if (!point?.width || !screen.root.animate ||
        host.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done();
      return;
    }
    const x = point.x + point.width/2 - rect.x - rect.width/2;
    const y = point.y + point.height/2 - rect.y - rect.height/2;
    const scale = Math.max(1.45, Math.min(5, rect.width/point.width));
    const timing = { duration: 560, easing: 'cubic-bezier(.38,.04,.17,1)', fill: 'both',
      direction: entering ? 'normal' : 'reverse' };
    animations.push(map.root.animate([
      { transform: 'none', opacity: 1 },
      { opacity: 1, offset: .5 },
      { transform: 'scale('+scale+') translate('+(-x)+'px,'+(-y)+'px)', opacity: 0 }
    ], timing));
    animations.push(screen.root.animate([
      { transform: 'translate('+x+'px,'+y+'px) scale('+(1/scale)+')', opacity: 0 },
      { opacity: 0, offset: .18 },
      { transform: 'none', opacity: 1 }
    ], timing));
    animations[1].onfinish = done;
  }

  function clear() {
    finish?.();
    if (shown) handle.destroy();
    map?.destroy();
    map = handle = shown = lastDay = lastSite = null;
  }

  function update() {
    if (!host) return;
    const ready = listed && cities.every(c => c.series || c.error || c.planned);
    Object.assign(clock, calendar(cities), { ready });
    if (ready) clock.turn = Math.min(clock.turn, clock.end);
    api.setTimeline(clock);
    const city = cities.find(c => c.id === wanted);
    const message = wanted && listed && !city ? 'Study absent from feed' : note;
    if (!map) map = mountMap(host, cities, { clock, navigate, view });
    map.refresh(cities, message || (ready ? '' : 'Loading studies…'));
    if (city?.series) {
      if (shown !== city) {
        finish?.();
        if (shown) handle.destroy();
        map.root.hidden = false;
        map.setDay(clock.turn);
        shown = city;
        lastSite = null;
        if (api.nowId() !== city.id) api.enter(city);
        handle = mountCity(host, city, { clock, back: () => navigate(null) });
        handle.on('select', onSelect);
        travel(city, handle, true);
      }
    } else {
      if (shown) {
        finish?.();
        map.root.hidden = false;
        map.setDay(clock.turn);
        travel(shown, handle, false);
        shown = null;
      }
      handle = map;
    }
    lastDay = null;
    frame();
  }

  function frame() {
    if (!handle) return;
    if (clock.turn !== lastDay) {
      lastDay = clock.turn;
      handle.setDay(lastDay);
    }
    if (shown && lastSite !== sim.sel) {
      lastSite = sim.sel;
      handle.select(lastSite == null ? null : { kind: 'site', id: sim.S.sites[lastSite]?.id });
    }
  }

  return {
    show(el, id) {
      host = el;
      wanted = id;
      if (!clock) {
        const offset = calendar(cities).offsets.get(api.nowId()) || 0;
        clock = { turn: sim.S.kind === 'built' ? Math.max(0, sim.S.day) + offset : 0 };
      }
      update();
      loading ||= loadAll();
    },
    frame,
    hide() {
      clear();
      host = null;
      if (clock) api.setTimeline(null);
      clock = null;
      view.key = null;
    },
    get day() { return lastDay; }
  };
}
