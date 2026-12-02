# Writing a scenario

A scenario is a short guided case in Sim Study: one study, stopped on one day, one chart, and about six
questions with feedback on every answer. It takes a player about five minutes. This page says how to write one.

A scenario is one file in `scenarios/`. It hands one object to `SimStudy.scenario()`. Every word the player
reads about the case is in that file, so a reviewer can read the case without reading any code. The three that
exist are the best templates:

| File | Chart | What it shows off |
|---|---|---|
| `scenarios/hys-law-first-look.js` | Hepatic Safety Explorer | Rings on a plot, and a step that waits for the player to open a participant |
| `scenarios/ae-explorer-first-read.js` | Adverse Event Explorer | Rings on table rows, steps that change the chart, steps that wait for the player to change it |
| `scenarios/quiet-site.js` | gsm.viz's chart of a site metric | A risk review as the subject, a step that puts a second chart in place, and each site's flag and how long it has stood |

## Rules

1. Make no data. A scenario reads the study as study.builder built it. If the study does not hold the case you
   want, pick another day or another case; do not edit rows.
2. Check every number you write. Each fact the text leans on goes in `checks`. The page tests them against the
   chart and does not start the scenario if one fails, so a study file that changes cannot leave the text wrong.
3. Name the exact study file, by its `key`. The page refuses to start on any other copy.
4. Say it is synthetic, and say it is teaching material. That is the `notice` line, shown on every step.
5. Mark new wording as a draft. Keep the `status` line until a person with the right background has read the
   case, then remove it. Say in the file's opening comment who wrote the wording and whether it was reviewed.
6. Do not claim a cause the data cannot show. The simulator's cases are its own; say so where it matters.
7. American spelling. A coded term is written as the chart shows it.

## The file

```js
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "my-case",                    // also its address: #scenario=my-case
  title: "Shown at the top of every step",
  line: "Shown in the Study menu",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not medical advice.",
  status: "Draft wording. It has not been reviewed yet.",
  story: ["Who the player is and what day it is.", "What they have to work out."],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:..." },
  stop: { date: "2012-05-31", after_days: 1 },   // the monthly review to stop on, and how many days after
  chart: { kind: "aeExplorer", settings: {} },
  checks: [ { read: "counts.0.n", is: 57 } ],
  steps: [ /* see below */ ],
  summary: { say: ["..."], points: ["..."], links: [{ text: "...", href: "https://..." }] }
});
```

- `study.id`: only the pilot study can be opened today.
- `stop.date`: the date of one of gsm's monthly reviews. The clock runs to it, so the player watches the study fill.
- `chart.kind`: a safety.viz chart (`hepExplorer`, `aeExplorer`, `aeTimelines`, `resultsOverTime`, `histogram`
  and the others on the Safety tab), or `kri` with `metric` set to a gsm metric's id, such as `Analysis_kri0001`,
  or `trend` with `metric` and `settings: { site: "SITE9432" }`: that metric at every review so far, with one site's
  line picked out.
- A step with `advance` closes the chart and runs the study to that review. Its `do` must then `open` a chart, since
  the one before showed an earlier month. The simulator does not act on anything the player chose: say so in the story.
- `chart.fold_controls`: `true` folds the chart's own controls away at the start.

## A step

```js
{
  id: "open", title: "Open a body system",
  advance: { date: "2012-06-30", after_days: 1 },             // optional: run the clock on to a later review first
  do: [{ ring: [{ text: "Gastrointestinal disorders" }] }],   // done when the step opens
  checks: [ { read: "state.filters.AESER", is: null } ],      // tested after `do`
  say: ["One or two short sentences."],
  guide: { text: "Where this is written up", href: "https://..." },   // optional: a "Read more" link under the text
  wait: { read: "state.expanded.Gastrointestinal disorders", is: true },  // optional: hold the question
  show_me: [{ call: ["toggleMajor", "Gastrointestinal disorders"] }],     // what "Show me" does
  ask: {
    question: "One question.",
    choices: [
      { text: "An answer", right: true, feedback: "Why it is right, in a sentence." },
      { text: "Another",  feedback: "Why not, and where to look." }
    ]
  }
}
```

Actions, for `do` and `show_me`:

| Action | What it does |
|---|---|
| `{ select: "S91387" }` | Opens one participant, on a chart that has participants |
| `{ clear: true }` | Closes any participant and clears the selection |
| `{ set: { ... } }` | Changes the chart's settings |
| `{ call: ["method", ...] }` | Calls one of the chart's own methods |
| `{ open: { kind: "kri", metric: "Analysis_kri0003" } }` | Puts another chart in the first one's place; takes what `chart` takes |
| `{ ring: [ ... ] }` | Rings parts of the chart; replaces the rings there were |
| `{ unring: true }` | Removes the rings |

A ring is one of:

- `{ participant: "S91387" }`: one point of a plot (on a `kri` chart, a site: `{ participant: "SITE8554" }`).
- `{ x: [3, null], y: [2, null] }`: a region of a plot, in the plot's own units; `null` is the edge.
- `{ text: "Gastrointestinal disorders" }`: the table row that starts with those words.

A wait is one of:

- `{ selected: "S91387", other: "Said when they open someone else." }`: until the player opens that participant.
- `{ read: "state.summarizeBy", is: "event" }`: until the chart itself says so. Every wait gets a "Show me" button.

## Checks

A check reads one value and compares it exactly: `{ read: "table.overall.total.n", is: 49 }`. The path is read
from the chart object, part by part. With `point`, it is read from one participant or site:
`{ point: "SITE8554", read: "in_a_row", is: 3 }`.

To find what a chart can be asked, open the page, play to your day, and look in the browser's console:

```js
const chart = window.__sim.openViz("aeExplorer");   // or ("kri", "Analysis_kri0001")
chart.table; chart.counts; chart.state;              // the Adverse Event Explorer
chart.points; chart.quadrants;                       // the Hepatic Safety Explorer
// ("trend", "Analysis_kri0001", { site: "SITE9432" }) gives chart.reviews, chart.last, chart.in_a_row, chart.flagged
chart.points; chart.low; chart.numerator;            // a site metric: each site's x, y, flag, score, in_a_row, scores
chart.sites.SITE9432.Analysis_kri0003;               // any site's count on any other metric at the same review
```

## Writing the questions

- Six steps, one question each. Four choices at most.
- Start with reading the chart, end with a decision. The middle steps are the checks a reviewer would make.
- Every wrong answer gets feedback that teaches: what is wrong with it and where to look.
- One right answer. If two are defensible, rewrite the question.
- Do not ring the answer to the question you are asking.
- Short sentences. Name things. A player on their first day should be able to follow it.

## Before it is merged

1. Add the file to `index.html`, after the other scenarios.
2. Add it to `CASES` in `test/browser.mjs`, with the day it stops on.
3. Run `node test/browser.mjs`. It plays every scenario through from its address.
4. Play it yourself once, with wrong answers.
5. Add a line for it in the README.


## The training tab

`scenarios/course.js` hands one object to `SimStudy.course()`: the sections of the Training tab, in order. An item
is `{ scenario: "my-case" }`, or `{ title: "A topic", guide: "https://..." }` for a topic with no case yet, or both.
Add your case there, or it is listed beside its study in the Study menu only. The Training tab shows on a study that
has cases, and lists that study's cases.

- A step's `guide` and an item's `guide` are links out. Link to the page; do not copy its words or pictures unless
  its licence allows it and you say so.
- What a player has finished is kept in their browser only (`localStorage`), with how many they got on the first try.
