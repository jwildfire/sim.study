# Sim Study

**A clinical trial you can play, pause and speed up.**

Sim Study puts a clock on a simulated trial. Press Play and the study runs a day at a time:
sites open, participants enroll, data arrives, risk reviews flag sites, the database locks and
the analysis comes out. It is drawn as a small city, with the sites around a sponsor campus.

**▶ Try it: <https://jwildfire.github.io/sim.study/>**

![Sim Study playing the CDISC pilot study from first site to analysis, with Orange the cat captioning each department: Data hub, HQ, Monitoring, Safety, Regulatory and Statistics](docs/sim-study-demo.gif)

*Orange shows you round: 44 seconds from the first site opening to the results by arm. The stickers of Orange the cat are from Jeremy Wildfire's [R/Pharma 2026 keynote](https://jwildfire.github.io/keynote/). The clip is recorded from the page itself by [`docs/demo/record.mjs`](docs/demo/record.mjs); only the cursor, the orange rings and the captions are drawn over it.*

Status: v0.11.0, a prototype. Every row is synthetic. Nothing here is qualified, and nothing here is a
submission.

## What it does

- **A clock.** A tape deck at the right of the top bar: Restart (day 0 of the same study), back one day, Play and
  pause, forward one day, a green readout, and a speed key whose menu offers a day, a week or a month per second.
- **The day bar.** The readout says "Day X of N" and the phase. N is the last day the clock reaches: for the pilot
  study day 219, when the analysis is out; for the made-up trial the day it finishes, worked out again when you send a
  monitor or switch Autopilot. Behind the words a bar fills with the share of the run gone by. Drag its right edge, or
  press anywhere on it, to go to that day; with the bar focused, the arrow keys move a day, Page Up and Page Down a
  week, Home and End to the start and the end. The clock pauses, and what you see is what playing to that day shows.
  The bar is held, like Back, while a guided case runs. Its tooltip has the date, the week and the phase. The weekday, the week and the enrolled count (or, in the made-up trial, the money
  spent) are at the top of the HQ tab.
- **A "What is Sim Study?" panel.** The ⓘ button says what the project is, which package does each of its four steps (simulate,
  build, draw, play), and what works now and not yet. It opens by itself on a first visit; the
  browser remembers that it has been seen, and nothing else is stored.
- **A list of studies to pick from.** The Study button lists every study in study.builder's feed, a line
  each, and the made-up trial. The list drops down from the bar. Pick one marked Data ready and it plays from day one; the others are
  listed with their plan and play once study.builder has built them. The list is study.builder's studies
  feed, drawn here in this page's own style; a study file is checked against the feed's checksum before it opens.
- **Departments.** The sections on the right are the buildings in the city: HQ, Data hub, Data cleaning,
  Monitoring, Safety, Statistics and Regulatory. Click a building or its tab; a tab's square lights when that
  department has work.
- **HQ: a study overview.** A table of counts that moves with the clock (screened, enrolled, sites open, visits,
  adverse events, deviations, who left), each with a bar for what it gained in every week; then
  study.builder's facts for the study, and its full study view (every layer, table and participant) one press away.
  A study built from a protocol also shows the protocol's title, visit schedule, objectives and endpoints.
- **Data hub: daily raw data cuts.** The rows of each raw table that are dated today, and to date.
- **Data cleaning: queries.** On a study with query, data-entry and data-change tables: queries raised, closed and open,
  with each row counted on the day it could first exist. A study without them says so.
- **Monitoring: weekly operational snapshots.** Enrollment against plan, screening and discontinuations.
- **Monitoring: risk-based quality monitoring.** Each month's review of every site on eight metrics, with
  amber and red flags. A site's roof in the city is its risk color.
- **Monitoring: country risk, the site risk score and study limits.** For a study file built with gsm's country, study and
  risk score metrics: a table by country, the risk score as the site table's last column, and each study limit beside the
  study's own rate. The copied pilot and the ready-made studies on study.builder's list were built before these, so none
  of them shows these parts yet.
