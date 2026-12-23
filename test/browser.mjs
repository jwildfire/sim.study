// browser.mjs: checks of the page in a real browser.
//
//   PLAYWRIGHT_FROM=/path/with/node_modules/ CHROME=/path/to/chromium node test/browser.mjs [--all | --offline]
//
// It serves this folder, opens the page and plays the copied pilot study to its
// fourth monthly review. Then it opens the Hepatic Safety Explorer and checks
// that the chart shows every participant. v0.3.3 showed none: the chart looked
// for its own names for the liver tests and the study uses others.
//
// Then it plays the scenario in scenarios/ through from its address, with the
// right answers and one wrong one. SHOTS=/a/folder saves a picture of each step.
//
// --all also fetches every built study on study.builder's list (needs the
// network) and makes the same check at each study's last review. A study
// with no ALT or no bilirubin must say so in words where the chart would be.
//
// Then study.machine's views. Each view at its own address (#<id>-view) for the
// pilot study, in the city's place: at 1280 by 800 in light and dark and at 390 by
// 844, it must draw, follow the page's clock, and log no error and make no request
// outside the test server. Then the View menu, Play, a study switch, selection
// both ways, a chart over the view, the data's last day, Back and the default view
// (Classic city); a link and a reload; a study the views cannot read; the made-up
// trial's panel over the page on sim.data's example study (its links, Back, Close,
// Escape, Space, Tab, clock); an unknown view.
//
// Then the top bar: the tape deck's keys, their order and names; the Speed and View
// menus (mouse and keyboard); the bar on one line at 1280; the finished state;
// Restart; Back one day, which must give exactly what stepping forward gives, for
// the pilot study and for the made-up trial; where New trial and Autopilot went.
//
// Then the day bar (the readout as a slider): N for the pilot study and the
// made-up trial against a fresh copy stepped to its end, and N worked out again
// when Autopilot is switched; "Day X of N", the bar's width against day/N, the
// date in the tooltip, the colors' contrast; dragging the handle forward and back,
// a click and a tap that jump, a touch drag; each key; nothing moving before
// day 0; the tab kept through a drag past the end; a drag a pixel at a time
// across a phase change that never goes back; no phase while a day is aimed at;
// that a seek back then forward shows what stepping shows (the HQ tab, the news,
// the counts, the view); the bar held during a guided case; the seek times
// (printed; the pilot's under a second); and the bar at 1280 in light and dark, on
// one line, and at 390 by 844 and 360 by 780, every phase whole.
// --all also draws one built study from study.builder's list.

import { createRequire } from 'module';
import path from 'path';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { serve } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.PLAYWRIGHT_FROM || ROOT + '/');
const { chromium } = require('playwright-core');
const ALL = process.argv.includes('--all');
// --offline: no request is let through but those to the local test server (data: and blob: addresses still work),
// so the run depends on this folder alone. The Study
// menu then lists the copied study and the made-up trial, as it does for anyone with no network.
const OFFLINE = process.argv.includes('--offline');
if (ALL && OFFLINE) { console.error('--all needs the network; --offline cuts it. Pick one.'); process.exit(2); }

let failed = 0;
const check = (ok, what) => { console.log((ok ? '✓ ' : '✗ ') + what); if (!ok) failed++; };

// Runs in the page: open the hepatic chart on the rows as of the clock's date and report what it shows.
const hepatic = async () => {
  const sim = window.__sim;
  const people = new Set(sim.S.rows('adam', 'ADLB').map((r) => r.USUBJID)).size;
  const chart = sim.openViz('hepExplorer');
  await new Promise((r) => setTimeout(r, 800));
  const body = document.getElementById('vizBody');
  const none = body.querySelector('#vizNone');
  if (none) return { study: sim.S.cfg.id, day: sim.S.day, people, none: none.textContent };
  const line = [...body.querySelectorAll('span')].map((e) => e.textContent).find((t) => /participants shown/.test(t)) || '';
  const m = /(\d+) of (\d+) participants shown/.exec(line);
  // A drawn point leaves ink: count the canvas pixels that are not blank.
  const canvas = body.querySelector('canvas'); let ink = 0;
  if (canvas) { const px = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; for (let i = 3; i < px.length; i += 4) if (px[i]) ink++; }
  return { study: sim.S.cfg.id, day: sim.S.day, people, shown: m ? +m[1] : -1, of: m ? +m[2] : -1, returned: !!chart, ink, line };
};

