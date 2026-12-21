# sim.study v0.9.0

**Portfolio map** puts the studies on one clock. Choose it in View or open `#portfolio-view`.
Press Play to watch the cities grow. A country groups studies in one therapeutic area.
The turn bar counts active studies, people enrolled, sites open and sites flagged.

Choose a country to see its totals. Watch houses, fields and towers fill in. The green
numbers show enrollment over the last week. Zoom into a town for a new city drawing built
on Classic’s layout. Pick a site for Monitoring or a department for its tab. Zoom out or
press Back to return to the same place and turn. A link can go straight to one city.

The copied pilot works offline. Plans have no rows to play. A file that cannot open gets
a message in its own city. All the data are synthetic.

# sim.study v0.8.1

**See it move:** [the pilot study's flow chart](https://jwildfire.github.io/sim.study/#flow-view), live: press Play and watch every table's bar fill.

The flow chart's table bars now fill against each table's own total, so you can see how far along each table is.

## What's new

- **Flow chart: every table bar fills against its own total.** In the views' flow chart, each raw table's bar now fills against that table's own total at the close of the study, so every bar ends full and you can see how far along each table is. The counts under the bars still give the real sizes.
- This comes with study.machine 0.2.1, copied unchanged into `vendor/study.machine/` (four files differ from 0.2.0: `views/flow/index.js`, `views/flow/world.js`, NOTICE and PROVENANCE.md). The other views are unchanged.

## Network and storage

- Nothing new.

## Tests

- `node test/vendor.mjs`: passes, all 61 checks, with the copy at study.machine 0.2.1, tree d06e319.
- `node test/browser.mjs --offline`: passes, 365 checks, none failed.
- `node test/viz-skill.mjs`: passes, 37 checks.
- By hand, in a browser at 1280 by 800: the flow chart for the pilot study at day 89 (bars part-filled) and on the data's last day, day 182 (31 Jul 2012), where all 13 bars are full; no console error and no request off the test server.

## Not checked

- Real phones, Safari, Firefox, and the copy on GitHub Pages.
- A cached copy of the old flow chart files in a browser that has visited before: the page's script version strings were not changed.

# sim.study v0.8.0

**See it move:** [the pilot study as a Christmas tree](https://jwildfire.github.io/sim.study/#tree-view), live: press Play and watch it fill.

study.machine's six views now draw the study you are playing, in the city's place, on the page's own clock. Sim Study calls study.machine and copies it unchanged; it does not draw the views itself.

## What's new

- **A new top bar.** The title with a small ⓘ for About, the study's name in the Study button, and at the right a tape deck: Restart, back one day, Play/Pause, forward one day, one green readout (day, date and phase) and a speed key with a menu. The keys are icons, each with a tooltip. The weekday, the week and the enrolled count (or the money spent, in the made-up trial) moved to the top of the HQ tab.
- **Back one day and Restart.** Back steps to the day before, paused; Restart goes to day 0 of the same study, or the same made-up trial. Both replay the study from its start out of sight, so what you see is exactly what playing forward to that day gives, monitors you sent included.
- **New trial and Autopilot** are in the Study menu, under the list, while the made-up trial is on.
- **A View menu on the line over the stage.** Six views: Classic city, Under the city, Subway map, Flow chart, Factory and Christmas tree. Classic city is the default for every study the views can draw; Sim Study's own city drawing stays for the made-up trial and for a study the views cannot read. The departments, the news and the clock stay where they were.
- **The study on the page.** The CDISC pilot study and every study on study.builder's list draw in the views, turned into study.machine's shape by its own study.builder adapter. Nothing is made up to fit.
- **One clock.** Play, the speed, single days, a new study and the guided cases move the view with the page. The line over the view names the view in its menu button, then the study, the phase, the day and the enrollment. After the last day of the data the page goes on to the lock and the analysis, and the view holds on that day and says so.
- **Picking goes both ways.** Pick a site in a view and the page picks it, as a click in the city does, with Monitoring open on it; a department building in a view opens its tab. A site picked on the page is marked in the views that draw sites.
- **A link for every view.** [Classic city](https://jwildfire.github.io/sim.study/#classic-view), [Under the city](https://jwildfire.github.io/sim.study/#under-city-view), [Subway map](https://jwildfire.github.io/sim.study/#subway-view), [Flow chart](https://jwildfire.github.io/sim.study/#flow-view), [Factory](https://jwildfire.github.io/sim.study/#factory-view), [Christmas tree](https://jwildfire.github.io/sim.study/#tree-view). Choosing a view puts it in the address, and an address with no view shows Classic city, so the address is always a link to what you see. A reload keeps the view, Back goes to the one before, and the view stays chosen when you open another study.
- **The made-up trial.** It has no dated tables for the views to read yet. With it on the page, a view opens in a panel over the whole page on sim.data's example study (DS-001, seed 1, all simulated), and the panel says so at the top. The panel has its own clock, links to the other views and a Copy link button; Close, Escape or Back gives the page back.
- **Full screen.** The Full screen button, at the right end of the line over the stage, hides the sidebar and the footer so the stage fills the page; the top bar stays, so you can still press Play. Press it again (now an exit icon), or Escape, to bring them back. On a narrow screen it is an icon alone and the stage takes the whole height.

## Also in this release

- **Copies, checked.** study.machine 0.2.0's `core/`, `views/` and `adapter/` folders (now with its study.builder adapter), with its LICENSE, NOTICE and PROVENANCE.md, are copied byte for byte into `vendor/study.machine/`; sim.data 0.2.0's built study, LICENSE.md and NOTICE into `vendor/sim.data/`. `vendor/SOURCE.json` lists each file with its size, sha256 and source; its tag and commit fields name where it came from on GitHub once that tag exists, and `test/vendor.mjs` fails if one byte differs.
- **`vendor/SOURCE.json` spells the key `license`**, and lists the pilot study script beside the file it carries.
- **About stays shut** on a first visit that comes through a view's link.
- A study the views cannot read says so in the stage, with a button back to the city.

## Make your own view: `/sim.study.viz` (experimental)

**Try it:** clone the repository, open Claude Code in it, and type `/sim.study.viz` with what you want to see. The skill is experimental: it is new, and how it works may change between releases.

- **A Claude Code skill, `/sim.study.viz` (experimental).** It explains how sim.data, study.machine, study.builder and Sim Study fit together, then turns a plain-language prompt into a study.machine view, in a playground folder in your clone that git ignores. It checks the view's source and serves it at 127.0.0.1, on your computer only, on a small host page with a day slider, play and pause, a follow picker, a site picker that calls the view's `select`, and the last click.
- **Both studies.** The host page's Study menu switches between sim.data's example study (through study.machine's datasim adapter) and the CDISC pilot study from `data/`, opened as the page opens it: study.builder's `openStudy`, then study.machine 0.2.0's study.builder adapter, as `views-stage.js` does. Nothing is fetched for the pilot. The skill tells the agent to try the view on both, and its `DATA.md` lists both studies' tables and how they differ (the pilot carries no event log of its own; the adapter makes one from the dated rows).
- **Propose it to study.machine, if you like.** On request it writes the files a study.machine pull request needs (the view, a test that runs it on study.machine's two made-up fixtures and its datasim study, the lines for the registry, front page, README and provenance) and a checklist that lists every file. You open the pull request; the skill runs no git and sends nothing.
- **What it does not promise.** Its source check is a lint, not a sandbox, and the page's content security policy does not stop a page from navigating away or opening a WebRTC connection. Read a view's code before you serve it or run study.machine's tests on it: they run it in Node with your rights.

## Network and storage

- New requests, all to this page's own site: on every page load, `views.js`, `views-stage.js` and the study.machine modules they import (37 files, about 750 KB before compression), whether or not a view is chosen; a view's stylesheets the first time it is shown; sim.data's study file (5.8 MB) only the first time the made-up trial's panel opens. No new site, font, tracker or storage. The page still has no content security policy, as before; the views would need nothing beyond `script-src 'self'; style-src 'self'; connect-src 'self'`.
- The views do not open from a folder opened on disk (browsers do not run module scripts from files); the rest of the page does.

## Tests and provenance

- `node test/vendor.mjs`: every copied file against its size and sha256, and the views and both adapters the page imports among them.
- `test/browser.mjs --offline`: each view for the pilot study from its address, at 1280 by 800 in light and dark and at 390 by 844, drawn in the city's place on the page's day, with no console error and no request outside the test server; the View menu by mouse and keyboard, Play, the data's last day, a study switch, picking both ways, a chart over a view, Back and Classic city as the default, a reload, a sharp canvas when the stage grows, a study the views cannot read; the made-up trial's city and panel, its notice, links, Back, Close, Escape, Space, Tab and clock. The top bar: the deck's order and names, the speed menu, one line at 1280 with the pilot study and with a long name, the finished state, Restart, and Back one day against stepping forward, for the pilot study and for the made-up trial. The checks from 0.7.2 pass, with their selectors moved to the new controls. With `--all`, also one built study from study.builder's list in the stage.
- `node test/viz-skill.mjs` checks the `/sim.study.viz` skill (experimental) with no network: its instructions and allowed tools, what its helper may read, write and run, every way around the source rules a review found, its local server, the pilot study in its host page, and the files it prepares. It is not yet a step in GitHub's checks. The skill's source rules follow study.machine's `test/hygiene.test.js` and go further; its scanner, `scripts/source.js`, is study.machine's `test/helpers/source.js`, unchanged but for a note, under the same license.
- Not checked: real phones, Safari, Firefox, the `/dev/` copy on GitHub Pages, a light look for the views (they are dark in both schemes), and what the added modules cost a page load that never shows a view. In a narrow window the stage is small and a view's labels are hard to read.

# sim.study v0.7.2

**See it move:** [Sim Study with the Training tab open](https://jwildfire.github.io/sim.study/#training), live: eleven cases to start.

Seven more guided cases on the pilot study make eleven in all. Each stops the study on a review, opens a chart and asks six or seven questions; some move the clock on to a later review. The numbers a case states are checked against the study before it runs, or worked from ones that are.

## What's new

- **A first monitoring case, "How to read a risk chart".** Six questions on one chart: what a point, the two axes, the curves and a flag each mean, on a site at almost twice the study's screen failure rate that is still not flagged.
- **Four cases, each on one site metric.** "A low flag on a rare event" (serious adverse events): work out the expected count first. "An early excess crosses the line" (important deviations): a cumulative score can cross a line after the excess has stopped. "Too few to score" (grade 3+ lab abnormalities): what "not scored" means, and samples against people. "Three who left" (study discontinuation): a flag on three participants.
- **"Fewer people in every box", on Results Over Time.** Lab medians that seem to climb visit by visit stand on boxes of 20, 9 and 1 results; two months later, with more people in them, the jump and the swing are gone and a small rise remains.
- **"Before day 1", on the Adverse Event Timelines.** A third of the events on the chart began before day 1, before any study treatment. Find day 1 before weighing an event, and do not read "after day 1" as "caused by treatment".

## Also in this release

- **The required check runs with no request to study.builder's site.** "Browser checks" now depends on this repository alone and also runs on every push to dev and main. A second check, not required, still opens every built study on study.builder's live list.
- **The three-review case comes last in the course.** "Three reviews at one site" now follows the cases that stop on one review.

## Tests and provenance

`test/browser.mjs --offline` and `--all` both run on GitHub on every pull request and on pushes to dev and main.

# sim.study v0.7.1

**See it move:** [Sim Study with the Training tab open](https://jwildfire.github.io/sim.study/#training), live.

Training is a tab in the side panel, beside the departments, and no longer a button in the top bar. It opens on the cases alone, and the address `#training` still opens it. In the Study menu, a study's cases now show beside it.

## What's new

- **Training opens as a tab in the side panel.** It sits after Regulatory and lists the cases, numbered in the order they are taught, each with a Start button; the next one to do is marked. The top bar no longer has a Training button.
- **The tab shows the cases and little else.** Topics with no case yet, and the notes on how a case works, are each behind a button. The progress kept in the browser and the links to the guide are as before.
- **The Training tab shows only on a study that has cases.** Every case is written for one study, today the CDISC pilot protocol study. On any other study there is no Training tab.
- **The Study menu shows a study's cases beside it.** A study with cases says how many. Point at its row, press the right arrow key on it, or press its "cases" mark, and the cases open to the side; the list of scenarios at the bottom of the menu is gone.

## Also in this release

- **"Leave the scenario" comes back to the Training tab.** While a case holds the side panel the tabs are away, Training with them, so a case can no longer be left by accident from the bar.
- **Release notes are kept in this file from now on.** A release goes out only after its release candidate is approved; the notes for v0.7.0 and earlier are on the [releases page](https://github.com/jwildfire/sim.study/releases).

## Tests and provenance

The browser test (`test/browser.mjs --all`) now runs on GitHub on every pull request, as the check "Browser checks"; no branch rule requires it yet. The wording of every case and of the Training tab is still an agent's draft and has not been reviewed.
