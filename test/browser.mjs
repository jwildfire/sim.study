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
// outside the test server. Then the Views menu, Play, a study switch, selection
// both ways, a chart over the view, the data's last day, Back and City; a link and
// a reload; a study the views cannot read; the made-up trial's panel over the page
// on sim.data's example study (its links, Back, Close, Escape, Space, Tab, clock);
// an unknown view. --all also draws one built study from study.builder's list.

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
    if (OFFLINE) check(await tp.evaluate(() => document.querySelectorAll('#pickMenu .pick-host > .prow').length === 2 && /need the network/.test(document.querySelector('#pickMenu .pick-note').textContent)), 'study menu: with no network it lists the copied study and the made-up trial, and says why');
    const menu = await tp.evaluate(() => ({ bottom: [...document.querySelectorAll('#pickMenu .pick-head')].filter((n) => !n.closest('#pickSide')).length, loose: document.querySelectorAll('#pickMenu [data-scenario]').length, mark: (document.querySelector('.prow[data-study="preset:cdisc-pilot-protocol"] .pcases') || {}).textContent, marks: document.querySelectorAll('#pickMenu .pcases').length }));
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
    check(await page.evaluate(() => { const s = document.getElementById('viewPick'); return !!s && s.tagName === 'SELECT' && /^Views/.test(s.getAttribute('aria-label') || '') && [...s.options].map((o) => o.value).join(',') === 'city,classic,under-city,subway,flow,factory,tree' && s.value === 'city'; }), 'views: the Views menu in the bar is a select with a name, City first and chosen, then the six views');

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
        const wrap = document.getElementById('cityWrap').getBoundingClientRect(), sv = document.querySelector('#cityWrap > .sv'), r = sv ? sv.getBoundingClientRect() : {};
        const frame = document.querySelector('.sv .sm-stage-frame'), f = frame ? frame.getBoundingClientRect() : { width: 0, height: 0 }, cap = document.querySelector('.sv-cap').getBoundingClientRect();
        const gone = (id) => getComputedStyle(document.getElementById(id)).display === 'none';
        return { study: window.__sim.S.cfg.id, day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, hash: location.hash, pick: document.getElementById('viewPick').value,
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
      await p.selectOption('#viewPick', 'classic');
      check(await staged(p, 'classic') && await p.evaluate(() => location.hash === '#classic-view' && !document.querySelector('.smv')), 'stage: choosing Classic city in the Views menu draws it in the city\'s place, and the address says #classic-view');
      const d0 = await p.evaluate(() => window.SimStudy.views.stage.day);
      await play(p, 30); await frames(p);
      const d1 = await p.evaluate(() => ({ day: window.SimStudy.views.stage.day, page: window.__sim.S.day, cap: document.querySelector('.sv-cap').textContent }));
      check(d1.day === d1.page && d1.day >= d0 + 29 && new RegExp('day ' + d1.day + '$').test(d1.cap), `stage: 30 days on the page's clock move the view from day ${d0} to day ${d1.day} ("${d1.cap}")`);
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
      await p.selectOption('#viewPick', 'tree');
      await staged(p, 'tree');
      await p.evaluate(() => window.__sim.start('built'));
      const kept = await staged(p, 'tree');
      check(kept && await p.evaluate(() => window.__sim.S.day <= 0 && window.SimStudy.views.stage.day === 0 && document.querySelectorAll('.sv').length === 1 && document.querySelectorAll('.sv .sm-stage-frame').length === 1), 'stage: opening the study again keeps the Christmas tree, drawn again from day 0, once');
      // Past the last day of the data the view holds, and the caption says so.
      await play(p, 400); await frames(p);
      const end = await p.evaluate(() => ({ day: window.__sim.S.day, shown: window.SimStudy.views.stage.day, cap: document.querySelector('.sv-cap').textContent }));
      const last = +((/the data end on day (\d+)/.exec(end.cap) || [])[1]);
      check(end.day > last && end.shown === end.day && /so the view holds there$/.test(end.cap), `stage: past the data's last day the view holds ("${end.cap.slice(-55)}")`);
      // Back goes to the view before; City gives the city back and takes the view out of the address.
      await p.goBack();
      check(await staged(p, 'classic'), 'stage: Back goes to the view before');
      await p.selectOption('#viewPick', 'city');
      await frames(p, 3);
      const city = await p.evaluate(() => { const cv = document.getElementById('city'); return { hash: location.hash, sv: !!document.querySelector('.sv'), shown: getComputedStyle(cv).display !== 'none' && cv.clientWidth > 0, phase: getComputedStyle(document.getElementById('phase')).display !== 'none', on: window.__sim.stage.on }; });
      const cityInk = await drawn(p, '#cityWrap');
      check(city.hash === '' && !city.sv && city.shown && city.phase && !city.on && cityInk.ok, `stage: City takes the view away, the address has no view, and the city draws again (${cityInk.ink} pixels)`);
      await p.goBack();
      check(await staged(p, 'classic'), 'stage: Back after City shows the view again');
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
      check(a && b && await p.evaluate(() => !document.querySelector('.smv') && window.__sim.S.cfg.id === 'PILOT-PROTOCOL' && document.getElementById('viewPick').value === 'subway'), 'stage: #subway-view, opened and reloaded, draws the pilot study in the city\'s place');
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
      await p.selectOption('#viewPick', 'classic');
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
      check(await p.evaluate(() => !document.querySelector('.smv') && location.hash === '' && document.getElementById('viewPick').value === 'city' && window.__sim.S.cfg.id === 'ORG-301'), 'panel: Close takes the panel away, the view out of the address, and the Views menu back to City');
      await p.goBack();
      check(await mounted(p, 'classic'), 'panel: Back after Close opens the view again');
      await frames(p);
      const before = await p.evaluate(() => document.getElementById('play').textContent);
      await p.keyboard.press('Space'); await frames(p, 5);
      const after = await p.evaluate(() => document.getElementById('play').textContent);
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
      await p.selectOption('#viewPick', 'factory');
      const inStage = await staged(p, 'factory');
      await p.evaluate(() => window.__sim.start('arcade', 7));
      const inPanel = await mounted(p, 'factory');
      check(inStage && inPanel && await p.evaluate(() => !document.querySelector('.sv') && getComputedStyle(document.getElementById('city')).display !== 'none' && /made-up trial/.test(document.querySelector('.smv-notice').textContent)), 'panel: with Factory chosen, opening the made-up trial moves the view to the panel, with the notice, and gives the stage back to the city');
      check(clean(seen), 'panel: no console error, no page error, no outside request' + (clean(seen) ? '' : ` (${told(seen)})`));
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
