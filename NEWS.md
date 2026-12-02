# sim.study v0.7.1 (Upcoming)

**See it move:** the [preview](https://jwildfire.github.io/sim.study/dev/#training) is this release as it stands, live, with the Training tab open.

Training is a tab in the side panel, beside the departments, and no longer a button in the top bar. The cases, the progress kept in the browser and the links to the guide are the same, and the address `#training` still opens it. In the Study menu, a study's cases now show beside it.

## What's new

- **Training opens as a tab in the side panel.** It sits after Regulatory and shows what the Training page showed: the cases in the order they are taught, which are finished, and a link to the guide for each topic. The top bar no longer has a Training button.
- **The Training tab shows only on a study that has cases.** Every case is written for one study, today the CDISC pilot protocol study. On any other study there is no Training tab.
- **The Study menu shows a study's cases beside it.** A study with cases says how many. Point at its row, press the right arrow key on it, or press its "cases" mark, and the cases open to the side; the list of scenarios at the bottom of the menu is gone.

## Also in this release

- **"Leave the scenario" comes back to the Training tab.** While a case holds the side panel the tabs are away, Training with them, so a case can no longer be left by accident from the bar.
- **Release notes are kept in this file from now on.** A release goes out only after its release candidate is approved; the notes for v0.7.0 and earlier are on the [releases page](https://github.com/jwildfire/sim.study/releases).

## Tests and provenance

The browser test (`test/browser.mjs --all`, 86 checks) now runs on GitHub on every pull request, as the check "Browser checks"; no branch rule requires it yet. The wording of every case and of the Training tab is still an agent's draft and has not been reviewed.