- **Safety: the review.** Adverse events as they arrive, pooled and blinded until the database locks.
- **Statistics: lock and analysis.** Treatment codes are released, and adverse events and efficacy come out
  by arm.
- **Regulatory: a road to submission.** A checklist of what a submission needs, showing what is built and
  what is not.

## Scenarios

A scenario is a short guided case. It loads one study, runs the clock to one day and stops, opens one chart, and
asks a few questions about what the chart shows, with feedback on each answer. Pick one from the Study menu, where a study's cases show beside it, or
open the page at `#scenario=<id>`.

- **First look at a liver signal** (`#scenario=hys-law-first-look`): you are the safety reviewer on the pilot
  study after its fourth monthly review. Six questions on the Hepatic Safety Explorer, about five minutes.
  Its wording is a draft: it has not had a clinical review yet, and the page says so.
- **First read of the adverse event table** (`#scenario=ae-explorer-first-read`): the same study a month later,
  blinded. Six questions on the Adverse Event Explorer: what a number counts, participants or events, serious
  events, and what a blinded table cannot say. Draft wording, not yet reviewed.
- **A quiet site** (`#scenario=quiet-site`): you are the central monitor after the fifth monthly risk review.
  Six questions on gsm.viz's charts of two site metrics: what a low flag on the adverse event rate means, how big
  the gap is, what a second quiet metric adds, and what to do. Draft wording, not yet reviewed.
- **Three reviews at one site** (`#scenario=review-cycle`): the same site, followed from the fifth monthly review to
  the seventh. The case moves the clock on a month twice and shows the site's score at every review so far, on
  gsm.viz's time series chart. The simulator does not act on what the player decides, and the case says so.
- **How to read a risk chart** (`#scenario=read-the-chart`): the first monitoring case. One chart, the screen
  failure rate by site: what a point, the two axes, the curves and a flag each mean.
- **A low flag on a rare event** (`#scenario=rare-event-low-flag`): a site flagged low on serious adverse events
  where about half an event was expected. Work out the expected count before reading a low flag.
- **An early excess crosses the line** (`#scenario=big-site-deviations`): the largest site turns amber on important
  protocol deviations. A cumulative score can cross a line after the excess behind it has stopped.
- **Too few to score** (`#scenario=lab-abnormalities-accrue`): on grade 3+ lab abnormalities most sites have a point
  and no score. What "not scored" means, and samples against people.
- **Three who left** (`#scenario=three-who-left`): the only site flagged on study discontinuation, on three
  participants out of ten. What the chart cannot tell, and where the reasons are.
- **Fewer people in every box** (`#scenario=lab-boxes-over-time`): lab results by visit on Results Over Time. Read
  the count in each box before its median.
- **Before day 1** (`#scenario=events-before-day-one`): the Adverse Event Timelines. Find day 1 before weighing an
  event; an event on or after day 1 is not thereby an effect of the treatment.

