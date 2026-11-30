// browser.mjs: checks of the page in a real browser.
//
//   PLAYWRIGHT_FROM=/path/with/node_modules/ CHROME=/path/to/chromium node test/browser.mjs [--all]
//
// It serves this folder, opens the page and plays the copied pilot study to its
// fourth monthly review. Then it opens the Hepatic Safety Explorer and checks
// that the chart shows every participant. v0.3.3 showed none: the chart looked
// for its own names for the liver tests and the study uses others.
//
// --all also fetches every built study on study.builder's list (needs the
// network) and makes the same check at each study's last review. A study
// with no ALT or no bilirubin must say so in words where the chart would be.

import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import { serve } from './serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(process.env.PLAYWRIGHT_FROM || ROOT + '/');
const { chromium } = require('playwright-core');
const ALL = process.argv.includes('--all');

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
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url + '#about=off');
  await page.waitForFunction(() => window.__sim && window.__sim.S && window.__sim.S.cfg);

  await page.evaluate(() => { const sim = window.__sim; let n = 0; while (sim.S.day < 91 && n++ < 500) sim.tick(); });
  const pilot = await page.evaluate(hepatic);
  check(pilot.day === 91 && pilot.people > 0, `${pilot.study}: played to day 91, ${pilot.people} participants with lab rows`);
  check(pilot.returned, 'openViz returns the chart it made');
  check(pilot.shown === pilot.people && pilot.shown > 0, `hepatic chart shows ${pilot.shown} of ${pilot.people} participants ("${pilot.line}")`);
  check(pilot.ink > 500, `the chart's canvas is drawn on (${pilot.ink} pixels)`);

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
  check(errors.length === 0, errors.length ? 'page errors: ' + errors.join(' | ') : 'no page errors');
} finally { await browser.close(); server.close(); }

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
