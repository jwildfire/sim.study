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
// --all also draws one built study from study.builder's list.

import { createRequire } from 'module';
import path from 'path';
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
        const wrap = document.getElementById('cityWrap').getBoundingClientRect(), sv = document.querySelector('#stageArea > .sv'), r = sv ? sv.getBoundingClientRect() : {};
        const frame = document.querySelector('.sv .sm-stage-frame'), f = frame ? frame.getBoundingClientRect() : { width: 0, height: 0 }, cap = document.querySelector('.sv-cap').getBoundingClientRect();
        const gone = (id) => getComputedStyle(document.getElementById(id)).display === 'none';
        return { study: window.__sim.S.cfg.id, day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, hash: location.hash, pick: document.getElementById('viewPick').dataset.view,
          panel: !!document.querySelector('.smv'), about: !document.getElementById('viz').hidden, name: sv && sv.getAttribute('aria-label'), role: sv && sv.getAttribute('role'),
          inside: !!sv && r.left >= wrap.left - 1 && r.right <= wrap.right + 1 && r.top >= wrap.top - 1 && r.bottom <= wrap.bottom + 1,
          fits: f.width > 0 && f.height > 0 && f.top >= cap.bottom - 1 && f.bottom <= wrap.bottom + 1, fw: Math.round(f.width), fh: Math.round(f.height),
          city: gone('city') && gone('phase') && gone('hint'), scroll: document.documentElement.scrollWidth, inner: innerWidth,
          ss: !!sv && !sv.closest('.ss') && !sv.querySelector('.ss') };
      }, id);
      const ink = await drawn(p, '.sv');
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
      const d1 = await p.evaluate(() => ({ day: window.SimStudy.views.stage.day, page: window.__sim.S.day, cap: document.querySelector('.sv-cap').textContent }));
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
      await p.focus(`.sv .sm-classic-key >> nth=${keyIx}`); await p.keyboard.press('Enter');
      await frames(p, 3);
      const picked = await p.evaluate(() => ({ sel: window.__sim.sel, id: window.__sim.sel === null ? null : window.__sim.S.sites[window.__sim.sel].id, tab: document.querySelector('#tabs [aria-selected="true"]').id, playing: document.getElementById('play').textContent }));
      check(picked.id === site && picked.tab === 'tab-week', `stage: picking site ${site} in the view picks it on the page and opens Monitoring, as a click in the city does (${picked.id}, ${picked.tab})`);
      // A department in the view opens its tab.
      await p.focus('.sv .sm-classic-key >> text=/^Safety/'); await p.keyboard.press('Enter');
      check(await p.evaluate(() => document.querySelector('#tabs [aria-selected="true"]').id === 'tab-safety'), 'stage: the Safety building in the view opens the Safety tab');
      // From the page to the view: a site picked in the right panel is pressed in the view.
      const other = await p.evaluate(() => { const sim = window.__sim, i = sim.S.sites.findIndex((s, k) => s.active && k !== sim.sel); sim.sel = i; return { id: sim.S.sites[i].id, i }; });
      await frames(p, 3);
      check(await p.evaluate((i) => { const keys = [...document.querySelectorAll('.sv .sm-classic-key')]; return keys[i].getAttribute('aria-pressed') === 'true' && keys.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1; }, other.i), `stage: a site picked on the page (${other.id}) is marked in the view`);
      // A chart opens over the view, as over the city, and closing it shows the view again.
      await p.evaluate(() => window.__sim.openViz('aeExplorer'));
      const over = await p.evaluate(() => { const v = document.getElementById('viz'), r = v.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !v.hidden && v.contains(at) && !!document.querySelector('.sv'); });
      await p.click('#vizClose');
      check(over && await p.evaluate(() => document.getElementById('viz').hidden && window.SimStudy.views.stage.mounted === 'classic'), 'stage: a chart opens over the view, and Close shows the view again');
      // Another view, then a study switch: the choice is kept.
      await pickView(p, 'tree');
      await staged(p, 'tree');
      await p.evaluate(() => window.__sim.start('built'));
      const kept = await staged(p, 'tree');
      check(kept && await p.evaluate(() => window.__sim.S.day <= 0 && window.SimStudy.views.stage.day === 0 && document.querySelectorAll('.sv').length === 1 && document.querySelectorAll('.sv .sm-stage-frame').length === 1), 'stage: opening the study again keeps the Christmas tree, drawn again from day 0, once');
      // Past the last day of the data the view holds, and the caption says so.
      await play(p, 400); await frames(p);
      const end = await p.evaluate(() => ({ day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, cap: document.querySelector('.sv-cap').textContent }));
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
      const sharp = () => p.evaluate(() => { const c = document.querySelector('.sv canvas'), f = document.querySelector('.sv .sm-stage').getBoundingClientRect(); return { backing: c.width, shown: Math.round(f.width * devicePixelRatio) }; });
      const small = await sharp();
      await p.setViewportSize({ width: 2400, height: 1400 });
      await p.waitForFunction(() => { const c = document.querySelector('.sv canvas'), f = document.querySelector('.sv .sm-stage'); if (!c || !f) return false; const w = f.getBoundingClientRect().width; return w > 1100 && c.width >= Math.round(w * devicePixelRatio); }, null, { timeout: 5000 }).catch(() => {});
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
      await p.waitForFunction((w) => document.querySelector('.sv .sm-stage').getBoundingClientRect().width > w, off.w - 400, { timeout: 5000 }).catch(() => {});
      await frames(p, 15);
      const on = await size(), b1 = await btn();
      check(on.side === 'none' && on.foot === 'none' && on.w > off.w + 400 && on.h > off.h + 50 && on.bar === off.bar, `full screen: on, the sidebar and the footer are hidden and the stage grows (${off.w}x${off.h} to ${on.w}x${on.h}), the bar stays`);
      check(b1.name === 'Exit full screen' && b1.icon === '#i-exitfull' && b1.pressed === 'true' && await p.evaluate(() => getComputedStyle(document.querySelector('#full .w')).display === 'none'), 'full screen: on, the button is the exit icon, named "Exit full screen", and is pressed');
      check(on.hash === '#subway-view' && on.stored === off.stored, 'full screen: the address and the browser\'s storage are untouched');
      const ink = await drawn(p, '.sv');
      const fit = await p.evaluate(() => { const f = document.querySelector('.sv .sm-stage').getBoundingClientRect(), h = document.querySelector('.sv-host').getBoundingClientRect(); return { fw: f.width, fh: f.height, hw: h.width, hh: h.height, mounted: window.SimStudy.views.stage.mounted }; });
      check(fit.mounted === 'subway' && ink.ok && fit.fw > 1000 && fit.fw <= fit.hw + 1 && fit.fh <= fit.hh + 1, `full screen: the subway view is still mounted and drawn (${ink.ink} pixels), ${Math.round(fit.fw)} pixels wide, inside its stage`);
      await p.click('#full');
      await p.waitForFunction(() => !document.body.classList.contains('full'));
      await frames(p, 15);
      const back = await size();
      check(back.w === off.w && back.h === off.h && back.side !== 'none' && back.foot !== 'none' && await p.evaluate(() => document.getElementById('full').getAttribute('aria-label') === 'Full screen' && document.getElementById('full').getAttribute('aria-pressed') === 'false' && document.querySelector('.sv .sm-stage').getBoundingClientRect().width < 1000), 'full screen: the button again restores the sidebar, the footer and the sizes');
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
      check(await p.evaluate(() => !document.getElementById('viz').hidden && document.body.classList.contains('full')), 'full screen: Escape with About open does not turn the mode off (About keeps its own Close)');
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
      await p.waitForSelector('.sv .sv-msg');
      const msg = await p.evaluate(() => document.querySelector('.sv .sv-msg').textContent);
      await p.click('.sv .sv-msg button');
      check(/cannot draw .*no raw layer/.test(msg) && await p.evaluate(() => !document.querySelector('.sv') && location.hash === '' && getComputedStyle(document.getElementById('city')).display !== 'none'), `stage: a study the views cannot read says so ("${msg.slice(0, 60)}…"), and "Show the city" gives the city back`);
      check(clean(seen), 'stage: no console error, no page error for a study the views cannot read' + (clean(seen) ? '' : ` (${told(seen)})`));
      await p.close();
    }

    // The made-up trial: the views fall back to the panel over the page, on sim.data's example study, and say so.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#study=made-up&about=off');
      await ready(p);
      const made = await p.evaluate(() => window.__sim.S.cfg.id);
      check(await p.evaluate(() => document.getElementById('viewPick').dataset.view === 'city' && !document.querySelector('.sv') && getComputedStyle(document.getElementById('city')).display !== 'none' && getComputedStyle(document.getElementById('phase')).display !== 'none'), 'made-up trial: the stage shows Sim Study\'s own city, and the View button says City');
      await p.click('#viewPick');
      const vm = await p.evaluate(() => ({ n: document.querySelectorAll('#pickMenu [data-view]').length, on: document.querySelectorAll('#pickMenu [data-view][aria-selected="true"]').length, note: (document.querySelector('#pickMenu .pick-note') || {}).textContent || '' }));
      await p.keyboard.press('Escape');
      check(vm.n === 7 && vm.on === 0 && /made-up trial.*own city.*example study/.test(vm.note), `made-up trial: the View menu still lists the six views and portfolio, none checked, and says why the stage is the city ("${vm.note.slice(0, 60)}…")`);
      await pickView(p, 'classic');
      const up = await mounted(p, 'classic'); await frames(p);
      const ink = await drawn(p, '.smv');
      const got = await p.evaluate(() => ({ notice: (document.querySelector('.smv-notice') || {}).textContent || '', label: (document.querySelector('.smv-label') || {}).textContent || '', sv: !!document.querySelector('.sv'), hash: location.hash, share: (document.querySelector('.smv-share') || {}).value }));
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
      check(inStage && inPanel && await p.evaluate(() => !document.querySelector('.sv') && getComputedStyle(document.getElementById('city')).display !== 'none' && /made-up trial/.test(document.querySelector('.smv-notice').textContent)), 'panel: with Factory chosen, opening the made-up trial moves the view to the panel, with the notice, and gives the stage back to the city');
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
      const order = await p.evaluate(() => { const at = (el) => el.getBoundingClientRect().left; const $ = (id) => document.getElementById(id); return at($('info')) < at($('pick')) && at($('pick')) < at($('restart')) && at($('speedBtn')) < at($('gh')) && $('info').closest('h1') !== null && $('info').getAttribute('aria-label') === 'What is simstudy?' && !document.querySelector('#bar #viewPick, #bar #full, #bar #auto, #bar #fresh, #bar #date, #bar #money'); });
      check(order, 'bar: the title with its info icon, the Study button, the deck, then GitHub; no View menu, Full screen, New trial, Autopilot or second display in the bar');
      // The study's name in the button, on one line at 1280, for the pilot study and for a long name.
      const oneLine = () => p.evaluate(() => { const kids = [...document.getElementById('bar').children].filter((c) => c.getBoundingClientRect().height > 0 && getComputedStyle(c).display !== 'none'), mid = kids.map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }); const t = document.querySelector('#pick .t'); return { rows: new Set(mid).size, h: Math.round(document.getElementById('bar').getBoundingClientRect().height), name: t.textContent, cut: t.scrollWidth > t.clientWidth, right: document.getElementById('gh').getBoundingClientRect().right <= innerWidth }; });
      const l1 = await oneLine();
      check(l1.rows === 1 && l1.h < 56 && !l1.cut && l1.right && /^PILOT-PROTOCOL: /.test(l1.name), `bar: at 1280 one line for the pilot study ("${l1.name}", whole, ${l1.h} pixels high)`);
      await p.evaluate(() => { window.__sim.S.cfg.listedName = 'A made-up name as long as the longest on the list, so long that the button has to cut it short at the end'; window.__sim.render(); });
      const l2 = await oneLine();
      check(l2.rows === 1 && l2.h === l1.h && l2.cut && l2.right, `bar: at 1280 one line with a ${l2.name.length}-character study name, cut short with an ellipsis`);
      await p.evaluate(() => { window.__sim.S.cfg.listedName = null; window.__sim.render(); });
      // The readout: day, date and phase in one display; the rest of the old second display is in the HQ tab.
      await play(p, 98 - await p.evaluate(() => window.__sim.S.day)); await p.evaluate(() => window.__sim.render());
      const rd = await p.evaluate(() => ({ text: document.getElementById('readout').textContent, clock: (document.getElementById('clockLine') || {}).textContent || '' }));
      check(/^Day 98 · \d+ \w+ \d{4} · Enrolling$/.test(rd.text) && /day 98 · week 15 · \d+ of 120 enrolled$/.test(rd.clock), `bar: one readout ("${rd.text}"); the weekday, week and enrolled count are in the HQ tab ("${rd.clock}")`);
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
      check(r0.day === -1 && r0.id === 'PILOT-PROTOCOL' && /^Day 0 · /.test(r0.readout) && r0.back && r0.restart, `restart: back to day 0 of the same study ("${r0.readout}"), with Back and Restart grey there`);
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
    // An address that names no view: the panel says so and lists the views; nothing is logged as an error.
    {
      const { p, seen } = await watched({ viewport: { width: 1280, height: 800 } });
      await p.goto(server.url + '#nope-view');
      await p.waitForSelector('.smv .smv-msg');
      await frames(p);
      const t = await p.evaluate(() => ({ msg: document.querySelector('.smv .smv-msg').textContent, links: document.querySelectorAll('.smv-links a').length, sv: !!document.querySelector('.sv') }));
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
      const ink = up ? await drawn(p, '.sv') : { ok: false, ink: 0 };
      check(!!up && listed.kind === 'built' && ink.ok && await p.evaluate(() => window.SimStudy.views.stage.day === window.__sim.S.day && !window.SimStudy.views.stage.error), `stage, from study.builder's list: ${listed ? listed.entry || listed.error : 'no built study listed'} draws in the Christmas tree view (${ink.ink} pixels)`);
      const quiet = { ...seen, outside: [] };
      check(clean(quiet), 'stage, from study.builder\'s list: no console error, no page error (requests to study.builder\'s site are expected here)' + (clean(quiet) ? '' : ` (${told(quiet)})`));
      await p.close();
    }
  }
  check(errors.length === 0, errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
} finally { await browser.close(); server.close(); }

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
