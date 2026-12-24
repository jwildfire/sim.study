/* Scenario: First read of the adverse event table.

   Every word the player reads about the case is in this file. The wording was drafted by an agent and has NOT yet
   been reviewed. Everything is synthetic: the study is simulated, and its adverse events are the simulator's own,
   not a designed story. Teaching material about reading a chart; not medical or regulatory advice.

   The numbers are those of the pilot study file with the key below, as it stood on 31 May 2012. `checks` lists
   the facts the text leans on; the engine tests them against the chart before step 1, and a step's own `checks`
   when that step has changed the chart. It does not go on if one fails. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "ae-explorer-first-read",
  title: "First read of the adverse event table",
  line: "Safety review · the Adverse Event Explorer · six questions",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not medical advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the safety reviewer on the pilot study. It is the day after the fifth monthly review. 57 participants are enrolled and 178 adverse events have been reported. The arms are still blinded.",
    "Before anyone asks whether the drug is safe, you need to be able to read the table: what each number counts, and what it cannot tell you yet."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "aeExplorer", fold_controls: false, settings: {} },
  checks: [
    { read: "counts.0.n", is: 57 },
    { read: "counts.0.nEvents", is: 178 },
    { read: "groups.length", is: 1 },
    { read: "table.overall.total.n", is: 49 },
    { read: "table.overall.total.per", is: 86 },
    { read: "table.majors.0.key", is: "Gastrointestinal disorders" },
    { read: "table.majors.0.total.n", is: 26 },
    { read: "table.majors.0.total.per", is: 45.6 },
    { read: "table.majors.0.minors.0.key", is: "Nausea" },
    { read: "table.majors.0.minors.0.total.n", is: 12 },
    { read: "table.majors.0.minors.1.total.n", is: 8 },
    { read: "table.majors.0.minors.2.total.n", is: 6 }
  ],
  steps: [
    {
      id: "read", title: "Read the table",
      do: [{ ring: [{ text: "Any adverse event" }] }],
      say: ["One row per body system, the most common first. The number is the percent of participants who have had at least one event of that kind. There is one column, because the arms are blinded. The last row, ringed, counts any event at all."],
      ask: {
        question: "What share of the 57 participants have had at least one adverse event?",
        choices: [
          { text: "45.6%", feedback: "That is the top row: one body system. The last row counts any event." },
          { text: "86.0%", right: true, feedback: "49 of 57. Most participants in most studies report something, so this number alone says little." },
          { text: "100%", feedback: "Eight participants have had no event so far. Look at the last row." },
          { text: "178", feedback: "That is how many events have been reported. The table is counting participants." }
        ]
      }
    },
    {
      id: "row", title: "What one row counts",
      do: [{ ring: [{ text: "Gastrointestinal disorders" }] }],
      say: ["The top row is ringed: Gastrointestinal disorders, 45.6."],
      ask: {
        question: "What does 45.6 mean?",
        choices: [
          { text: "26 of the 57 participants have had at least one gastrointestinal event", right: true, feedback: "A participant with three such events still counts once. Hover the number on the chart to see the count behind it." },
          { text: "45.6% of all the events were gastrointestinal", feedback: "The table is counting participants, not events. You will switch to events in a moment." },
          { text: "There have been 45.6 gastrointestinal events per 100 participants", feedback: "That would count every event. This counts each participant once." },
          { text: "45.6% of participants on the drug have had one", feedback: "The arms are blinded: the column is everyone enrolled, whatever they are taking." }
        ]
      }
    },
    {
      id: "open", title: "Open a body system",
      do: [{ ring: [{ text: "Gastrointestinal disorders" }] }],
      say: ["Click the + at the start of the ringed row. The row opens to show the events inside it, by their preferred term. Hover a percent to see the count of participants behind it."],
      wait: { read: "state.expanded.Gastrointestinal disorders", is: true },
      show_me: [{ call: ["toggleMajor", "Gastrointestinal disorders"] }],
      ask: {
        question: "Nausea is 21.1% (12 participants), Diarrhoea 14.0% (8), Vomiting 10.5% (6). With three more terms, the rows add up to 36 participants. The body system row says 45.6%, which is 26. Why?",
        choices: [
          { text: "A participant with two different events is in two term rows, but counts once in the body system row", right: true, feedback: "So the rows of a table like this do not add up, and they are not meant to." },
          { text: "The table has a mistake", feedback: "No. Both counts are right; they count different things." },
          { text: "Ten events were removed as not related to the drug", feedback: "Nothing is removed. Relatedness is not part of this table." },
          { text: "The body system row leaves out mild events", feedback: "It counts every severity unless you set the Severity filter." }
        ]
      }
    },
    {
      id: "events", title: "Participants or events",
      do: [{ unring: true }],
      say: ["In the controls on the left, under Summarize by, choose event."],
      wait: { read: "state.summarizeBy", is: "event" },
      show_me: [{ set: { summarize_by: "event" } }],
      ask: {
        question: "The top row now says 21.3: 38 of the 178 events were gastrointestinal. Which view answers \"how many people were affected?\"",
        choices: [
          { text: "Summarize by participant", right: true, feedback: "Participants for how many people. Events for how much is happening, which one participant with many events can drive." },
          { text: "Summarize by event", feedback: "That counts events. One participant with ten events would count ten times." },
          { text: "Either: they are the same numbers", feedback: "They differ: 45.6% of participants, but 21.3% of events." }
        ]
      }
    },
    {
      id: "serious", title: "Serious events only",
      do: [{ set: { summarize_by: "participant", filters: [{ value_col: "AESER", label: "Serious?", start: "Y" }, { value_col: "AESEV", label: "Severity" }] } }, { unring: true }],
      checks: [
        { read: "state.filters.AESER", is: "Y" },
        { read: "table.overall.total.n", is: 18 },
        { read: "table.majors.0.key", is: "Infections and infestations" },
        { read: "table.majors.0.total.n", is: 7 }
      ],
      say: ["The chart is back to counting participants, and the Serious? filter is now set to Y. 18 of the 57 participants have had a serious event, 23 events between them."],
      ask: {
        question: "Which body system has the most participants with a serious event?",
        choices: [
          { text: "Gastrointestinal disorders", feedback: "It was the most common overall. For serious events it is not at the top." },
          { text: "Infections and infestations", right: true, feedback: "7 participants. The order of the table changes with the filter, so read the row names again each time." },
          { text: "Nervous system disorders", feedback: "Look at the top row now that the filter is on." }
        ]
      }
    },
    {
      id: "limit", title: "What the table cannot say yet",
      do: [{ set: { filters: [{ value_col: "AESER", label: "Serious?", start: null }, { value_col: "AESEV", label: "Severity" }] } }, { ring: [{ text: "Gastrointestinal disorders" }] }],
      checks: [
        { read: "state.filters.AESER", is: null },
        { read: "table.overall.total.n", is: 49 }
      ],
      say: ["The filter is off again. Nausea is the most common single event, tied with fatigue: 12 of 57 participants each."],
      ask: {
        question: "Can you say the drug causes nausea?",
        choices: [
          { text: "Not from this view: with the arms blinded there is nothing to compare it with", right: true, feedback: "A rate means little alone. After unblinding the chart shows a column for each arm and the difference between them." },
          { text: "Yes: one participant in five is a lot", feedback: "It may be. But you do not know how common nausea is on placebo in this study." },
          { text: "Yes, if it is the most common event", feedback: "Something is always the most common event, on placebo too." },
          { text: "No: nausea is never caused by a drug", feedback: "It often is. The point is that this view cannot tell you either way." }
        ]
      }
    }
  ],
  summary: {
    say: ["You can now read the adverse event table:"],
    points: [
      "A number is the percent of participants with at least one event of that kind: 49 of 57 for any event.",
      "A participant counts once in a row, so the rows do not add up.",
      "Summarize by participant for how many people; by event for how much is happening.",
      "Filters change the order of the rows as well as the numbers: 18 participants with a serious event.",
      "Blinded, the table describes. It compares nothing until the arms are known."
    ],
    links: [{ text: "safety.viz, the chart library the Adverse Event Explorer comes from", href: "https://jwildfire.github.io/safety.viz/" }]
  }
});
