# sim.study v0.8.0

**See it move:** [the Christmas tree view](https://jwildfire.github.io/sim.study/#tree-view), live, or any of the six views below.

study.machine's six views now open inside Sim Study, each at its own address. Sim Study calls study.machine and copies it unchanged; it does not draw the views itself.

## What's new

- **Six views, six links.** [Classic city](https://jwildfire.github.io/sim.study/#classic-view), [Under the city](https://jwildfire.github.io/sim.study/#under-city-view), [Subway map](https://jwildfire.github.io/sim.study/#subway-view), [Flow chart](https://jwildfire.github.io/sim.study/#flow-view), [Factory](https://jwildfire.github.io/sim.study/#factory-view) and [Christmas tree](https://jwildfire.github.io/sim.study/#tree-view). Each opens over the whole page; the Views button in the top bar opens the first. A link survives a reload, Back goes to the view before, and Close, Escape or Back from the first view gives the page back as it was.
- **A link to share.** The panel shows the address of the view it is on, with a Copy link button, and links to the other five.
- **The views' own clock.** Play, a slider for the study day, and the day itself. The views open on the last day of the study. With reduced motion set, Play moves one week a press.
- **Which study they draw.** sim.data's example study (DS-001, seed 1, 0.2.0): 10 sites, 100 participants, one year, all simulated, and labeled so under the panel's title. Not the CDISC pilot study on the main page: a study.machine view needs an event log, where each record says which event wrote it, and the pilot study and the made-up trial carry none. Sim Study writes no events to make one fit.

## Also in this release

- **Copies, checked.** study.machine 0.1.0's `core/`, `views/` and `adapter/` folders, with its LICENSE, NOTICE and PROVENANCE.md, are copied byte for byte into `vendor/study.machine/`; sim.data 0.2.0's built study, LICENSE.md and NOTICE into `vendor/sim.data/`. `vendor/SOURCE.json` lists each file with its size, sha256 and source, and `test/vendor.mjs` fails if one byte differs. study.machine's tag and commit there are filled in once its tag is on GitHub.
- **`vendor/SOURCE.json` spells the key `license`**, and lists the pilot study script beside the file it carries.
- **About stays shut** on a first visit that comes through a view's link.

## Network and storage

- New requests, all to this page's own site: on every page load, `views.js` and the study.machine modules it imports (about 33 files, about 670 KB before compression), whether or not a view opens; the first time a view opens, its stylesheets and sim.data's study file (5.8 MB). No new site, font, tracker or storage. The page still has no content security policy, as before; the views would need nothing beyond `script-src 'self'; style-src 'self'; connect-src 'self'`.
- The views do not open from a folder opened on disk (browsers do not run module scripts from files); the rest of the page does.

## Tests and provenance

- `node test/vendor.mjs`: every copied file against its size and sha256.
- `test/browser.mjs --offline` and with the network: each view in light and dark, at 1280 by 800 and 390 by 844, mounted, drawn, with no console error and no request outside the test server; the views' links, Back, reload, Close, Escape and Space; an unknown view; the made-up trial. The checks from 0.7.2 pass unchanged.
- Not checked: real phones, Safari, Firefox, the `/dev/` copy on GitHub Pages, a light look for the views (they are dark in both schemes), the views' own cards at 390 pixels wide, and what the added modules cost a page load that never opens a view.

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