**Training.** The Training tab in the side panel (or the address `#training`) lists the cases in the order they are
taught, marks the ones finished in this browser, and links each monitoring topic to its page of the
[{gsm} Guide](https://gilead-public.github.io/gsm.guide/), Gilead's job aid for central monitors. The topics
with no case yet are behind a button, each with its link alone. Steps of "A quiet site" carry the same links. Sim Study links to the guide
and copies none of its text or pictures; it is not part of the guide and is not endorsed by its authors.

Everything in a scenario is synthetic. It is teaching material about how a chart is read, not medical or
regulatory advice.

A scenario is one file in `scenarios/`, which hands one object to `SimStudy.scenario()`. Every word the player
reads about the case is in that file. It names the exact study file it was written for (by its key) and lists
the facts its text leans on; the page tests those against the chart and does not start the scenario if one fails.
`scenario.js` runs any such file and knows a short list of actions: select a participant, clear the selection,
change the chart's settings, call one of its methods, put another chart in its place, ring part of a plot or a row of a table, and wait for the
player to do something on the chart. [docs/writing-a-scenario.md](docs/writing-a-scenario.md) says how to write one.

The Adverse Event Explorer counts its participants from the rows it is given. The ADaM adverse event table has
only events, so the page hands the chart one empty row for each enrolled participant with no event, which is the
chart's own way of being told. Its percentages are then of everyone enrolled, on the Safety tab too.

## Portfolio map

Choose **Portfolio map** in View, or open [the map](https://jwildfire.github.io/sim.study/#portfolio-view). Press Play. Each turn is one
calendar day. Turn zero is the first site opening in the earliest loaded study. Each study starts on
its own date. Drag the day bar to move all studies at once, including in a city. The calendar and totals settle as the files arrive.

- Each country is a therapeutic area from the list. The copied Alzheimer's pilot goes in Neurology/CNS.
  A missing area goes in Unassigned. The map is drawn from the list and has no geographic meaning.
- Each city is a study. Its population counts everyone enrolled so far, including people who left.
  Cottages fill in as enrollment grows. At 25%, 50% and 90% of plan the town gains landmarks.
  The first twelve sites add fields. Green numbers show new enrollments over the last seven days.
- Pick a country banner or choose an area to see its studies and totals. The bar shows progress
  against plan when all the targets are known. **World** fits the whole map again.
- Use **Find study** in the top bar to highlight a city without changing the turn. A playable
  study also takes over the side panel. The panel names the study and its local day. Inside a
  city the menu switches cities. Back returns to the map. Choose another View for the regular Study menu.
- The menu beside the area starts on **Terrain**. Choose **Enrollment** for the percent of plan,
  or **Monitoring** for the percent of reviewed sites flagged amber or red at the latest review.
  **Safety** counts adverse events and **Deviations** counts protocol deviations, each per 100
  enrolled so far. Events can repeat, so these counts can exceed 100. Each legend shows the lower
  end of each color band. The scales stay fixed as you play. Gray and a dash mean unknown.
  These summaries do not adjust for follow-up or indicate clinical thresholds.
- Drag to pan. Use the wheel, pinch or the zoom buttons for a closer look. Keep zooming in over a
  playable town to enter it. Zoom out over the city to return. Motion follows the device preference.
- Active studies have started and have yet to finish analysis. The other totals include finished studies.
  Flags count sites once each, at their worst color in the latest available review. A dash means no review
  data yet. Totals leave out plans and unreachable studies.
- Enrollment closes after the last enrollment in the file. Lock and analysis use the page's simulation
  schedule. Lock is at least seven days after the last snapshot. Results follow nine days later.
- Pick a city to see its sites around a walled campus, built on Classic’s layout. The queue shows the next site, review, lock and
  results. Pick a site for Monitoring or a department for its tab. The Sites menu includes sites
  beyond the 46 places in the drawing. Back, Escape or **Back to the map** keeps the turn and map position.
  A city has its own link, for example `#portfolio-view/preset%3Acdisc-pilot-protocol`.
- On a phone, use **Stats & queue** for the city ledger. Full screen gives the map more room. The first visit loads the built studies two at a time.
  Large files take time and memory. They stay in memory until the page closes or reloads.
  Offline, the copied pilot plays alone. The made-up trial stays out of the portfolio.

There is no program hierarchy, shared budget or competition for sites. A decision in one study
doesn't change another.

## Views from study.machine

[study.machine](https://github.com/jwildfire/study.machine) draws one study six ways. The View menu, at the left of the line over the stage,
switches the left stage between its views, Classic city first and the default, and each view has its own address:

- Classic city: <https://jwildfire.github.io/sim.study/#classic-view>
- Under the city: <https://jwildfire.github.io/sim.study/#under-city-view>
- Subway map: <https://jwildfire.github.io/sim.study/#subway-view>
- Flow chart: <https://jwildfire.github.io/sim.study/#flow-view>
- Factory: <https://jwildfire.github.io/sim.study/#factory-view>
- Christmas tree: <https://jwildfire.github.io/sim.study/#tree-view>

- **The study on the page, in the city's place.** For the CDISC pilot study and every study on study.builder's list,
  the chosen view draws that study in the left stage. study.machine's own adapter for study.builder turns the study
  into the views' shape once per study; Sim Study writes no data to make it fit.
- **On the page's clock.** Play, the speed, single days (back or forward), Restart, the day bar, a new study, a guided case: whatever
  moves the page's day moves the view's. The line above the view names the view in its menu button, then the study, the
  phase, the day and the enrollment. After the last day of the
  data the page goes on to the lock and the analysis, and the view holds on that last day and says so.
- **Picking goes both ways.** A site picked in a view (a building, a lamp, a gate, or its key) is picked on the page,
  as a click on it in the city does, and Monitoring opens on it. A department building in a view opens its tab. A site
  picked on the page is marked in the views that draw sites (Flow chart and Christmas tree draw none).
- **The address is a link to what you see.** Choosing a view puts `#<id>-view` in the address; an address with no
  view shows Classic city. A link opens the view in the stage, a reload keeps it, Back goes to the one before, and the choice stays when
  you open another study.
- **Charts still open over the stage.** A chart, About or the full study view opens over the view as it does over the
  city; closing it shows the view again.
- **The made-up trial.** It has no dated tables the views can read, so its stage shows Sim Study's own city, as do a
  study the views cannot read and a page opened from a folder. Choose a view with it on the page and the view opens
  in a panel over the whole page, on sim.data's example study (DS-001, seed 1, 0.2.0: 10 sites, 100 participants, one
  year, all simulated), with the panel's own clock, links to the other views, a Copy link button, and a line at the top
  that says it is an example study because the made-up trial cannot feed the views yet. Close, Escape or Back gives the
  page back.
- **Full screen.** The Full screen button at the right end of the line over the stage hides the sidebar and the footer so the stage (a view or the city) fills the page, with the top bar kept for the clock. It is a page layout, not the browser's Fullscreen API: nothing is stored and the address does not change. Press it again (it shows the exit icon), or Escape when nothing else is open, to leave. On a narrow, one-column screen it is an icon alone, and the stage takes the whole height under the bar.
- **If a study cannot be drawn.** A study the adapter cannot read says so in the stage in a line, with a button back to
  the city.
- **Calling, not copying.** The views are study.machine's own files, copied unchanged into `vendor/study.machine/`;
  sim.data's built study is copied unchanged into `vendor/sim.data/`. `views.js` (the menu, the address and the panel)
  and `views-stage.js` (the stage) link a view's stylesheets, hand it a study and move its clock. They draw nothing of
  a view themselves. `ui.js` stays a classic script and meets them through one small object, `window.__sim.stage`.
- **Requests, all to this page's own site.** Every page load also loads `views.js`, `views-stage.js` and the
  study.machine modules they import, whether or not a view is chosen. A
  view's stylesheets come the first time it is shown; `vendor/sim.data/prebuilt.json` (5.8 MB) only the first time the
  made-up trial's panel opens. Nothing goes to any other site, nothing is stored.
- **Sizes.** The views are laid out for a 960 by 600 stage and drawn dark, whatever the page's color scheme. The
  stage scales them to fit, with dark bands where the shapes differ; the views drawn as vectors (Classic city, Flow
  chart) are drawn again, sharper, when the stage grows past their size. In a narrow window the stage is small and a
  view's labels are hard to read.
- A view address is bare: `#tree-view`, never with `seed=` or `scenario=`. The page's own addresses (`#study=made-up`,
  `#seed=42`, `#scenario=<id>`, `#training`, `#about=off`) work as before; choosing a view replaces them in the address.
- The views need the page served over http(s): a browser does not run module scripts from a file opened on disk, so
  from a downloaded folder the rest of the page works and the stage shows only the city.

## Which study

| | A study.builder study | Made-up trial |
|---|---|---|
| What it is | Any ready-made study in study.builder's studies feed. The CDISC pilot protocol study opens first: 12 sites, three arms, seven monthly snapshots | A phase 3 trial invented in the page from a seed |
| Where the data comes from | The building blocks below. Sim Study invents nothing | `sim.js` |
| Risk reviews | gsm's own scores and flags, at each snapshot the study kept | A simple weekly check against the study's own rate |
| Charts | safety.viz and gsm.viz, on the study as it stood that month | The page's own small charts |
| Can you change it? | No. It was simulated ahead of time | Yes. Three sites have a hidden problem; send a monitor to find and fix it |

- The pilot study is copied into the page and needs no network. The other ready-made studies are fetched
  from study.builder's site when picked or when the portfolio opens. Nothing is built here: to make a study of your own, use
  study.builder, and see the end of this page.
- A study built with every monthly snapshot gets a risk review a month; one that kept only its last
  snapshot gets one, at the end.
- Add `#study=made-up` to the address for the made-up trial, and `#seed=42` for a particular one.

## Building blocks

Sim Study is a thin layer. The work is done by the projects below.

### Wired in now

| Block | What it does here | Whose |
|---|---|---|
| Programs and portfolios | Several studies on one calendar, grouped by therapeutic area | Sim Study |
| [study.machine](https://github.com/jwildfire/study.machine) 0.3.4 | The portfolio atlas and city, the six views, each mounted by its public entry point (`mountView`); its study.builder adapter, which reads the study on the page; and its adapter for sim.data's file | Jeremy Wildfire |
| [sim.data](https://github.com/jwildfire/sim.data) 0.2.0 | The example study the views draw for the made-up trial: its built file, copied unchanged | Jeremy Wildfire |
| [study.builder](https://github.com/jwildfire/study.builder) 0.9.0 | Builds the study in layers (raw, mapped, ADaM, analysis, reporting) with a snapshot for every month. Sim Study reads its studies feed, mounts its study view, reads its overview, and asks a study for itself as it stood on any date | Jeremy Wildfire |
| [safety.viz](https://github.com/jwildfire/safety.viz) 1.14.0 | The safety charts: Adverse Event Explorer, Adverse Event Timelines, Hepatic Safety Explorer, Results Over Time, Safety Histogram | Jeremy Wildfire; an update of the [safetyGraphics](https://github.com/SafetyGraphics/safetyGraphics) renderers |
| [gsm.datasim](https://github.com/Gilead-Public/gsm.datasim) 2.1.0 | Simulates every raw row, month by month | Gilead Sciences |
| [gsm.mapping](https://github.com/Gilead-Public/gsm.mapping), [gsm.kri](https://github.com/Gilead-Public/gsm.kri), [gsm.reporting](https://github.com/Gilead-Public/gsm.reporting), [gsm.core](https://github.com/Gilead-Public/gsm.core) | Good Statistical Monitoring: map the raw data, score each site on eight metrics, and shape the results for charts | Gilead Sciences |
| [gsm.viz](https://github.com/Gilead-Public/gsm.viz) 2.4.1 | The site risk chart behind each metric | Gilead Sciences |
| [workr](https://github.com/Gilead-Public/workr) 1.1.0 | Runs every step after raw as a workflow file you can read | Gilead Sciences |
| [CDISC USDM](https://www.cdisc.org/usdm) and the [pilot study definition](https://github.com/cdisc-org/DDF-RA) | The protocol's schedule of activities, as data. Visits, vital signs and labs follow it | CDISC |
| CDISC ADaM, light form | The shape of the analysis tables the charts read: ADSL, ADAE, ADLB, ADVS, ADEG, ADQS | CDISC; built by study.builder's workflows |
| R, by [webR](https://docs.r-wasm.org/webr/latest/) | Everything study.builder builds is built by R in the browser. Sim Study opens a file that R already built, so it starts no R itself | The R and webR projects |

### Planned, not wired

| Block | What it would add |
|---|---|
| [study.viz](https://github.com/jwildfire/study.viz) | One host for every chart on one study, in place of the pop-up charts here |
| gsm.datasim's query, data entry and data change tables | Real data cleaning: queries opening and closing each day |
| An SDTM layer and define.xml | The tabulation datasets a submission needs. study.builder can build SDTM's DM, AE and LB (by sdtm.oak) since 0.7.0, when a study asks for them, but the copied pilot study has none, Sim Study reads none, and there is no define.xml |
| [pharmaverse](https://pharmaverse.org) | Submission-grade ADaM, and tables, listings and figures from analysis results data |
| [open.csr](https://github.com/jwildfire/open.csr) | The clinical study report at the end |
| Stepping the simulator | Running gsm.datasim a day or a week at a time, so the study can react to what the player does |

## What is real and what is not

- Every row is synthetic. A flag on a simulated site says nothing about any real one.
- In the pilot study, Sim Study makes no data. It places each raw row on the day its own date
  says, and it reads gsm's monthly results as they are.
- gsm.datasim builds a study a month at a time, so enrollment arrives in monthly steps and the
  risk reviews and charts are monthly. Weekly snapshots count what has arrived; they do not
  re-run gsm.
- A row dated after the study file's last snapshot is counted on the last day, so the last day's cut is
  larger than it should be.
- The study file holds seven months of a longer study. The analysis is of what was there at
  the last snapshot, so late visits have few participants.
- The rows marked ✗ in Regulatory are real gaps. There is no SDTM, no tables package
  and no study report.
- The made-up trial is a game. Its datasets and report are ticked off on a timer.

## Run it yourself

Download the files and open `index.html`. There is no build step and no server: the libraries and
the pilot study file are copied into the repository. The page asks study.builder for the list of studies
and for the files the Study menu or portfolio opens. Without the network the pilot and the made-up
trial still play. The study.machine views need the page served over http(s), from this folder's
own files: `python3 -m http.server` or any static server will do.

| File | What it is |
|---|---|
| `index.html` | The page and its styles |
| `ui.js` | The clock, the city and the five panels |
| `views.js` | study.machine's views: what the View menu chooses, the `#<id>-view` address, and the made-up trial's panel with its clock and its one fetch of sim.data's study |
| `portfolio-host.js`, `portfolio-feed.js` | The roster, daily measures, calendar navigation and study selection |
| `vendor/study.machine/portfolio/` | The shared calendar, atlas, heat layers and illustrated city built on Classic |
| `views-stage.js` | A view in the city's place, for a study.builder study, on the page's clock |
| `built.js` | Plays a study that study.builder built |
| `sim.js` | The made-up trial |
| `scenario.js` | Runs a scenario: the clock to its day, the chart, the step panel |
| `scenarios/` | One file per scenario, with all of its wording |
| `test/` | The browser checks, the check of every copied file, and the checks of the `/sim.study.viz` skill (`viz-skill.mjs`) |
| `tools/vendor-list.mjs` | Writes the study.machine and sim.data entries in `vendor/SOURCE.json` from the copies and their source |
| `data/` | The pilot study file, as a script, so the page opens it with no fetch |
| `vendor/` | Copies of study.builder, safety.viz, gsm.viz, study.machine and sim.data's study, byte for byte. `vendor/SOURCE.json` records where each came from, its size and its checksum |
| `.claude/skills/sim.study.viz/` | The `/sim.study.viz` skill (experimental): make a study.machine view of the simulated study on your own computer |

To play a different study, build one with study.builder (with `snapshots: 'all'`), save it as a
study file, and put it in `data/` in place of the pilot.

## Make your own view: /sim.study.viz (experimental)

Experimental: the skill is new, and how it works may change between releases.

This repository carries a Claude Code skill. Clone it, open Claude Code in the clone, and type
`/sim.study.viz` with what you want to see, for example
`/sim.study.viz a swimmer plot of participants colored by arm, with adverse events as dots`.

- It says how the pieces fit: sim.data simulates a trial's raw tables; study.machine turns a
  simulated study into views that replay it day by day; study.builder builds a study's tables in
  the browser; Sim Study's main page plays study.builder's studies, and its Views menu draws the
  study on the page in one of study.machine's views, in the city's place, with pinned copies of
  each in `vendor/`.
- It makes `study-machine-playground/` in your clone (git ignores it), writes the view there to
  study.machine's view contract, checks its source, and serves it at `127.0.0.1`, on your
  computer only. Nothing is sent anywhere, and the data is simulated.
- Its host page has a Study menu: sim.data's example study, or the CDISC pilot study from `data/`,
  opened as the main page opens it (study.builder, then study.machine's study.builder adapter), so
  a new view is tried on the study the main page plays too. A Site menu calls the view's `select`,
  as the main page does when you pick a site.
- If you ask, it prepares the files to propose your view to study.machine, with a checklist that
  follows study.machine's `CONTRIBUTING.md`. You open that pull request yourself: the skill runs
  no git.
- Its source check is a lint, not a sandbox, and the page's content security policy does not stop
  a page from navigating away or opening a WebRTC connection. Read a view's code before you serve
  it, and before you run study.machine's tests on it: they run it in Node with your rights.

`node test/viz-skill.mjs` checks the skill, with no network: its instructions, what its helper may
read, write and run, its source rules, its local server, and the files it prepares.

## Checks

`node --test test/portfolio.mjs` checks the map layout, feed, offsets, status and growth.
The offline browser run includes `test/portfolio-browser.mjs`. You can also run it alone with the same Playwright and Chromium settings below.
It checks the offline map, day bar, overlays, study finder, country zoom, city links, gestures, site and department picks, reduced motion, plans and missing files with local fixtures.
The [framework guide](vendor/study.machine/portfolio/README.md) describes the records and the host API.

`test/browser.mjs` opens the page in a real browser, plays the pilot study to its fourth monthly review and
checks that the Hepatic Safety Explorer shows every participant. Then it plays each scenario through from its
address, with the right answers and one wrong one, doing on the chart what a step waits for. Then it opens every
study.machine view at its `#<id>-view` address for the pilot study, at 1280 by 800 in light and dark and at 390 by
844, and checks that each drew in the city's place on the page's day, with no console error and no request outside
the test server. It checks the View menu (mouse and keyboard), Play and the data's last day, a study switch, picking
both ways, a chart over a view, Back and the default view, a link and a reload, a sharp canvas when the stage grows, a
study the views cannot read, and the made-up trial's city and panel (its notice, links, Back, Close, Escape, Space, Tab
and clock). It checks the top bar: the deck's keys and their names, the speed menu, one line at 1280, the finished
state, Restart, and that Back one day gives exactly what stepping forward gives, for the pilot study and the made-up trial. It checks the
day bar: N for both studies against a fresh copy stepped to its end, "Day X of N" and the bar's width, dragging, a click and a tap, each key,
a seek back then forward against stepping, nothing moving before day 0, the tab kept through a drag past the end, a drag that
never goes back across a phase change, the bar held in a guided case, and the bar at 1280 in light and dark and at 390 and 360 wide, with
every phase whole. With `--all` it also
draws one built study from study.builder's list in the stage. It needs playwright-core and a Chromium:

```
PLAYWRIGHT_FROM=/path/with/node_modules/ CHROME=/path/to/chromium node test/browser.mjs
```

Add `--all` to make the same check on every built study on study.builder's list (needs the network), or
`--offline` to cut every request to study.builder's site, so the run depends on this folder alone.

GitHub runs it twice on every pull request and on every push to dev and main. "Browser checks" runs it with
`--offline`, and is the check the branch rule requires. "Browser checks with study.builder's list" runs it with
`--all`; an outage there, or a new study on that list, can fail it when nothing here changed, so it is not required. Both
run `node test/vendor.mjs` first.

`test/vendor.mjs` needs nothing but Node. It checks every file listed in `vendor/SOURCE.json` against its size and
sha256, that `vendor/study.machine/` and `vendor/sim.data/` hold exactly the files listed, and that the portfolio, views and both
adapters the page imports are among them:

```
node test/vendor.mjs
```

## Licence

Apache-2.0. See [LICENSE](LICENSE). The copies under `vendor/` keep their own licences,
recorded beside each. The pilot protocol's schedule is from CDISC's DDF reference
architecture, under CC-BY-4.0.

Built by Jeremy Wildfire with Claude Code.
