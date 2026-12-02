# sim.study v0.7.2 (Upcoming)

**See it move:** the [preview](https://jwildfire.github.io/sim.study/dev/) is this release as it stands, live.

Nothing changes on the page yet. The browser test that guards it no longer depends on another site being up.

## What's new

- **A first monitoring case, "How to read a risk chart".** Six questions on one chart: what a point, the two axes, the curves and a flag each mean, on a site at almost twice the study's screen failure rate that is still not flagged.
- **"A low flag on a rare event".** A site flagged low on serious adverse events where the study's rate gives about half an event; a month later it has five and no flag. The habit it teaches: work out the expected count first.
- **"A big site drifts over the line".** The largest site turns amber on important protocol deviations at 2.1, against a limit of 2, after climbing for six reviews. What a big site's size does to its flag, and what to check next.
- **"Too few to score".** On grade 3+ lab abnormalities most sites have a point and no score. One site goes from no score to amber in a month, on counts of samples, not of people.
- **"Fewer people in every box", on Results Over Time.** Lab medians that seem to climb visit by visit stand on boxes of 20, 9 and 1 results; two months later, with more people in them, the climb is gone.
- **The required check runs with no request to study.builder's site.** "Browser checks" now depends on this repository alone and also runs on every push to dev and main. A second check, not required, still opens every built study on study.builder's live list.

## Also in this release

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
