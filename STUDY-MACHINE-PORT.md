# Portfolio integration for v0.10

The graphics and calendar now live in [study.machine PR #16](https://github.com/jwildfire/study.machine/pull/16).
The draft uses the [portfolio entry point at 68b70dc](https://github.com/jwildfire/study.machine/tree/68b70dc3887e65b8392c86b0856a4a2cf8e02355/portfolio)
with the core and Classic already pinned here at 0.2.1. Both projects are Apache-2.0.

## During review

The six top-level drawing and calendar files are a temporary copy. The import paths for core
and Classic point to the pinned files. The provenance comments point here. The upstream modules
are the source of changes. No network or build step is involved at runtime.

With both branches checked out side by side, run `node test/portfolio-sync.mjs ../study.machine`.
To refresh the six files after editing the upstream source, append `--write`. Check the diff.
Run the study.machine tests and Sim Study's vendor, portfolio and browser checks.

- study.machine owns the atlas, map camera, study locator, heat layers, calendar offsets,
  Walled city drawing, milestone display and CSS. Its single-study town accepts a v0 study.
  Collections have a separate host API so that planned and unreachable studies can be listed.
- Sim Study owns the feed, conversion cache, local-day summaries, tape deck, Study menu, panel,
  history and transition between the two mounts. The code is in `portfolio-feed.js`,
  `portfolio-host.js`, `ui.js`, `views.js` and `views-stage.js`.

## Before the v0.10 release

Once the framework change has shipped, update the pinned dependency through the usual
checksummed process. Include the portfolio subdirectory. Point the host and tests at its
entry point and stylesheet. Remove the six temporary copies and sync helper. Verify visual
parity, the selected study, return navigation, keyboard seeking, unknown data and the offline pilot.
