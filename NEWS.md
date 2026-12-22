# sim.study v0.10.3

**See it:** [Sim Study's portfolio map](https://jwildfire.github.io/sim.study/#portfolio-view): turn on a layer and use a screen reader on a town.

A screen reader now names each town on the portfolio map by its study first, at every map size and with any layer on.

## What was wrong

- GitHub Copilot's review of 0.10.0 pointed out that a town button was not read by its study's name. 0.10.2 explained it and waited for the fix in study.machine, which has now been released as 0.3.2.
- **Names on the map.** A town button was read to a screen reader as its count (for example "♟ 12") or its plan line on the smallest map, and as the rate badge with a layer on. The study's name came late or not at all.

## What's new

- **Names first.** study.machine 0.3.2 gives each town button a name that starts with its study's name, then its phase, country, status, any flag, and its counts. Sim Study's `vendor/` now holds 0.3.2's copy.
- Only one copied file changed in code: `portfolio/portfolio.js`. study.machine's `PROVENANCE.md` changed too, with a note about its own demo page. The 0.3.1 demo page and home card are not copied here.
- Every script's version moved to 0.10.3, and the portfolio stylesheet's to 0.3.2, so a browser fetches the new files.

## Network and storage

- Nothing new: the same hosts as 0.10.2, and no new request, font, tracker or storage.

## Checked

- The new browser check in `test/portfolio-browser.mjs`: with the portfolio map open, every town button's name starts with the study's name, at 1280 and 390 pixels wide, with no layer, with the monitoring layer and with the enrollment layer. It also checks the three towns of the made-up list (a missing file, a planned study and a copy). It failed on the 0.3.0 copy, where the button had no name of its own, and passes on 0.3.2.
- `node test/vendor.mjs` now also checks that every study.machine entry is pinned to v0.3.2 (its commit and tree) and that each file's git blob id matches. Every file under `vendor/study.machine/` equals the same path at study.machine's tag v0.3.2.
- `node test/browser.mjs --offline`: 484 checks pass, none fail, the portfolio checks included. `node test/browser.mjs`: 477 pass, none fail. The new name assertions sit inside the existing portfolio checks, so the counts did not change.
- `node test/vendor.mjs`: 71 checks pass (two new). `node test/viz-skill.mjs`: 37 pass. `node test/portfolio.mjs`: 8 tests pass, none fail.

## Not checked

- A screen reader in use. The check reads each button's accessible name in Chromium only.
- The smallest of study.machine's four map sizes, apart from the 390 pixel page. The test does not set the map's size directly.
- Real phones and tablets, Safari, Firefox, and the copy on GitHub Pages.

