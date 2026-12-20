---
name: sim.study.viz
description: Make a new Study Machine view of Sim Study's simulated trial from a plain-language prompt, and run it on this computer. Use when someone in a sim.study clone asks to visualize, chart, plot or animate the simulated study (participants, sites, adverse events, visits, labs, queries) as a view that replays day by day, or asks how sim.data, Study Machine and Sim Study fit together. It sets up ./study-machine-playground/ in the clone, writes the view there, checks its source, serves it at 127.0.0.1, and on request prepares the files to propose the view to Study Machine.
argument-hint: <what you want to see, e.g. "a swimmer plot of participants colored by arm">
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash(node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" *)
---

# Make a view of the simulated study

The reader asked for: $ARGUMENTS

You turn that prompt into a new Study Machine view: an ES module that draws the simulated study as
of any day the host page's clock picks. You write it in a playground folder inside the reader's
sim.study clone, check it with the helper, serve it on this computer, look at it, and tell the
reader what you made. Only if the reader asks, you then prepare the files to propose it to Study
Machine; the reader opens that pull request, not you.

## How the packages fit together

- sim.data (an R package) simulates a clinical trial's raw data from YAML workflows of SQL
  steps. Its example study, every row simulated, is pinned in this clone at
  `vendor/sim.data/prebuilt.json`.
- Study Machine turns a simulated study (sites, participants, an event log and the raw tables the
  events wrote) into views that replay it day by day, all behind one small view contract. Its core,
  its sim.data adapter and its views are pinned at `vendor/study.machine/`.
- Sim Study, this repository, is the guided case-study site that shows them. It carries both
  pinned copies in `vendor/` (`vendor/SOURCE.json` gives each file's version and sha256).
- This skill copies those pieces into `./study-machine-playground/`, so a new view can be made and
  seen here without changing Sim Study, and later offered to Study Machine.

If the reader only asked how the packages fit together, answer from this section and stop.

## Guardrails (keep all of them)

- Simulated data only. Never put real patient, site or study data in a view, and never ask the
  reader for any.
- Nothing leaves this computer. The view makes no network calls. The page is served at
  `127.0.0.1` only. Do not send, upload, post, push or publish anything. Never fetch or install
  anything.
- Work only inside the clone. Write only inside `./study-machine-playground/`. Never edit Sim
  Study's own files, `vendor/`, or this skill's folder.
- Run only the helper, exactly as written below: `node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" <command>`,
  from the clone's top folder (no `cd ... &&` in front). Use no other command: no git, no sudo,
  no package manager. Do not change settings, permissions or hooks, and do not read environment
  variables, keys or sign-in files.
- Read the contract, the study helpers and the worked example from the playground's own copies
  (paths below).
- If a browser tool is already available, you may look at the page, on the local address only.
- The helper's `check` only reads the view's source; nothing of the view runs on this computer
  except in the browser page, under its content security policy. The source rules are a lint,
  not a sandbox: they catch honest mistakes. Do not try to get around them.

## Step 1: set up the playground

Run:

```
node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" init
```

It makes (or refreshes) `./study-machine-playground/` with Study Machine's core, adapter and six
views, sim.data's study, the host page, the worked example and `DATA.md`. Git ignores the folder.
Running it again is safe: it never overwrites a view of the reader's.

If it says the clone has no `vendor/study.machine/` yet, the reader's clone is older than the
views work: tell them to update their clone, and stop.

If the reader wants their own sim.data study instead of the bundled one:

1. They put their prebuilt JSON (format `datasim-prebuilt/1`) in `./study-machine-playground/data/`
   (making the folder if needed). Do not move or copy their file yourself.
2. You run `node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" init --data data/<their-file>.json`.
   The file is checked before anything is written. `init --data bundled` goes back.

## Step 2: read before you write

Read these, in the playground (`study-machine-playground/...`):

1. `core/contract.js`: the view contract (`meta`, `mount`, the handle) and `checkView`.
2. `core/study.js`: the study object's shape, and `eventById`, `participantById`, `siteById`,
   `eventsForParticipant`, `rowsForEvent`, `dateOf`.
3. `core/replay.js`: `createReplay(study)`, whose `at(day)` gives the state at the end of a day
   (statuses, row counts per table, open sites, the day's events), and `statusOf(p, day)`.
4. `core/dom.js`: `createDom(doc)` gives `h` (HTML) and `svg` (SVG) element makers; also `clear`
   and `toggleClass`. `core/emitter.js`: `createEmitter()` for the `select` event.
5. `core/stage.js` (top of the file): `createStage(el, { pixel })`, the 960 x 600 box that scales
   to fit. `core/palette.js`: shared colors for statuses and tables.
6. `DATA.md`: the tables, their columns, row counts and a first row, and the event types, of the
   study the host page loads. Use it to find the data the prompt is about.
7. `examples/swimmer/README.md`, `examples/swimmer/index.js`, `examples/swimmer/swimmer.css`:
   the worked example. Follow its pattern.

## Step 3: turn the prompt into a view

Decide, and keep it simple:

- Open choices: if the prompt leaves one open (which of many lab tests, which grade, which
  sites), pick a plain default (the most common, or the first few), write it on the stage, and name
  it in Step 7. The host owns the controls: put no menus or buttons of your own on the stage.
- id: a short lower-case name from the prompt, letters, digits and dashes (`ae-heatmap`). Not one
  of Study Machine's: `classic`, `under-city`, `subway`, `flow`, `factory`, `tree`. If
  `views/<id>/` already exists and is not this request's, pick another.
- name: a few words for the View menu ("AE heat map").
- pixel: `false` (a 960 x 600 vector stage), unless the reader asks for pixel art (then `true`,
  480 x 300 drawn at 2x on the stage's canvas).
- Who is in it: "participants" usually means the enrolled ones (`enrollDay` not `null`); screen
  failures never enrolled and have no treatment, AEs or visits after screening. Include them only
  if the prompt is about screening or everyone, and say which you chose in Step 7. Rows of a table
  belong to whoever's event wrote them, screen failures included (their screening labs, say):
  filter by `enrollDay` when you show only the enrolled.
- Trimmed tables: `DATA.md` marks a table the file keeps only part of ("trimmed", with how many
  rows and participants it had). A view of a trimmed table shows fewer participants than the
  study has: say so on the stage and in Step 7.
- What the day does: `setDay(day)` shows the study as of the end of that day: only what has
  happened by then. Work it out from `day` alone, never from the day shown before.
- Time bins: a study week is `Math.floor(day / 7)`; a 30-day month is `Math.floor(day / 30)`. A
  bin whose first day is after `day` is not reached yet: leave it empty or hidden.
- What `follow(participantId)` highlights: that participant's mark, lane, cell or row. `null`
  clears it. An id the view does not show is fine: show nothing highlighted.
- What a click sends: `select` with `{ kind, id }`. The host page follows a `participant` in its
  Follow picker, follows the first participant screened at a `site`, and shows every select in its
  panel. `setDay` and `follow` never send `select`.
- Where the data comes from (see `DATA.md`):
  - Participants: `study.participants`, each `{ id, site, screenDay, enrollDay, randDay, arm,
    endDay, outcome }`.
  - Events: `study.events`, each `{ id, parent, type, workflow, day, participant, site }`.
  - Tables: `study.tables.<Name>` is `{ columns, rows, eventIdColumn, dayColumn }`. Each row is an
    array in the order of `columns`: find a column with `columns.indexOf('aetoxgr')`, then read
    `row[i]`. The row's event (`eventById(study, row[eventIdCol])`) gives its day and participant.
    A value may be a number or a string: convert with `Number(...)` and skip what is not finite.
  - Days are whole numbers from 0 (`study.meta.startDate`) to `study.meta.endDay`.
- Study Machine's tests also run every view on a made-up fixture with other table and column
  names (listed at the end of `DATA.md`; its lab table is `LB`, with `lbstresn` and no normal
  range). Look tables and columns up by name, try both names, and skip what is missing.

## Step 4: write the view

Write `study-machine-playground/views/<id>/index.js` and, if it needs styles,
`study-machine-playground/views/<id>/<id>.css`. The shape, as in the example:

```js
import { CONTRACT_VERSION } from '../../core/contract.js';
import { createStage } from '../../core/stage.js';
import { createReplay } from '../../core/replay.js';
import { createEmitter } from '../../core/emitter.js';
import { createDom, toggleClass } from '../../core/dom.js';

/** The view's description, as the contract asks. */
export const meta = Object.freeze({ id: 'my-view', name: 'My view', pixel: false, version: CONTRACT_VERSION });

/** Mount the view in `el`. */
export function mount(el, study, options = {}) {
  const replay = createReplay(study);            // throws on an invalid study
  const doc = el.ownerDocument;                  // never the global document
  const { h, svg } = createDom(doc);
  const emitter = createEmitter();
  const stage = options.stage || createStage(el, { pixel: false });
  // build the elements once here, append them to stage.root
  let day = replay.clampDay(options.day ?? 0);
  let followId = null;
  let destroyed = false;
  function render() { /* set attributes from `day` and `followId` only */ }
  // a listener on your own root element: emitter.emit('select', { kind: 'participant', id })
  render();
  return {
    setDay(d) { if (destroyed) return; day = replay.clampDay(d); render(); },
    follow(id) { if (destroyed) return; followId = id ?? null; render(); },
    on(type, fn) { return emitter.on(type, fn); },
    destroy() { if (destroyed) return; destroyed = true; emitter.clear(); /* remove listeners and your layer */ if (!options.stage) stage.destroy(); },
  };
}
```

How the example lays itself out, which works for most views:

- One layer element (`h('div', { class: 'sm-<id>-layer' }, ...)`) appended to `stage.root`, styled
  in your CSS as `position: absolute; left: 0; top: 0; width: 960px; height: 600px`. Inside it, an
  SVG made with `svg('svg', { viewBox: '0 0 960 600', width: '960', height: '600' })`. Draw in
  those units; the stage scales the box to the page. Remove the layer in `destroy`.
- Too many items for one screen (more than about 60 rows, say): use a grid of small panels, or
  show the first ones and say on the stage how many are left out. Never draw rows thinner than
  about 6 units.
- The stage background is dark (`#1c1f25`). Use light text and colors that read on it.
- SVG text does not wrap or shrink. At 13 px a character is about 7 units wide: shorten labels
  to fit their column (end them with an ellipsis) so they do not run into the next one.
- Build every element once in `mount`; in `render()` only set attributes (`width`, `fill`,
  `visibility`, `points`, classes) from `day` and the followed id.
- Small marks are hard to click: put a transparent hit rectangle over each participant's row,
  lane or panel, with `role: 'button'` and `tabindex: '0'` while it is shown, and send `select` for
  a click or Enter on it. One `click` and one `keydown` listener on your own SVG root is enough.
- Hide what is not reached yet with the `visibility` attribute (`'hidden'`/`'visible'`).

The rules `check` holds the source to (Study Machine's own, plus a few). They are a lint, not a
sandbox: keep to them plainly rather than working around them.

- No network or storage: no `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`,
  `sendBeacon`, `localStorage`, `sessionStorage`, `indexedDB` or cookies.
- No code from strings: no `eval`, no `Function` (with or without `new`), no `.constructor`
  chains, no string timers.
- Imports only at the top, each `import { a } from './a.js'`: from a `.js` file in your own
  folder (one subfolder at most), or, from `index.js`'s folder, `../../core/<module>.js` for the
  core modules by exact name (`contract`, `dom`, `emitter`, `follow-panel`, `index`, `palette`,
  `replay`, `stage`, `study`). No `import(...)`, no bare `import '...'`, no `import.meta`, no
  template-literal paths.
- Do not edit or add files in `core/`: `check` fails when `core/` differs from
  `vendor/study.machine/core/`.
- No Node or reflection: no `process`, `require`, `module`, `Buffer`, `getBuiltinModule`,
  `Reflect`.
- No HTML strings: no `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `document.write`.
  Make elements with `h(...)` and `svg(...)`; text from data goes in as text.
- Touch only `el` and what you made: no global `document`, `window`, `globalThis`, `self` or
  `top` (name your own values something else), no document-level queries (`doc.querySelector`,
  `doc.body`). Get the window, if you need it, as `doc.defaultView`, and check it is there.
- No element ids and no `style` attributes: a view may be mounted twice on one page. Use classes,
  and `el.style.setProperty(...)` or the `style: { ... }` object of `h`/`svg`.
- `index.js` exports `meta` with its `id` written literally as the folder's name, and `mount`.
- A `/** ... */` comment right above every `export`.
- File names: scripts `lower-case-and-dashes.js` (no digits); the stylesheet `<id>.css` in the
  view's folder; no hidden files, links or deeper folders.
- CSS: every selector scoped with a `.sm-<id>-` class (a warning); no `@import`; no backslash
  escapes; no `url(...)` or `image-set(...)` except `data:image/...`.
- Colors never carry meaning alone: name them in a legend or a label.

Keep animation optional: if you animate, use `doc.defaultView.requestAnimationFrame` only when it
exists, cancel it in `destroy`, and skip it when `options.reducedMotion` is true.

## Step 5: register and check

```
node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" add <id>
node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" check <id>
```

`add` puts the view in the host page's View menu, with its stylesheet. Run `add <id>` again
whenever you add or rename the stylesheet. `check` reads every file of the view and holds it to
the rules above, checks that the View menu links the stylesheet, and compares `core/` with
`vendor/study.machine/core/` by sha256. It runs nothing. Each problem prints as
`FAIL <file>:<line> [<rule>] <what to do>`. Fix every `FAIL` and run `check` again until it
prints `PASS views/<id>/`. Read the `warn` and `note` lines too.

To see the worked example working first, `node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" example`
copies it in as `views/swimmer/` and registers it.

## Step 6: serve it and look

Start the server as a background task (with your Bash tool's background option; it keeps running
until stopped):

```
node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" serve
```

It prints the addresses, such as `http://127.0.0.1:8765/host/?view=<id>`. If the port is busy, it
names the next one to try (`serve 8766`). It serves only the playground folder, on this computer
only.

This step is required: `check` reads the source only, so the browser is where the view is seen to
work. If a browser tool is available, open that local address (and nothing else), wait for the
study to load, and confirm:

- the view draws, with no red message above the stage (the page runs the contract checks on the
  view and shows what is wrong; a view that does not load or throws says so there);
- moving the Day slider to 0, the middle and the last day changes the picture, and going back
  gives the same picture as before;
- clicking a mark shows the select event in the panel and follows that participant.

Fix what is wrong (also overlapping text and marks off the stage), run `check` again, and reload.
No browser tool: say so plainly, and ask the reader to open the address and check those three
things before you call the view done.

## Step 7: tell the reader

In a few plain sentences:

- What the view shows, how the day changes it, what following and clicking do, and which
  participants you chose to show.
- That the data is simulated (sim.data's example study, or their own sim.data file) and nothing in
  it comes from a real study, site or person.
- The address to open, and that the server runs on this computer only (stop it when done).
- How to change it: another prompt such as "make the lines thicker"; you edit `views/<id>/`, run
  `check`, and they reload the page.
- That, if they like it, they can ask you to prepare it for Study Machine.

## Optional: propose the view to Study Machine

Only when the reader asks for it. First the view must pass `check` and look right in the browser.
Then run:

```
node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" contribute <id>
```

It writes `study-machine-playground/contribute/<id>/` and nothing else: the view folder ready for
Study Machine's `views/`, a test file in Study Machine's per-view style, the lines to add to
`views/index.js`, `index.html`, `README.md` and `PROVENANCE.md`, and `CHECKLIST.md`, which
follows Study Machine's `CONTRIBUTING.md`. Read `CHECKLIST.md`, then tell the reader, plainly:

- You do not run git, push or open pull requests; they do those steps, in their own fork of
  `jwildfire/study.machine`, under their own GitHub account.
- The steps, in short: fork and clone Study Machine and make a branch; copy the view folder and
  the test in; register the view in `views/index.js`; add the front-page card and its two
  previews, `demo/previews/<id>.gif` and `.png` (480 x 300, made with a recorder of their own);
  add the README row and the PROVENANCE section; add the id to the folder list in
  `test/hygiene.test.js` (and the view count in `test/embed.test.js`, if there is one); run
  `node --test test/*.test.js` until it passes; look at the demo; open the pull request.
- Everything in it must be simulated.

## Follow-up prompts

Edit the same `views/<id>/` files. Run `check <id>` after every change. A different idea gets a
new id. The server picks up changes on reload; restart it only if it stopped. After a change to a
view already prepared for Study Machine, run `contribute <id>` again.

## When something goes wrong

- `init` refuses: the folder `study-machine-playground` exists but was not made by the helper, or
  is a link; or the helper was not run from the clone's top folder. Tell the reader; do not delete
  or move anything.
- `check` says `core changed`: a file in `core/` was edited or added. Run `init` to restore it, and
  put your code in the view's folder instead.
- `check` says `stylesheet`: run `add <id>` again.
- The page shows a red message above the stage: it names the problem (a syntax error or bad import
  says the view did not load; the browser console has the line; a throw names the method).
- Going back to an earlier day does not give the earlier picture: something carries over from the
  day before. Compute everything in `render()` from `day` and `followId`.
- The page says it could not load the sim.data study: run `init` again.
