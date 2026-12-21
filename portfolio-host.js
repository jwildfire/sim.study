// Host glue only. The two drawing modules receive plain data and navigation callbacks.
import { calendar, roster, summarize } from './portfolio-data.js';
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

  function clear() {
    handle?.destroy();
    handle = shown = lastDay = lastSite = null;
  }

  function update() {
    if (!host) return;
    const ready = listed && cities.every(c => c.series || c.error || c.planned);
    Object.assign(clock, calendar(cities), { ready });
    if (ready) clock.turn = Math.min(clock.turn, clock.end);
    api.setTimeline(clock);
    const city = cities.find(c => c.id === wanted);
    if (city?.series) {
      if (shown !== city) {
        clear();
        shown = city;
        if (api.nowId() !== city.id) api.enter(city);
        handle = mountCity(host, city, { clock, back: () => navigate(null) });
        handle.on('select', onSelect);
      }
    } else {
      const message = wanted && listed && !city ? 'Study absent from feed' : note;
      if (!handle) handle = mountMap(host, cities, { clock, navigate, view });
      handle.refresh(cities, message || (ready ? '' : 'Loading studies…'));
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
      clear();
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