const server = await serve(ROOT);
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const newPage = async (options) => { const p = await browser.newPage(options); if (OFFLINE) { const own = new URL(server.url).origin; await p.route(() => true, (r) => { const u = r.request().url(); return /^(data|blob):/.test(u) || new URL(u).origin === own ? r.continue() : r.abort(); }); } return p; };
try {
  const page = await newPage({ viewport: { width: 1200, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url + '#about=off');
  await page.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);

  await page.evaluate(() => { const sim = window.__sim; let n = 0; while (sim.S.day < 91 && n++ < 500) sim.tick(); });
  const pilot = await page.evaluate(hepatic);
  check(pilot.day === 91 && pilot.people > 0, `${pilot.study}: played to day 91, ${pilot.people} participants with lab rows`);
  check(pilot.returned, 'openViz returns the chart it made');
  check(pilot.shown === pilot.people && pilot.shown > 0, `hepatic chart shows ${pilot.shown} of ${pilot.people} participants ("${pilot.line}")`);
  check(pilot.ink > 500, `the chart's canvas is drawn on (${pilot.ink} pixels)`);

  // The card a shared link shows: the tags are in the head, and the picture they name is in the repository at 1200 by 630.
  {
    const card = await page.evaluate(async () => {
      const get = (k) => (document.querySelector(`meta[property="${k}"], meta[name="${k}"]`) || {}).content || '';
      const image = get('og:image'), img = new Image();
      img.src = image.split('/').pop();
      await img.decode().catch(() => {});
      return { title: get('og:title'), text: get('og:description'), image, kind: get('twitter:card'), w: img.naturalWidth, h: img.naturalHeight };
    });
    check(card.title && card.text && card.kind === 'summary_large_image', `link card: a title, a description and the large picture kind ("${card.title}")`);
    check(/^https:\/\/jwildfire\.github\.io\/sim\.study\//.test(card.image) && card.w === 1200 && card.h === 630, `link card: the picture has a full https address and is ${card.w} by ${card.h}`);
  }

  // ---- Data cleaning and the protocol, on a small study that has queries, data entry and data changes ----
  // test/fixtures/queries-study.json is a few dozen rows of study.builder's monitoring preset (test/fixtures/make-queries-study.mjs
  // makes it). The expected counts are worked out here, from the fixture's own rows, and compared with what the page counts on
  // every day: a row is on the clock the day it could first exist (a query: raised; data entry: visit day plus its lag; a data
  // change: the entry day of its form) and a closed query closes `queryage` days after it was raised.
  {
    const fx = JSON.parse(readFileSync(path.join(ROOT, 'test/fixtures/queries-study.json'), 'utf8'));
    const rowsOf = (id) => { const [h, ...rs] = fx.study.layers[0].tables.find((t) => t.id === id).text.trim().split('\n').map((l) => l.slice(1, -1).split('","')); return rs.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
    const ms = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10));
    const t0 = ms(rowsOf('SITE')[0].site_active_dt), dayOf = (d) => Math.max(0, Math.round((ms(d) - t0) / 864e5));
    const LAST = dayOf(fx.study.snapshot_date), cap = (d) => Math.min(d, LAST);
    const Q = rowsOf('QUERY'), E = rowsOf('DATAENT'), C = rowsOf('DATACHG');
    const entryDay = (r) => { const e = E.find((x) => x.subject_nsv === r.subject_nsv && x.visnam === r.visnam && x.form === r.form && x.visit_date === r.visit_date); return cap(dayOf(e.visit_date) + +e.data_entry_lag); };
    const exp = (d) => ({ QUERY: Q.filter((r) => cap(dayOf(r.created)) <= d).length,
      closed: Q.filter((r) => r.querystatus === 'Closed' && cap(dayOf(r.created) + +r.queryage) <= d).length,
      DATAENT: E.filter((r) => cap(dayOf(r.visit_date) + +r.data_entry_lag) <= d).length,
      DATACHG: C.filter((r) => +r.n_changes > 0 && entryDay(r) <= d).length,
      byVisitDay: E.filter((r) => cap(dayOf(r.visit_date)) <= d).length });
    const want = Array.from({ length: LAST + 4 }, (_, d) => exp(d));
    const cp = await newPage({ viewport: { width: 1280, height: 810 } });
    const cerrors = []; cp.on('pageerror', (e) => cerrors.push(e.message));
    await cp.goto(server.url + '#about=off');
    await cp.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
    const pilotText = await cp.evaluate(() => { const sim = window.__sim; sim.seek(60); sim.tab = 'clean'; sim.render(); return document.getElementById('panel').innerText.replace(/\s+/g, ' ').trim(); });
    const pilotHQ = await cp.evaluate(() => { const sim = window.__sim; sim.tab = 'over'; sim.render(); const P = document.getElementById('panel'); return { heads: [...P.querySelectorAll('h3')].map((h) => h.textContent), text: P.innerText, visits: sim.S.visits.length, sum: [...P.querySelectorAll('details summary')].map((x) => x.textContent), open: [...P.querySelectorAll('details')].map((x) => x.open) }; });
    // the fixture, played forward a day at a time
    const fwd = await cp.evaluate(async (last) => {
      const sim = window.__sim, study = await window.StudyBuilder.openStudy(await (await fetch('/test/fixtures/queries-study.json')).json());
      await sim.start('built', null, study, 'fixture-queries');
      const rows = [];
      for (let n = 0; n < last + 4; n++) { sim.tick(); const S = sim.S; rows.push({ day: S.day, QUERY: S.total.QUERY, closed: S.qClosed, open: S.openQ, DATAENT: S.total.DATAENT, DATACHG: S.total.DATACHG }); }
      return { rows, forms: sim.S.forms.map((f) => f[0]), cuts: sim.S.cuts.map((c) => [c.day, c.qo, c.qc, c.open]) };
    }, LAST);
    check(['QUERY', 'DATAENT', 'DATACHG'].every((k) => fwd.forms.includes(k)), `data cleaning: the study with queries lists its query, data-entry and data-change tables (${fwd.forms.join(', ')})`);
    const bad = fwd.rows.map((r, d) => ['QUERY', 'closed', 'DATAENT', 'DATACHG'].filter((k) => r[k] !== want[d][k]).map((k) => `day ${d} ${k} ${r[k]} not ${want[d][k]}`)).flat();
    check(fwd.rows.length === LAST + 4 && bad.length === 0, `data cleaning: on each of ${LAST + 4} days the counts of queries raised, queries closed, data entry and data changes are those worked out from the rows` + (bad.length ? ` (${bad.slice(0, 3).join('; ')})` : ''));
    const end = want[LAST];
    check(end.QUERY === Q.length && end.closed === Q.filter((r) => r.querystatus === 'Closed').length && end.DATAENT === E.length && end.DATACHG === C.filter((r) => +r.n_changes > 0).length && fwd.rows.slice(LAST).every((r) => r.QUERY === end.QUERY && r.closed === end.closed && r.DATAENT === end.DATAENT && r.DATACHG === end.DATACHG),
      `data cleaning: on the last day every row is in (${end.QUERY} queries, ${end.closed} closed; ${end.DATAENT} data entries; ${end.DATACHG} data changes of ${C.length} rows, the rest recording none) and it stays so after`);
    const early = want.findIndex((w, d) => w.DATAENT < w.byVisitDay && d < LAST);
    check(early >= 0 && fwd.rows.every((r, d) => r.DATAENT <= want[d].byVisitDay), `data cleaning: a data entry is counted on its entry day, visit day plus its lag, not on its visit day (day ${early}: ${early >= 0 ? fwd.rows[early].DATAENT : '–'} entries, ${early >= 0 ? want[early].byVisitDay : '–'} visits dated)`);
    const midClose = Q.filter((r) => r.querystatus === 'Closed' && dayOf(r.created) + +r.queryage < LAST).length;
    check(midClose > 0 && fwd.rows.every((r) => r.open >= 0 && r.open === r.QUERY - r.closed) && fwd.rows[LAST].open === Q.length - end.closed && fwd.rows[LAST].open > 0 && fwd.rows.some((r, d) => d && r.open < fwd.rows[d - 1].open),
      `data cleaning: ${midClose} queries close before the last day, the open count goes down on the days they close, and open and answered queries stay open (${fwd.rows[LAST].open} open on the last day)`);
    check(fwd.cuts.every(([d, qo, qc, open]) => open === fwd.rows[d].open && qc === fwd.rows[d].closed - (d ? fwd.rows[d - 1].closed : 0) && qo === fwd.rows[d].QUERY - (d ? fwd.rows[d - 1].QUERY : 0)), 'data cleaning: each daily cut says how many queries were raised and closed that day, and how many were open');
    // seek forward and back, and Back: the same numbers as playing forward, in the counts and on the panel
    const panelAt = (d, how) => cp.evaluate(({ d, how }) => { const sim = window.__sim; if (how === 'back') { sim.seek(d + 1); sim.back(); } else sim.seek(d); sim.tab = 'clean'; sim.render();
      const P = document.getElementById('panel'), rows = [...P.querySelectorAll('table tr')].slice(1).map((r) => [...r.children].map((c) => c.textContent));
      return { day: sim.S.day, stats: Object.fromEntries([...P.querySelectorAll('.stat')].map((s) => [s.querySelector('span').textContent, +s.querySelector('b').textContent])), rows: Object.fromEntries(rows.map((r) => [r[1], +r[3]])), none: /Nothing to clean/.test(P.textContent), chart: !!P.querySelector('canvas#cq') }; }, { d, how });
    const seekBad = [];
    for (const [d, how] of [[LAST, 'seek'], [3, 'seek'], [100, 'seek'], [40, 'back'], [LAST + 2, 'seek'], [0, 'seek'], [77, 'seek'], [LAST - 1, 'back'], [12, 'seek']]) {
      const g = await panelAt(d, how), w = want[d];
      const ok = g.day === d && !g.none && g.chart && g.stats['queries raised'] === w.QUERY && g.stats['queries closed'] === w.closed && g.stats['open now'] === w.QUERY - w.closed && g.rows['QUERY.csv'] === w.QUERY && g.rows['DATAENT.csv'] === w.DATAENT && g.rows['DATACHG.csv'] === w.DATACHG;
      if (!ok) seekBad.push(`${how} ${d}: ${JSON.stringify(g)} wanted ${JSON.stringify(w)}`);
    }
    check(seekBad.length === 0, 'data cleaning: after a seek forward, a seek back and Back, the panel shows the counts that playing forward gives (raised, closed, open, the three tables, the open-queries chart)' + (seekBad.length ? ` (${seekBad[0].slice(0, 300)})` : ''));
    check(pilotText === 'Data cleaning Queries raised and answered, data entry and data changes. Nothing to clean in this study file. It was built without the query, data-entry and data-change tables, which gsm.datasim can make. A study built with them fills this department.', `data cleaning: the pilot study has none of these tables and its panel reads as before ("${pilotText.slice(0, 60)}…")`);
    // the protocol, on the HQ tab
    const hq = (without) => cp.evaluate(async (without) => {
      const sim = window.__sim, json = await (await fetch('/test/fixtures/queries-study.json')).json();
      if (without) { json.settings.protocol = null; json.settings.efficacy = null; }
      const study = await window.StudyBuilder.openStudy(json);
      await sim.start('built', null, study, 'fixture-hq'); sim.seek(40); sim.tab = 'over'; sim.render();
      const P = document.getElementById('panel');
      return { heads: [...P.querySelectorAll('h3')].map((h) => h.textContent), text: P.textContent, imgs: P.querySelectorAll('img').length, bolds: [...P.querySelectorAll('b')].filter((b) => b.textContent === 'bold').length, xss: window.__protocolXss === undefined,
        details: [...P.querySelectorAll('details')].map((d) => [d.open, d.querySelector('summary').textContent]), tables: [...P.querySelectorAll('table')].map((t) => t.rows.length), visits: sim.S.visits.map((v) => [v.n, v.d]), deliv: sim.S.deliverables.find((x) => x.key === 'protocol').status };
    }, without);
    const hf = await hq(false), proto = fx.settings.protocol;
    check(hf.heads.includes('Protocol') && hf.text.includes('Title. ' + proto.title) && proto.title.includes('<img'), 'protocol: the HQ tab shows the protocol\'s title as the file has it, its HTML as text');
    check(hf.imgs === 0 && hf.bolds === 0 && hf.xss && hf.text.includes('Week 2 <b>bold</b>') && hf.text.includes('<img src=x onerror='), 'protocol: HTML in the title and a visit name is shown as text: no image, no bold, no script ran');
    const sched = hf.details.find((d) => /Visit schedule/.test(d[1]));
    check(!!sched && sched[0] === false && sched[1] === `Visit schedule · ${proto.visits.length} visits` && hf.tables.includes(proto.visits.length + 1), `protocol: the ${proto.visits.length}-visit schedule is a table of name, day and window, folded away until opened`);
    check(!/Arms\./.test(hf.text.slice(hf.text.indexOf('Protocol'))) && hf.details.some((d) => /Objectives and endpoints · 2 objectives/.test(d[1]) && d[0] === false), 'protocol: the arms are not listed a second time, and the objectives and endpoints are folded away');
    check(hf.visits.length === proto.visits.length && hf.visits[1][0] === proto.visits[1].name && hf.visits[1][1] === proto.visits[1].day && hf.deliv === 'done', `protocol: the study's own visit list holds the protocol's ${hf.visits.length} visits`);
    check(pilotHQ.heads.includes('Protocol') && /Title\. LZZT/.test(pilotHQ.text) && /Xanomeline High Dose/.test(pilotHQ.text) && pilotHQ.visits === 16 && pilotHQ.sum.some((x) => /Visit schedule · 16 visits/.test(x)) && pilotHQ.open.every((o) => !o), `protocol: the pilot study's HQ tab shows its title ("LZZT", as the file has it), arms and ${pilotHQ.visits}-visit schedule`);
    const none = await hq(true);
    check(!none.heads.includes('Protocol') && none.visits.length === 0 && none.deliv === 'missing' && !/Visit schedule|Objectives and endpoints/.test(none.text), 'protocol: a study with no protocol shows no Protocol part and keeps no visit list');
    // an opened section stays open while the clock runs (the panel is built afresh on every render), and keeps the keyboard focus
    await cp.evaluate(async () => { const sim = window.__sim, study = await window.StudyBuilder.openStudy(await (await fetch('/test/fixtures/queries-study.json')).json()); await sim.start('built', null, study, 'fixture-open'); sim.seek(3); sim.tab = 'over'; sim.render(); });
    await cp.click('#panel summary:has-text("Visit schedule")'); await cp.click('#panel summary:has-text("Objectives and endpoints")');
    await cp.focus('#panel summary:has-text("Objectives and endpoints")');
    const dayBefore = await cp.evaluate(() => window.__sim.S.day);
    await cp.keyboard.press('Enter'); await cp.waitForTimeout(150); await cp.keyboard.press('Enter'); await cp.waitForTimeout(150); // closes and opens it again by keyboard
    await cp.evaluate(() => { document.getElementById('play').click(); });
    await cp.waitForTimeout(1600);
    const kept = await cp.evaluate(() => ({ day: window.__sim.S.day, open: [...document.querySelectorAll('#panel details')].map((d) => d.open), focus: document.activeElement.textContent }));
    check(kept.day > dayBefore + 1 && kept.open.length === 2 && kept.open.every(Boolean) && /^Objectives and endpoints/.test(kept.focus), `protocol: the schedule and the objectives, opened, are still open after the clock ran from day ${dayBefore} to ${kept.day}, and the keyboard focus is still on the summary`);
    await cp.click('#panel summary:has-text("Visit schedule")'); await cp.waitForTimeout(700);
    check(await cp.evaluate(() => [...document.querySelectorAll('#panel details')].map((d) => d.open).join()) === 'false,true', 'protocol: closing one section keeps it closed while the clock runs, and the other stays open');
    await cp.evaluate(async () => { const study = await window.StudyBuilder.openStudy(await (await fetch('/test/fixtures/queries-study.json')).json()); await window.__sim.start('built', null, study, 'fixture-other'); window.__sim.tab = 'over'; window.__sim.render(); });
    check(await cp.evaluate(() => [...document.querySelectorAll('#panel details')].every((d) => !d.open)), 'protocol: opening another study folds the sections again');

    // the protocol part is not rebuilt while the clock runs: scrolling, mouse presses and the Space key behave as on any page
    await cp.evaluate(async () => { const sim = window.__sim, study = await window.StudyBuilder.openStudy(await (await fetch('/test/fixtures/queries-study.json')).json()); await sim.start('built', null, study, 'fixture-keys'); sim.seek(3); sim.tab = 'over'; sim.render(); });
    await cp.click('#panel summary:has-text("Visit schedule")');
    await cp.focus('#panel summary:has-text("Objectives and endpoints")'); // below the opened schedule, out of view when the panel is at the top
    await cp.evaluate(() => { const P = document.getElementById('panel'); P.scrollTop = P.scrollHeight; P.scrollTop = 0; document.getElementById('play').click(); });
    await cp.waitForTimeout(1300);
    const scrolled = await cp.evaluate(() => ({ top: document.getElementById('panel').scrollTop, max: document.getElementById('panel').scrollHeight - document.getElementById('panel').clientHeight, day: window.__sim.S.day }));
    check(scrolled.max > 100 && scrolled.top === 0 && scrolled.day > 3, `protocol: with a section open and the clock running, the panel stays scrolled to the top (scrollTop ${scrolled.top} of ${scrolled.max}, day ${scrolled.day})`);
    const states = [];
    for (let k = 0; k < 6; k++) { await cp.click('#panel summary:has-text("Objectives and endpoints")', { delay: 150 }); await cp.waitForTimeout(60); states.push(await cp.evaluate(() => [...document.querySelectorAll('#panel details')].find((d) => /^Objectives/.test(d.querySelector('summary').textContent)).open)); }
    check(states.join() === 'true,false,true,false,true,false', `protocol: a mouse press held 150 ms on a summary opens or closes the section every time while the clock runs (${states.join(' ')})`);
    await cp.evaluate(() => { document.getElementById('play').click(); }); // pause
    const sp0 = await cp.evaluate(() => ({ day: window.__sim.S.day, playing: document.getElementById('play').getAttribute('aria-label') }));
    await cp.focus('#panel summary:has-text("Visit schedule")');
    const wasOpen = await cp.evaluate(() => document.querySelector('#panel details').open);
    await cp.keyboard.press('Space'); await cp.waitForTimeout(700);
    const sp1 = await cp.evaluate(() => ({ day: window.__sim.S.day, playing: document.getElementById('play').getAttribute('aria-label'), open: document.querySelector('#panel details').open }));
    check(sp0.playing === 'Play' && sp1.playing === 'Play' && sp1.day === sp0.day && sp1.open !== wasOpen, 'protocol: Space on a summary opens or closes the section and does not start the clock');
    // an odd number in a lag or an age never stops a study opening
    const odd = await cp.evaluate(async (last) => {
      const sim = window.__sim, json = await (await fetch('/test/fixtures/queries-study.json')).json(), vals = ['-1', '2.5', '-9999', 'abc', '', '0', '7'];
      for (const [id, col] of [['DATAENT', 'data_entry_lag'], ['QUERY', 'queryage']]) {
        const t = json.study.layers[0].tables.find((x) => x.id === id), lines = t.text.trim().split('\n'), at = lines[0].slice(1, -1).split('","').indexOf(col);
        t.text = lines.map((l, i) => { if (!i) return l; const c = l.slice(1, -1).split('","'); c[at] = vals[i % vals.length]; return '"' + c.join('","') + '"'; }).join('\n') + '\n';
      }
      const study = await window.StudyBuilder.openStudy(json); await sim.start('built', null, study, 'fixture-odd');
      const rows = []; for (let n = 0; n < last + 4; n++) { sim.tick(); const S = sim.S; rows.push([S.total.QUERY, S.qClosed, S.openQ, S.total.DATAENT]); }
      return { kind: sim.S.kind, rows };
    }, LAST);
    check(odd.kind === 'built' && odd.rows[LAST][0] === Q.length && odd.rows[LAST][3] === E.length && odd.rows.every((r) => r[2] >= 0 && r[1] <= r[0]), 'data cleaning: a negative, fractional or non-numeric lag or age (-1, 2.5, -9999, text, nothing) does not stop the study opening, and no query closes before it was raised');
    // the sites that sent data are named on a day with only data-entry rows
    const levels = await cp.evaluate(async () => {
      // the pilot as a fuller study.builder file would give it: metrics by country and for the study, and a site risk score
      const sim = window.__sim, csv = window.SimStudy.csv; await sim.start('built'); const study = sim.S.study;
      const more = (text) => { const rows = csv(text), heads = Object.keys(rows[0]), q = (v) => '"' + String(v === undefined ? '' : v).replace(/"/g, '""') + '"';
        const add = [['Analysis_cou0001', 'Country'], ['Analysis_qtl0002', 'Study'], ['Analysis_srs0001', 'Site']].map(([id, level]) => Object.assign({}, rows[0], { MetricID: id, GroupLevel: level }));
        return [heads.map(q).join(',')].concat(rows.concat(add).map((r) => heads.map((h) => q(r[h])).join(','))).join('\n'); };
      const wrap = (s) => new Proxy(s, { get: (o, k) => { if (k === 'table') return (l, id) => { const x = o.table(l, id); return x && l === 'reporting' && id === 'Metrics' ? { text: more(x.text) } : x; };
        if (k === 'at') return (d) => { const x = o.at(d); return x && wrap(x); }; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; } });
      const run = (s) => { const E = window.SimStudy.fromBuilt(s, window.SIM_STUDY_FILE); while (E.day < 40) E.step(); return { ids: E.gsm.metrics.map((m) => m.MetricID), news: E.news.filter((x) => /Risk review/.test(x.text)).map((x) => x.text), flags: E.sites.map((x) => x.flag) }; };
      return { rows: csv(more(study.table('reporting', 'Metrics').text)).length, plain: run(study), fuller: run(wrap(study)) };
    });
    check(levels.rows === 11 && levels.plain.ids.length === 8 && JSON.stringify(levels.plain) === JSON.stringify(levels.fuller), `a study file with country, study and risk-score metrics shows its site metrics only (${levels.plain.ids.length} and ${levels.fuller.ids.length})`);
    const only = fwd.cuts.length && await cp.evaluate(async () => { const sim = window.__sim, study = await window.StudyBuilder.openStudy(await (await fetch('/test/fixtures/queries-study.json')).json()); await sim.start('built', null, study, 'fixture-sites'); let n = 0; while (sim.S.day < 200 && n++ < 400) sim.tick();
      return sim.S.cuts.filter((c) => c.DATAENT > 0 && c.n === c.DATAENT + c.QUERY + c.DATACHG && c.QUERY === 0 && c.DATACHG === 0).map((c) => [c.day, c.senders.length]); });
    check(only.length > 0 && only.every(([, s]) => s === 1), `data cleaning: a day with only data-entry rows names the site that sent them (${only.length} such days, each with 1 site)`);
    // a QUERY table read by another date column has row counts only
    const alt = await cp.evaluate(async () => { const sim = window.__sim, json = await (await fetch('/test/fixtures/queries-study.json')).json();
      const t = json.study.layers[0].tables.find((x) => x.id === 'QUERY'); t.text = t.text.replace('"created"', '"raised_dt"');
      const study = await window.StudyBuilder.openStudy(json); await sim.start('built', null, study, 'fixture-alt'); sim.seek(150); sim.tab = 'clean'; sim.render(); const P = document.getElementById('panel');
      return { stats: P.querySelectorAll('.stat').length, rows: [...P.querySelectorAll('table tr')].map((r) => r.textContent), open: sim.S.openQ }; });
    check(alt.stats === 0 && alt.open === 0 && alt.rows.some((r) => /QUERY\.csv/.test(r)), 'data cleaning: a query table with no created column, read by another date column, shows row counts and no open or closed counts');
    // one objective is "1 objective"
    const one = await cp.evaluate(async () => { const sim = window.__sim, json = await (await fetch('/test/fixtures/queries-study.json')).json(); json.settings.protocol.design.objectives = json.settings.protocol.design.objectives.slice(0, 1);
      const study = await window.StudyBuilder.openStudy(json); await sim.start('built', null, study, 'fixture-one'); sim.tab = 'over'; sim.render(); return [...document.querySelectorAll('#panel summary')].map((s) => s.textContent); });
    check(one.some((s) => s === 'Objectives and endpoints · 1 objective'), `protocol: one objective reads "1 objective" (${one.join(' | ')})`);
    const arc = await cp.evaluate(() => { const sim = window.__sim; sim.start('arcade', 301); sim.tab = 'over'; sim.render(); const P = document.getElementById('panel'); return { heads: [...P.querySelectorAll('h3')].map((h) => h.textContent), visits: sim.S.visits.length }; });
    check(!arc.heads.includes('Protocol') && arc.heads.includes('Visits') && arc.visits === 7, 'protocol: the made-up trial\'s HQ tab is as before (its own Visits table, no Protocol part)');
    const odder = await cp.evaluate(async () => { const sim = window.__sim, name = 'Week 2 <img src=x onerror="window.__visitXss=1"> & more', v = sim.S.visits[1], was = v.n; v.n = name; sim.render(); await new Promise((r) => setTimeout(r, 200));
      const P = document.getElementById('panel'), got = { shown: [...P.querySelectorAll('td')].some((x) => x.textContent === name), imgs: P.querySelectorAll('img').length, ran: !!window.__visitXss }; v.n = was; sim.render(); return got; });
    check(odder.shown && !odder.imgs && !odder.ran, 'the made-up trial\'s Visits table shows a visit name with HTML in it as text');
    check(cerrors.length === 0, 'data cleaning and protocol: no page error' + (cerrors.length ? ` (${cerrors[0]})` : ''));
    await cp.close();
  }

  // ---- gsm's fuller results: by country, the site risk score and the study limits ----
  // test/fixtures/full-results-study.json is three reviews of six sites, cut from a study file with every kind of result
  // (test/fixtures/make-full-results-study.mjs makes it). What the page should show is worked out here from the fixture's own rows.
  {
    const fx = JSON.parse(readFileSync(path.join(ROOT, 'test/fixtures/full-results-study.json'), 'utf8')).study;
    const values = (line) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, ''));
    const rowsOf = (layers, layer, id) => { const [h, ...rs] = layers.find((l) => l.id === layer).tables.find((t) => t.id === id).text.trim().split('\n').map(values); return rs.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };
    const reviews = [...fx.history, fx].map((x) => ({ date: x.snapshot_date, R: rowsOf(x.layers, 'reporting', 'Results'), M: rowsOf(x.layers, 'reporting', 'Metrics') }));
    const SITES = rowsOf(fx.layers, 'raw', 'SITE'), ms = (d) => Date.parse(d + 'T00:00:00Z'), t0 = Math.min(...SITES.map((s) => ms(s.site_active_dt)));
    const dayOf = (d) => Math.round((ms(d) - t0) / 864e5), show = (v) => (v === '' || v === undefined ? '–' : (+v).toFixed(1));
    // a cell as the page shows it: its text and its color class (c0, c1, c2; none for a missing row)
    const cells = (R, level, group, M) => M.map((m) => { const r = R.find((x) => x.GroupLevel === level && x.GroupID === group && x.MetricID === m.MetricID); return r ? `${show(r.Score)}|c${Math.abs(+r.Flag)}` : '–|'; });
    const ORDER = [...SITES].sort((a, b) => ms(a.site_active_dt) - ms(b.site_active_dt)), COUNTRIES = [...new Set(ORDER.map((s) => s.Country))], pc = (x) => (100 * x).toFixed(1) + '%';
    const expected = reviews.map(({ date, R, M }) => {
      const kri = M.filter((m) => /^kri/.test(m.ID)), cou = M.filter((m) => /^cou/.test(m.ID));
      return { date, siteHeads: ['Site', 'Enr.', ...kri.map((m) => m.Abbreviation), 'SRS'], countryHeads: ['Country', ...cou.map((m) => m.Abbreviation)],
        sites: ORDER.map((s) => [s.invid.replace('SITE', ''), ...cells(R, 'Site', s.invid, kri), show((R.find((x) => x.MetricID === 'Analysis_srs0001' && x.GroupID === s.invid) || {}).Score) + '|']),
        countries: COUNTRIES.map((c) => [c, ...cells(R, 'Country', c, cou)]),
        limits: M.filter((m) => /^qtl/.test(m.ID)).map((m) => { const r = R.find((x) => x.MetricID === m.MetricID), p = +m.nPropRate, limit = p + +m.nNumDeviations * Math.sqrt(p * (1 - p) / +r.Denominator), rate = +r.Numerator / +r.Denominator;
          return { flag: +r.Flag, text: `${m.Metric}. ${pc(rate)} (${r.Numerator} of ${r.Denominator}), limit ${pc(limit)}: ${rate >= limit ? 'crossed' : 'not crossed' + (rate >= p ? `, but over the expected ${pc(p)}` : '')}.` }; }) };
    });
    const gp = await newPage({ viewport: { width: 1280, height: 810 } });
    const gerrors = []; gp.on('pageerror', (e) => gerrors.push(e.message)); gp.on('console', (m) => { if (m.type() === 'error') gerrors.push(m.text()); });
    await gp.goto(server.url + '#about=off');
    await gp.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
    // In the page: `open` plays the fixture, its text changed first if asked (each [layer, table, from, to] in every snapshot),
    // and `read` says what the Monitoring tab shows under the enrollment chart.
    await gp.evaluate(() => {
      window.__fx = {
        open: async (changes, name) => {
          const json = await (await fetch('/test/fixtures/full-results-study.json')).json();
          (changes || []).forEach(([layer, table, from, to]) => [json.study, ...json.study.history].forEach((x) => { const t = x.layers.find((l) => l.id === layer).tables.find((y) => y.id === table);
            t.text = from.lines ? t.text.split('\n').filter((l, i) => !i || !new RegExp(from.lines).test(l)).join('\n') : t.text.split(from).join(to); }));
          await window.__sim.start('built', null, await window.StudyBuilder.openStudy(json), 'fixture-' + (name || 'full')); window.__sim.tab = 'week'; window.__sim.render();
        },
        read: () => {
          const P = document.getElementById('panel'), out = { heads: [...P.querySelectorAll('h3')].map((h) => h.textContent), tables: [], limits: [], soft: [...P.querySelectorAll('p.soft')].map((x) => x.textContent), wide: document.documentElement.scrollWidth };
          P.querySelectorAll('table.kri').forEach((t) => { const [h, ...rs] = [...t.rows]; out.tables.push({ heads: [...h.cells].map((c) => c.textContent), titles: [...h.cells].map((c) => c.title || (c.firstElementChild || {}).title || ''), last: rs.map((r) => r.cells[r.cells.length - 1].title),
            rows: rs.map((r) => [...r.cells].map((c, i) => (i ? c.textContent + '|' + c.className : c.textContent.trim()))) }); });
          const at = [...P.querySelectorAll('h3')].find((h) => h.textContent === 'Study limits');
          for (let e = at && at.nextElementSibling; e && !e.classList.contains('soft'); e = e.nextElementSibling) out.limits.push({ text: e.textContent.trim(), dot: e.querySelector('.dot').className });
          return out;
        },
      };
    });
    const seen = await gp.evaluate(async (days) => {
      const sim = window.__sim, F = window.__fx; await F.open(); const early = F.read(), fwd = [], html = () => document.getElementById('panel').innerHTML;
      for (const d of days) { while (sim.S.day < d) sim.tick(); sim.tab = 'week'; sim.render(); fwd.push({ ...F.read(), html: html(), gsm: sim.S.gsm.date }); }
      const state = () => ({ flags: sim.S.sites.map((s) => s.flag), risk: sim.S.sites.map((s) => s.risk && s.risk.score), reviews: sim.S.reviews, news: sim.S.news.filter((n) => /Risk/.test(n.text)).map((n) => n.text) });
      const last = state();
      // one day back from the last review, by the Back key's own path, and a jump back to the first review and to its eve
      sim.back(); sim.tab = 'week'; sim.render(); const back = { day: sim.S.day, html: html(), gsm: sim.S.gsm.date };
      const jump = []; for (const d of [days[0], days[2], days[1]]) { sim.seek(d); sim.tab = 'week'; sim.render(); jump.push(html()); }
      sim.seek(days[0] - 1); sim.tab = 'week'; sim.render(); const eve = { gsm: sim.S.gsm, tables: F.read().tables.length };
      sim.restart(); const restart = { gsm: sim.S.gsm, risk: sim.S.sites.map((s) => s.risk) };
      // the same file with only the site metrics' rows
      await F.open([['reporting', 'Results', { lines: '"Analysis_(cou|pat|qtl|srs)' }], ['reporting', 'Metrics', { lines: '"Analysis_(cou|pat|qtl|srs)' }]], 'plain'); sim.seek(days[2]); sim.tab = 'week'; sim.render();
      return { early: { tables: early.tables.length, heads: early.heads }, fwd, last, back, jump, eve, restart, plain: { ...F.read(), state: state() } };
    }, reviews.map((r) => dayOf(r.date)));
    const RISK = "gsm's site risk score: the weights of a site's flags, as a share of the most they could be (0 to 100, higher is more risk)";
    const fail = (at) => (at < 0 ? '' : ` (review ${at + 1} differs)`);
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // the site table's second column is the participants enrolled so far, which is not gsm's
    const enr = (r) => [r[0], ...r.slice(2)], bad1 = expected.findIndex((e, i) => !same([e.siteHeads, e.sites], [(seen.fwd[i].tables[0] || { heads: [] }).heads, (seen.fwd[i].tables[0] || { rows: [] }).rows.map(enr)]));
    check(bad1 < 0 && expected[2].sites.some((r) => r[8] === '–|') && expected[2].sites.some((r) => r[8] === '24.7|'), 'fuller results: the site table has the risk score as its last column, equal to the Results table at each of 3 reviews, "–" for a site with none' + fail(bad1));
    check(seen.fwd.every((f) => f.tables.length && f.tables[0].titles[9] === RISK && f.soft.some((t) => t.endsWith(`The last column is ${RISK}.`))), `fuller results: the column's title and the sentence under the table say what the score is ("${(seen.fwd[0].tables[0] || { titles: [] }).titles[9]}")`);
    const bad2 = expected.findIndex((e, i) => !same([e.countryHeads, e.countries], seen.fwd[i].tables[1] && [seen.fwd[i].tables[1].heads, seen.fwd[i].tables[1].rows]));
    check(bad2 < 0 && expected[0].countries.flat().some((c) => c === '–|c0') && expected[2].countries.flat().some((c) => /\|c2$/.test(c)) && expected[2].countries.flat().some((c) => /\|c1$/.test(c)), 'fuller results: Country risk has a row per country and a column per country metric, scores and flag colors equal to the Results table at each review' + fail(bad2));
    const bad3 = expected.findIndex((e, i) => !same(e.limits.map((l) => l.text), seen.fwd[i].limits.map((l) => l.text)));
    check(bad3 < 0, `fuller results: Study limits gives each limit's value, limit and whether it is crossed ("${(seen.fwd[2].limits[0] || {}).text}")` + fail(bad3));
    const lines = expected.flatMap((e, i) => e.limits.map((l, k) => ({ flag: l.flag, text: l.text, dot: (seen.fwd[i].limits[k] || {}).dot })));
    check(lines.length === 6 && lines.every((l) => l.dot === 'dot f' + l.flag && (l.flag === 2) === /: crossed\.$/.test(l.text) && (l.flag === 1) === /over the expected/.test(l.text)) && [0, 1, 2].every((f) => lines.some((l) => l.flag === f)), 'fuller results: the words and the dot agree with gsm.qtl\'s own flag, crossed (2), over the expected rate (1) and under it (0)');
    check(seen.fwd.every((f) => f.soft.some((t) => /gsm\.kri's country metrics/.test(t)) && f.soft.some((t) => /from gsm\.qtl/.test(t)) && !/pat0015|\(Subject\)/.test(f.html)), 'fuller results: a sentence says where each part comes from, and the participant metric is left out');
    check(seen.early.tables === 0 && !seen.early.heads.includes('Country risk') && !seen.early.heads.includes('Study limits'), 'fuller results: nothing of them before the first review');
    check(seen.back.day === dayOf(reviews[2].date) - 1 && seen.back.gsm === reviews[1].date && /Country risk/.test(seen.back.html) && same(seen.jump, [seen.fwd[0].html, seen.fwd[2].html, seen.fwd[1].html]), 'fuller results: Back shows the review before, and a jump to any review shows what playing to it shows');
    check(seen.eve.gsm === null && seen.eve.tables === 0 && seen.restart.gsm === null && seen.restart.risk.every((r) => r === null), 'fuller results: a jump to before the first review, and Restart, leave none of them');
    const { risk: _all, ...lastState } = seen.last, { risk: _none, ...plainState } = seen.plain.state;
    check(same(lastState, plainState) && lastState.flags.some((f) => f === 2) && lastState.news.some((n) => /7 metrics/.test(n)), 'fuller results: roof colors, the news line and the counts of red and amber sites are those of the same file with site metrics only');
    check(seen.plain.tables.length === 1 && seen.plain.tables[0].heads.length === 9 && !seen.plain.heads.includes('Country risk') && !seen.plain.heads.includes('Study limits') && seen.plain.soft.filter((t) => /risk score|country|gsm\.qtl/.test(t)).length === 0, 'fuller results: a file without them shows the site table alone, with no new column, heading or sentence');
    // the chart of a country metric, from its column head
    await gp.evaluate(async (d) => { await window.__fx.open(); window.__sim.seek(d); window.__sim.tab = 'week'; window.__sim.render(); }, dayOf(reviews[2].date));
    const chartOf = async (id) => { const button = await gp.$(`#panel [data-kri="${id}"]`); if (!button) return { title: 'no column head' }; await button.click(); await gp.waitForTimeout(200);
      return gp.evaluate(() => { const c = document.querySelector('#vizBody canvas'), P = c && c.chart && c.chart.data.datasets[0].data; return { title: document.getElementById('vizTitle').textContent, points: P && P.map((p) => [p.GroupID, p.x, p.y]).sort(), level: c && c.chart && c.chart.data.config.GroupLevel, bounds: c && c.chart && c.chart.data.datasets.filter((d) => d.Threshold).length }; }); };
    const nation = await chartOf('Analysis_cou0001'), local = await chartOf('Analysis_kri0001');
    const want = reviews[2].R.filter((r) => r.MetricID === 'Analysis_cou0001').map((r) => [r.GroupID, +r.Denominator, +r.Numerator]).sort();
    check(nation.title === 'Adverse Event Rate by country' && nation.level === 'Country' && nation.bounds > 0 && same(nation.points, want), `fuller results: a country column head opens gsm.viz's chart, "${nation.title}", with a point per country`);
    check(local.title === 'Adverse Event Rate by site' && local.level === 'Site' && local.points.length === 5, `fuller results: a site column head still opens the chart by site ("${local.title}")`);
    // odd files: text that is HTML, a risk score that came out empty, more than three countries, a limit with no expected rate
    const evil = '<img src=x onerror=window.__gsmXss=1>\'';
    // the last review's row of a study limit, rewritten: [participants counted, of, the rate as R writes it, gsm's flag]
    const lineOf = (table, id) => fx.layers.find((l) => l.id === 'reporting').tables.find((t) => t.id === table).text.split('\n').find((l) => l.includes(`"Analysis_${id}"`));
    const row = (id, v) => ['reporting', 'Results', lineOf('Results', id), `"ALL-DOMAINS","Study",${v[0]},${v[1]},${v[2]},1,${v[3]},"Analysis_${id}",2012-06-30,"ALL-DOMAINS"`], rate = (p) => ['reporting', 'Metrics', ',0.07,3,', `,${p},3,`];
    const cases = { on: [row('qtl0002', [81, 243, '0.333333333333333', 2]), rate(0.25)], under: [row('qtl0002', [91, 676, '0.134615384615385', 1]), rate(0.1)], none: [row('qtl0001', [92, 140, '0.657142857142857', '']), row('qtl0002', [14, 140, '0.1', ''])] };
    // a second risk score, as gsm.kri has (srs0002): its rows first in Results, 99 for every site
    const srs = lineOf('Metrics', 'srs0001'), second = [['reporting', 'Results', '"StudyID"\n', '"StudyID"\n' + SITES.map((s) => `"${s.invid}","Site",1,1,99,99,,"Analysis_srs0002",2012-06-30,"ALL-DOMAINS"\n`).join('')], ['reporting', 'Metrics', srs, srs + '\n' + srs.split('srs0001').join('srs0002').replace('"SRS"', '"SRS2"')]];
    const odd = await gp.evaluate(async ({ d, first, evil, cases, second }) => {
      const sim = window.__sim, F = window.__fx, at = async (changes, name) => { await F.open(changes, name); sim.seek(d); sim.tab = 'week'; sim.render(); return F.read(); }, P = document.getElementById('panel');
      const hostile = await at([['raw', 'SITE', '"Japan"', `"${evil}"`], ['reporting', 'Results', '"Japan"', `"${evil}"`], ['reporting', 'Groups', '"Japan"', `"${evil}"`], ['reporting', 'Metrics', '"Adverse Event Rate"', `"${evil}"`], ['reporting', 'Metrics', '"AE"', `"${evil}"`], ['reporting', 'Metrics', '"Site Risk Score"', `"${evil}"`], ['reporting', 'Metrics', '"SRS"', `"${evil}"`], ['reporting', 'Metrics', '"Study Discontinuation Rate"', `"${evil}"`]], 'hostile');
      await new Promise((r) => setTimeout(r, 200)); hostile.imgs = P.querySelectorAll('img').length; const b = P.querySelector('[data-kri="Analysis_cou0001"]'); if (b) b.click(); await new Promise((r) => setTimeout(r, 200));
      hostile.chart = document.getElementById('vizTitle').textContent; hostile.imgs += document.querySelectorAll('#viz img').length; hostile.ran = !!window.__gsmXss;
      const empty = await at([['reporting', 'Results', { lines: '"Analysis_srs' }]], 'empty');
      const four = await at([['raw', 'SITE', '"UK"', '"Peru"']], 'four');
      const loose = await at([['reporting', 'Metrics', ',0.07,3,', ',,,']], 'loose');
      sim.seek(first); sim.tab = 'week'; sim.render(); const looseFirst = F.read();
      const many = await at([['reporting', 'Results', '"Subject"', '"Country"']], 'many'), rates = await at([['reporting', 'Metrics', { lines: '"Analysis_cou00(13|14|15)"' }]], 'rates'), two = await at(second, 'two'), limits = {};
      for (const [k, changes] of Object.entries(cases)) limits[k] = (await at(changes, k)).limits;
      return { hostile, empty, four, loose, looseFirst, many, rates, two, limits };
    }, { d: dayOf(reviews[2].date), first: dayOf(reviews[0].date), evil, second, cases });
    const H = odd.hostile, tab = (x, i) => x.tables[i] || { heads: [], titles: [], rows: [] };
    check(tab(H, 1).rows.some((r) => r[0] === evil) && tab(H, 1).heads[1] === evil && tab(H, 1).titles[1].startsWith(evil) && tab(H, 0).heads[9] === evil && tab(H, 0).last.some((t) => t.startsWith(evil)) && H.limits.some((l) => l.text.startsWith(evil)) && H.chart === evil + ' by country' && !H.imgs && !H.ran, 'fuller results: HTML in a country name, a metric name, the risk score\'s name and a limit\'s name shows as text, in the tables and over the chart');
    check(tab(odd.empty, 0).heads[9] === 'SRS' && tab(odd.empty, 0).rows.length === 6 && tab(odd.empty, 0).rows.every((r) => r[9] === '–|') && odd.empty.tables.length === 2, 'fuller results: a risk score that came out empty is a column of "–"');
    check(tab(odd.four, 1).rows.length === 4 && tab(odd.four, 1).rows.some((r) => r[0] === 'Peru' && r.slice(1).every((c) => c === '–|')), 'fuller results: a fourth country, with no result yet, has a row of "–"');
    check(odd.loose.limits.length === 2 && /, no limit in the file: not crossed\.$/.test(odd.loose.limits[1].text), `fuller results: a limit the file gives no rate for is said by gsm's flag alone ("${(odd.loose.limits[1] || {}).text}")`);
    const L = odd.limits;
    check(L.on[1].text === 'Study Discontinuation Rate. 33.3% (81 of 243), limit 33.3%: crossed.' && L.on[1].dot === 'dot f2', `fuller results: a rate exactly on the limit, 81 of 243 against 25%, is crossed as gsm flags it ("${L.on[1].text}")`);
    check(L.under[1].text === 'Study Discontinuation Rate. 13.5% (91 of 676), limit 13.5%: not crossed, but over the expected 10.0%.' && L.under[1].dot === 'dot f1', `fuller results: and 91 of 676 against 10%, which gsm does not flag as crossed, is not ("${L.under[1].text}")`);
    check(/: crossed\.$/.test(L.none[0].text) && L.none[0].dot === 'dot f2' && /: not crossed, but over the expected 7\.0%\.$/.test(L.none[1].text) && L.none[1].dot === 'dot f1', 'fuller results: with no flag in the file, the page works out crossed and over the expected rate itself');
    check(/no limit in the file: not crossed, but over the expected rate\.$/.test(odd.looseFirst.limits[1].text) && odd.looseFirst.limits[1].dot === 'dot f1', `fuller results: gsm's flag 1 is amber, and said without a number when the file has no expected rate ("${odd.looseFirst.limits[1].text}")`);
    check(tab(odd.two, 0).heads.length === 10 && tab(odd.two, 0).heads[9] === 'SRS' && same(tab(odd.two, 0).rows.map((r) => r[9]), expected[2].sites.map((r) => r[8])), 'fuller results: with a second risk score in the file, the column shows only the rows of the metric it is named after');
    const country = (x) => x.soft.find((t) => /country metrics/.test(t)) || '', SMALL = 'countries with each other, so with this few countries their scores stay small and seldom reach red.';
    check([seen.fwd[2], odd.four].every((x) => country(x).endsWith(`The columns other than PK, IE and DTH90 compare ${SMALL} PK, IE and DTH90 hold each country to a fixed limit instead.`)) && country(odd.rates).endsWith(`The columns compare ${SMALL}`) && tab(odd.many, 1).rows.length >= 10 && country(odd.many).endsWith('country metrics.'), 'fuller results: the sentence on few countries names the columns that do not compare countries, only when the file has them, and is gone from ten countries up');
    // the page never scrolls sideways; the panel does, as it did for the site table
    const narrow = []; for (const [width, height] of [[1280, 810], [390, 844]]) { await gp.setViewportSize({ width, height }); await gp.evaluate(async (d) => { await window.__fx.open(); window.__sim.seek(d); window.__sim.tab = 'week'; window.__sim.render(); }, dayOf(reviews[2].date)); await gp.waitForTimeout(150);
      narrow.push({ width, page: await gp.evaluate(() => window.__fx.read().wide), parts: await gp.evaluate(() => window.__fx.read().tables.length + window.__fx.read().limits.length) }); }
    check(narrow.every((n) => n.page <= n.width && n.parts === 4), `fuller results: no sideways scroll of the page at 1280 and 390 wide (${narrow.map((n) => n.page).join(' and ')})`);
    check(gerrors.length === 0, 'fuller results: no page error and no console error' + (gerrors.length ? ` (${gerrors[0]})` : ''));
    await gp.close();
  }

  // ---- A score gsm did not give is not drawn ----
  // The pilot's seven reviews, every metric over time, one site picked out: the line has a dot, and a review's box a value, only
  // where the Results table has a score. gsm.viz reads an empty score as 0, and would draw a zero that is not there.
  {
    const gp = await newPage({ viewport: { width: 1280, height: 810 } });
    await gp.goto(server.url + '#about=off');
    await gp.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
    const drawn = await gp.evaluate(() => {
      const sim = window.__sim, csv = window.SimStudy.csv, out = []; sim.seek(sim.S.last);
      const rows = sim.S.reviews.flatMap((r) => csv(sim.S.study.at(r.date).table('reporting', 'Results').text));
      sim.S.gsm.metrics.forEach((m) => ['SITE8554', 'SITE806'].forEach((site) => {
        const c = sim.openViz('trend', m.MetricID, { site }).timeSeries, mine = rows.filter((r) => r.MetricID === m.MetricID);
        const at = (purpose) => c.data.datasets.findIndex((d) => d.purpose === purpose);
        const dots = c.getDatasetMeta(at('highlight')).data.filter((e) => !e.skip && Number.isFinite(e.y)).length;
        const boxes = c.data.datasets[at('distribution')].data.flat().filter((v) => Number.isFinite(v)).length;
        out.push({ id: m.MetricID, site, dots, boxes, wantDots: mine.filter((r) => r.GroupID === site && r.Score !== null).length, wantBoxes: mine.filter((r) => r.Score !== null).length, rows: mine.length });
      }));
      return out;
    });
    const off = drawn.filter((d) => d.dots !== d.wantDots || d.boxes !== d.wantBoxes), left = drawn.find((d) => d.id === 'Analysis_kri0006' && d.site === 'SITE8554');
    check(drawn.length === 16 && !off.length, `a metric over time: every dot and box is a score gsm gave, on ${drawn.length} charts` + (off.length ? ` (${off.length} charts draw others: ${off[0].id} has ${off[0].boxes} values in its boxes for ${off[0].wantBoxes} scores)` : ''));
    check(left.dots === 1 && left.boxes === 1 && left.rows === 43, `a metric over time: site 8554's leaving rate has its one score as one dot, and no zero for the ${left.rows - 1} rows with none (${left.dots} drawn)`);
    const sub = await gp.evaluate(() => { window.__sim.openViz('trend', 'Analysis_kri0006', { site: 'SITE8554' }); return document.getElementById('vizSub').textContent; });
    check(/the boxes are all sites, site 8554 is picked out$/.test(sub), 'a metric over time: the line over the chart says the site is picked out, not that it is a line');
    // the chart of one review: a row with no count has no dot either
    const gap = await gp.evaluate(() => {
      const sim = window.__sim, R = sim.S.gsm.results, r = R.find((x) => x.MetricID === 'Analysis_kri0001'), was = r.Numerator; r.Numerator = null;
      const c = sim.openViz('kri', 'Analysis_kri0001').scatterChart, shown = c.getDatasetMeta(0).data.filter((e) => !e.skip && Number.isFinite(e.y)).length; r.Numerator = was;
      return { shown, rows: R.filter((x) => x.MetricID === 'Analysis_kri0001').length };
    });
    check(gap.rows === 11 && gap.shown === 10, `a metric at one review: a site with no count is not drawn at 0 (${gap.shown} of ${gap.rows} drawn)`);
    await gp.close();
  }

  if (ALL) {
    const ids = await page.evaluate(async () => (await window.StudyBuilder.listStudies('https://jwildfire.github.io/study.builder/studies/index.json')).filter((e) => e.build).map((e) => e.id));
    for (const id of ids) {
      const got = await page.evaluate(async (one) => {
        const SB = window.StudyBuilder, sim = window.__sim;
        const entry = (await SB.listStudies('https://jwildfire.github.io/study.builder/studies/index.json')).find((e) => e.id === one);
        const opened = await SB.openListed(entry); await sim.start('built', null, opened.study, entry.id);
        let n = 0; while (!sim.S.done && n++ < 3000) sim.tick();
        return true;
      }, id).then(() => page.evaluate(hepatic)).catch((e) => ({ study: id, error: String(e.message || e) }));
      if (got.error) check(false, `${id}: ${got.error}`);
      else if (got.none) check(/no .*results/.test(got.none), `${got.study}: no chart, and the page says why ("${got.none.slice(0, 70)}…")`);
      else check(got.shown === got.people && got.shown > 0, `${got.study}: hepatic chart shows ${got.shown} of ${got.people} participants`);
    }
  }
  // ---- the training tab: every case in order, and a link to the guide for every topic ----
  {
    const tp = await newPage({ viewport: { width: 1280, height: 800 } });
    tp.on('pageerror', (e) => errors.push('training: ' + e.message));
    await tp.goto(server.url + '#about=off');
    await tp.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
    check(await tp.evaluate(() => !document.getElementById('train') && !/Training/.test(document.getElementById('bar').textContent) && document.querySelector('#tabs #tab-train').textContent === 'Training'), 'training: no Training button in the bar, and a Training tab beside the departments');
    await tp.click('#tab-train');
    await tp.waitForSelector('#panel #courseTally');
    const c = await tp.evaluate(() => {
      const rows = [...document.querySelectorAll('.course-list li')], links = [...document.querySelectorAll('#panel .course-guide a')];
      return { title: document.querySelector('#panel h2').textContent, on: document.getElementById('tab-train').getAttribute('aria-selected'), viz: document.getElementById('viz').hidden, words: document.querySelector('#panel .course').innerText.trim().split(/\s+/).length, about: !!document.getElementById('courseAbout'), next: document.querySelectorAll('.course-list button.primary').length, ...(() => { const C = window.SimStudy.scenarios.course, L = window.SimStudy.scenarios.list, items = C.sections.flatMap((x) => x.items), has = (i) => !!i.scenario && L.some((d) => d.id === i.scenario); return { N: items.filter(has).length, T: items.length, H: C.sections.length, G: items.filter((i) => has(i) && i.guide).length, GA: items.filter((i) => i.guide).length }; })(), nums: [...document.querySelectorAll('.course-list .course-n')].map((n) => n.textContent).join(','), order: [...document.querySelectorAll('.course-list button[data-scenario]')].map((b) => b.dataset.scenario).join(','), taught: [...new Set(window.SimStudy.scenarios.course.sections.flatMap((s) => s.items).map((i) => i.scenario).filter(Boolean))].join(','), firstNext: (document.querySelector('.course-list button.primary') || { dataset: {} }).dataset.scenario, foot: /not endorsed by its authors/.test((document.querySelector('.course-foot') || {}).textContent || ''), tally: document.getElementById('courseTally').textContent, rows: rows.length, cases: document.querySelectorAll('.course-list button[data-scenario]').length,
        none: rows.filter((r) => /No case yet/.test(r.textContent)).length, links: links.length, guide: links.every((a) => /^https:\/\/gilead-public\.github\.io\/gsm\.guide\/pages\/[a-z0-9-]+\.html$/.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel)),
        draft: /Draft wording/.test(document.getElementById('panel').textContent), known: [...document.querySelectorAll('.course-list button[data-scenario]')].every((b) => window.SimStudy.scenarios.list.some((x) => x.id === b.dataset.scenario)) };
    });
    check(c.title === 'Training' && c.on === 'true' && c.viz && c.N >= 4 && c.tally === `0 of ${c.N} done` && c.draft, `training: the tab opens in the side panel, over no chart, marked draft ("${c.tally}")`);
    check(c.rows === c.N && c.none === 0 && !c.about && c.next === 1 && c.words < 70 + 25 * c.N, `training: it opens on the ${c.rows} cases alone, one marked as next, in ${c.words} words`);
    // The tab is not redrawn while nothing on it changes, so a link under the pointer stays put while the clock runs.
    const kept = await tp.evaluate(async () => { const a = document.querySelector('#panel .course-guide a'); for (let i = 0; i < 5; i++) window.__sim.tick(); window.__sim.render(); return a.isConnected; });
    check(kept, 'training: the tab is left as it is while the clock runs');
    check(c.cases === c.N && c.known && c.links === c.G && c.guide && c.foot, `training: ${c.cases} cases to start, ${c.links} of them with a link to the guide, and the line that Sim Study is not part of the guide`);
    check(c.nums === Array.from({ length: c.N }, (_, i) => i + 1).join(',') && c.order === c.taught && c.firstNext === c.order.split(',')[0], `training: the cases are numbered ${c.nums} in the course's order, and the first is the one marked next`);
    // The topics with no case are behind a button, and so is the text about how a case works.
    await tp.click('#panel [data-train="all"]');
    const all = await tp.evaluate(() => { const rows = [...document.querySelectorAll('.course-list li')], links = [...document.querySelectorAll('#panel .course-guide a')];
      return { rows: rows.length, none: rows.filter((r) => /No case yet/.test(r.textContent)).length, heads: document.querySelectorAll('#panel .course h3').length, links: links.length, guide: links.every((a) => /^https:\/\/gilead-public\.github\.io\/gsm\.guide\/pages\/[a-z0-9-]+\.html$/.test(a.href) && a.target === '_blank' && /noopener/.test(a.rel)), focus: (document.activeElement.dataset || {}).train, label: document.querySelector('#panel [data-train="all"]').textContent, foot: /not endorsed by its authors/.test((document.querySelector('.course-foot') || {}).textContent || '') }; });
    check(all.rows === c.T && all.rows >= 21 && all.none === c.T - c.N && all.heads === c.H && all.heads >= 5 && /^Show the cases only/.test(all.label) && all.focus === 'all', `training: the button for topics with no case shows ${all.rows} topics under ${all.heads} headings, ${all.none} that say "No case yet"`);
    check(all.links === c.GA && all.links >= 17 && all.guide && all.foot, `training: ${all.links} links, each to a page of the guide, each in a new tab, and the line that Sim Study is not part of the guide`);
    if (process.env.SHOTS) await tp.screenshot({ path: path.join(process.env.SHOTS, 'course-0b-all-topics.png') });
    await tp.click('#panel [data-train="all"]');
    await tp.click('#panel [data-train="about"]');
    const about = await tp.evaluate(() => ({ rows: document.querySelectorAll('.course-list li').length, study: (document.getElementById('courseStudy') || {}).textContent || '' }));
    check(about.rows === c.N && /written for this study, PILOT-PROTOCOL/.test(about.study), 'training: "About these cases" says they are written for the study that is open');
    if (process.env.SHOTS) await tp.screenshot({ path: path.join(process.env.SHOTS, 'course-0c-about.png') });
    await tp.click('#panel [data-train="about"]');
    if (process.env.SHOTS) await tp.screenshot({ path: path.join(process.env.SHOTS, 'course-0.png') });
    await tp.click('.course-list button[data-scenario="hys-law-first-look"]');
    await tp.waitForSelector('#scnGo');
    check(await tp.evaluate(() => window.SimStudy.scenarios.on) === 'hys-law-first-look', 'training: Start on a row starts that case');
    // While a case holds the panel the tabs are away, Training with them; leaving the case comes back to the tab.
    check(await tp.evaluate(() => getComputedStyle(document.getElementById('tab-train')).display === 'none' || getComputedStyle(document.getElementById('tabs')).display === 'none'), 'training: the tab is away while a case holds the panel');
    await tp.click('#scnLeave');
    check(await tp.evaluate(() => window.SimStudy.scenarios.on === null && document.getElementById('tab-train').getAttribute('aria-selected') === 'true' && !!document.querySelector('#panel #courseTally')), 'training: "Leave the scenario" comes back to the Training tab');
    // A study with no cases has no Training tab: the tab goes when the made-up trial opens, and the panel falls back to HQ.
    await tp.evaluate(() => window.__sim.start('arcade', 301));
    const other = await tp.evaluate(() => { window.__sim.tab = 'train'; window.__sim.render(); const t = document.getElementById('tab-train'); return { shown: getComputedStyle(t).display !== 'none', tally: !!document.getElementById('courseTally'), on: (document.querySelector('#tabs [aria-selected="true"]') || {}).id }; });
    check(!other.shown && !other.tally && other.on === 'tab-over', 'training: on a study with no cases there is no Training tab');
    // The Study menu: no list of cases at the bottom. A study that has cases says how many, and shows them to its side
    // when the pointer is on its row. Starting one from there opens that study.
    await tp.click('#pick');
    await tp.waitForSelector('.prow[data-study="preset:cdisc-pilot-protocol"]');
    if (OFFLINE) check(await tp.evaluate(() => document.querySelectorAll('#pickMenu > .pick-host > .prow').length === 2 && /need the network/.test(document.querySelector('#pickMenu .pick-note').textContent)), 'study menu: with no network it lists the copied study and the made-up trial, and says why');
    const menu = await tp.evaluate(() => ({ bottom: [...document.querySelectorAll('#pickMenu .pick-head')].filter((n) => !n.closest('#pickSide') && !n.closest('.pick-extra')).length, loose: document.querySelectorAll('#pickMenu [data-scenario]').length, mark: (document.querySelector('.prow[data-study="preset:cdisc-pilot-protocol"] .pcases') || {}).textContent, marks: document.querySelectorAll('#pickMenu .pcases').length }));
    check(menu.bottom === 0 && menu.loose === 0 && menu.mark === `${c.N} cases ▸` && menu.marks === 1, `study menu: no cases listed until a study is pointed at, and the pilot study's row says "${menu.mark}"`);
    await tp.hover('.prow[data-study="preset:cdisc-pilot-protocol"]');
    await tp.waitForSelector('#pickSide:not([hidden]) [data-scenario]');
    const side = await tp.evaluate(() => { const s = document.getElementById('pickSide').getBoundingClientRect(), m = document.getElementById('pickMenu').getBoundingClientRect(), r = document.querySelector('.prow[data-study="preset:cdisc-pilot-protocol"]').getBoundingClientRect(); return { n: document.querySelectorAll('#pickSide [data-scenario]').length, beside: s.left >= m.right && Math.abs(s.top - r.top) < 40, inView: s.right <= innerWidth && s.bottom <= innerHeight && s.width > 200 }; });
    check(side.n === c.N && side.beside && side.inView, `study menu: pointing at the pilot study shows its ${side.n} cases to the side of its row`);
    if (process.env.SHOTS) await tp.screenshot({ path: path.join(process.env.SHOTS, 'menu-cases-beside.png') });
    await tp.hover('.prow[data-study="sim:made-up"]');
    check(await tp.evaluate(() => document.getElementById('pickSide').hidden), 'study menu: pointing at a study with no cases takes the list away');
    // Pressing the row's "cases" mark opens the list too, and does not pick the study: the way in where there is no hover.
    await tp.click('.prow[data-study="preset:cdisc-pilot-protocol"] .pcases');
    check(await tp.evaluate(() => !document.getElementById('pickSide').hidden && !document.getElementById('pickMenu').hidden && window.__sim.S.cfg.id === 'ORG-301'), 'study menu: pressing the "cases" mark opens the cases and leaves the study as it is');
    await tp.hover('.prow[data-study="sim:made-up"]');
    await tp.focus('.prow[data-study="preset:cdisc-pilot-protocol"]'); await tp.keyboard.press('ArrowRight');
    check(await tp.evaluate(() => !document.getElementById('pickSide').hidden && !!document.activeElement.dataset.scenario), 'study menu: the right arrow key on the row opens the cases and moves into them');
    await tp.keyboard.press('ArrowLeft');
    check(await tp.evaluate(() => document.getElementById('pickSide').hidden && document.activeElement.dataset.study === 'preset:cdisc-pilot-protocol'), 'study menu: the left arrow key closes the cases and goes back to the study\'s row');
    await tp.keyboard.press('Tab');
    check(await tp.evaluate(() => document.getElementById('pickSide').hidden && !!document.activeElement.dataset.study && document.activeElement.dataset.study !== 'preset:cdisc-pilot-protocol'), 'study menu: with the cases closed, Tab goes on to the next study');
    await tp.focus('.prow[data-study="preset:cdisc-pilot-protocol"]'); await tp.keyboard.press('ArrowRight');
    await tp.click('#pickSide [data-scenario="quiet-site"]');
    await tp.waitForSelector('#scnGo:not([disabled])', { timeout: 60000 });
    check(await tp.evaluate(() => window.__sim.S.cfg.id === 'PILOT-PROTOCOL' && document.getElementById('pickMenu').hidden && window.SimStudy.scenarios.on === 'quiet-site'), 'study menu: starting a case from another study opens the pilot study');
    await tp.click('#scnLeave');
    check(await tp.evaluate(() => getComputedStyle(document.getElementById('tab-train')).display !== 'none' && !!document.querySelector('#panel #courseTally')), 'training: back on the pilot study the Training tab is there again');
    await tp.close();
    // A narrow window has no room beside the menu: the cases open under the study's row, and the pointer can get to them.
    {
      const np = await newPage({ viewport: { width: 760, height: 800 } });
      np.on('pageerror', (e) => errors.push('narrow: ' + e.message));
      await np.goto(server.url + '#about=off');
      await np.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
      await np.click('#pick');
      await np.waitForSelector('.prow[data-study="preset:cdisc-pilot-protocol"]');
      const r = await np.evaluate(() => { const b = document.querySelector('.prow[data-study="preset:cdisc-pilot-protocol"]').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
      await np.mouse.move(r.x, r.y);
      await np.waitForSelector('#pickSide:not([hidden]) [data-scenario]');
      const s = await np.evaluate(() => { const a = document.getElementById('pickSide').getBoundingClientRect(), b = document.querySelector('.prow[data-study="preset:cdisc-pilot-protocol"]').getBoundingClientRect(); return { under: a.top >= b.top + b.height / 2 && a.top <= b.bottom, inView: a.left >= 0 && a.right <= innerWidth, x: a.left + a.width / 2, y: a.top + a.height / 2 }; });
      await np.mouse.move(r.x, s.y, { steps: 25 });
      await np.mouse.move(s.x, s.y, { steps: 10 });
      const still = await np.evaluate(([x, y]) => { const side = document.getElementById('pickSide'); return !side.hidden && side.contains(document.elementFromPoint(x, y)); }, [s.x, s.y]);
      check(s.under && s.inView && still, 'study menu: in a narrow window the cases open under the row, and stay while the pointer moves down into them');
      if (process.env.SHOTS) await np.screenshot({ path: path.join(process.env.SHOTS, 'menu-cases-narrow.png') });
      await np.close();
    }
    const hp = await newPage({ viewport: { width: 1280, height: 800 } });
    await hp.goto(server.url + '#training');
    check(await hp.waitForSelector('#panel #courseTally', { timeout: 60000 }).then(() => true).catch(() => false) && await hp.evaluate(() => document.getElementById('tab-train').getAttribute('aria-selected') === 'true'), 'training: the address #training opens the tab');
    check(await hp.evaluate(() => !document.querySelector('.smv') && !!window.SimStudy.views && window.SimStudy.views.mounted === null), 'training: the address #training opens no view panel');
    await hp.close();
  }
  // ---- the scenario, played through from its address with the right answers ----
  {
    const SHOTS = process.env.SHOTS || '';
    const shot = async (pg, name) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, name + '.png') }); };
    // Each scenario in scenarios/, with the day it stops on, what its chart must show once its checks have passed,
    // and the score a player gets with one wrong answer on the second step.
    const CASES = [
      { id: 'hys-law-first-look', day: 91, date: '2012-04-30', chart: /45 of 45/, says: 'the chart opened with 45 of 45 participants' },
      { id: 'ae-explorer-first-read', day: 122, date: '2012-05-31', chart: /N=57/, says: 'the table counts all 57 participants, those with no event too' },
      { id: 'quiet-site', day: 122, date: '2012-05-31', chart: null, says: 'the site chart opened on the review' },
      { id: 'review-cycle', day: 122, date: '2012-05-31', chart: null, says: 'the trend chart opened on the review', ends: 183 },
      { id: 'read-the-chart', day: 91, date: '2012-04-30', chart: null, says: 'the site chart opened on the review' },
      { id: 'rare-event-low-flag', day: 30, date: '2012-02-29', chart: null, says: 'the site chart opened on the review', ends: 61 },
      { id: 'big-site-deviations', day: 183, date: '2012-07-31', chart: null, says: 'the site chart opened on the last review' },
      { id: 'lab-abnormalities-accrue', day: 122, date: '2012-05-31', chart: null, says: 'the site chart opened on the review', ends: 183 },
      { id: 'lab-boxes-over-time', day: 122, date: '2012-05-31', chart: /57 of 57 participants shown/, says: 'the chart opened on ALT with 57 of 57 participants', ends: 183 },
      { id: 'three-who-left', day: 183, date: '2012-07-31', chart: null, says: 'the site chart opened on the last review' },
      { id: 'events-before-day-one', day: 122, date: '2012-05-31', chart: /49 of 49/, says: 'the timelines opened with 49 of 49 participants' }
    ];
    for (const CASE of CASES) {
      const tag = `scenario ${CASE.id}: `;
      const sp = await newPage({ viewport: { width: 1280, height: 800 } });
      sp.on('pageerror', (e) => errors.push(tag + e.message));
      await sp.goto(server.url + '#scenario=' + CASE.id);
      await sp.waitForSelector('#scnGo:not([disabled])', { timeout: 60000 });
      check(await sp.evaluate(() => !document.querySelector('.smv')), `${tag}the address opens no view panel`);
      const ready = await sp.evaluate(() => ({ day: window.__sim.S.day, date: window.__sim.S.gsm.date, play: document.getElementById('play').disabled, tabs: getComputedStyle(document.getElementById('tabs')).display, notice: document.querySelector('.scn-notice').textContent, status: (document.querySelector('.scn-status') || {}).textContent || '' }));
      check(ready.day === CASE.day && ready.date === CASE.date, `${tag}the clock stops on day ${ready.day}, review of ${ready.date}`);
      check(ready.play && ready.tabs === 'none', `${tag}Play is held and the step panel has taken the tabs' place`);
      check(/Synthetic data/.test(ready.notice), `${tag}the synthetic-data line is at the top of the panel`);
      check(/Draft wording/.test(ready.status), `${tag}the panel says the wording is a draft ("${ready.status}")`);
      await shot(sp, CASE.id + '-0-intro');
      await sp.click('#scnGo');
      const steps = await sp.evaluate((id) => window.SimStudy.scenarios.list.find((x) => x.id === id).steps.map((x) => ({ id: x.id, wait: x.wait || null, wrong: x.ask.choices.findIndex((c) => !c.right), right: x.ask.choices.findIndex((c) => c.right) })), CASE.id);
      await sp.waitForSelector(`[data-step="${steps[0].id}"]`);
      check(await sp.evaluate((re) => window.SimStudy.scenarios.state.chart && (!re || new RegExp(re).test(document.getElementById('vizBody').innerText)), CASE.chart && CASE.chart.source), `${tag}${CASE.says}, so every check in the file passed`);
      let n = 0;
      for (const step of steps) {
        await sp.waitForSelector(`[data-step="${step.id}"]`);
        await sp.waitForTimeout(500);
        if (CASE.id === 'review-cycle' && (step.id === 'june' || step.id === 'july' || step.id === 'cleared')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, canvas: !!document.querySelector('#vizBody canvas') }));
          const want = { june: ['2012-06-30', /Adverse Event Rate over time · site 9432/], july: ['2012-07-31', /Adverse Event Rate over time · site 9432/], cleared: ['2012-07-31', /Non-Important Protocol Deviation Rate over time · site 9432/] }[step.id];
          check(at.date === want[0] && want[1].test(at.title) && at.canvas, `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn`);
        }
        if (CASE.id === 'rare-event-low-flag' && (step.id === 'march' || step.id === 'lesson')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, rings: document.querySelectorAll('.scn-ring.dot').length }));
          check(at.date === '2012-03-31' && /Serious Adverse Event Rate by site/.test(at.title) && (step.id !== 'march' || at.rings === 1), `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn${step.id === 'march' ? ' and site 5716 ringed' : ''}`);
        }
        if (CASE.id === 'big-site-deviations' && (step.id === 'trend' || step.id === 'size' || step.id === 'pull')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, canvas: !!document.querySelector('#vizBody canvas'), rings: document.querySelectorAll('.scn-ring.dot').length }));
          const want = { trend: [/^Important Protocol Deviation Rate over time · site 2956/, 0], size: [/^Important Protocol Deviation Rate by site/, 2], pull: [/^Important Protocol Deviation Rate by site/, 1] }[step.id];
          check(at.date === '2012-07-31' && want[0].test(at.title) && at.canvas && at.rings === want[1], `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn and ${at.rings} site(s) ringed`);
        }
        if (CASE.id === 'lab-abnormalities-accrue' && (step.id === 'june' || step.id === 'july')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, canvas: !!document.querySelector('#vizBody canvas'), rings: document.querySelectorAll('.scn-ring.dot').length }));
          const want = { june: '2012-06-30', july: '2012-07-31' }[step.id];
          check(at.date === want && /Grade 3\+ Lab Abnormality Rate by site/.test(at.title) && at.canvas && at.rings === 1, `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn and site 806 ringed`);
        }
        if (CASE.id === 'lab-boxes-over-time' && (step.id === 'july' || step.id === 'habit')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, canvas: !!document.querySelector('#vizBody canvas'), measure: (document.querySelector('#vizBody select') || {}).value }));
          check(at.date === '2012-07-31' && at.title === 'Results Over Time' && at.canvas && at.measure === 'Alkaline Phosphatase (U/L)', `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn on ${at.measure}`);
        }
        if (CASE.id === 'three-who-left' && (step.id === 'read' || step.id === 'month' || step.id === 'weigh')) {
          const at = await sp.evaluate(() => ({ date: window.__sim.S.gsm.date, title: document.getElementById('vizTitle').textContent, canvas: !!document.querySelector('#vizBody canvas'), rings: document.querySelectorAll('.scn-ring.dot').length }));
          const want = { read: [/Study Discontinuation Rate by site/, 0], month: [/Study Discontinuation Rate over time · site 8554/, 0], weigh: [/Study Discontinuation Rate by site/, 1] }[step.id];
          check(at.date === '2012-07-31' && want[0].test(at.title) && at.canvas && at.rings === want[1], `${tag}step "${step.id}" is on the review of ${at.date}, with "${at.title}" drawn and ${at.rings} site ringed`);
        }
        if (step.id === 'corner') check(await sp.evaluate(() => document.querySelectorAll('.scn-ring').length === 1), `${tag}the top-right corner is ringed`);
        if (step.id === 'across') check(await sp.evaluate(() => /Non-Important Protocol Deviation Rate/.test(document.getElementById('vizTitle').textContent) && document.querySelectorAll('.scn-ring.dot').length === 2), `${tag}the step put the deviations chart in place, with both sites ringed`);
        if (CASE.id === 'quiet-site' && (step.id === 'read' || step.id === 'low')) check(await sp.evaluate(() => { const a = document.querySelector('#scen .scn-guide a'); return !!a && /^https:\/\/gilead-public\.github\.io\/gsm\.guide\/pages\/kri-/.test(a.href) && a.target === '_blank'; }), `${tag}step "${step.id}" links to its page of the guide, in a new tab`);
        if (step.id === 'low') check(await sp.evaluate(() => document.querySelectorAll('.scn-ring.dot').length === 2), `${tag}the two flagged sites are ringed`);
        if (step.wait) {
          check(await sp.evaluate(() => !document.querySelector('.scn-choice')), `${tag}step "${step.id}" asks nothing until the player has done what it says`);
          // What a player would do: a real click on the ringed point or row, or a choice in the chart's own control.
          if (step.wait.read === 'state.summarizeBy' || step.wait.read === 'state.measure') await sp.selectOption('#vizBody select', step.wait.is);
          else if (String(step.wait.read || '').indexOf('state.expanded') === 0) await sp.click('#vizBody .ae-major .ae-toggle');
          // The Adverse Event Timelines take no ring on the plot: click the participant's label on the y axis.
          else if (step.wait.selected && !(await sp.evaluate(() => !!document.querySelector('.scn-ring')))) {
            await sp.evaluate(async (id) => {
              const cv = document.querySelector('#vizBody canvas'), ch = window.SafetyViz.kit.Chart.getChart(cv), body = document.getElementById('vizBody');
              const y = () => cv.getBoundingClientRect().top + ch.scales.y.getPixelForValue(ch.scales.y.getLabels().indexOf(id));
              body.scrollTop += y() - 400; await new Promise((r) => setTimeout(r, 200));
            }, step.wait.selected);
            const at = await sp.evaluate((id) => { const cv = document.querySelector('#vizBody canvas'), ch = window.SafetyViz.kit.Chart.getChart(cv), r = cv.getBoundingClientRect(); return { x: r.left + ch.chartArea.left - 25, y: r.top + ch.scales.y.getPixelForValue(ch.scales.y.getLabels().indexOf(id)) }; }, step.wait.selected);
            await sp.mouse.click(at.x, at.y);
          }
          else { const at = await sp.evaluate(() => { const r = document.querySelector('.scn-ring').getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 60), y: r.top + r.height / 2 }; }); await sp.mouse.click(at.x, at.y); }
          await sp.waitForSelector('.scn-choice', { timeout: 5000 }).catch(() => {});
          check(await sp.evaluate(() => !!document.querySelector('.scn-choice')), `${tag}doing it on the chart brings the question ("${step.id}")`);
        }
        // One wrong answer on the second step only, to check the retry and the count of first tries.
        if (n === 1) { await sp.click(`.scn-choice[data-choice="${step.wrong}"]`); check(await sp.evaluate(() => document.querySelector('.scn-says').classList.contains('wrong') && !document.getElementById('scnNext')), `${tag}a wrong answer gives its feedback and no Next`); }
        await sp.click(`.scn-choice[data-choice="${step.right}"]`);
        await shot(sp, CASE.id + '-' + (n + 1) + '-' + step.id);
        await sp.click('#scnNext');
        n++;
      }
      await sp.waitForSelector('[data-step="summary"]');
      const score = await sp.evaluate(() => document.getElementById('scnScore').textContent);
      check(new RegExp((steps.length - 1) + ' of ' + steps.length).test(score), `${tag}played through to the summary ("${score}")`);
      await shot(sp, CASE.id + '-7-summary');
      // The case is marked finished in this browser, and "Back to training" shows it so.
      if (CASE.id === 'quiet-site') {
        check(await sp.evaluate(() => document.querySelectorAll('#scen .scn-guide a[href^="https://gilead-public.github.io/gsm.guide/"]').length) === 0 && await sp.evaluate((id) => { const d = window.SimStudy.scenarios.progress()[id]; return !!d && d.of === 6 && d.first === 5; }, CASE.id), `${tag}finishing it is remembered, with 5 of 6 on the first try`);
        await sp.click('#scnCourse');
        await sp.waitForSelector('#panel #courseTally');
        const back = await sp.evaluate(() => ({ on: window.SimStudy.scenarios.on, n: window.SimStudy.scenarios.list.length, tally: document.getElementById('courseTally').textContent, row: (document.querySelector('.course-list li.done') || {}).textContent || '' }));
        check(back.on === null && back.tally === `1 of ${back.n} done` && /A quiet site/.test(back.row) && /Finished · 5 of 6/.test(back.row), `${tag}"Back to training" leaves the case and shows it finished ("${back.tally}")`);
        await shot(sp, 'course-1-after');
        await sp.click('.course-list li.done button');
        await sp.waitForSelector('#scnGo:not([disabled])', { timeout: 60000 });
        check(await sp.evaluate(() => window.SimStudy.scenarios.on) === 'quiet-site', `${tag}"Play again" on the Training tab starts the case again`);
        await sp.close();
        continue;
      }
      await sp.click('#scnOn');
      const left = await sp.evaluate(() => ({ on: window.SimStudy.scenarios.on, play: document.getElementById('play').disabled, day: window.__sim.S.day, viz: document.getElementById('viz').hidden, tabs: getComputedStyle(document.getElementById('tabs')).display }));
      check(left.on === null && !left.play && left.day === (CASE.ends || CASE.day) && left.viz && left.tabs !== 'none', `${tag}"Carry on playing" gives the page back, with the clock where it stopped`);
      await sp.click('#pick');
      await sp.waitForSelector('.prow[data-study="preset:cdisc-pilot-protocol"]');
      await sp.hover('.prow[data-study="preset:cdisc-pilot-protocol"]');
      await sp.waitForSelector(`#pickSide [data-scenario="${CASE.id}"]`);
      check(true, `${tag}listed beside its study in the Study menu`);
      await shot(sp, CASE.id + '-8-menu');
      await sp.close();
    }
  }
  // ---- study.machine's views: in the city's place for a built study, in a panel for the made-up trial ----
  {
    const own = new URL(server.url).origin;
    // A page that records what must not happen on it: an error in the console or the page, and a request to anywhere
    // but the test server (seen even when --offline cuts it).
    const watched = async (options) => {
      const p = await newPage(options);
      const seen = { console: [], page: [], outside: [] };
      p.on('console', (m) => { if (m.type() === 'error') seen.console.push(m.text()); });
      p.on('pageerror', (e) => seen.page.push(e.message));
      p.on('request', (r) => { const u = r.url(); if (!/^(data|blob):/.test(u) && new URL(u).origin !== own) seen.outside.push(u); });
      return { p, seen };
    };
    const clean = (seen) => seen.console.length === 0 && seen.page.length === 0 && seen.outside.length === 0;
    const told = (seen) => [...seen.console.map((t) => 'console: ' + t), ...seen.page.map((t) => 'page: ' + t), ...seen.outside.map((t) => 'request: ' + t)].join(' | ').slice(0, 400);
    const ready = (p) => p.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg && window.SimStudy && window.SimStudy.views, null, { timeout: 60000 });
    // The view in the panel (the made-up trial's fallback), and the view in the city's place.
    const mounted = (p, id) => p.waitForFunction((v) => window.SimStudy && window.SimStudy.views && window.SimStudy.views.mounted === v, id, { timeout: 30000 }).then(() => true).catch(() => false);
    const staged = (p, id) => p.waitForFunction((v) => window.SimStudy && window.SimStudy.views && window.SimStudy.views.stage.mounted === v && window.SimStudy.views.stage.day !== null, id, { timeout: 30000 }).then(() => true).catch(() => false);
    // The View menu on the line over the stage: open it and press a view's row.
    const pickView = async (p, id) => { await p.click('#viewPick'); await p.click(`#pickMenu [data-view="${id}"]`); };
    const viewNow = (p) => p.evaluate(() => document.getElementById('viewPick').dataset.view);
    const frames = (p, n = 10) => p.evaluate((k) => new Promise((r) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
    const play = (p, days) => p.evaluate((n) => { const sim = window.__sim, to = sim.S.day + n; let k = 0; while (sim.S.day < to && !sim.S.done && k++ < 3000) sim.tick(); }, days);
    // What a view left in `sel`: canvas pixels that differ from the corner one, or SVG shapes (flow draws SVG).
    const drawn = (p, sel) => p.evaluate((root) => {
      let ink = 0;
      for (const c of document.querySelectorAll(root + ' canvas')) {
        if (!c.width || !c.height) continue;
        const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        for (let i = 4; i < px.length; i += 4) if (px[i] !== px[0] || px[i + 1] !== px[1] || px[i + 2] !== px[2] || px[i + 3] !== px[3]) ink++;
      }
      const shapes = document.querySelectorAll(root + ' svg circle, ' + root + ' svg rect, ' + root + ' svg path, ' + root + ' svg line, ' + root + ' svg polygon').length;
      return { ink, shapes, ok: ink > 500 || shapes > 20 };
    }, sel);
    const ids = await page.evaluate(() => window.SimStudy && window.SimStudy.views ? [...window.SimStudy.views.ids] : []);
    check(ids.join(',') === 'classic,under-city,subway,flow,factory,tree', `views: study.machine lists ${ids.length} views (${ids.join(', ')})`);
    {
      await page.evaluate(() => window.__sim.openViz && document.getElementById('vizClose').click());
      const b = await page.evaluate(() => { const v = document.getElementById('viewPick'), line = document.getElementById('stageLine').getBoundingClientRect(), r = v.getBoundingClientRect(); return { tag: v.tagName, popup: v.getAttribute('aria-haspopup'), name: v.getAttribute('aria-label'), view: v.dataset.view, onLine: r.top >= line.top && r.bottom <= line.bottom && r.left - line.left < 10, select: document.querySelectorAll('select#viewPick, #bar select').length }; });
      await page.click('#viewPick');
      const rows = await page.evaluate(() => [...document.querySelectorAll('#pickMenu [data-view]')].map((r) => r.querySelector('b').textContent + (r.getAttribute('aria-selected') === 'true' ? '*' : '')).join(','));
      await page.keyboard.press('Escape');
      check(b.tag === 'BUTTON' && b.popup === 'true' && b.select === 0 && b.onLine && b.view === 'classic' && b.name === 'View: Classic city', `views: the View menu is a button at the left of the line over the stage, named "${b.name}", no native select`);
      check(rows === 'Classic city*,Under the city,Subway map,Flow chart,Factory,Christmas tree,Portfolio map', `views: its menu lists the six views and portfolio, no City, and Classic city is checked for the pilot study with no view in the address (${rows})`);
    }

    // Each view, for the pilot study, in the city's place, from its address, mid-study.
    const SIZES = [{ width: 1280, height: 800, colorScheme: 'light' }, { width: 1280, height: 800, colorScheme: 'dark' }, { width: 390, height: 844, colorScheme: 'light' }];
    for (const id of ids) for (const { width, height, colorScheme } of SIZES) {
      const tag = `stage #${id}-view, ${colorScheme}, ${width} by ${height}: `;
      const { p, seen } = await watched({ colorScheme, viewport: { width, height } });
      // No about=off: a first visit through a view address must not open About over the stage.
      await p.goto(server.url + '#' + id + '-view');
      await ready(p);
      const up = await staged(p, id);
      await play(p, 90); await frames(p);
      const got = await p.evaluate((v) => {
        const wrap = document.getElementById('cityWrap').getBoundingClientRect(), sv = document.querySelector('#stageArea > .ss-view'), r = sv ? sv.getBoundingClientRect() : {};
        const frame = document.querySelector('.ss-view .sm-stage-frame'), f = frame ? frame.getBoundingClientRect() : { width: 0, height: 0 }, cap = document.querySelector('.ss-view-cap').getBoundingClientRect();
        const gone = (id) => getComputedStyle(document.getElementById(id)).display === 'none';
        return { study: window.__sim.S.cfg.id, day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, hash: location.hash, pick: document.getElementById('viewPick').dataset.view,
          panel: !!document.querySelector('.smv'), about: !document.getElementById('viz').hidden, name: sv && sv.getAttribute('aria-label'), role: sv && sv.getAttribute('role'),
          inside: !!sv && r.left >= wrap.left - 1 && r.right <= wrap.right + 1 && r.top >= wrap.top - 1 && r.bottom <= wrap.bottom + 1,
          fits: f.width > 0 && f.height > 0 && f.top >= cap.bottom - 1 && f.bottom <= wrap.bottom + 1, fw: Math.round(f.width), fh: Math.round(f.height),
          city: gone('city') && gone('phase') && gone('hint'), scroll: document.documentElement.scrollWidth, inner: innerWidth,
          ss: !!sv && !sv.closest('.ss') && !sv.querySelector('.ss') };
      }, id);
      const ink = await drawn(p, '.ss-view');
      check(up && got.study === 'PILOT-PROTOCOL' && got.hash === '#' + id + '-view' && got.pick === id && !got.panel && !got.about, `${tag}the view is in the city's place for ${got.study}, the address and the Views menu name it, no panel and no About over it`);
      check(got.shown === got.day && got.day >= 89, `${tag}the view shows the page's day (${got.shown} of ${got.day})`);
      check(got.inside && got.fits && got.city && got.ss, `${tag}the view fills the stage (${got.fw} by ${got.fh}) under its caption, the city, its phase and its hint are hidden, and the page's button look stays out`);
      check(got.role === 'region' && /view of PILOT-PROTOCOL/.test(got.name || ''), `${tag}the stage view has a name ("${got.name}")`);
      check(ink.ok, `${tag}the view drew (${ink.ink} pixels of ink, ${ink.shapes} SVG shapes)`);
      if (width < 500) check(got.scroll <= got.inner, `${tag}nothing runs off the side (${got.scroll} of ${got.inner})`);
      check(clean(seen), `${tag}no console error, no page error, no outside request` + (clean(seen) ? '' : ` (${told(seen)})`));
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `stage-${id}-${colorScheme}-${width}.png`) });
      await p.close();
    }

    // The page's clock drives the view; the Views menu; a study switch; selection both ways; back to the city.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#about=off');
      await ready(p);
      check(await staged(p, 'classic') && await p.evaluate(() => !/-view/.test(location.hash) && !document.querySelector('.smv')), 'stage: with no view in the address the pilot study opens in Classic city, in the city\'s place');
      await pickView(p, 'classic');
      check(await staged(p, 'classic') && await p.evaluate(() => location.hash === '#classic-view' && !document.querySelector('.smv')), 'stage: choosing Classic city in the View menu keeps it, and the address says #classic-view');
      const d0 = await p.evaluate(() => window.SimStudy.views.stage.day);
      await play(p, 30); await frames(p);
      const d1 = await p.evaluate(() => ({ day: window.SimStudy.views.stage.day, page: window.__sim.S.day, cap: document.querySelector('.ss-view-cap').textContent }));
      check(d1.day === d1.page && d1.day >= d0 + 29 && new RegExp('^PILOT-PROTOCOL · \\w+ · day ' + d1.day + ' · \\d+ of \\d+ enrolled$').test(d1.cap), `stage: 30 days on the page's clock move the view from day ${d0} to day ${d1.day} ("${d1.cap}")`);
      await p.click('#play');
      await p.waitForFunction((d) => window.SimStudy.views.stage.day > d + 3, d1.day, { timeout: 10000 }).catch(() => {});
      await p.click('#play');
      const d2 = await p.evaluate(() => window.SimStudy.views.stage.day);
      check(d2 > d1.day + 3, `stage: Play runs the view with the page (day ${d1.day} to ${d2})`);
      // From the view to the page: a site's key in the view picks the site as a click in the city does.
      const site = await p.evaluate(() => window.__sim.S.sites.find((s) => s.active).id);
      // The view lists its sites' keys in the page's order (both by opening day, then file order), departments after.
      const keyIx = await p.evaluate((sid) => window.__sim.S.sites.findIndex((x) => x.id === sid), site);
      await p.focus(`.ss-view .sm-classic-key >> nth=${keyIx}`); await p.keyboard.press('Enter');
      await frames(p, 3);
      const picked = await p.evaluate(() => ({ sel: window.__sim.sel, id: window.__sim.sel === null ? null : window.__sim.S.sites[window.__sim.sel].id, tab: document.querySelector('#tabs [aria-selected="true"]').id, playing: document.getElementById('play').textContent }));
      check(picked.id === site && picked.tab === 'tab-week', `stage: picking site ${site} in the view picks it on the page and opens Monitoring, as a click in the city does (${picked.id}, ${picked.tab})`);
      // A department in the view opens its tab.
      await p.focus('.ss-view .sm-classic-key >> text=/^Safety/'); await p.keyboard.press('Enter');
      check(await p.evaluate(() => document.querySelector('#tabs [aria-selected="true"]').id === 'tab-safety'), 'stage: the Safety building in the view opens the Safety tab');
      // From the page to the view: a site picked in the right panel is pressed in the view.
      const other = await p.evaluate(() => { const sim = window.__sim, i = sim.S.sites.findIndex((s, k) => s.active && k !== sim.sel); sim.sel = i; return { id: sim.S.sites[i].id, i }; });
      await frames(p, 3);
      check(await p.evaluate((i) => { const keys = [...document.querySelectorAll('.ss-view .sm-classic-key')]; return keys[i].getAttribute('aria-pressed') === 'true' && keys.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1; }, other.i), `stage: a site picked on the page (${other.id}) is marked in the view`);
      // A chart opens over the view, as over the city, and closing it shows the view again.
      await p.evaluate(() => window.__sim.openViz('aeExplorer'));
      const over = await p.evaluate(() => { const v = document.getElementById('viz'), r = v.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !v.hidden && v.contains(at) && !!document.querySelector('.ss-view'); });
      await p.click('#vizClose');
      check(over && await p.evaluate(() => document.getElementById('viz').hidden && window.SimStudy.views.stage.mounted === 'classic'), 'stage: a chart opens over the view, and Close shows the view again');
      // Another view, then a study switch: the choice is kept.
      await pickView(p, 'tree');
      await staged(p, 'tree');
      await p.evaluate(() => window.__sim.start('built'));
      const kept = await staged(p, 'tree');
      check(kept && await p.evaluate(() => window.__sim.S.day <= 0 && window.SimStudy.views.stage.day === 0 && document.querySelectorAll('.ss-view').length === 1 && document.querySelectorAll('.ss-view .sm-stage-frame').length === 1), 'stage: opening the study again keeps the Christmas tree, drawn again from day 0, once');
      // Past the last day of the data the view holds, and the caption says so.
      await play(p, 400); await frames(p);
      const end = await p.evaluate(() => ({ day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, cap: document.querySelector('.ss-view-cap').textContent }));
      const last = +((/the data end on day (\d+)/.exec(end.cap) || [])[1]);
      check(end.day > last && end.shown === end.day && /so the view holds there$/.test(end.cap), `stage: past the data's last day the view holds ("${end.cap.slice(-55)}")`);
      // Back goes to the view before; an address with no view gives the default, Classic city, not the old city.
      await p.goBack();
      check(await staged(p, 'classic'), 'stage: Back goes to the view before');
      await pickView(p, 'flow'); await staged(p, 'flow');
      await p.evaluate(() => { location.hash = ''; });
      check(await staged(p, 'classic') && await p.evaluate(() => location.hash === '' && document.getElementById('viewPick').dataset.view === 'classic' && getComputedStyle(document.getElementById('city')).display === 'none'), 'stage: an address with no view draws Classic city for the pilot study, and the View menu says so');
      check(clean(seen), 'stage: no console error, no page error, no outside request while playing, picking and switching' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }

    // A link to a view lands in the stage for the pilot study, and so does a reload.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#subway-view');
      await ready(p);
      const a = await staged(p, 'subway');
      await p.reload(); await ready(p);
      const b = await staged(p, 'subway');
      check(a && b && await p.evaluate(() => !document.querySelector('.smv') && window.__sim.S.cfg.id === 'PILOT-PROTOCOL' && document.getElementById('viewPick').dataset.view === 'subway'), 'stage: #subway-view, opened and reloaded, draws the pilot study in the city\'s place');
      // How fast, for the record (not a check): converting the study, mounting a view, and setDay while playing.
      await p.click('#speedBtn'); await p.click('[data-speed="30"]'); // a speed button also starts the clock
      await p.waitForTimeout(3000);
      await p.click('#play');
      const t = await p.evaluate(() => { const T = window.SimStudy.views.stage.timing, s = T.setDay.slice().sort((x, y) => x - y), q = (k) => s.length ? s[Math.min(s.length - 1, Math.floor(k * s.length))] : NaN; return { convert: T.convert, mount: T.mount, n: s.length, median: q(0.5), p95: q(0.95), max: s[s.length - 1] }; });
      console.log(`  note: pilot study, subway view: convert ${t.convert.toFixed(0)} ms, mount ${t.mount.toFixed(0)} ms; setDay while playing at a month a second: ${t.n} calls, median ${t.median.toFixed(2)} ms, 95th percentile ${t.p95.toFixed(2)} ms, longest ${t.max.toFixed(2)} ms`);
      check(clean(seen), 'stage: no console error, no page error, no outside request on a view link and reload' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }

    // A vector view stays sharp when the stage grows past 960 pixels: its canvas is made again, at least as wide as shown.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#classic-view');
      await ready(p); await staged(p, 'classic');
      const sharp = () => p.evaluate(() => { const c = document.querySelector('.ss-view canvas'), f = document.querySelector('.ss-view .sm-stage').getBoundingClientRect(); return { backing: c.width, shown: Math.round(f.width * devicePixelRatio) }; });
      const small = await sharp();
      await p.setViewportSize({ width: 2400, height: 1400 });
      await p.waitForFunction(() => { const c = document.querySelector('.ss-view canvas'), f = document.querySelector('.ss-view .sm-stage'); if (!c || !f) return false; const w = f.getBoundingClientRect().width; return w > 1100 && c.width >= Math.round(w * devicePixelRatio); }, null, { timeout: 5000 }).catch(() => {});
      await staged(p, 'classic');
      const big = await sharp();
      check(small.backing >= small.shown && big.shown > 1100 && big.backing >= big.shown && clean(seen), `stage: Classic city keeps its canvas at least as wide as it is shown (${small.backing} for ${small.shown}, then ${big.backing} for ${big.shown} pixels)`);
      await p.close();
    }
    // Full screen: the bar's button hides the sidebar and the footer, the stage fills the page, and Escape (or the button) gives them back.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#subway-view');
      await ready(p); await staged(p, 'subway'); await frames(p);
      const size = () => p.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); return { w: Math.round(r('cityWrap').width), h: Math.round(r('cityWrap').height), side: getComputedStyle(document.getElementById('side')).display, foot: getComputedStyle(document.getElementById('ticker')).display, bar: Math.round(r('bar').height), hash: location.hash, stored: localStorage.length }; });
      const btn = () => p.evaluate(() => { const b = document.getElementById('full'); return { text: b.textContent, name: b.getAttribute('aria-label'), icon: b.querySelector('use').getAttribute('href'), pressed: b.getAttribute('aria-pressed'), tag: b.tagName, tab: b.tabIndex, shown: b.offsetParent !== null }; });
      const off = await size(), b0 = await btn();
      check(b0.tag === 'BUTTON' && b0.name === 'Full screen' && b0.text === 'Full screen' && b0.icon === '#i-full' && b0.pressed === 'false' && b0.shown && b0.tab >= 0, 'full screen: the line over the stage has a "Full screen" button, icon and words, not pressed, in the tab order');
      const bar = await p.evaluate(() => { const b = document.getElementById('full').getBoundingClientRect(), r = document.getElementById('stageLine').getBoundingClientRect(); return b.top >= r.top && b.bottom <= r.bottom && r.right - b.right < 10 && !document.getElementById('bar').contains(document.getElementById('full')); });
      check(bar, 'full screen: the button sits at the right end of the line over the stage, not in the top bar');
      // The keyboard: Tab to it from the Views menu, Enter presses it.
      await p.focus('#viewPick'); await p.keyboard.press('Tab');
      check(await p.evaluate(() => document.activeElement.id === 'full'), 'full screen: Tab from the View menu reaches the button');
      await p.keyboard.press('Enter');
      await p.waitForFunction(() => document.body.classList.contains('full'));
      await p.waitForFunction((w) => document.querySelector('.ss-view .sm-stage').getBoundingClientRect().width > w, off.w - 400, { timeout: 5000 }).catch(() => {});
      await frames(p, 15);
      const on = await size(), b1 = await btn();
      check(on.side === 'none' && on.foot === 'none' && on.w > off.w + 400 && on.h > off.h + 50 && on.bar === off.bar, `full screen: on, the sidebar and the footer are hidden and the stage grows (${off.w}x${off.h} to ${on.w}x${on.h}), the bar stays`);
      check(b1.name === 'Exit full screen' && b1.icon === '#i-exitfull' && b1.pressed === 'true' && await p.evaluate(() => getComputedStyle(document.querySelector('#full .w')).display === 'none'), 'full screen: on, the button is the exit icon, named "Exit full screen", and is pressed');
      check(on.hash === '#subway-view' && on.stored === off.stored, 'full screen: the address and the browser\'s storage are untouched');
      const ink = await drawn(p, '.ss-view');
      const fit = await p.evaluate(() => { const f = document.querySelector('.ss-view .sm-stage').getBoundingClientRect(), h = document.querySelector('.ss-view-host').getBoundingClientRect(); return { fw: f.width, fh: f.height, hw: h.width, hh: h.height, mounted: window.SimStudy.views.stage.mounted }; });
      check(fit.mounted === 'subway' && ink.ok && fit.fw > 1000 && fit.fw <= fit.hw + 1 && fit.fh <= fit.hh + 1, `full screen: the subway view is still mounted and drawn (${ink.ink} pixels), ${Math.round(fit.fw)} pixels wide, inside its stage`);
      await p.click('#full');
      await p.waitForFunction(() => !document.body.classList.contains('full'));
      await frames(p, 15);
      const back = await size();
      check(back.w === off.w && back.h === off.h && back.side !== 'none' && back.foot !== 'none' && await p.evaluate(() => document.getElementById('full').getAttribute('aria-label') === 'Full screen' && document.getElementById('full').getAttribute('aria-pressed') === 'false' && document.querySelector('.ss-view .sm-stage').getBoundingClientRect().width < 1000), 'full screen: the button again restores the sidebar, the footer and the sizes');
      // Escape leaves the mode.
      await p.click('#full'); await p.waitForFunction(() => document.body.classList.contains('full'));
      await p.focus('#play'); await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.body.classList.contains('full') && document.getElementById('full').getAttribute('aria-pressed') === 'false'), 'full screen: Escape turns it off');
      // The city (shown where the views cannot draw) fills the freed stage too.
      await p.evaluate(() => window.SimStudy.views.choose('city')); await frames(p, 5);
      const c0 = await p.evaluate(() => document.getElementById('city').clientWidth);
      await p.click('#full'); await frames(p, 5);
      const c1 = await p.evaluate(() => { const c = document.getElementById('city'); return { w: c.clientWidth, back: c.width }; });
      check(c1.w > c0 + 400 && c1.back >= c1.w, `full screen: the city canvas widens (${c0} to ${c1.w}) and is redrawn at that size`);
      check(clean(seen), 'full screen: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
      if (process.env.SHOTS) {
        const { p: q } = await watched({ viewport: { width: 1280, height: 800 } });
        await q.goto(server.url + '#subway-view'); await ready(q); await staged(q, 'subway'); await q.evaluate(() => window.__sim.tick && 0); await frames(q, 20);
        await q.screenshot({ path: path.join(process.env.SHOTS, 'full-off.png') });
        await q.click('#full'); await frames(q, 40); await q.waitForTimeout(600);
        await q.screenshot({ path: path.join(process.env.SHOTS, 'full-on.png') });
        await q.close();
      }
    }
    // Escape belongs to the open panel first: with the made-up trial's views panel up, it closes the panel and the mode stays.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#study=made-up&about=off');
      await ready(p);
      await p.click('#full');
      await pickView(p, 'classic');
      check(await mounted(p, 'classic') && await p.evaluate(() => !!document.querySelector('.smv')), 'full screen: with the mode on, the made-up trial\'s views panel still opens');
      await p.evaluate(() => document.querySelector('.smv').focus());
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.querySelector('.smv') && document.body.classList.contains('full')), 'full screen: Escape with the views panel open closes the panel and leaves the mode on');
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.body.classList.contains('full')), 'full screen: the next Escape turns the mode off');
      // The same for the Study menu and for an open chart or About panel.
      await p.click('#full'); await p.click('#pick');
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => document.getElementById('pickMenu').hidden && document.body.classList.contains('full')), 'full screen: Escape with the Study menu open closes the menu and leaves the mode on');
      await p.waitForTimeout(800); seen.console.length = 0; seen.outside.length = 0; // opening the Study menu asks study.builder's site for its list, which --offline cuts
      await p.click('#info');
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => document.getElementById('viz').hidden && document.body.classList.contains('full')), 'full screen: Escape with About open closes About and leaves the mode on');
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.body.classList.contains('full')), 'full screen: the next Escape turns the mode off');
      check(clean(seen), 'full screen: no console error, no page error, no outside request with the panels' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }
    // At 390 wide the page is one column: the button is an icon alone, and full screen gives the stage the whole height under the bar.
    {
      const { p, seen } = await watched({ viewport: { width: 390, height: 800 } });
      await p.goto(server.url + '#study=made-up&about=off');
      await ready(p);
      const b = await p.evaluate(() => ({ shown: getComputedStyle(document.getElementById('full')).display !== 'none', words: getComputedStyle(document.querySelector('#full .w')).display, h: document.getElementById('cityWrap').getBoundingClientRect().height }));
      await p.click('#full'); await frames(p, 5);
      const on = await p.evaluate(() => ({ side: getComputedStyle(document.getElementById('side')).display, foot: getComputedStyle(document.getElementById('ticker')).display, h: document.getElementById('cityWrap').getBoundingClientRect().height, bottom: document.getElementById('cityWrap').getBoundingClientRect().bottom, inner: innerHeight }));
      check(b.shown && b.words === 'none' && on.side === 'none' && on.foot === 'none' && on.h > b.h + 200 && Math.abs(on.bottom - on.inner) < 3, `full screen: at 390 wide the button is an icon, and on, the stage takes the height the sidebar and footer had (${Math.round(b.h)} to ${Math.round(on.h)} pixels)`);
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.body.classList.contains('full') && getComputedStyle(document.getElementById('side')).display !== 'none'), 'full screen: at 390 wide Escape gives the sidebar back');
      check(clean(seen), 'full screen: no console error at 390 wide');
      await p.close();
    }
    // A built study the views cannot read: a short message in the stage, and the city one click away.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#classic-view');
      await ready(p); await staged(p, 'classic');
      await p.evaluate(async () => { const sim = window.__sim, o = sim.S.study, broken = Object.create(o); broken.layers = o.layers.filter((l) => l.id !== 'raw'); await sim.start('built', null, broken, 'no-raw-layer'); });
      await p.waitForSelector('.ss-view .ss-view-msg');
      const msg = await p.evaluate(() => document.querySelector('.ss-view .ss-view-msg').textContent);
      await p.click('.ss-view .ss-view-msg button');
      check(/cannot draw .*no raw layer/.test(msg) && await p.evaluate(() => !document.querySelector('.ss-view') && location.hash === '' && getComputedStyle(document.getElementById('city')).display !== 'none'), `stage: a study the views cannot read says so ("${msg.slice(0, 60)}…"), and "Show the city" gives the city back`);
      check(clean(seen), 'stage: no console error, no page error for a study the views cannot read' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }
    // Just after an update a browser can hold one old study.machine module beside new ones, and then none of the views
    // load. Here core/study.js lacks a function the Classic city imports, as 0.3.2's copy did: the page still opens
    // the pilot and plays it on its own city.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      const now = readFileSync(path.join(ROOT, 'vendor/study.machine/core/study.js'), 'utf8'), old = now.replace('export function siteFlagAt', 'function siteFlagAt');
      await p.route('**/study.machine/core/study.js', (r) => r.fulfill({ contentType: 'text/javascript', body: old }));
      await p.goto(server.url + '#about=off', { waitUntil: 'load' });
      await p.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);
      const from = await p.evaluate(() => window.__sim.S.day);
      await play(p, 91); await frames(p); await p.click('#viewPick');
      const s = await p.evaluate(() => ({ day: window.__sim.S.day, views: !!(window.SimStudy && window.SimStudy.views), view: !!document.querySelector('.ss-view'), label: document.getElementById('viewName').textContent, menu: !document.getElementById('pickMenu').hidden, rows: document.querySelectorAll('#pickMenu [data-view]').length }));
      const ink = await drawn(p, '#cityWrap');
      check(old !== now && s.day === from + 91 && !s.views && !s.view && s.label === 'City' && s.menu && s.rows === 0 && ink.ok && seen.page.length === 1 && /siteFlagAt/.test(seen.page[0]), `stage: with an old copy of one study.machine module no view loads, and the page plays on its own city (day ${s.day}, ${ink.ink} pixels drawn)`);
      await p.close();
    }

    // The made-up trial: the views fall back to the panel over the page, on sim.data's example study, and say so.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#study=made-up&about=off');
      await ready(p);
      const made = await p.evaluate(() => window.__sim.S.cfg.id);
      check(await p.evaluate(() => document.getElementById('viewPick').dataset.view === 'city' && !document.querySelector('.ss-view') && getComputedStyle(document.getElementById('city')).display !== 'none' && getComputedStyle(document.getElementById('phase')).display !== 'none'), 'made-up trial: the stage shows Sim Study\'s own city, and the View button says City');
      await p.click('#viewPick');
      const vm = await p.evaluate(() => ({ n: document.querySelectorAll('#pickMenu [data-view]').length, on: document.querySelectorAll('#pickMenu [data-view][aria-selected="true"]').length, note: (document.querySelector('#pickMenu .pick-note') || {}).textContent || '' }));
      await p.keyboard.press('Escape');
      check(vm.n === 7 && vm.on === 0 && /made-up trial.*own city.*example study/.test(vm.note), `made-up trial: the View menu still lists the six views and portfolio, none checked, and says why the stage is the city ("${vm.note.slice(0, 60)}…")`);
      await pickView(p, 'classic');
      const up = await mounted(p, 'classic'); await frames(p);
      const ink = await drawn(p, '.smv');
      const got = await p.evaluate(() => ({ notice: (document.querySelector('.smv-notice') || {}).textContent || '', label: (document.querySelector('.smv-label') || {}).textContent || '', sv: !!document.querySelector('.ss-view'), hash: location.hash, share: (document.querySelector('.smv-share') || {}).value }));
      check(up && ink.ok && made === 'ORG-301' && !got.sv && got.hash === '#classic-view', `panel: with the made-up trial (${made}), Classic city opens in the panel over the page (${ink.ink} pixels), not in the stage`);
      check(got.notice === 'This is an example study, because the made-up trial cannot feed the views yet.' && /sim\.data/.test(got.label) && /Simulated/.test(got.label), `panel: it says "${got.notice}", and names sim.data's simulated study`);
      check(got.share === server.url + '#classic-view', 'panel: the share field holds the view\'s address');
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'panel-made-up-classic.png') });
      // The panel's links, Back, Close, Escape, Space, Tab, and its own clock.
      await p.click('.smv-links a[href="#tree-view"]');
      const tree = await mounted(p, 'tree');
      await p.click('.smv-links a[href="#flow-view"]');
      const flow = await mounted(p, 'flow');
      check(tree && flow && await p.evaluate(() => document.querySelectorAll('.smv').length === 1 && document.querySelectorAll('.smv .sm-stage-frame').length === 1), 'panel: a link in the panel switches the view, and the old one is taken down');
      await p.goBack(); const back1 = await mounted(p, 'tree');
      await p.goBack(); const back2 = await mounted(p, 'classic');
      check(back1 && back2, 'panel: Back goes to the view before, one step at a time');
      await p.click('.smv-close');
      check(await p.evaluate(() => !document.querySelector('.smv') && location.hash === '' && document.getElementById('viewPick').dataset.view === 'city' && window.__sim.S.cfg.id === 'ORG-301'), 'panel: Close takes the panel away, the view out of the address, and the View button back to City');
      await p.goBack();
      check(await mounted(p, 'classic'), 'panel: Back after Close opens the view again');
      await frames(p);
      const before = await p.evaluate(() => document.getElementById('play').getAttribute('aria-label'));
      await p.keyboard.press('Space'); await frames(p, 5);
      const after = await p.evaluate(() => document.getElementById('play').getAttribute('aria-label'));
      check(before === after && await p.evaluate(() => !!document.querySelector('.smv')), `panel: Space in the panel does not play the page behind it ("${before}" stays "${after}")`);
      let kept = true;
      // Past the panel's last control, focus may go to the browser's own bar (the body here), never to the page behind.
      for (let i = 0; i < 40; i++) { await p.keyboard.press('Tab'); if (!await p.evaluate(() => { const a = document.activeElement; return !a || a === document.body || !!a.closest('.smv'); })) { kept = false; break; } }
      check(kept, 'panel: Tab never takes focus to the page behind the panel');
      await p.evaluate(() => { const r = document.querySelector('.smv-day'); r.value = '40'; r.dispatchEvent(new Event('input', { bubbles: true })); });
      check(await p.evaluate(() => /Day 40$/.test(document.querySelector('.smv-readout').textContent)), 'panel: the slider sets the view\'s day');
      await p.evaluate(() => document.querySelector('.smv').focus());
      await p.keyboard.press('Escape');
      check(await p.evaluate(() => !document.querySelector('.smv') && location.hash === ''), 'panel: Escape closes the panel');
      // A view chosen on a built study goes to the panel when the made-up trial opens, and back to the stage after.
      await p.evaluate(() => window.__sim.start('built'));
      await pickView(p, 'factory');
      const inStage = await staged(p, 'factory');
      await p.evaluate(() => window.__sim.start('arcade', 7));
      const inPanel = await mounted(p, 'factory');
      check(inStage && inPanel && await p.evaluate(() => !document.querySelector('.ss-view') && getComputedStyle(document.getElementById('city')).display !== 'none' && /made-up trial/.test(document.querySelector('.smv-notice').textContent)), 'panel: with Factory chosen, opening the made-up trial moves the view to the panel, with the notice, and gives the stage back to the city');
      check(clean(seen), 'panel: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }
    // ---- the top bar: the tape deck, its menus, Back one day and Restart ----
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#about=off');
      await ready(p); await staged(p, 'classic');
      // The deck: Restart, Back, Play, Forward, the readout, Speed, in that order, each with a name and a tooltip.
      const deck = await p.evaluate(() => [...document.querySelectorAll('#bar .deck > *')].map((n) => n.tagName === 'BUTTON' ? n.id + '=' + n.getAttribute('aria-label') + (n.title === n.getAttribute('aria-label') ? '' : ' (tooltip differs)') + (n.textContent.trim() ? ' (has words)' : '') + (n.querySelector('svg use') ? '' : ' (no icon)') : n.id));
      check(deck.join(' | ') === 'restart=Restart: back to day 0 | back=Back one day | play=Play | stepBtn=Forward one day | readout | speedBtn=Speed: 1 wk/s', `bar: the deck is icon keys in order, each named and with the same tooltip (${deck.join(' | ')})`);
      const order = await p.evaluate(() => { const at = (el) => el.getBoundingClientRect().left; const $ = (id) => document.getElementById(id); return at($('info')) < at($('pick')) && at($('pick')) < at($('restart')) && at($('speedBtn')) < at($('gh')) && $('info').closest('h1') !== null && $('info').getAttribute('aria-label') === 'What is Sim Study?' && !document.querySelector('#bar #viewPick, #bar #full, #bar #auto, #bar #fresh, #bar #date, #bar #money'); });
      check(order, 'bar: the title with its info icon, the Study button, the deck, then GitHub; no View menu, Full screen, New trial, Autopilot or second display in the bar');
      // The study's name in the button, on one line at 1280, for the pilot study and for a long name.
      const oneLine = () => p.evaluate(() => { const kids = [...document.getElementById('bar').children].filter((c) => c.getBoundingClientRect().height > 0 && getComputedStyle(c).display !== 'none'), mid = kids.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }); const t = document.querySelector('#pick .t'); return { rows: new Set(mid).size, h: Math.round(document.getElementById('bar').getBoundingClientRect().height), name: t.textContent, cut: t.scrollWidth > t.clientWidth, right: document.getElementById('gh').getBoundingClientRect().right <= innerWidth }; });
      const l1 = await oneLine();
      check(l1.rows === 1 && l1.h < 56 && !l1.cut && l1.right && /^PILOT-PROTOCOL: /.test(l1.name), `bar: at 1280 one line for the pilot study ("${l1.name}", whole, ${l1.h} pixels high)`);
      await p.evaluate(() => { window.__sim.S.cfg.listedName = 'A made-up name as long as the longest on the list, so long that the button has to cut it short at the end'; window.__sim.render(); });
      const l2 = await oneLine();
      check(l2.rows === 1 && l2.h === l1.h && l2.cut && l2.right, `bar: at 1280 one line with a ${l2.name.length}-character study name, cut short with an ellipsis`);
      await p.evaluate(() => { window.__sim.S.cfg.listedName = null; window.__sim.render(); });
      // The readout: the day of N and the phase in one display (the date is in its tooltip); the rest of the old second display is in the HQ tab.
      await play(p, 98 - await p.evaluate(() => window.__sim.S.day)); await p.evaluate(() => window.__sim.render());
      const rd = await p.evaluate(() => ({ text: document.getElementById('readout').textContent, clock: (document.getElementById('clockLine') || {}).textContent || '' }));
      check(/^Day 98 of 219 · Enrolling$/.test(rd.text) && /day 98 · week 15 · \d+ of 120 enrolled$/.test(rd.clock), `bar: one readout, day of N and phase ("${rd.text}"); the weekday, week and enrolled count are in the HQ tab ("${rd.clock}")`);
      // The speed key: a menu of the speeds with the current one checked; picking one plays at it.
      await p.click('#speedBtn');
      const sm = await p.evaluate(() => { const m = document.getElementById('pickMenu').getBoundingClientRect(), k = document.getElementById('speedBtn').getBoundingClientRect(); return { rows: [...document.querySelectorAll('#pickMenu [data-speed]')].map((r) => r.querySelector('b').textContent + (r.querySelector('i').textContent ? '[' + r.querySelector('i').textContent + ']' : '')).join(','), right: Math.abs(m.right - k.right) < 3, below: m.top >= k.bottom, open: document.getElementById('speedBtn').getAttribute('aria-expanded'), focus: document.activeElement.dataset.speed }; });
      check(sm.rows === '1 day/s,1 wk/s[✓ Now],1 mo/s' && sm.right && sm.below && sm.open === 'true' && sm.focus === '7', `speed: the key opens a menu under it, right-aligned, with the current speed checked (${sm.rows})`);
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'bar-speed-menu.png') });
      await p.click('#pickMenu [data-speed="30"]');
      const sp = await p.evaluate(() => ({ speed: window.__sim.speed, name: document.getElementById('speedBtn').getAttribute('aria-label'), tip: document.getElementById('speedBtn').title, play: document.getElementById('play').getAttribute('aria-label'), closed: document.getElementById('pickMenu').hidden }));
      check(sp.speed === 30 && sp.name === 'Speed: 1 mo/s' && sp.tip === 'Speed: 1 mo/s' && sp.play === 'Pause' && sp.closed, `speed: picking 1 mo/s closes the menu, plays at that speed, and the key says "${sp.tip}"`);
      await p.click('#play');
      // The View menu from the keyboard: Enter opens it on the checked view, the arrows move, Enter picks, Escape closes.
      await p.focus('#viewPick'); await p.keyboard.press('Enter');
      const k0 = await p.evaluate(() => document.activeElement.dataset.view);
      await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown');
      const k1 = await p.evaluate(() => document.activeElement.dataset.view);
      await p.keyboard.press('Enter');
      const sub = await staged(p, 'subway');
      check(k0 === 'classic' && k1 === 'subway' && sub && await p.evaluate(() => document.getElementById('pickMenu').hidden && location.hash === '#subway-view' && document.activeElement.id === 'viewPick'), `views menu: Enter opens it on ${k0}, the arrow keys move to ${k1}, Enter draws it, and focus is back on the button`);
      await p.keyboard.press('Space');
      const k2 = await p.evaluate(() => ({ open: !document.getElementById('pickMenu').hidden, at: document.activeElement.dataset.view }));
      await p.keyboard.press('ArrowUp'); await p.keyboard.press('Escape');
      const k3 = await p.evaluate(() => ({ closed: document.getElementById('pickMenu').hidden, focus: document.activeElement.id, view: window.SimStudy.views.stage.mounted }));
      check(k2.open && k2.at === 'subway' && k3.closed && k3.focus === 'viewPick' && k3.view === 'subway', 'views menu: Space opens it too, and Escape closes it without a change, back on the button');
      await p.click('#viewPick');
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'bar-view-menu.png') });
      await p.mouse.click(400, 500);
      check(await p.evaluate(() => document.getElementById('pickMenu').hidden && document.getElementById('viewPick').getAttribute('aria-expanded') === 'false'), 'views menu: a click outside closes it');
      // Back one day: the pilot study, played to day 120 and stepped back, is what stepping forward to day 119 gives.
      const state = () => p.evaluate(() => { const S = window.__sim.S; window.__sim.render(); return JSON.stringify({ day: S.day, phase: S.phase, readout: document.getElementById('readout').textContent, cap: document.getElementById('stageCap').textContent, news: S.news.map((n) => n.day + ' ' + n.kind + ' ' + n.text), shown: [...document.querySelectorAll('#news li')].map((li) => li.textContent), counts: [S.nRand, S.nScreened, S.aes.length, S.spent, S.openQ, S.pending, S.cuts.length, S.snapshots.length, (S.reviews || []).length, S.milestones.length], sites: S.sites.map((x) => [x.active, x.rand, x.screened, x.flag, x.monitor, x.aeN]), panel: document.getElementById('panel').textContent }); });
      await p.evaluate(() => { window.__sim.tab = 'over'; });
      await play(p, 120 - await p.evaluate(() => window.__sim.S.day));
      await p.click('#back'); await frames(p, 3);
      const back = await state(), b = JSON.parse(back);
      const backMs = await p.evaluate(() => window.__sim.lastRewind.ms);
      await p.evaluate(() => window.__sim.start('built')); await play(p, 120); await staged(p, 'subway'); await frames(p, 3);
      const fwd = await state();
      check(b.day === 119 && back === fwd, `back: the pilot study at day 120, one day back, equals stepping forward to day 119 (readout "${b.readout}", ${b.news.length} news items, ${b.counts[0]} enrolled; replayed in ${Math.round(backMs)} ms)`);
      check(await p.evaluate(() => document.getElementById('play').getAttribute('aria-label') === 'Play' && window.SimStudy.views.stage.day === window.__sim.S.day), 'back: the clock is paused after it, and the view shows the day');
      // Restart: day 0 of the same study, Back and Restart grey at the start.
      await p.click('#restart'); await frames(p, 3);
      const r0 = await p.evaluate(() => ({ day: window.__sim.S.day, id: window.__sim.S.cfg.id, readout: document.getElementById('readout').textContent, back: document.getElementById('back').disabled, restart: document.getElementById('restart').disabled }));
      check(r0.day === -1 && r0.id === 'PILOT-PROTOCOL' && /^Day 0 of 219 · /.test(r0.readout) && r0.back && r0.restart, `restart: back to day 0 of the same study ("${r0.readout}"), with Back and Restart grey there`);
      await p.click('#stepBtn');
      check(await p.evaluate(() => window.__sim.S.day === 0 && document.getElementById('back').disabled && !document.getElementById('restart').disabled), 'back: grey on day 0, Restart live');
      // Finished: Play is a grey stop square, Forward is grey; Restart, Back and Speed stay live.
      await play(p, 2000); await p.evaluate(() => window.__sim.render());
      const done = await p.evaluate(() => { const $ = (id) => document.getElementById(id); return { play: $('play').disabled, name: $('play').getAttribute('aria-label'), icon: $('play').querySelector('use').getAttribute('href'), fwd: $('stepBtn').disabled, live: !$('restart').disabled && !$('back').disabled && !$('speedBtn').disabled }; });
      check(done.play && done.icon === '#i-stop' && done.name === 'Finished (use Restart)' && done.fwd && done.live, `finished: Play shows the stop square and is grey ("${done.name}"), Forward is grey, Restart, Back and Speed stay live`);
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'bar-finished.png') });
      check(clean(seen), 'bar: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }
    // Back one day on the made-up trial: its numbers come from its seed, and a monitor sent on the way is sent again.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#study=made-up&about=off');
      await ready(p);
      const state = () => p.evaluate(() => { const S = window.__sim.S; window.__sim.tab = 'over'; window.__sim.render(); return JSON.stringify({ day: S.day, phase: S.phase, readout: document.getElementById('readout').textContent, cap: document.getElementById('stageCap').textContent, news: S.news.map((n) => n.day + ' ' + n.kind + ' ' + n.text), shown: [...document.querySelectorAll('#news li')].map((li) => li.textContent), counts: [S.nRand, S.nScreened, S.aes.length, S.spent, S.openQ, S.pending, S.cuts.length, S.snapshots.length], sites: S.sites.map((x) => [x.active, x.rand, x.flag, x.monitor, x.visitsBy, x.found]), panel: document.getElementById('panel').textContent }); });
      await play(p, 91); await p.click('#back');
      const back = await state();
      await p.evaluate(() => window.__sim.start('arcade', 301)); await play(p, 90);
      const fwd = await state();
      check(JSON.parse(back).day === 89 && back === fwd, `back: the made-up trial at day 90, one day back, equals stepping forward to day 89 (${JSON.parse(back).news.length} news items, "${JSON.parse(back).readout}")`);
      // With a monitor sent on day 50 and Autopilot off from day 60.
      const run = async () => { await p.evaluate(() => window.__sim.setAuto(true)); await p.evaluate(() => window.__sim.start('arcade', 301)); await play(p, 51); const i = await p.evaluate(() => { const S = window.__sim.S, k = S.sites.findIndex((x) => x.active && x.monitor === null); window.__sim.send(k); return k; }); await play(p, 10); await p.evaluate(() => window.__sim.setAuto(false)); return i; };
      const i1 = await run(); await play(p, 60); await p.click('#back');
      const back2 = await state();
      const i2 = await run(); await play(p, 59);
      const fwd2 = await state();
      await p.evaluate(() => window.__sim.setAuto(true));
      check(i1 === i2 && JSON.parse(back2).day === 119 && back2 === fwd2 && /You sent a monitor/.test(back2), 'back: with a monitor sent and Autopilot turned off on the way, one day back still equals stepping forward');
      // New trial and Autopilot moved from the bar to the Study menu, under the list, while the made-up trial is on.
      await p.click('#pick'); await p.waitForSelector('#pickMenu #auto');
      const moved = await p.evaluate(() => ({ fresh: !!document.querySelector('#pickMenu .pick-extra #fresh'), auto: document.querySelector('#pickMenu #auto').getAttribute('aria-pressed'), head: document.querySelector('#pickMenu .pick-extra .pick-head').textContent }));
      await p.click('#pickMenu #auto');
      const off = await p.evaluate(() => ({ pressed: document.querySelector('#pickMenu #auto').getAttribute('aria-pressed'), auto: window.__sim.S.auto, open: !document.getElementById('pickMenu').hidden }));
      if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'bar-study-menu-made-up.png') });
      const seed0 = await p.evaluate(() => window.__sim.S.seed);
      await p.click('#pickMenu #fresh');
      const seed1 = await p.evaluate(() => ({ seed: window.__sim.S.seed, id: window.__sim.S.cfg.id, auto: window.__sim.S.auto }));
      check(moved.fresh && moved.auto === 'true' && moved.head === 'Made-up trial' && off.pressed === 'false' && off.auto === false && off.open && seed1.id === 'ORG-301' && seed1.seed !== seed0 && seed1.auto === false, 'study menu: on the made-up trial it holds New trial and Autopilot; Autopilot turns off in place, New trial starts a trial with a new seed');
      await p.waitForTimeout(800);
      // Opening the Study menu asks study.builder's site for its list, which --offline cuts: that request and its console line are expected.
      const quiet = { ...seen, outside: [], console: seen.console.filter((t) => !/ERR_FAILED|net::/.test(t)) };
      check(clean(quiet), 'back: no page error on the made-up trial' + (clean(quiet) ? '' : ` (${told(quiet)})`));
      await p.close();
    }
    // ---- the day bar: the readout is a slider over the whole run, "Day X of N" over a bar of the share gone by ----
    {
      const SHOTS = process.env.SHOTS || '';
      // A picture of the top bar alone, a little taller than it is.
      const barShot = async (p, name) => { if (!SHOTS) return; const r = await p.evaluate(() => { const b = document.getElementById('bar').getBoundingClientRect(); return { x: 0, y: Math.max(0, b.top - 2), width: innerWidth, height: b.height + 6 }; }); await p.screenshot({ path: path.join(SHOTS, name + '.png'), clip: r }); };
      // Everything the bar says about itself, and where its fill and handle are as a share of the track.
      const bar = (p) => p.evaluate(() => {
        const t = document.getElementById('rdTrack'), r = t.getBoundingClientRect(), f = document.getElementById('rdFill').getBoundingClientRect(), g = document.getElementById('rdGrip').getBoundingClientRect();
        return { day: window.__sim.S.day, end: window.__sim.end, phase: window.__sim.S.phase, done: window.__sim.S.done, text: document.getElementById('readout').textContent, title: document.getElementById('readout').title,
          role: t.getAttribute('role'), label: t.getAttribute('aria-label'), min: t.getAttribute('aria-valuemin'), max: t.getAttribute('aria-valuemax'), now: t.getAttribute('aria-valuenow'), vt: t.getAttribute('aria-valuetext'),
          off: t.getAttribute('aria-disabled'), tab: t.tabIndex, cls: t.className, grip: getComputedStyle(document.getElementById('rdGrip')).display,
          share: (f.width - 2) / (r.width - 4), at: (g.left + g.width / 2 - r.left - 2) / (r.width - 4), width: r.width,
          play: document.getElementById('play').getAttribute('aria-label'), said: document.getElementById('rdSay').textContent, seek: window.__sim.lastSeek };
      });
      // The x of day `d` on the bar (the fill's edge runs from 2 pixels in to 2 short of the end), and the bar's middle line.
      const xOf = (p, d) => p.evaluate((day) => { const r = document.getElementById('rdTrack').getBoundingClientRect(); return { x: r.left + 2 + (r.width - 4) * day / window.__sim.end, y: r.top + r.height / 2 }; }, d);
      // The handle's notches against the words: the notches (top and bottom, their height from the CSS) must stay clear of
      // the glyphs of "Day 0123456789 of", descender included, measured in the words' own font, by at least half a pixel
      // (fonts differ a little from one system to the next).
      const notchClear = (p) => p.evaluate(() => {
        const t = document.getElementById('rdDay'), c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(t).font;
        const m = c.measureText('Day 0123456789 of'), r = t.getBoundingClientRect(), base = r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
        const g = document.getElementById('rdGrip').getBoundingClientRect(), h = +(/([\d.]+)px/.exec(getComputedStyle(document.getElementById('rdGrip')).backgroundSize) || [0, 99])[1];
        const top = base - m.actualBoundingBoxAscent, bottom = base + m.actualBoundingBoxDescent;
        const above = top - g.top - h, below = g.bottom - h - bottom;
        return { ok: Math.min(above, below) >= 0.5, gap: Math.min(above, below).toFixed(1), above: above.toFixed(1), below: below.toFixed(1), h };
      });
      const gripAt = (p) => p.evaluate(() => { const g = document.getElementById('rdGrip').getBoundingClientRect(); return { x: g.left + g.width / 2, y: g.top + g.height / 2 }; });
      // The study as the page shows it: the clock, the readout, the line over the stage, the news, the counts and the HQ tab.
      const state = (p) => p.evaluate(() => { const S = window.__sim.S; window.__sim.tab = 'over'; window.__sim.render(); return JSON.stringify({ day: S.day, phase: S.phase, done: S.done, readout: document.getElementById('readout').textContent, cap: document.getElementById('stageCap').textContent, news: S.news.map((n) => n.day + ' ' + n.kind + ' ' + n.text), shown: [...document.querySelectorAll('#news li')].map((li) => li.textContent), counts: [S.nRand, S.nScreened, S.aes.length, S.spent, S.openQ, S.pending, S.cuts.length, S.snapshots.length, (S.reviews || []).length, S.milestones.length], sites: S.sites.map((x) => [x.active, x.rand, x.screened, x.flag, x.monitor, x.aeN, x.visitsBy, x.found]), panel: document.getElementById('panel').textContent }); });

      // Steps the clock (as Play does, a day at a time) to day `d`.
      const playTo = (p, d) => p.evaluate((to) => { const sim = window.__sim; let k = 0; while (sim.S.day < to && !sim.S.done && k++ < 3000) sim.tick(); sim.render(); }, d);
      // The pilot study, 1280 by 800.
      {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#about=off');
        await ready(p); await staged(p, 'classic');
        // N: the clock's last day, read from the study without stepping, is where a fresh copy stepped to its end stops.
        const N = await p.evaluate(async () => { const o = await window.SimStudy.openFile(window.SIM_STUDY_FILE), x = window.SimStudy.fromBuilt(o, window.SIM_STUDY_FILE); let n = 0; while (!x.done && n++ < 5000) x.step(); return { end: window.__sim.end, day: x.day, last: x.last, date: x.dateOf(x.day).toISOString().slice(0, 10), phase: x.phase }; });
        check(N.end === 219 && N.day === 219 && N.date === '2012-09-06' && N.phase === 'analyzed' && N.last === 182, `day bar: N for the pilot study is ${N.end}, the day a fresh copy stepped to its end stops on (${N.date}, ${N.phase}; the data end on day ${N.last})`);
        const b0 = await bar(p);
        check(b0.text === 'Day 0 of 219 · Start-up' && Math.abs(b0.share) < 0.005 && Math.abs(b0.at) < 0.005, `day bar: at the start it reads "${b0.text}", with no fill and the handle at the left`);
        check(b0.role === 'slider' && b0.label === 'Day of the study' && b0.min === '0' && b0.max === '219' && b0.now === '0' && b0.vt === 'Day 0 of 219, Start-up' && b0.tab === 0 && b0.off === 'false', `day bar: a slider named "${b0.label}", 0 to ${b0.max}, now ${b0.now}, "${b0.vt}", in the tab order`);
        check(/31 Jan 2012/.test(b0.title) && /week 1 /.test(b0.title) && /Start-up/.test(b0.title) && !/2012/.test(b0.text), `day bar: the date left the words and is in the tooltip with the week and the phase ("${b0.title.slice(0, 48)}…")`);
        await barShot(p, 'daybar-0-day0');
        // From day -1 (a fresh page, or after Restart) a press for day 0 or before moves nothing: no step, no news.
        const atStart = async (when) => {
          const n0 = await p.evaluate(() => window.__sim.S.news.length);
          await p.focus('#rdTrack');
          for (const k of ['Home', 'ArrowLeft', 'PageDown']) { await p.keyboard.press(k); await frames(p, 3); }
          const g = await gripAt(p); await p.mouse.move(g.x, g.y); await p.mouse.down(); await frames(p, 3); await p.mouse.up(); await frames(p, 3);
          const s = await p.evaluate(() => ({ day: window.__sim.S.day, news: window.__sim.S.news.length, text: document.getElementById('readout').textContent, seek: window.__sim.lastSeek }));
          check(s.day === -1 && s.news === n0, `day bar: ${when}, Home, ArrowLeft, Page Down and a press on the handle leave the clock before day 0 (day ${s.day}, ${n0} news items before and ${s.news} after, "${s.text}")`);
        };
        await atStart('on a fresh page');
        // The colors: the green words stand 4.5:1 or more on the fill and on the empty track, and the fill 3:1 off the track.
        const colors = await p.evaluate(() => {
          const rgb = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number), lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
          const L = (s) => { const [r, g, b] = rgb(s); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }, cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
          const ink = getComputedStyle(document.getElementById('rdDay')).color, fill = getComputedStyle(document.getElementById('rdFill')).backgroundColor, track = getComputedStyle(document.getElementById('rdTrack')).backgroundColor, field = getComputedStyle(document.getElementById('readout')).backgroundColor, ph = getComputedStyle(document.getElementById('rdPhase')).color;
          const grip = (/rgba?\([^)]*\)/.exec(getComputedStyle(document.getElementById('rdGrip')).backgroundImage) || [''])[0];
          return { onFill: cr(ink, fill), onTrack: cr(ink, track), fillTrack: cr(fill, track), phase: cr(ph, field), fill, track, grip, gripFill: grip ? cr(grip, fill) : 0, gripTrack: grip ? cr(grip, track) : 0 };
        });
        check(colors.onFill >= 4.5 && colors.onTrack >= 4.5 && colors.fillTrack >= 3 && colors.phase >= 4.5, `day bar: the words stand ${colors.onFill.toFixed(2)}:1 on the fill (${colors.fill}) and ${colors.onTrack.toFixed(2)}:1 on the empty track; the fill stands ${colors.fillTrack.toFixed(2)}:1 off the track`);
        check(colors.gripFill >= 3 && colors.gripTrack >= 3, `day bar: the handle's notches (${colors.grip}) stand ${colors.gripFill.toFixed(2)}:1 off the fill and ${colors.gripTrack.toFixed(2)}:1 off the empty track`);
        // Mid-study: the fill is the share of the run gone by.
        await playTo(p, 98);
        const b1 = await bar(p);
        check(b1.text === 'Day 98 of 219 · Enrolling' && Math.abs(b1.share - 98 / 219) < 0.01 && Math.abs(b1.at - 98 / 219) < 0.01 && b1.now === '98' && b1.vt === 'Day 98 of 219, Enrolling', `day bar: on day 98 it reads "${b1.text}", filled ${(b1.share * 100).toFixed(1)}% (98/219 is ${(98 / 219 * 100).toFixed(1)}%), the handle at its edge`);
        await barShot(p, 'daybar-1-mid');
        // Dragging the handle forward: the words follow at once; on release the clock is on that day and the view follows.
        const g1 = await gripAt(p), t150 = await xOf(p, 150);
        await p.mouse.move(g1.x, g1.y); await p.mouse.down();
        await p.mouse.move(t150.x, t150.y, { steps: 12 });
        const mid = await bar(p);
        await barShot(p, 'daybar-2-dragging');
        await p.mouse.up(); await frames(p, 4);
        const b2 = await bar(p);
        const v2 = await p.evaluate(() => window.SimStudy.views.stage.day);
        check(/^Day 150 of 219( · \w.*)?$/.test(mid.text) && b2.day === 150 && b2.now === '150' && Math.abs(b2.share - 150 / 219) < 0.01, `day bar: dragging the handle to day 150 shows "${mid.text}" while held, and the clock is on day ${b2.day} after`);
        check(v2 === 150 && b2.said === 'Day 150 of 219, ' + b2.phase.charAt(0).toUpperCase() + b2.phase.slice(1), `day bar: the stage view follows to day ${v2}, and a screen reader is told "${b2.said}"`);
        // Dragging it back.
        const g2 = await gripAt(p), t40 = await xOf(p, 40);
        await p.mouse.move(g2.x, g2.y); await p.mouse.down(); await p.mouse.move(t40.x, t40.y, { steps: 12 }); await p.mouse.up(); await frames(p, 4);
        const b3 = await bar(p);
        check(b3.day === 40 && b3.text === 'Day 40 of 219 · Enrolling' && Math.abs(b3.share - 40 / 219) < 0.01 && await p.evaluate(() => window.SimStudy.views.stage.day) === 40, `day bar: dragging the handle back lands on day ${b3.day} ("${b3.text}"), and the view follows`);
        // A press elsewhere on the bar jumps there, and pauses play, as Back does.
        await p.click('#play'); await p.waitForTimeout(300);
        const t120 = await xOf(p, 120);
        await p.mouse.click(t120.x, t120.y); await frames(p, 4);
        const b4 = await bar(p);
        check(b4.day === 120 && b4.seek.to === 120 && b4.play === 'Play', `day bar: a click elsewhere on the bar, while playing, jumps to that day (${b4.day}) and pauses (Play reads "${b4.play}")`);
        // The keys, from the keyboard: Tab from Forward reaches the bar, with a ring.
        await p.focus('#stepBtn'); await p.keyboard.press('Tab');
        const ring = await p.evaluate(() => { const a = document.activeElement, s = getComputedStyle(a); return { id: a.id, visible: a.matches(':focus-visible'), outline: s.outlineStyle + ' ' + s.outlineWidth }; });
        check(ring.id === 'rdTrack' && ring.visible && /^solid [1-9]/.test(ring.outline), `day bar: Tab from Forward one day reaches the bar, and its focus ring shows (${ring.outline})`);
        const keys = [['ArrowRight', 121], ['ArrowLeft', 120], ['ArrowUp', 121], ['ArrowDown', 120], ['PageUp', 127], ['PageDown', 120], ['Home', 0], ['End', 219]];
        const got = [];
        for (const [k, want] of keys) { await p.keyboard.press(k); await frames(p, 3); const b = await bar(p); got.push(k + '→' + b.day); check(b.day === want && b.now === String(want), `day bar: ${k} goes to day ${want} (${b.day}, aria-valuenow ${b.now})`); if (k === 'ArrowRight') await barShot(p, 'daybar-3-focused'); }
        const b5 = await bar(p);
        check(b5.done && b5.text === 'Day 219 of 219 · Analyzed' && Math.abs(b5.share - 1) < 0.005 && await p.evaluate(() => document.getElementById('play').disabled && document.querySelector('#tabs [aria-selected="true"]').id === 'tab-csr'), `day bar: End is the study's end ("${b5.text}"), finished, with the results tab open as playing there opens it`);
        await barShot(p, 'daybar-4-end');
        // A key pauses play, as Back does.
        await p.keyboard.press('Home'); await frames(p, 3);
        await p.click('#play'); await p.waitForTimeout(400);
        await p.focus('#rdTrack'); await p.keyboard.press('ArrowRight'); await frames(p, 3);
        const b6 = await bar(p);
        check(b6.play === 'Play' && String(b6.day) === b6.now, `day bar: a key while playing pauses the clock (on day ${b6.day})`);
        await p.click('#restart'); await frames(p, 3);
        await atStart('after Restart');
        // A drag that passes the last day and comes back to mid-study leaves the tab as it was (here Monitoring): the
        // results tab opens only when the clock settles on the last day.
        await p.click('#tab-week');
        await p.evaluate(() => window.__sim.seek(100)); await frames(p, 3);
        {
          const g = await gripAt(p), t100 = await xOf(p, 100), beyond = await p.evaluate(() => { const r = document.getElementById('rdTrack').getBoundingClientRect(); return { x: r.right + 30, y: r.top + r.height / 2 }; });
          await p.mouse.move(g.x, g.y); await p.mouse.down();
          await p.mouse.move(beyond.x, beyond.y, { steps: 8 }); await frames(p, 4);
          const passed = await p.evaluate(() => ({ done: window.__sim.S.done, tab: document.querySelector('#tabs [aria-selected="true"]').id }));
          await p.mouse.move(t100.x, t100.y, { steps: 8 }); await frames(p, 4); await p.mouse.up(); await frames(p, 4);
          const t = await p.evaluate(() => ({ day: window.__sim.S.day, tab: document.querySelector('#tabs [aria-selected="true"]').id }));
          check(passed.done && passed.tab === 'tab-week' && t.day === 100 && t.tab === 'tab-week', `day bar: on Monitoring, a drag past the end (the clock finished under it, the tab still ${passed.tab}) and back to day ${t.day} leaves Monitoring open (${t.tab})`);
        }
        // A drag forward a pixel at a time across day 182, where the pilot goes from Enrolling to Cleaning: the bar does
        // not move under the pointer, so the day never goes back.
        await p.evaluate(() => window.__sim.seek(170)); await frames(p, 3);
        {
          const g = await gripAt(p), end = await xOf(p, 195), seen1 = [];
          await p.mouse.move(g.x, g.y); await p.mouse.down();
          for (let x = g.x + 1; x <= end.x; x += 1) {
            await p.mouse.move(x, g.y); await frames(p, 2);
            seen1.push(await p.evaluate(() => [window.__sim.S.day, +document.getElementById('rdTrack').getAttribute('aria-valuenow'), window.__sim.S.phase, Math.round(document.getElementById('rdTrack').getBoundingClientRect().left * 10) / 10]));
            if (seen1[seen1.length - 1][2] === 'cleaning' && seen1[seen1.length - 2] && seen1[seen1.length - 2][2] !== 'cleaning') await barShot(p, 'daybar-7-phase-change-1280');
          }
          await p.mouse.up(); await frames(p, 3);
          const back = seen1.filter((v, i) => i && (v[0] < seen1[i - 1][0] || v[1] < seen1[i - 1][1])).length, lefts = new Set(seen1.map((v) => v[3]));
          const phases = [...new Set(seen1.map((v) => v[2]))].join(' to ');
          check(back === 0 && lefts.size === 1 && seen1[0][0] <= 182 && seen1[seen1.length - 1][0] >= 190 && /enrolling.*cleaning/.test(phases), `day bar: a drag forward a pixel at a time from day 170 (${seen1.length} moves, ${phases}, to day ${seen1[seen1.length - 1][0]}) never goes back, and the bar stays put`);
        }
        // While a day is aimed at and the clock is not on it yet, the words, the tooltip and the spoken value leave the
        // phase out; once the clock is there, it is back.
        {
          const pend = await p.evaluate(() => { const t = document.getElementById('rdTrack'); t.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true })); return { text: document.getElementById('readout').textContent, vt: t.getAttribute('aria-valuetext'), title: document.getElementById('readout').title, day: window.__sim.S.day, aim: window.__sim.aim }; });
          await frames(p, 3);
          const after = await bar(p);
          check(pend.aim === pend.day + 7 && pend.text === `Day ${pend.aim} of 219` && pend.vt === `Day ${pend.aim} of 219` && !/Start-up|Enrolling|Treatment|Cleaning|Analysis|Analyzed/.test(pend.title) && after.day === pend.aim && after.text === `Day ${pend.aim} of 219 · ${after.phase.charAt(0).toUpperCase() + after.phase.slice(1)}` && after.vt === `Day ${pend.aim} of 219, ${after.phase.charAt(0).toUpperCase() + after.phase.slice(1)}`, `day bar: aimed at day ${pend.aim} before the clock gets there it reads "${pend.text}", no phase in the tooltip or the spoken value; then "${after.text}"`);
        }
        // Back, then forward: what is shown is what stepping gives. Day 150 forward, back to 60, forward to 120.
        await p.evaluate(() => { const s = window.__sim; s.seek(150); s.seek(60); s.seek(120); });
        await frames(p, 4);
        const viaBar = await state(p), vb = JSON.parse(viaBar);
        const viewDay = await p.evaluate(() => window.SimStudy.views.stage.day);
        await p.evaluate(() => window.__sim.start('built')); await staged(p, 'classic'); await play(p, 121); await frames(p, 4);
        const stepped = await state(p);
        check(vb.day === 120 && viaBar === stepped && viewDay === 120, `day bar: forward to 150, back to 60 and forward to 120 equals stepping to day 120 (${vb.counts[0]} enrolled, ${vb.news.length} news items, the HQ tab, the view on day ${viewDay})`);
        // And to the end: the bar's End against playing to the finish.
        await p.evaluate(() => window.__sim.seek(219)); await frames(p, 4);
        const endBar = await state(p);
        await p.evaluate(() => window.__sim.start('built')); await staged(p, 'classic'); await play(p, 2000); await frames(p, 4);
        check(endBar === await state(p) && JSON.parse(endBar).done, 'day bar: seeking to the end equals playing to the end');
        // How long a seek takes on the pilot study, for the record.
        const tm = await p.evaluate(() => {
          const s = window.__sim, out = { fwd: [], back: [], far: [], farBack: [] };
          for (let i = 0; i < 5; i++) { s.seek(0); s.seek(100); out.fwd.push(s.lastSeek.ms); s.seek(60); out.back.push(s.lastSeek.ms); s.seek(219); out.far.push(s.lastSeek.ms); s.seek(0); out.farBack.push(s.lastSeek.ms); }
          const med = (a) => a.slice().sort((x, y) => x - y)[2];
          return { fwd: med(out.fwd), back: med(out.back), far: med(out.far), farBack: med(out.farBack), max: Math.max(...out.fwd, ...out.back, ...out.far, ...out.farBack) };
        });
        console.log(`  note: pilot study seeks, median of 5 (each with its render): day 0 to 100 ${tm.fwd.toFixed(1)} ms, 100 back to 60 ${tm.back.toFixed(1)} ms, 60 to 219 ${tm.far.toFixed(1)} ms, 219 back to 0 ${tm.farBack.toFixed(1)} ms; longest ${tm.max.toFixed(1)} ms`);
        check(tm.max < 1000, `day bar: every seek on the pilot study took under a second (longest ${tm.max.toFixed(0)} ms)`);
        check(clean(seen), 'day bar: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // The day bar is held, and looks it, while a guided case runs.
      {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#scenario=hys-law-first-look');
        await p.waitForSelector('#scnGo:not([disabled])', { timeout: 60000 });
        const s0 = await p.evaluate(() => { const t = document.getElementById('rdTrack'); return { day: window.__sim.S.day, off: t.getAttribute('aria-disabled'), tab: t.tabIndex, cls: t.className, grip: getComputedStyle(document.getElementById('rdGrip')).display, back: document.getElementById('back').disabled, text: document.getElementById('readout').textContent }; });
        if (process.env.SHOTS) { const c = await p.evaluate(() => { const b = document.getElementById('bar').getBoundingClientRect(); return { x: 0, y: 0, width: innerWidth, height: b.bottom + 4 }; }); await p.screenshot({ path: path.join(process.env.SHOTS, 'daybar-5-disabled.png'), clip: c }); }
        const r = await p.evaluate(() => { const r = document.getElementById('rdTrack').getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2 }; });
        await p.mouse.click(r.x, r.y);
        await p.evaluate(() => document.getElementById('rdTrack').focus()); await p.keyboard.press('Home'); await p.keyboard.press('End'); await frames(p, 4);
        const s1 = await p.evaluate(() => ({ day: window.__sim.S.day, seek: window.__sim.lastSeek }));
        check(s0.off === 'true' && s0.tab === -1 && /\boff\b/.test(s0.cls) && s0.grip === 'none' && s0.back && s1.day === s0.day && s1.seek === null, `day bar: during a guided case it is held as Back is (aria-disabled, out of the tab order, no handle, grey fill); a click and Home and End leave the clock on day ${s1.day} ("${s0.text}")`);
        await p.click('#scnLeave').catch(() => {});
        await p.waitForFunction(() => window.SimStudy.scenarios.on === null, null, { timeout: 5000 }).catch(() => {});
        check(await p.evaluate(() => document.getElementById('rdTrack').getAttribute('aria-disabled') === 'false' && document.getElementById('rdTrack').tabIndex === 0), 'day bar: leaving the case frees it again');
        check(clean(seen), 'day bar: no console error, no page error, no outside request in a guided case' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // The made-up trial: its end depends on its seed, Autopilot and the monitors sent, so N is found by stepping a fresh copy.
      {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#study=made-up&about=off');
        await ready(p);
        const stepTo = () => p.evaluate(() => { const z = window.SimStudy.Sim(301); let n = 0; while (!z.done && n++ < 100000) z.step(); return z.day; });
        const n0 = await stepTo(), t0 = await p.evaluate(() => ({ end: window.__sim.end, text: document.getElementById('readout').textContent }));
        check(t0.end === n0 && t0.text === `Day 0 of ${n0} · Start-up`, `made-up trial: N is ${t0.end}, where seed 301 stepped to its end stops ("${t0.text}")`);
        const mstate = () => p.evaluate(() => { const S = window.__sim.S; window.__sim.tab = 'over'; window.__sim.render(); return JSON.stringify({ day: S.day, phase: S.phase, readout: document.getElementById('readout').textContent, news: S.news.map((n) => n.day + ' ' + n.kind + ' ' + n.text), shown: [...document.querySelectorAll('#news li')].map((li) => li.textContent), counts: [S.nRand, S.nScreened, S.aes.length, S.spent, S.openQ, S.pending, S.cuts.length, S.snapshots.length], sites: S.sites.map((x) => [x.active, x.rand, x.flag, x.monitor, x.visitsBy, x.found]), panel: document.getElementById('panel').textContent }); });
        await p.focus('#rdTrack');
        for (let i = 0; i < 15; i++) await p.keyboard.press('PageUp'); // to day 105
        await frames(p, 3);
        await p.evaluate(() => window.__sim.seek(50)); await frames(p, 3);
        const a = await mstate();
        await p.evaluate(() => window.__sim.start('arcade', 301)); await play(p, 51);
        check(JSON.parse(a).day === 50 && a === await mstate(), `made-up trial: forward to day 105 by Page Up, back to 50, equals stepping to day 50 ("${JSON.parse(a).readout}")`);
        // Autopilot turned off on day 50 changes where the trial ends: N is worked out again, with it turned off on the same day.
        await p.evaluate(() => window.__sim.setAuto(false));
        const n1 = await p.evaluate(() => { const z = window.SimStudy.Sim(301); let n = 0; while (z.day < 50 && n++ < 1000) z.step(); z.auto = false; while (!z.done && n++ < 100000) z.step(); return z.day; });
        const t1 = await p.evaluate(() => { window.__sim.render(); return { end: window.__sim.end, text: document.getElementById('readout').textContent }; });
        check(n1 !== n0 && t1.end === n1 && t1.text === `Day 50 of ${n1} · Enrolling`, `made-up trial: with Autopilot turned off on day 50, N is ${t1.end} (it was ${n0}), as a fresh copy turned off on that day gives`);
        await p.keyboard.press('End'); await frames(p, 3);
        const t2 = await p.evaluate(() => ({ day: window.__sim.S.day, done: window.__sim.S.done, end: window.__sim.end, text: document.getElementById('readout').textContent }));
        check(t2.day === n1 && t2.done && t2.end === n1, `made-up trial: End lands on the trial's last day, finished ("${t2.text}")`);
        // Back to before the switch: it is undone, and N is the first one again.
        await p.keyboard.press('Home'); await frames(p, 3);
        check(await p.evaluate(() => window.__sim.end) === n0, `made-up trial: back to day 0 the switch is undone, and N is ${n0} again`);
        await p.evaluate(() => window.__sim.setAuto(true));
        const tm = await p.evaluate(() => { const s = window.__sim, f = [], b = []; for (let i = 0; i < 5; i++) { s.seek(0); s.seek(200); f.push(s.lastSeek.ms); s.seek(100); b.push(s.lastSeek.ms); } const med = (a) => a.slice().sort((x, y) => x - y)[2]; return { f: med(f), b: med(b) }; });
        console.log(`  note: made-up trial seeks, median of 5: day 0 to 200 ${tm.f.toFixed(1)} ms, 200 back to 100 ${tm.b.toFixed(1)} ms`);
        const quiet = { ...seen, outside: [], console: seen.console.filter((t) => !/ERR_FAILED|net::/.test(t)) };
        check(clean(quiet), 'made-up trial: no page error with the day bar' + (clean(quiet) ? '' : ` (${told(quiet)})`));
        await p.close();
      }
      // The bar at 1280 in light and dark, and at 390 by 844 with touch: drawn, usable, and the top bar on one line at 1280.
      for (const { width, height, colorScheme } of [{ width: 1280, height: 800, colorScheme: 'light' }, { width: 1280, height: 800, colorScheme: 'dark' }, { width: 390, height: 844, colorScheme: 'light' }, { width: 360, height: 780, colorScheme: 'light' }]) {
        const tag = `day bar, ${colorScheme}, ${width} by ${height}: `, narrow = width < 500;
        const { p, seen } = await watched({ viewport: { width, height }, colorScheme, hasTouch: narrow });
        await p.goto(server.url + '#about=off');
        await ready(p); await staged(p, 'classic');
        await playTo(p, 98);
        const g = await p.evaluate(() => { const t = document.getElementById('rdTrack').getBoundingClientRect(), l = document.getElementById('readout').getBoundingClientRect(), d = document.getElementById('rdDay').getBoundingClientRect(), kids = [...document.getElementById('bar').children].filter((c) => c.getBoundingClientRect().height > 0 && getComputedStyle(c).display !== 'none'); return { w: Math.round(t.width), h: Math.round(t.height), inView: l.left >= 0 && l.right <= innerWidth, words: d.right <= t.right && d.left >= t.left, rows: new Set(kids.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); })).size, scroll: document.documentElement.scrollWidth, text: document.getElementById('readout').textContent }; });
        check(g.inView && g.words && g.w >= (narrow ? 90 : 130) && g.h >= 18 && g.text === 'Day 98 of 219 · Enrolling', `${tag}the bar is ${g.w} by ${g.h} pixels, its words inside it, in view ("${g.text}")`);
        if (!narrow) check(g.rows === 1, `${tag}the top bar stays one line`);
        else check(g.scroll <= width, `${tag}nothing runs off the side (${g.scroll} of ${width})`);
        const nc = await notchClear(p);
        check(nc.ok, `${tag}the handle's ${nc.h}-pixel notches stay clear of the words' glyphs (${nc.above} pixels to spare above, ${nc.below} below)`);
        if (!narrow) {
          await p.evaluate(() => { window.__sim.S.cfg.listedName = 'A made-up name as long as the longest on the list, so long that the button has to cut it short at the end'; window.__sim.render(); });
          check(await p.evaluate(() => { const kids = [...document.getElementById('bar').children].filter((c) => c.getBoundingClientRect().height > 0 && getComputedStyle(c).display !== 'none'); return new Set(kids.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); })).size === 1; }), `${tag}one line with a long study name too`);
          await p.evaluate(() => { window.__sim.S.cfg.listedName = null; window.__sim.render(); });
        } else {
          // A tap elsewhere on the bar jumps there; a touch drag of the handle moves it.
          const t = await xOf(p, 150);
          await p.touchscreen.tap(t.x, t.y); await frames(p, 4);
          const tapped = await p.evaluate(() => window.__sim.S.day);
          const cdp = await p.context().newCDPSession(p), g1 = await gripAt(p), t60 = await xOf(p, 60);
          const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
          await touch('touchStart', g1.x, g1.y);
          for (let i = 1; i <= 10; i++) await touch('touchMove', g1.x + (t60.x - g1.x) * i / 10, g1.y);
          await touch('touchEnd'); await frames(p, 4);
          const dragged = await p.evaluate(() => window.__sim.S.day);
          check(tapped === 150 && dragged === 60, `${tag}a tap on the bar jumps to day ${tapped}, and a touch drag of the handle back to day ${dragged}`);
          // Every phase of the pilot study, and the made-up trial's longest, "Ready to submit", fit whole beside the bar.
          const fit = async () => p.evaluate(() => { const whole = (e) => { const rg = document.createRange(), cs = getComputedStyle(e); rg.selectNodeContents(e); return rg.getBoundingClientRect().width <= e.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.01; }; const ph = document.querySelector('#readout .rd-ph'), r = ph.getBoundingClientRect(), l = document.getElementById('readout').getBoundingClientRect(); return { whole: whole(ph) && r.right <= l.right && l.right <= document.getElementById('speedBtn').getBoundingClientRect().left, phase: document.getElementById('rdPhase').textContent }; });
          const pilotFit = await p.evaluate(() => { const whole = (e) => { const rg = document.createRange(), cs = getComputedStyle(e); rg.selectNodeContents(e); return rg.getBoundingClientRect().width <= e.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.01; }; const s = window.__sim, out = []; s.restart(); s.render(); const one = () => { const ph = document.querySelector('#readout .rd-ph'), l = document.getElementById('readout').getBoundingClientRect(); out.push([document.getElementById('rdPhase').textContent, whole(ph) && ph.getBoundingClientRect().right <= l.right && l.right <= document.getElementById('speedBtn').getBoundingClientRect().left]); }; one(); let was = s.S.phase; while (!s.S.done) { s.tick(); if (s.S.phase !== was) { was = s.S.phase; s.render(); one(); } } return out; });
          check(pilotFit.length >= 5 && pilotFit.every((x) => x[1]), `${tag}every phase of the pilot study fits whole, inside the readout (${pilotFit.map((x) => x[0]).join(', ')})`);
          // A drag held across day 182 (Enrolling to Cleaning), for the picture.
          if (process.env.SHOTS) {
            await p.evaluate(() => window.__sim.seek(178)); await frames(p, 3);
            const h = await gripAt(p), to = await xOf(p, 188);
            await touch('touchStart', h.x, h.y);
            for (let i = 1; i <= 6; i++) { await touch('touchMove', h.x + (to.x - h.x) * i / 6, h.y); await frames(p, 2); }
            await p.screenshot({ path: path.join(process.env.SHOTS, `daybar-7-phase-change-${width}.png`) });
            await touch('touchEnd'); await frames(p, 3);
          }
          await p.evaluate(() => window.__sim.start('arcade', 301)); await p.evaluate(() => window.__sim.seek(window.__sim.end)); await frames(p, 3);
          const ready = await fit();
          check(ready.phase === 'Ready to submit' && ready.whole, `${tag}the made-up trial's "${ready.phase}" fits whole, inside the readout`);
          if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `daybar-8-made-up-end-${width}.png`) });
          await p.evaluate(() => window.__sim.start('built')); await staged(p, 'classic'); await playTo(p, 98);
        }
        check(clean(seen), `${tag}no console error, no page error, no outside request` + (clean(seen) ? '' : ` (${told(seen)})`));
        if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `daybar-6-${colorScheme}-${width}.png`) });
        await p.close();
      }
      // At 761 wide (the widest one-line top bar but one), the pilot's deck is no wider than 0.8.1's was: its readout read
      // "Day X · <date> · <phase>" in the same font, and the phase box now fits a built study's longest phase only.
      {
        const { p, seen } = await watched({ viewport: { width: 761, height: 800 } });
        await p.goto(server.url + '#about=off');
        await ready(p); await staged(p, 'classic');
        const widths = [];
        for (const d of [0, 98, 219]) {
          await playTo(p, d);
          widths.push(await p.evaluate(() => {
            const S = window.__sim.S, d = Math.max(0, S.day), l = document.getElementById('readout'), deck = document.querySelector('#bar .deck').getBoundingClientRect().width, c = document.createElement('canvas').getContext('2d');
            c.font = getComputedStyle(l).font;
            const old = 'Day ' + d + ' · ' + S.dateOf(d).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + S.phase.charAt(0).toUpperCase() + S.phase.slice(1);
            const was = deck - l.getBoundingClientRect().width + c.measureText(old).width + 16 + 4;
            return { d, deck: Math.round(deck), was: Math.round(was), name: document.querySelector('#pick .t').clientWidth, ok: deck <= was + 2 };
          }));
        }
        check(widths.every((w) => w.ok), `day bar, 761 wide: the pilot's deck is no wider than 0.8.1's readout made it (${widths.map((w) => 'day ' + w.d + ': ' + w.deck + ' against ' + w.was).join(', ')} pixels; the study's name has ${widths[0].name})`);
        if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'daybar-9-761.png'), clip: { x: 0, y: 0, width: 761, height: 60 } });
        check(clean(seen), 'day bar, 761 wide: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // At 761 and 1280 wide, every phase of the pilot study and the made-up trial's "Ready to submit" fit whole: the text
      // itself, measured to the fraction of a pixel, is no wider than the phase box (no ellipsis).
      for (const width of [761, 1280]) {
        const { p, seen } = await watched({ viewport: { width, height: 800 } });
        await p.goto(server.url + '#about=off');
        await ready(p); await staged(p, 'classic');
        const run = () => p.evaluate(() => {
          const whole = (e) => { const rg = document.createRange(), cs = getComputedStyle(e); rg.selectNodeContents(e); return rg.getBoundingClientRect().width <= e.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) + 0.01; };
          const s = window.__sim, out = [], one = () => { const ph = document.querySelector('#readout .rd-ph'); out.push([document.getElementById('rdPhase').textContent, whole(ph) && ph.getBoundingClientRect().right <= document.getElementById('readout').getBoundingClientRect().right]); };
          s.restart(); s.render(); one(); let was = s.S.phase; while (!s.S.done) { s.tick(); if (s.S.phase !== was) { was = s.S.phase; s.render(); one(); } } return out; });
        const pilot = await run();
        await p.evaluate(() => window.__sim.start('arcade', 301));
        const arcade = await run();
        check(pilot.length >= 5 && pilot.every((x) => x[1]) && arcade.length >= 4 && arcade.every((x) => x[1]) && arcade[arcade.length - 1][0] === 'Ready to submit', `day bar, ${width} wide: every phase fits whole, with no ellipsis (pilot study: ${pilot.map((x) => x[0]).join(', ')}; made-up trial: ${arcade.map((x) => x[0]).join(', ')})`);
        check(clean(seen), `day bar, ${width} wide, every phase: no console error, no page error, no outside request` + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // At 320 wide the made-up trial's "Ready to submit" cannot fit whole: it ends in an ellipsis inside the readout,
      // clear of the speed key, and the handle's notches stay clear of the words.
      {
        const { p, seen } = await watched({ viewport: { width: 320, height: 700 }, hasTouch: true });
        await p.goto(server.url + '#study=made-up&about=off');
        await ready(p);
        await p.evaluate(() => window.__sim.seek(window.__sim.end)); await frames(p, 3);
        const r = await p.evaluate(() => { const ph = document.querySelector('#readout .rd-ph'), a = ph.getBoundingClientRect(), l = document.getElementById('readout').getBoundingClientRect(), sp = document.getElementById('speedBtn').getBoundingClientRect(); return { inside: a.right <= l.right && l.right <= sp.left, cut: ph.scrollWidth > ph.clientWidth, ellipsis: getComputedStyle(ph).textOverflow, phase: document.getElementById('rdPhase').textContent, scroll: document.documentElement.scrollWidth }; });
        check(r.inside && r.ellipsis === 'ellipsis' && r.phase === 'Ready to submit' && r.scroll <= 320, `day bar, 320 wide: the made-up trial's "${r.phase}" stays inside the readout, clear of the speed key${r.cut ? ', ending in an ellipsis' : ''}`);
        const nc = await notchClear(p);
        check(nc.ok, `day bar, 320 wide: the handle's notches stay clear of the words' glyphs (${nc.above} pixels to spare above, ${nc.below} below)`);
        if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, 'daybar-9-320.png') });
        check(clean(seen), 'day bar, 320 wide: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
    }
    // The study view: study.builder's viewer in the overlay (HQ tab, "Open the full study view"). Sim Study's stage
    // classes (.ss-view…) and study.builder's (.sv…) must not meet: from 0.8.0 to 0.10.0 they did, and the view was dark
    // on dark, ran past the overlay over the news and the side panel, and covered its own Close key. On a phone the
    // overlay takes the whole screen. The keyboard: Close has it on opening, Escape closes, it goes back to the key that
    // opened the overlay, and Space inside the overlay leaves the clock alone.
    {
      const SV_TABS = ['Overview', 'Design', 'Data', 'Operations', 'Reporting'];
      const openStudy = async (p) => { await p.click('#tab-over'); await p.click('#panel [data-view="study"]'); await p.waitForSelector('#vizBody .sv [role=tab]'); await frames(p); };
      // Every element under #vizBody stays inside the overlay: in #vizBody's own scroll area, which lies inside #viz,
      // and nothing painted outside #viz. Elements inside the viewer's own scrollers are left to them.
      const fits = (p) => p.evaluate(() => {
        const viz = document.getElementById('viz').getBoundingClientRect(), body = document.getElementById('vizBody'), vb = body.getBoundingClientRect();
        const x0 = vb.left + body.clientLeft - body.scrollLeft, y0 = vb.top + body.clientTop - body.scrollTop;
        const area = { l: x0, t: y0, r: x0 + body.scrollWidth, b: y0 + body.scrollHeight };
        const within = (r, a) => r.left >= a.l - 1 && r.top >= a.t - 1 && r.right <= a.r + 1 && r.bottom <= a.b + 1;
        const seen = { l: vb.left, t: vb.top, r: vb.right, b: vb.bottom };
        const inner = (e) => { for (let a = e.parentElement; a && a !== body; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') return true; } return false; };
        const name = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
        const out = [];
        for (const e of body.querySelectorAll('*')) {
          const r = e.getBoundingClientRect(); if (!r.width && !r.height) continue;
          // A closed <details> keeps a box for what it hides, but draws only its summary.
          const shut = e.parentElement && e.parentElement.closest('details:not([open])'), sum = shut && shut.querySelector(':scope > summary');
          if (shut && !(sum && sum.contains(e))) continue;
          const s = getComputedStyle(e), escapes = s.position === 'fixed' || (s.position === 'absolute' && !(e.offsetParent && (e.offsetParent === body || body.contains(e.offsetParent))));
          if (escapes ? !within(r, seen) : !inner(e) && !within(r, area)) out.push(name(e) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','));
        }
        // What is drawn outside #viz is the page, never the viewer.
        let over = 0;
        for (let x = 4; x < innerWidth; x += 37) for (let y = 4; y < innerHeight; y += 37) {
          if (x >= viz.left && x <= viz.right && y >= viz.top && y <= viz.bottom) continue;
          const at = document.elementFromPoint(x, y); if (at && body.contains(at)) over++;
        }
        return { out: out.slice(0, 4), n: out.length, over, body: within(vb, { l: viz.left, t: viz.top, r: viz.right, b: viz.bottom }), sh: body.scrollHeight, ch: body.clientHeight, sw: body.scrollWidth, cw: body.clientWidth };
      });
      // The contrast of the chosen tab's words against what is behind them (WCAG's formula).
      const tabContrast = (p) => p.evaluate(() => {
        const t = document.querySelector('#vizBody [role=tab][aria-selected=true]'); if (!t) return { ratio: 0 };
        const rgba = (c) => { const n = (c.match(/[\d.]+/g) || []).map(Number); if (/^color\(srgb/.test(c)) { n[0] *= 255; n[1] *= 255; n[2] *= 255; } return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1]; };
        const layers = []; for (let e = t; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; } }
        let bg = [255, 255, 255]; for (const c of layers.reverse()) bg = bg.map((v, i) => c[i] * c[3] + v * (1 - c[3]));
        const fg0 = rgba(getComputedStyle(t).color), fg = bg.map((v, i) => fg0[i] * fg0[3] + v * (1 - fg0[3]));
        const L = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const a = L(fg), b = L(bg);
        return { ratio: Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100, text: t.textContent.trim(), fg: getComputedStyle(t).color, bg: bg.map(Math.round).join(',') };
      });
      // The viewer's side rail (its list of tables, in Data's Tables view): where it is and how it looks, with the
      // overlay scrolled to its end, where all of a rail that keeps its place must show. Where the viewer is narrow it
      // may show a drop-down of tables instead.
      const rail = async (p) => {
        await p.locator('#vizBody').getByRole('tab', { name: 'Data', exact: true }).click(); await frames(p, 4);
        const tables = p.locator('#vizBody').getByRole('tab', { name: 'Tables', exact: true });
        if (await tables.count()) { await tables.click(); await frames(p, 4); }
        return railNow(p);
      };
      const railNow = (p) => p.evaluate(async () => {
        const body = document.getElementById('vizBody'), r = document.querySelector('#vizBody .sv .sv-rail'); if (!r) return null;
        if (getComputedStyle(r).display === 'none') return { inside: !!document.querySelector('#vizBody .sv select'), reach: true, last: 'none', look: 'none', height: 0, maxHeight: 'none (a drop-down of tables instead)' };
        body.scrollTop = body.scrollHeight; await new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k)));
        const a = r.getBoundingClientRect(), vb = body.getBoundingClientRect(), viz = document.getElementById('viz').getBoundingClientRect(), s = getComputedStyle(r);
        const out = { inside: a.left >= viz.left - 1 && a.right <= viz.right + 1 && (s.position !== 'sticky' || (a.top >= vb.top - 1 && a.bottom <= vb.bottom + 1)),
          look: ['position', 'align-self', 'background-color', 'border-top-width', 'border-top-style', 'border-radius', 'box-shadow', 'max-height', 'flex-basis', 'padding-top', 'font-size'].map((k) => k + ':' + s.getPropertyValue(k)).join('; '),
          height: Math.round(a.height), maxHeight: s.maxHeight };
        // Its last entry can be reached: the rail scrolled to its own end shows it whole, inside the overlay's view.
        r.scrollTop = r.scrollHeight; await new Promise((k) => requestAnimationFrame(() => requestAnimationFrame(k)));
        const drawnHere = (n) => { const q = n.getBoundingClientRect(), shut = n.parentElement && n.parentElement.closest('details:not([open])'), sum = shut && shut.querySelector(':scope > summary'); return q.width > 0 && q.height > 0 && (!shut || (sum && sum.contains(n))); };
        const items = [...r.querySelectorAll('button, a, input, summary')].filter(drawnHere), last = items[items.length - 1];
        if (last) { const q = last.getBoundingClientRect(), a2 = r.getBoundingClientRect(); out.reach = q.top >= Math.max(a2.top, vb.top) - 1 && q.bottom <= Math.min(a2.bottom, vb.bottom) + 1; out.last = last.textContent.trim().replace(/\s+/g, ' ').slice(0, 30); }
        else { out.reach = false; out.last = 'none'; }
        r.scrollTop = 0; body.scrollTop = 0; return out;
      });
      const clockOf = (p) => p.evaluate(() => window.__sim.S.day);
      let railPlain = null;
      for (const [width, height] of [[1280, 800], [768, 1024], [390, 844]]) {
        const tag = `study view, ${width} by ${height}: `;
        const { p, seen } = await watched({ viewport: { width, height } });
        await p.goto(server.url + '#about=off');
        await ready(p);
        await openStudy(p);
        const head = await p.evaluate(() => { const c = document.getElementById('vizClose'), r = c.getBoundingClientRect(), v = document.getElementById('viz'), vr = v.getBoundingClientRect(); return { top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === c, focus: document.activeElement === c, full: vr.left <= 0 && vr.top <= 0 && vr.right >= innerWidth && vr.bottom >= innerHeight, z: +getComputedStyle(v).zIndex, pos: getComputedStyle(v).position }; });
        check(head.top && head.focus, tag + 'the Close key is on top at its center, and has the keyboard');
        if (width < 820) check(head.full && head.pos === 'fixed' && head.z > 30, `${tag}the overlay takes the whole screen, above the made-up trial's panel (z-index ${head.z} over 30)`);
        else check(!head.full && head.pos === 'absolute', tag + 'the overlay stays in the stage, beside the side panel');
        const shown = [];
        for (const t of SV_TABS) {
          await p.locator('#vizBody').getByRole('tab', { name: t, exact: true }).click(); await frames(p, 4);
          const got = await p.evaluate((name) => { const t = [...document.querySelectorAll('#vizBody [role=tab]')].find((x) => x.textContent.trim() === name); return !!t && t.getAttribute('aria-selected') === 'true' && t.parentElement.querySelectorAll(':scope > [role=tab][aria-selected=true]').length === 1; }, t);
          const f = await fits(p);
          if (got && f.n === 0 && f.over === 0 && f.body && f.sw <= f.cw + 1) shown.push(t);
          else check(false, `${tag}the ${t} tab: ${got ? 'chosen' : 'not chosen'}, ${f.n} element(s) outside the overlay (${f.out.join(' | ')}), ${f.over} point(s) painted outside it, #vizBody ${f.body ? 'inside' : 'outside'} #viz, width ${f.sw} of ${f.cw}`);
          if (t === 'Overview') {
            const c = await tabContrast(p);
            check(c.ratio >= 4.5, `${tag}the chosen tab's words ("${c.text}", ${c.fg} on ${c.bg}) have contrast ${c.ratio}, at least 4.5`);
          }
        }
        check(shown.length === 5, `${tag}all five tabs open, and each fits inside the overlay (${shown.join(', ')})`);
        await p.locator('#vizBody').getByRole('tab', { name: 'Overview', exact: true }).click(); await frames(p, 4);
        const f = await fits(p);
        const scrolled = await p.evaluate(() => { const b = document.getElementById('vizBody'); b.scrollTop = 200; const y = b.scrollTop; b.scrollTop = 0; return y; });
        check(f.sh > f.ch && scrolled > 0, `${tag}#vizBody scrolls (${f.sh} high in ${f.ch})`);
        const r = await rail(p), rf = await fits(p);
        check(rf.n === 0 && rf.over === 0, `${tag}Data's tables fit inside the overlay too` + (rf.n ? ` (${rf.out.join(' | ')})` : ''));
        check(r && r.inside && r.reach, `${tag}the side rail stays inside the overlay, scrolled to the end, and its last entry can be reached (${r ? r.height + ' high, at most ' + r.maxHeight + ', last "' + r.last + '"' + (r.reach ? '' : ' not in view') : 'no rail'})`);
        if (width === 1280) railPlain = r && r.look;
        // Space with the keyboard in the overlay: the clock stays where it is.
        const day0 = await clockOf(p);
        await p.focus('#vizBody'); await p.keyboard.press('Space'); await p.waitForTimeout(600);
        check(await clockOf(p) === day0 && await p.evaluate(() => !document.getElementById('viz').hidden), `${tag}Space inside the overlay does not start the clock (day ${day0})`);
        await p.locator('#vizBody').getByRole('tab', { name: 'Design', exact: true }).click();
        await p.keyboard.press('Escape'); await frames(p, 2);
        check(await p.evaluate(() => document.getElementById('viz').hidden && document.activeElement && document.activeElement.matches('#panel [data-view="study"]') && !document.body.classList.contains('full')), tag + 'Escape closes it, and the keyboard goes back to "Open the full study view"');
        check(clean(seen), tag + 'no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // The classic city colors a site's roof by its risk flag (study.machine 0.3.4). The test reads the view's words,
      // not its pixels: an open site's key says "<n> enrolled, <color> flag", and the status line counts the colors.
      // They must be the page's own flags (S.sites[i].flag, with a review in S.sites[i].kri), at the pilot's last
      // review and at an earlier one, and the two reviews must differ.
      {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#about=off');
        await ready(p); await staged(p, 'classic');
        const reviews = await p.evaluate(() => { const sim = window.__sim; let k = 0; while (!sim.S.done && k++ < 3000) sim.tick(); return sim.S.reviews.map((r) => r.day); }); // the reviews are listed as the study plays
        const last = reviews[reviews.length - 1], earlier = reviews[3];
        const roofs = async (d) => {
          await p.evaluate((n) => { window.__sim.seek(n); }, d);
          await p.waitForFunction((n) => window.SimStudy.views.stage.day === n, d); await frames(p, 4);
          return p.evaluate(() => {
            const WORD = ['green', 'amber', 'red'], S = window.__sim.S;
            const keys = [...document.querySelectorAll('.ss-view .sm-classic-key')].slice(0, S.sites.length).map((k) => k.textContent);
            const want = [], shown = [];
            S.sites.forEach((s, i) => {
              if (!/: \d+ enrolled/.test(keys[i])) return; // only an open site is told by its flag
              const m = /, (green|amber|red) flag$/.exec(keys[i]);
              want.push(s.kri ? WORD[s.flag] : null); shown.push(m ? m[1] : null);
            });
            const status = document.querySelector('.ss-view .sm-classic-status').textContent;
            const count = (list) => ['red', 'amber', 'green'].map((c) => [c, list.filter((x) => x === c).length]).filter((x) => x[1]).map((x) => x[1] + ' ' + x[0]).join(', ');
            return { want, shown, said: (/Site flags: ([^.]*)\./.exec(status) || [])[1] || '', counted: count(want), day: S.day };
          });
        };
        const a = await roofs(last), b = await roofs(earlier);
        check(a.want.length >= 4 && a.want.some((w) => w === 'amber') && a.shown.join() === a.want.join() && a.said === a.counted, `classic city: at the last review (day ${a.day}) the sites' flags in the view (${a.shown.join(', ')}; says "${a.said}") are the page's own (${a.want.join(', ')})`);
        check(b.want.length >= 2 && b.shown.join() === b.want.join() && b.said === b.counted && b.want.join() !== a.want.slice(0, b.want.length).join(), `classic city: at an earlier review (day ${b.day}) they are the earlier flags (${b.shown.join(', ')}; says "${b.said}")`);
        check(clean(seen), 'classic city: roof flags: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
      // Opening and closing the study view leaves the stage whole: study.builder's own .sv rules must not reach the
      // stage's view (with study.builder 0.9.0 and a shared name, the view shrank to nothing until a reload).
      for (const id of ['classic', 'portfolio']) {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#' + id + '-view');
        await ready(p);
        const up = await staged(p, id);
        await p.evaluate(() => { if (!document.getElementById('viz').hidden) document.getElementById('vizClose').click(); });
        await openStudy(p);
        await p.click('#vizClose'); await frames(p, 6);
        const w = await p.evaluate(() => { const a = document.getElementById('stageArea').getBoundingClientRect(), h = document.querySelector('#stageArea > .ss-view > .ss-view-host'), r = h ? h.getBoundingClientRect() : { width: 0, height: 0 }; return { stage: Math.round(a.width), host: Math.round(r.width), high: Math.round(r.height) }; });
        check(up && w.host === w.stage && w.high > 100, `study view, then the ${id} view: after opening and closing it, the stage's view is as wide as the stage (${w.host} of ${w.stage})`);
        // The portfolio asks study.builder's site for its list of studies (cut by --offline): those requests are expected.
        const quiet = id === 'portfolio' ? { ...seen, outside: seen.outside.filter((u) => !u.startsWith('https://jwildfire.github.io/study.builder/')), console: seen.console.filter((t) => !/ERR_FAILED|net::/.test(t)) } : seen;
        check(clean(quiet), `study view, then the ${id} view: no console error, no page error, no outside request${id === 'portfolio' ? ' but to study.builder\'s list' : ''}` + (clean(quiet) ? '' : ` (${told(quiet)})`));
        await p.close();
      }
      // A safety chart first, then the study view: safety.viz's own .sv-rail rules stay in the page, and the viewer's
      // rail must still sit and look as it does without them.
      {
        const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
        await p.goto(server.url + '#about=off');
        await ready(p);
        await play(p, 40);
        await p.click('#tab-safety'); await p.click('#panel [data-viz="aeExplorer"]'); await frames(p, 6);
        const chart = await p.evaluate(() => !document.getElementById('viz').hidden && document.activeElement === document.getElementById('vizClose') && !!document.querySelector('#vizBody canvas, #vizBody svg'));
        await p.keyboard.press('Escape'); await frames(p, 2);
        check(chart && await p.evaluate(() => document.getElementById('viz').hidden && document.activeElement && document.activeElement.matches('#panel [data-viz="aeExplorer"]')), 'charts: a safety chart opens with Close holding the keyboard, Escape closes it, and the keyboard goes back to its key');
        await openStudy(p);
        const r = await rail(p), f = await fits(p);
        check(f.n === 0 && f.over === 0 && r && r.inside && r.reach && r.look === railPlain, `study view after a safety chart: it fits, and the rail sits and looks as without the chart${r && r.look !== railPlain ? ` (${r.look} | without: ${railPlain})` : ''}`);
        // Escape in the viewer's "Find a table" box with words in it clears the words (the browser's own clearing of a
        // search box) and leaves the view open; the next Escape closes it.
        await p.fill('#vizBody input.sv-find', 'lab'); await frames(p, 2);
        await p.keyboard.press('Escape'); await frames(p, 2);
        const cleared = await p.evaluate(() => { const i = document.querySelector('#vizBody input.sv-find'); return !!i && i.value === '' && document.activeElement === i && !document.getElementById('viz').hidden; });
        await p.keyboard.press('Escape'); await frames(p, 2);
        check(cleared && await p.evaluate(() => document.getElementById('viz').hidden), 'study view: Escape in "Find a table" with words in it clears them and keeps the view open; the next Escape closes it');
        await p.click('#info'); await frames(p, 2);
        const about = await p.evaluate(() => !document.getElementById('viz').hidden && document.activeElement === document.getElementById('vizClose'));
        await p.keyboard.press('Escape'); await frames(p, 2);
        check(about && await p.evaluate(() => document.getElementById('viz').hidden && document.activeElement === document.getElementById('info')), 'About: opens with Close holding the keyboard, Escape closes it, and the keyboard goes back to the info key');
        check(clean(seen), 'study view after a safety chart: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
        await p.close();
      }
    }
    // About: the four steps with their packages, side by side on a wide panel and stacked on a narrow one, nothing wider
    // than the panel, the table of what works, and its two buttons.
    for (const [w, h, stacked] of [[1280, 800, false], [768, 1024, false], [390, 844, true]]) {
      const { p, seen } = await watched({ viewport: { width: w, height: h } });
      await p.goto(server.url + '#about=off'); await p.waitForFunction(() => window.__sim && window.__sim.S);
      await p.click('#info'); await frames(p, 2);
      const a = await p.evaluate(() => {
        const b = document.getElementById('vizBody'), li = [...b.querySelectorAll('.made li')], tops = new Set(li.map((x) => Math.round(x.getBoundingClientRect().top)));
        return { steps: li.map((x) => x.querySelector('b').textContent).join(' '), tops: tops.size, over: b.scrollWidth - b.clientWidth, rows: b.querySelectorAll('.works tbody tr').length,
          links: [...b.querySelectorAll('a')].every((x) => /^https:/.test(x.href) && x.target === '_blank' && x.rel === 'noopener') };
      });
      check(a.steps === 'Simulate Build Draw Play' && a.rows === 5 && a.links, `About at ${w}: four steps in order, five rows of what works, links open outside the page`);
      check(a.tops === (stacked ? 4 : 1) && a.over <= 0, `About at ${w}: the steps are ${stacked ? 'stacked' : 'side by side'} and nothing is wider than the panel (${a.tops} rows, ${a.over} over)`);
      if (w === 1280) {
        await p.click('#aboutCases'); await frames(p, 2);
        check(await p.evaluate(() => document.getElementById('viz').hidden && !!document.querySelector('#panel .course')), 'About: Try a guided case closes the panel and opens Training');
        await p.click('#info'); const day = await p.evaluate(() => window.__sim.S.day);
        await p.click('#aboutGo');
        check(await p.waitForFunction((d) => document.getElementById('viz').hidden && window.__sim.S.day > d, day, { timeout: 10000 }).then(() => true, () => false), 'About: Play closes the panel and the clock runs');
        // The panel's own small charts: each was left blank when the list of charts was emptied after the panel was built.
        await p.evaluate(() => window.__sim.seek(100)); await frames(p, 3); // Monitoring has no chart before its first snapshot, on day 7
        for (const [id, name] of [['today', 'Data hub'], ['week', 'Monitoring'], ['safety', 'Safety']]) {
          await p.click('#tab-' + id); await frames(p, 3);
          const ink = await p.evaluate(() => [...document.querySelectorAll('#panel canvas.chart')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) k++; return k; }));
          check(ink.length > 0 && ink.every((k) => k > 500), `panel charts: every chart on the ${name} tab is drawn (${ink.join(', ')} pixels)`);
        }
      }
      check(clean(seen), `About at ${w}: no console error, no page error, no outside request` + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }
    // An address that names no view: the panel says so and lists the views; nothing is logged as an error.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#nope-view');
      await p.waitForSelector('.smv .smv-msg');
      await frames(p);
      const t = await p.evaluate(() => ({ msg: document.querySelector('.smv .smv-msg').textContent, links: document.querySelectorAll('.smv-links a').length, sv: !!document.querySelector('.ss-view') }));
      check(/No view called nope/.test(t.msg) && t.links === 6 && !t.sv && clean(seen), `views: #nope-view says "${t.msg.slice(0, 40)}…", lists ${t.links} views, logs no error`);
      await p.close();
    }
    // --all: one built study from study.builder's list, in the stage.
    if (ALL) {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#tree-view');
      await ready(p); await staged(p, 'tree');
      const listed = await p.evaluate(async () => {
        const SB = window.StudyBuilder, sim = window.__sim;
        const entry = (await SB.listStudies('https://jwildfire.github.io/study.builder/studies/index.json')).find((e) => e.build && e.id !== 'preset:cdisc-pilot-protocol');
        if (!entry) return null;
        const opened = await SB.openListed(entry); await sim.start('built', null, opened.study, entry.id);
        return { entry: entry.id, id: sim.S.cfg.id, kind: sim.S.kind };
      }).catch((e) => ({ error: String(e.message || e) }));
      const up = listed && !listed.error && await staged(p, 'tree');
      if (up) { await play(p, 60); await frames(p); }
      const ink = up ? await drawn(p, '.ss-view') : { ok: false, ink: 0 };
      check(!!up && listed.kind === 'built' && ink.ok && await p.evaluate(() => window.SimStudy.views.stage.day === window.__sim.S.day && !window.SimStudy.views.stage.error), `stage, from study.builder's list: ${listed ? listed.entry || listed.error : 'no built study listed'} draws in the Christmas tree view (${ink.ink} pixels)`);
      const quiet = { ...seen, outside: [] };
      check(clean(quiet), 'stage, from study.builder\'s list: no console error, no page error (requests to study.builder\'s site are expected here)' + (clean(quiet) ? '' : ` (${told(quiet)})`));
      await p.close();
    }
  }
  check(errors.length === 0, errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
} finally { await browser.close(); server.close(); }

// Run the portfolio fixtures in the required offline job, after closing this browser.
if (OFFLINE) await import('./portfolio-browser.mjs');

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
