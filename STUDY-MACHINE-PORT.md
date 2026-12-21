# Moving the portfolio graphics to study.machine

Review only. The prototype stays in sim.study until approved.

I checked study.machine main at `cca1a6da239812badfbf00810b6082c59d84f335` (0.2.1).
Its core and Classic sources match the pinned copies here. See its
[view contract](https://github.com/jwildfire/study.machine/blob/cca1a6da239812badfbf00810b6082c59d84f335/core/contract.js)
and [contribution guide](https://github.com/jwildfire/study.machine/blob/cca1a6da239812badfbf00810b6082c59d84f335/CONTRIBUTING.md).

## 1. One city

Start with the city as a sibling of Classic. It already uses Classic's site positions, projection,
department list, scene and replay. Its input can be one v0 study.

- Move shared Classic layout and scene helpers to core with a compatibility export from Classic.
  Move the reusable drawing primitives in `portfolio-art.js` there as well. Hygiene checks allow
  a view to import only core and files in its own folder. Keep the seed helper with the primitives.
- Adapt `portfolio-town.js` to `mount(el, study, options)`. Add metadata, use the supplied stage
  when present and fit the projection to the standard 960 by 600 box. Scope CSS to the new view.
  Guard canvas painting when a context lacks drawing methods. The test document supplies only a stub.
- Read the replay and study directly. The current prototype also takes a Sim Study series for flags
  and the enrollment plan. Agree an optional, typed input for review results and plan, or leave those
  displays with the host. Never infer a plan from the final count. Site and department picks already
  fit v0. Keep the clock, queue of host milestones and navigation in the host.
- Register the view, stylesheet, demo card and 480 by 300 GIF and PNG. Add provenance, README,
  hygiene and view-count coverage. Run the framework tests on both fixtures and the sim.data study.
  Verify multiple mounts, day-order independence, silent selection updates and teardown.

## 2. World and country

The v0 interface takes a single study. It has no selection kind for a study, and a country may
include plans with no study object. Keep the atlas separate from the single-study registry until
a collection interface is agreed.

- Propose a collection mount taking records with stable keys, display names, area, plan, load state,
  UTC offsets and daily metrics. Use the host's turn and explicit updates as records arrive.
  Emit a request to enter a study by key. Keep camera state local across drill-downs.
- Move the hex layout, terrain, settlements, camera and country summary together. Exercise long
  names, missing plans, staggered starts, late loads, unreachable studies, reduced motion, gestures,
  small screens, keyboard access, multiple maps and a 36-study performance fixture.
- Leave feed access, checksums, conversion cache, browser history, current-study changes and tape deck
  in sim.study. The study.machine demo must stay same-origin and work with local fixtures alone.

Once upstream ships, update sim.study through its pinned dependency process and run vendor, browser
and portfolio checks. Remove the local painter only after checking visual and selection parity.
