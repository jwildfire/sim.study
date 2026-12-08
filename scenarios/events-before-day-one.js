/* Scenario: Before day 1.

   Every word the player reads about the case is in this file. The wording was drafted by an agent and has NOT yet
   been reviewed by anyone who runs safety review. Everything is synthetic: the study is simulated, and its adverse
   events are the simulator's own, not a designed story. Teaching material about reading a chart; not medical or
   regulatory advice.

   What day 1 is was read from the study file, not assumed. The adverse event table (ADAE) counts its start day
   (ASTDY) from ADSL.TRTSDT: "the date less day one, plus one; a day before day one counts back from -1", so there is
   no day 0. TRTSDT is the participant's first dose date, or their enrollment date for a participant with no dose
   (ADSL's own derivation). At this review four of the participants on the chart are recorded in the raw subject
   table as non-starters, so their day 1 is the day they enrolled. The text says both, and claims nothing that needs
   the first dose to be every participant's day 1. All 178 events were matched to their raw dates to confirm the
   rule. The check engine reads the chart, not the tables, so this fact rests on the study key below.

   Day 1 itself is unclear: the data has dates, not times, so an event that began on day 1 may have begun before or
   after that day's first dose. Two events began on day 1 (S23783, S72903, neither a non-starter), and five of the
   59 that began before day 1 were still going on at day 1. Step "around" pins both. No event that began before
   day 1 ended after day 3 (step "before" pins the axis end), so its Stop day filter of 1 to 4 misses none.

   The numbers are those of the pilot study file with the key below, as it stood on 31 May 2012. `checks` lists
   the facts the text leans on; the engine tests them against the chart before step 1, and a step's own `checks`
   when that step has changed the chart. It does not go on if one fails. Safety is reviewed blinded: nothing here
   uses the arm. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "events-before-day-one",
  title: "Before day 1",
  line: "Safety review · Adverse Event Timelines · seven questions",
  minutes: 7,
  notice: "Synthetic data. Teaching material, not medical advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the safety reviewer on the pilot study. It is the day after the monthly review of 31 May 2012, and the arms are still blinded.",
    "The adverse event timelines put every event on a line of days. Before you weigh any event, work out where day 1 is, and what an event before it can and cannot tell you."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "aeTimelines", settings: {} },
  checks: [
    // 178 events, on 49 rows: the chart lists only participants who have had an event ("49 of 49 participant ID(s) shown").
    { read: "filteredData.length", is: 178 },
    { read: "population", is: 49 },
    { read: "chart.data.labels.length", is: 49 },
    { read: "state.sort", is: "earliest" },
    // The axis: the earliest event began on day -28, the last one ended on day 127.
    { read: "currentDomain.0", is: -28 },
    { read: "currentDomain.1", is: 127 }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["One row per participant: the 49 who have had at least one adverse event so far. One bar per event, drawn from the day it began to the day it ended. The color is how severe it was; a black outline marks a serious event."],
      ask: {
        question: "What does one bar on this chart stand for?",
        choices: [
          { text: "One participant's time in the study", feedback: "A row is a participant. A bar is something that happened to them: one event." },
          { text: "One adverse event, from the day it began to the day it ended", right: true, feedback: "178 events, on 49 rows. A participant with several events has several bars on one row." },
          { text: "The number of events on that day", feedback: "The chart does not add events up. Each bar is one event, placed by its own days." },
          { text: "One dose of the study drug", feedback: "Doses are not on this chart. Only adverse events are." }
        ]
      }
    },
    {
      id: "day-one", title: "Find day 1",
      say: [
        "The axis is the study day. In this study's adverse event data, day 1 is the day of a participant's first dose of study treatment. For a participant recorded as never starting treatment, the data counts from the day they enrolled instead.",
        "Each row is counted from its own day 1, so the rows line up on it even though participants started on different dates. There is no day 0: the day before day 1 is day -1. The axis runs from day -28 to day 127."
      ],
      ask: {
        question: "Where on this chart is day 1?",
        choices: [
          { text: "Just to the right of the line marked 0", right: true, feedback: "Day 1 sits one step right of 0. Everything left of the 0 line began before day 1." },
          { text: "At the left edge, day -28", feedback: "That is where the earliest event began. The axis starts wherever the first event is." },
          { text: "On the line marked 0", feedback: "Close, but there is no day 0 in this data: the day before day 1 is day -1. The 0 line falls between day -1 and day 1." },
          { text: "In a different place on each row", feedback: "Each participant's day 1 falls on a different date, but each row is counted from its own day 1, so they share one place on the axis." }
        ]
      }
    },
    {
      id: "before", title: "How many began before day 1",
      // The same chart opened afresh with one more filter, on the start day, holding every start day below 1 that
      // the data has. Changing a filter through `set` does not reach this chart's own controls, so it is opened again.
      do: [{ open: { kind: "aeTimelines", settings: { filters: [
        { value_col: "ASTDY", label: "Start day", multiple: true, start: [-28, -27, -25, -23, -22, -21, -20, -18, -17, -16, -15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -2, -1] },
        { value_col: "AESER", label: "Serious Event" }, { value_col: "AESEV", label: "Severity/Intensity" }, { value_col: "USUBJID", label: "Participant Identifier" }
      ] } } }],
      checks: [
        { read: "population", is: 49 },
        { read: "filteredData.length", is: 59 },
        { read: "chart.data.labels.length", is: 34 },
        { read: "currentDomain.0", is: -28 },
        // None of the 59 ended after day 3: the "around" step's Stop day filter (1 to 4) leaves none of them out.
        { read: "currentDomain.1", is: 3 }
      ],
      say: ["The chart now shows only the events that began before day 1: the Start day filter on the left holds every start day below 1. 59 of the 178 events are left, in 34 of the 49 participants. The line above the chart counts the participants. The earliest began on day -28."],
      ask: {
        // 59 of 178 is 33%: about a third. 34 of 49 participants is 69%.
        question: "What share of the events on this chart began before day 1?",
        choices: [
          { text: "About a third", right: true, feedback: "59 of 178. A count of events in this study mixes these with the ones that began on or after day 1." },
          { text: "About two thirds", feedback: "That is the share of participants: 34 of the 49 have at least one event before day 1. Of the events, it is 59 of 178." },
          { text: "None: events are only recorded once treatment starts", feedback: "This study records events from before day 1 too. 59 of them are on the chart." },
          { text: "Almost all of them", feedback: "Most of the bars are still to the right of day 1. It is 59 of 178." }
        ]
      }
    },
    {
      id: "meaning", title: "What an event before day 1 means",
      do: [{ open: { kind: "aeTimelines", settings: { filters: [
        { value_col: "ASTDY", label: "Start day", multiple: true, start: [-28, -27, -25, -23, -22, -21, -20, -18, -17, -16, -15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -2, -1] },
        { value_col: "AESER", label: "Serious Event", start: "Y" }, { value_col: "AESEV", label: "Severity/Intensity" }, { value_col: "USUBJID", label: "Participant Identifier" }
      ] } } }],
      checks: [
        { read: "state.filters.AESER", is: "Y" },
        { read: "filteredData.length", is: 8 },
        { read: "chart.data.labels.length", is: 7 }
      ],
      say: ["Serious Event is now set to Y as well. 8 of the 59 events that began before day 1 were serious, in 7 participants."],
      ask: {
        question: "An event began on day -12. Could the study treatment have caused it?",
        choices: [
          { text: "No: it began before the participant had taken any study treatment. It is still recorded, and still matters", right: true, feedback: "Its start cannot be an effect of a treatment not yet given. It still tells you about the participant: what they came in with, and what to watch." },
          { text: "Yes, if it was serious", feedback: "Serious says how bad an event was, not what caused it. This one began before any study treatment." },
          { text: "You cannot tell until the arms are unblinded", feedback: "The arm does not matter here. Before day 1 nobody had taken any study treatment, whatever arm they were in." }
        ]
      }
    },
    {
      id: "around", title: "Day 1 itself",
      // The events going on at day 1: a start day below 1 or on day 1, and a stop day of 1 or later (1 to 4 holds
      // them all; see the header). Seven rows, in the data's order: five began before day 1, two on day 1.
      do: [{ open: { kind: "aeTimelines", settings: { filters: [
        { value_col: "ASTDY", label: "Start day", multiple: true, start: [-28, -27, -25, -23, -22, -21, -20, -18, -17, -16, -15, -14, -13, -12, -11, -10, -9, -8, -7, -6, -5, -4, -2, -1, 1] },
        { value_col: "AENDY", label: "Stop day", multiple: true, start: [1, 2, 3, 4] },
        { value_col: "AESER", label: "Serious Event" }, { value_col: "AESEV", label: "Severity/Intensity" }, { value_col: "USUBJID", label: "Participant Identifier" }
      ] } } }],
      checks: [
        { read: "filteredData.length", is: 7 },
        { read: "filteredData.0.ASTDY", is: -1 }, { read: "filteredData.0.AENDY", is: 1 },
        { read: "filteredData.1.ASTDY", is: 1 },
        { read: "filteredData.2.ASTDY", is: -1 }, { read: "filteredData.2.AENDY", is: 2 },
        { read: "filteredData.3.ASTDY", is: -1 }, { read: "filteredData.3.AENDY", is: 2 },
        { read: "filteredData.4.ASTDY", is: -2 }, { read: "filteredData.4.AENDY", is: 1 },
        { read: "filteredData.5.ASTDY", is: 1 },
        { read: "filteredData.6.ASTDY", is: -1 }, { read: "filteredData.6.AENDY", is: 3 }
      ],
      say: [
        "The chart now shows the events that were going on at day 1. Five of them began before day 1 and were still going on at day 1. Their start came before any study treatment. If one of them got worse after day 1, that is a separate question, and this chart cannot answer it: each bar has one color for the whole event.",
        "Two events began on day 1 itself."
      ],
      ask: {
        question: "Did the two events that began on day 1 begin before or after the first dose?",
        choices: [
          { text: "The data cannot say: it has the day, not the time", right: true, feedback: "Day 1 is the day of the first dose, and an event that day may have begun before the dose or after it. Treat a day-1 event as unclear, and ask for more detail if it matters." },
          { text: "After: day 1 is a day on treatment", feedback: "Day 1 is the day of the first dose, but the data has no time of day. The event may have begun earlier that day, before the dose." },
          { text: "Before: day 1 does not count as treatment", feedback: "Day 1 is the day of the first dose. Without a time of day, the event may have begun after the dose." }
        ]
      }
    },
    {
      id: "open", title: "Open one participant",
      // `profile: false` keeps the chart's participant panel shut, so it does not cover the listing.
      do: [{ open: { kind: "aeTimelines", settings: { profile: false } } }],
      checks: [
        // The chart is back to all 178 events. S26891's rows, in order of start date: AESEQ 1 to 14 at rows 31 to 44
        // of the data, and the next row is another participant's first. Events 1 to 4 began before day 1, event 5 after.
        { read: "filteredData.length", is: 178 },
        { read: "cleanRows.31.USUBJID", is: "S26891" },
        { read: "cleanRows.31.AESEQ", is: 1 },
        { read: "cleanRows.44.USUBJID", is: "S26891" },
        { read: "cleanRows.44.AESEQ", is: 14 },
        { read: "cleanRows.45.AESEQ", is: 1 },
        { read: "cleanRows.31.AETERM", is: "Diarrhoea" }, { read: "cleanRows.31.ASTDY", is: -17 },
        { read: "cleanRows.32.AETERM", is: "Dyspnoea" },
        { read: "cleanRows.33.AETERM", is: "Fall" },
        { read: "cleanRows.34.AETERM", is: "Anxiety" },
        { read: "cleanRows.34.ASTDY", is: -8 },
        { read: "cleanRows.35.ASTDY", is: 16 }
      ],
      say: ["The chart is back to all the events. Participant S26891 has 14 of them. Click S26891 in the list of participants down the left of the chart. That opens their own timeline, one row per event. Under it, scroll down to the listing: each event with its start day and stop day."],
      wait: { selected: "S26891", other: "That is another participant. Look for S26891 in the list down the left of the chart." },
      show_me: [{ call: ["showParticipantDetail", "S26891"] }],
      ask: {
        question: "How many of S26891's 14 events began before day 1?",
        choices: [
          { text: "None", feedback: "Look at the Start Day column: the first few are below 1." },
          { text: "4", right: true, feedback: "Diarrhoea, Dyspnoea, Fall and Anxiety, from day -17 to day -8. The other 10 began after day 1." },
          { text: "10", feedback: "That is how many began after day 1. Count the start days below 1." },
          { text: "14", feedback: "Not all of them. The fifth event began on day 16." }
        ]
      }
    },
    {
      id: "count", title: "A count mixes the two",
      do: [{ call: ["showParticipantDetail", "S26891"] }, { ring: [{ text: "Diarrhoea" }, { text: "Dyspnoea" }, { text: "Fall" }, { text: "Anxiety" }] }],
      checks: [
        { read: "selectedParticipant", is: "S26891" },
        { read: "currentTableData.length", is: 14 },
        // The three serious events, and the eleven that are not.
        { read: "currentTableData.5.AETERM", is: "Arthralgia" }, { read: "currentTableData.5.ASTDY", is: 17 }, { read: "currentTableData.5.AESER", is: "Y" },
        { read: "currentTableData.8.AETERM", is: "Cough" }, { read: "currentTableData.8.ASTDY", is: 59 }, { read: "currentTableData.8.AESER", is: "Y" },
        { read: "currentTableData.10.AETERM", is: "Insomnia" }, { read: "currentTableData.10.ASTDY", is: 88 }, { read: "currentTableData.10.AESER", is: "Y" },
        { read: "currentTableData.0.AESER", is: "N" }, { read: "currentTableData.1.AESER", is: "N" }, { read: "currentTableData.2.AESER", is: "N" },
        { read: "currentTableData.3.AESER", is: "N" }, { read: "currentTableData.4.AESER", is: "N" }, { read: "currentTableData.6.AESER", is: "N" },
        { read: "currentTableData.7.AESER", is: "N" }, { read: "currentTableData.9.AESER", is: "N" }, { read: "currentTableData.11.AESER", is: "N" },
        { read: "currentTableData.12.AESER", is: "N" }, { read: "currentTableData.13.AESER", is: "N" }
      ],
      say: ["In the listing under the timeline, the four events that began before day 1 are ringed. S26891's three serious events all began after day 1: Arthralgia on day 17, Cough on day 59 and Insomnia on day 88."],
      ask: {
        question: "A colleague's note reads: \"S26891: 14 adverse events, 3 serious.\" What would you add before anyone weighs it?",
        choices: [
          { text: "That 4 of the 14 began before day 1, before any study treatment", right: true, feedback: "The count is right, but it mixes two kinds of event. The note should say which side of day 1 each one is on." },
          { text: "That the 10 after day 1 were caused by the study treatment", feedback: "Not from this chart. An event after day 1 came later in time, and time order alone does not show a cause. Separately, the review is blinded, so you do not know which treatment this participant takes." },
          { text: "Take the 4 out: they do not belong in the safety data", feedback: "They stay. They are part of the record, and they tell you about the participant before treatment." },
          { text: "Nothing: 14 is the right count", feedback: "It is the right count, but a reader cannot tell from it that 4 began before day 1." }
        ]
      }
    }
  ],
  summary: {
    say: ["Before you weigh an adverse event, find day 1:"],
    points: [
      "One row is a participant, one bar is an event, from the day it began to the day it ended.",
      "In this study's data, day 1 is the first dose, or the day of enrollment for a participant who never started treatment. There is no day 0.",
      "59 of the 178 events began before day 1, in 34 participants. Their start cannot be an effect of the study treatment, but they stay in the record.",
      "Day 1 itself is unclear: an event that began that day may have begun before or after the first dose.",
      "Beginning on or after day 1 does not make an event an effect of the treatment. Time order alone does not show a cause. For one participant, knowing their arm would not show why an event happened; whether the treatment causes events is weighed by comparing arms, which a blinded review does not do.",
      "A count of events, for one participant or for the study, mixes the two unless you look."
    ],
    links: [{ text: "safety.viz, the chart library the Adverse Event Timelines come from", href: "https://jwildfire.github.io/safety.viz/" }]
  }
});
