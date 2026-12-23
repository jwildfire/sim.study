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
const settle = p => p.waitForFunction(() =>
  [...document.querySelectorAll('.pf-map,.pf-screen,.pf-board')].every(el => !el.getAnimations().length));
const waitMap = async p => {
  await p.waitForSelector('.pf-map:not([inert]) .pf-city:enabled');
  await settle(p);
};
const waitCity = async p => {
  await p.waitForSelector('.pf-field canvas');
  await settle(p);
};
try {
  for (const width of [1280, 390]) for (const color of ['light', 'dark']) {
    const p = await pageFor(width, color, '#portfolio-view');
    await waitMap(p);
    assert.equal(await p.locator('.pf-banner').textContent(), 'Neurology/CNS');
    assert.equal(await p.locator('.pf-city').count(), 1);
    assert.ok(await p.locator('.pf-board canvas.pf-terrain').count() === 1);
    const map = () => p.locator('.pf-map').innerHTML();
    const art = () => p.locator('.pf-city canvas').evaluate(c => c.toDataURL());
    const firstArt = await art();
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
      const direct = await map(), grown = await art();
      assert.notEqual(grown, firstArt);
      await p.evaluate(() => {
        const sim = window.__sim;
        sim.restart();
        sim.stage.frame();
        for (let i = 0; i < 40; i++) { sim.tick(); sim.stage.frame(); }
      });
      assert.equal(await map(), direct);
      assert.equal(await art(), grown);
      // RC1's day bar controls the portfolio turn, including while a city is open.
      const slider = p.getByRole('slider', { name: 'Day of the portfolio' });
      const grip = await p.locator('#rdGrip').boundingBox();
      const track = await slider.boundingBox();
      await p.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
      await p.mouse.down();
      await p.mouse.move(track.x + track.width + 5, track.y + track.height / 2, { steps: 4 });
      await p.mouse.up();
      await p.waitForFunction(() => window.SimStudy.views.stage.day === window.__sim.end);
      assert.match(await p.locator('.pf-city').textContent(), /Analysis done/);
      await slider.press('Home');
      await p.waitForFunction(() => window.SimStudy.views.stage.day === 0);
      assert.equal(await map(), start);
      await p.evaluate(() => window.__sim.seek(40));
      await p.waitForFunction(() => window.SimStudy.views.stage.day === 40);
      assert.equal(await map(), direct);
    }
    const layer = p.getByRole('combobox',{name:'Map overlay'});
    const rate = p.locator('.pf-rate');
    // Each town button's accessible name starts with its study's name, at this map size and with each layer on.
    const named = async what => {
      const labels = await p.locator('.pf-city').evaluateAll(els => els.map(el => el.getAttribute('aria-label')));
      assert.ok(labels.length > 0, what);
      for (const label of labels) assert.ok(label && label.startsWith('PILOT-PROTOCOL · '), `${what}: ${label}`);
    };
    await named(`name first, ${width}px, no layer`);
    const at = async d => {
      await p.evaluate(n=>window.__sim.seek(n),d);
      await p.waitForFunction(n=>window.SimStudy.views.stage.day===n,d);
    };
    await layer.selectOption('monitoring');
    await named(`name first, ${width}px, monitoring layer`);
    await at(0);
    assert.equal(await rate.textContent(),'0%'); // The pilot already has a review with no flags.
    await at(110);
    const review = await p.evaluate(()=>window.__sim.S.sites.filter(s=>s.kri).map(s=>s.flag));
    assert.equal(await rate.textContent(),Math.floor(review.filter(Boolean).length*1000/review.length)/10+'%');
    const colorAtReview=await p.locator('.pf-heat path').getAttribute('fill');
    await at(0);
    assert.notEqual(await p.locator('.pf-heat path').getAttribute('fill'),colorAtReview);
    await at(110);
    assert.equal(await p.locator('.pf-heat path').getAttribute('fill'),colorAtReview);
    const row=await p.evaluate(()=>window.__sim.S.daily.at(-1));
    for (const [id,value] of [['safety',row.ae],['deviations',row.pd]]) {
      await layer.selectOption(id);
      assert.equal(await rate.textContent(),String(Math.floor(value*1000/row.enrolled)/10));
    }
    await layer.selectOption('enrollment');
    await named(`name first, ${width}px, enrollment layer`);
    assert.match(await rate.textContent(), /%$/);
    assert.ok(await p.locator('.pf-nav').evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert.ok(await p.locator('.pf-scale').isVisible());
    await at(40);
    const turn = await p.locator('.pf-bar b').first().textContent();
    await p.click('.pf-city');
    await waitCity(p);
    assert.equal(await p.locator('.pf-queue progress').count(), 4);
    await p.locator(".pf-site").first().click();
    assert.equal(await p.locator('#tab-week').getAttribute('aria-selected'), 'true');
    await p.locator(".pf-department").filter({ hasText: "Safety" }).click();
    assert.equal(await p.locator("#tab-safety").getAttribute("aria-selected"), "true");
    if (width === 1280 && color === 'light') {
      const slider = p.locator('#rdTrack');
      await slider.press('PageUp');
      await p.waitForFunction(() => window.SimStudy.views.stage.day === 47);
      assert.match(await p.locator('.pf-head span').textContent(), /Turn 47 · Day 47/);
      assert.equal(await p.evaluate(() => window.__sim.S.day), 47);
      await slider.press('PageDown');
      await p.waitForFunction(() => window.SimStudy.views.stage.day === 40);
      assert.equal(await p.evaluate(() => window.__sim.S.day), 40);
    }
    if (width === 390) {
      await p.click(".pf-record");
      assert.ok(await p.locator(".pf-queue").isVisible());
      await p.click(".pf-record");
    }
    await p.goBack();
    await waitMap(p);
    assert.equal(await p.locator('.pf-bar b').first().textContent(), turn);
    assert.equal(await layer.inputValue(),'enrollment');
    if (width===1280 && color==='light') {
      await p.hover('.pf-city');
      await p.mouse.wheel(0,-150);
      await waitCity(p);
      await p.hover('.pf-field');
      await p.mouse.wheel(0,150);
      await waitMap(p);
      assert.equal(await p.locator('.pf-bar b').first().textContent(), turn);
    }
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
  {
    const labels = await p.locator('.pf-city').evaluateAll(els => els.map(el => el.getAttribute('aria-label')));
    for (const name of ['Missing', '<future>', 'Second copy']) assert.ok(labels.some(l => l && l.startsWith(name + ' · ')), `a town button is named ${name} first: ${labels.join(' | ')}`);
  }
  const width = async () => {
    await settle(p);
    return p.locator('.pf-board').evaluate(el => el.getBoundingClientRect().width);
  };
  const fit = await width();
  await p.getByRole('button', { name:'Unassigned', exact:true }).click();
  assert.ok(await width() > fit);
  assert.equal(await p.locator('.pf-city:enabled:visible').count(), 1);
  assert.equal(await p.locator('.pf-bar b').nth(1).textContent(), '1');
  await p.getByText('Second copy', { exact: true }).click();
  await waitCity(p);
  await p.keyboard.press('Escape');
  await waitMap(p);
  assert.equal(await p.getByRole('combobox',{name:'Focus therapeutic area'}).inputValue(), 'Unassigned');
  await p.getByRole('button',{name:'Show whole world'}).click();
  assert.equal(await width(), fit);
  await p.getByRole('button',{name:'Zoom in'}).click();
  assert.ok(await width() > fit);
  const zoomed = await width();
  const ocean = await p.locator('.pf-ocean').boundingBox();
  const x = ocean.x + ocean.width/2, y = ocean.y + ocean.height/2;
  await p.mouse.move(x, y);
  await p.mouse.wheel(0, -120);
  await p.waitForFunction(w => document.querySelector('.pf-board').getBoundingClientRect().width > w, zoomed);
  const origin = await p.locator('.pf-board').boundingBox();
  await p.mouse.down();
  await p.mouse.move(x+45, y+30, { steps: 5 });
  await p.mouse.up();
  const moved = await p.locator('.pf-board').boundingBox();
  assert.ok(moved.x > origin.x && moved.y > origin.y);
  await p.getByRole('button',{name:'Show whole world'}).click();
  await settle(p);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  assert.equal(await p.locator('.pf-board').evaluate(el => el.getAnimations({subtree:true}).length), 0);
  await p.evaluate(()=>window.__sim.seek(65));
  await p.getByRole('combobox',{name:'Map overlay'}).selectOption('monitoring');
  await p.getByRole('button',{name:'Find study on map'}).click();
  assert.equal(await p.locator('#pickMenu [data-study]').count(),4);
  await p.click('#pickMenu [data-study=planned]');
  assert.match(await p.locator('.pf-block[data-found]').textContent(),/future/);
  assert.equal(await p.locator('.pf-block[data-found] .pf-rate').textContent(),'–');
  await p.click('#pick');
  await p.click('#pickMenu [data-study^="preset:"]');
  assert.equal(await p.evaluate(()=>window.SimStudy.views.stage.day),65);
  assert.match(await p.locator('#panelStudy').textContent(),/PILOT-PROTOCOL.*65/);
  await p.locator('.pf-block[data-found] .pf-city').click();
  await waitCity(p);
  await p.click('#pick');
  assert.equal(await p.locator('#pickMenu [data-study]').count(),2);
  await p.click('#pickMenu [data-study=copy]');
  await waitCity(p);
  assert.equal(await p.evaluate(()=>window.__sim.S.cfg.listed),'copy');
  assert.equal(await p.evaluate(()=>window.__sim.S.day),65);
  await p.goBack();
  await waitMap(p);
  assert.equal(await p.locator('.pf-layer').inputValue(),'monitoring');
  assert.equal(await p.evaluate(() => window.opens), 1);
  await p.click('#viewPick');
  await p.click('#pickMenu [data-view=classic]');
  await p.waitForSelector('.ss-view[data-view=classic] canvas');
  await p.evaluate(() => window.__sim.start('arcade'));
  await p.click('.smv-close');
  await p.click('#viewPick');
  await p.click('#pickMenu [data-view=portfolio]');
  await waitMap(p);
  assert.equal(await p.locator('.smv').count(), 0);
  // Exercise two independent mounts with 36 copies of the actual pilot replay.
  const timing = await p.evaluate(async () => {
    const { mountMap: mount, calendar } = await import('/vendor/study.machine/portfolio/index.js');
    const { summarize } = await import('/portfolio-feed.js?v=0.10.4'); // the URL portfolio-host.js imports, so one module
    const raw = await window.__sim.portfolio.pilotStudy();
    const series = summarize(window.SimStudy.fromBuilt(raw, window.SIM_STUDY_FILE), window.SimStudy.csv);
    const list = Array.from({ length: 36 }, (_, i) => ({
      id: String(i), country: String(i % 6), entry: { name: 'pilot' }, name: 'pilot', series, target: series.target
    }));
    const clock = calendar(list);
    const test = document.createElement('div');
    test.style.cssText = 'position:absolute;inset:0';
    document.body.appendChild(test);
    const a = mount(test, list, { clock }), b = mount(test, list, { clock });
    const before = test.lastChild.textContent;
    const samples = [];
    for (let day = 1; day < 100; day++) {
      const start = performance.now();
      a.setDay(day);
      test.firstChild.getBoundingClientRect();
      samples.push(performance.now() - start);
    }
    const isolated = test.lastChild.textContent === before && test.firstChild.textContent !== before;
    a.destroy(); a.destroy(); b.destroy();
    const clean = !test.childNodes.length;
    test.remove();
    return { isolated, clean, p95: samples.sort((x, y) => x - y)[94] };
  });
  assert.ok(timing.isolated && timing.clean);
  console.log('✓ independent 36-city maps, p95 update including layout', timing.p95.toFixed(1), 'ms');
  assert.deepEqual(errors, []);
  console.log('✓ direct city, planned, failed, cache, Escape, made-up trial, no errors or external requests');
} finally {
  await browser.close();
  server.close();
}
