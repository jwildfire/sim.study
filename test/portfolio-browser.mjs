// Same Playwright and Chrome settings as browser.mjs. No external requests, even for the feed.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { serve } from './serve.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM || root)('playwright-core');
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const server = await serve(root);
const errors = [];
async function pageFor(width, colorScheme, hash, fixture = false) {
  const page = await browser.newPage({ viewport: { width, height: width === 390 ? 844 : 800 }, colorScheme });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', r => {
    if (r.request().url().startsWith(server.url)) return r.continue();
    errors.push(r.request().url());
    return r.abort();
  });
  await page.addInitScript(fake => {
    if (!fake) Object.defineProperty(navigator, 'onLine', { value: false });
    else {
      // Supply entries through the same host interface, before the module mounts.
      document.addEventListener('readystatechange', () => {
        if (document.readyState !== 'interactive') return;
        const api = window.__sim.portfolio;
        api.listStudies = async () => [
          { id: 'missing', name: 'Missing', build: {} },
          { id: 'planned', name: '<future>', args: { therapeutic_area: 'CNS', sites: 8, participants: 30, months: 4, phase: 'P1' } },
          { id: 'copy', name: 'Second copy', build: {} }
        ];
        window.opens = 0;
        api.openListed = async entry => {
          if (entry.id === 'missing') throw Error('No file');
          window.opens++;
          return { study: await api.pilotStudy() };
        };
      });
    }
  }, fixture);
  await page.goto(server.url + hash);
  return page;
}
const waitMap = p => p.waitForSelector('.pf-city:enabled');
const waitCity = p => p.waitForSelector('.pf-field canvas');
try {
  for (const width of [1280, 390]) for (const color of ['light', 'dark']) {
    const p = await pageFor(width, color, '#portfolio-view');
    await waitMap(p);
    assert.equal(await p.locator('.pf-banner').textContent(), 'Neurology/CNS');
    assert.equal(await p.locator('.pf-city').count(), 1);
    assert.ok(await p.locator('.pf-board polygon').count() > 30);
    const map = () => p.locator('.pf-map').innerHTML();
    const start = await map();
    if (width === 1280 && color === 'light') {
      const before = await p.locator('.pf-bar b').nth(2).textContent();
      await p.click('#play');
      await p.waitForFunction(n => +document.querySelectorAll('.pf-bar b')[2].textContent > n, +before);
      await p.click('#play');
      await p.click('#restart');
      await p.waitForFunction(() => window.SimStudy.views.stage.day === 0);
      assert.equal(await map(), start);
      // One frame at day 40 versus a frame for every intermediate day.
      await p.evaluate(() => { for (let i = 0; i < 40; i++) window.__sim.tick(); window.__sim.stage.frame(); });
      const direct = await map();
      await p.evaluate(() => {
        const sim = window.__sim;
        sim.restart();
        sim.stage.frame();
        for (let i = 0; i < 40; i++) { sim.tick(); sim.stage.frame(); }
      });
      assert.equal(await map(), direct);
    }
    const turn = await p.locator('.pf-bar b').first().textContent();
    await p.click('.pf-city');
    await waitCity(p);
    assert.equal(await p.locator('.pf-queue progress').count(), 4);
    await p.locator('.sm-classic-key').first().evaluate(b => b.click());
    assert.equal(await p.locator('#tab-week').getAttribute('aria-selected'), 'true');
    await p.goBack();
    await waitMap(p);
    assert.equal(await p.locator('.pf-bar b').first().textContent(), turn);
    await p.close();
    console.log('✓ offline map, Classic and Back', width, color);
  }
  const p = await pageFor(1280, 'dark', '#portfolio-view/copy', true);
  await waitCity(p);
  assert.equal(await p.evaluate(() => window.__sim.S.cfg.listed), 'copy');
  await p.goBack();
  await waitMap(p);
  assert.match(await p.locator('.pf-map').textContent(), /Unreachable.*No file/s);
  assert.match(await p.locator('.pf-map').textContent(), /<future>.*8 sites · 30 people · 4 mo/s);
  assert.equal(await p.locator('.pf-city:enabled').count(), 2);
  await p.getByText('Second copy', { exact: true }).click();
  await waitCity(p);
  await p.keyboard.press('Escape');
  await waitMap(p);
  assert.equal(await p.evaluate(() => window.opens), 1);
  await p.click('#viewPick');
  await p.click('#pickMenu [data-view=classic]');
  await p.waitForSelector('.sv[data-view=classic] canvas');
  await p.evaluate(() => window.__sim.start('arcade'));
  await p.click('.smv-close');
  await p.click('#viewPick');
  await p.click('#pickMenu [data-view=portfolio]');
  await waitMap(p);
  assert.equal(await p.locator('.smv').count(), 0);
  assert.deepEqual(errors, []);
  console.log('✓ direct city, planned, failed, cache, Escape, made-up trial, no errors or external requests');
} finally {
  await browser.close();
  server.close();
}
