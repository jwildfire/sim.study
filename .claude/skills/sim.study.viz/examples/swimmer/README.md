# Swimmer plot (worked example)

The prompt, word for word:

> Show each participant as a swimmer lane from enrollment to the end of the study, colored by treatment arm, with adverse events as dots.

What came of it:

- One lane per enrolled participant, top to bottom in the order they enrolled. Screen failures
  never enrolled, so they have no lane.
- A lane starts on the enrollment day and grows with the day the host shows. It stops at the
  participant's last day once that day has passed.
- Lane color is the treatment arm, named in the legend. Someone enrolled but not yet randomized
  is grey ("No arm yet").
- Each adverse event is a dot on its participant's lane, on the day it happened. The events come
  from the `Raw_AE` table: each row names the event that wrote it, and that event gives the day
  and the participant. The dot's fill is the grade (`aetoxgr`, 1 pale to 5 deep red). A white
  ring marks a serious event (`aeser` is `Y`).
- A dashed yellow line marks the day shown.
- `follow(id)` lights that participant's lane, shows their id beside it and dims the rest.
- Clicking a lane, or pressing Enter on it, sends `select` with `{ kind: 'participant', id }`.
- `select({ kind: 'site', id })`, which the host calls when a site is picked, tints the lanes of
  that site's participants and names the site in the text screen readers read; `null` or any other target clears
  it. It never sends `select` back.

Files:

- `index.js`: `meta`, `mount`, and two pure helpers (`buildSwimmer`, `laneEnd`).
- `swimmer.css`: styles, every rule scoped to `sm-swimmer-` classes.

How it keeps the contract:

- Everything it draws on a day comes from that day alone (`render()` reads only `day`, the
  followed id and the selected site), so days may come in any order.
- It draws only inside the stage it makes in `el`, through `createDom` from `core/dom.js`. No
  ids, no style attributes, no HTML strings, no network, no storage.
- `destroy()` removes its layer and its listeners, and the stage it made.

It draws both studies the host page offers: sim.data's example study (Sim Study's copy in
`vendor/sim.data/`) and the CDISC pilot study (Sim Study's `data/`, through Study Machine's
study.builder adapter), and Study Machine's two made-up test fixtures. Both studies name their AE
table `Raw_AE`, with `aetoxgr` and `aeser`. All of it is simulated: none of it comes from a real
study, site or person.
