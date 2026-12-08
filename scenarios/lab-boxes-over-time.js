/* Scenario: Fewer people in every box.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs safety review or by a clinician. Everything is synthetic: the study is simulated, and its lab
   results are the simulator's own, not a designed story. Nobody planted a rise or a fall in alkaline phosphatase.
   The case is about what a chart of boxes by visit can and cannot show; it does not say whether the test changed
   on treatment. The arms stay blinded throughout, and nothing in the case needs them. Teaching material about
   reading a chart; not medical advice.

   The numbers are those of the pilot study file with the key below, at gsm's reviews of 31 May and 31 July 2012.
   One step moves the clock on two months (`advance`). `checks` lists the facts the text leans on; the engine tests
   them against the chart before step 1, and a step's own `checks` when that step has changed the chart. It does
   not go on if one fails. Each box holds one result per participant at that visit (checked by hand when the case
   was written: on both dates the count of results in every box equals its count of distinct participants), so the
   text may call the results people.

   What changed between the two reviews, box by box (results added from 31 May to 31 July, and the median then and
   now): Screening 1 57 -> 81 (+24), 70.5 -> 69.7; Week 4 45 -> 66 (+21), 71.7 -> 70.8; Week 6 39 -> 60 (+21),
   72.9 -> 72.85; Week 8 32 -> 57 (+25), 73.35 -> 71.7; Week 12 20 -> 46 (+26), 79.25 -> 71.95; Week 16 9 -> 33 (+24),
   56.9 -> 69; Week 20 1 -> 20 (+19), 103 -> 68.4. So in July the Week 12 jump has shrunk to about 2 above screening,
   in line with Weeks 4 to 8, and Weeks 16 and 20 sit at screening: the swing, which stood on 9 and 1, is gone. A
   small rise remains. Neither says what the test does on treatment.

   The chart has no way to select a participant, and a ring cannot be drawn on its plot (the engine rings points of
   a scatter chart only), so the steps name the boxes in words and send the player to the chart's own tooltip. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "lab-boxes-over-time",
  title: "Fewer people in every box",
  line: "Safety review · Results Over Time · seven questions",
  minutes: 7,
  notice: "Synthetic data. Teaching material, not medical advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the safety reviewer on the pilot study. It is the day after the fifth monthly review. The arms are still blinded, so every chart pools everyone.",
    "A chart of lab results by visit looks as if a value is climbing. Work out what each box is made of before you believe it."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "resultsOverTime", settings: {} },
  checks: [
    // The chart opens on ALT, with everyone on it.
    { read: "state.measure", is: "Alanine Aminotransferase (U/L)" },
    { read: "state.groupBy", is: "srot_none" },
    { read: "notes.textContent", is: "57 of 57 participants shown (100.0%)." }
  ],
  steps: [
    {
      id: "box", title: "What one box is",
      do: [{ ring: [{ text: "Measure" }] }],
      say: [
        "The chart opens on ALT. In the ringed Measure control, choose Alkaline Phosphatase (U/L).",
        "Alkaline phosphatase is a blood test, often read with the liver tests."
      ],
      wait: { read: "state.measure", is: "Alkaline Phosphatase (U/L)" },
      show_me: [{ set: { start_value: "Alkaline Phosphatase (U/L)" } }],
      ask: {
        question: "Each visit along the bottom has one box. What does one box show?",
        choices: [
          { text: "Everyone's result at that visit: the middle line is the median, the box holds the middle half", right: true, feedback: "The whiskers and dots show the spread beyond it, and the circle is the mean. One box is one visit, all participants pooled." },
          { text: "One participant's results over the whole study", feedback: "That would be a line, one per person. Each box is many people at one visit." },
          { text: "The results of one arm of the study", feedback: "The arms are blinded, and Group by is set to None. Every box pools everyone." },
          { text: "The range of normal for the test", feedback: "The box is drawn from the results themselves, not from the lab's normal range." }
        ]
      }
    },
    {
      id: "climb", title: "The medians",
      do: [{ unring: true }, { set: { start_value: "Alkaline Phosphatase (U/L)" } }],
      checks: [
        { read: "state.measure", is: "Alkaline Phosphatase (U/L)" },
        { read: "boxSpecs.length", is: 8 },
        { read: "boxSpecs.0.visit", is: "Screening 1" },
        { read: "boxSpecs.0.stats.median", is: 70.5 },
        { read: "boxSpecs.2.visit", is: "Week 4" },
        { read: "boxSpecs.2.stats.median", is: 71.7 },
        { read: "boxSpecs.3.visit", is: "Week 6" },
        { read: "boxSpecs.3.stats.median", is: 72.9 },
        { read: "boxSpecs.4.visit", is: "Week 8" },
        { read: "boxSpecs.4.stats.median", is: 73.35 },
        { read: "boxSpecs.2.stats.n", is: 45 },
        { read: "boxSpecs.3.stats.n", is: 39 },
        { read: "boxSpecs.4.stats.n", is: 32 },
        { read: "boxSpecs.5.visit", is: "Week 12" },
        { read: "boxSpecs.5.stats.median", is: 79.25 },
        { read: "boxSpecs.6.visit", is: "Week 16" },
        { read: "boxSpecs.6.stats.median", is: 56.9 },
        { read: "boxSpecs.7.visit", is: "Week 20" },
        { read: "boxSpecs.7.stats.median", is: 103 }
      ],
      say: [
        "Read the middle lines from left to right, in U/L. Screening 1: 70.5. Week 4: 71.7. Week 6: 72.9. Week 8: 73.35. Week 12: 79.25.",
        "Then Week 16 drops to 56.9, and Week 20 is a single line at 103."
      ],
      ask: {
        question: "Taken at face value, what do the medians seem to show?",
        choices: [
          { text: "A gentle climb through Week 12, then a swing down and up", right: true, feedback: "That is how it looks. Before reading anything into it, find out what each box is made of." },
          { text: "No change at all", feedback: "From 70.5 to 79.25, then 56.9 and 103: the middle lines do move." },
          { text: "A steady fall", feedback: "From Week 4 to Week 12 each median is a little higher than the one before, and all are above screening." },
          { text: "Nothing can be read from medians", feedback: "They can be read. The question is how many results each one stands on." }
        ]
      }
    },
    {
      id: "n", title: "How many in each box",
      do: [{ set: { start_value: "Alkaline Phosphatase (U/L)" } }, { ring: [{ text: "57 of 57" }] }],
      checks: [
        { read: "notes.textContent", is: "57 of 57 participants shown (100.0%)." },
        { read: "boxSpecs.0.stats.n", is: 57 },
        { read: "boxSpecs.5.stats.n", is: 20 },
        { read: "boxSpecs.6.stats.n", is: 9 },
        { read: "boxSpecs.7.stats.n", is: 1 }
      ],
      say: [
        "The ringed line counts everyone on the chart: 57 participants. It does not say how many are in each box.",
        "Hover over a box. Its tooltip gives N, the number of results in it: one per participant who had that visit. Screening 1 holds 57."
      ],
      ask: {
        question: "Hover over the boxes for Week 12, Week 16 and Week 20. How many results do they hold?",
        choices: [
          { text: "57, 57 and 57", feedback: "57 is everyone on the chart. Hover the later boxes: their N is much smaller." },
          { text: "20, 9 and 1", right: true, feedback: "The boxes empty out from left to right. Week 20 is one person's result, drawn as a box." },
          { text: "79.25, 56.9 and 103", feedback: "Those are the medians, in U/L. N is the count of results in the box." },
          { text: "The chart does not say", feedback: "It does, in the tooltip of each box, as N." }
        ]
      }
    },
    {
      id: "who", title: "Who is in the later boxes",
      do: [{ set: { start_value: "Alkaline Phosphatase (U/L)" } }, { unring: true }],
      say: ["A participant has a Week 16 result only once they have been in the study for 16 weeks, and stayed in it. Participants join the study at different times."],
      ask: {
        // 48 = 57 at Screening 1 - 9 at Week 16, both pinned in the step before.
        question: "Who are the 9 people in the Week 16 box?",
        choices: [
          { text: "The same 57 people as at screening, measured later", feedback: "Only 9 of the 57 have a Week 16 result. The other 48 are not in that box at all." },
          { text: "The few who joined early enough to reach Week 16, and stayed in the study", right: true, feedback: "So the boxes from left to right are not the same people over time. Each later box is a smaller, earlier-enrolled group." },
          { text: "The 9 with the highest results", feedback: "Nothing picks people by their results. Who is in the box depends on when they joined." },
          { text: "A random sample the chart has drawn", feedback: "The chart draws everyone who has a result at that visit. Nobody is sampled." }
        ]
      }
    },
    {
      id: "small", title: "A median of a few",
      do: [{ set: { start_value: "Alkaline Phosphatase (U/L)" } }],
      checks: [
        { read: "boxSpecs.6.stats.values.4", is: 56.9 },
        { read: "boxSpecs.6.stats.values.5", is: 65 },
        { read: "boxSpecs.7.stats.n", is: 1 },
        { read: "boxSpecs.0.stats.n", is: 57 }
      ],
      say: ["A median is the middle result. With 57 results, one more barely moves it. With a few, it can jump."],
      ask: {
        question: "Tomorrow one more result could arrive at each visit. Which median could it move the most?",
        choices: [
          { text: "Screening 1, with 57 results", feedback: "One more among 57 nudges the middle by one place. It hardly moves." },
          { text: "Week 16, with 9 results", feedback: "It can move: its median is the fifth result, 56.9, and the sixth is 65. But one box has even less to stand on." },
          { text: "Week 20, with 1 result", right: true, feedback: "A box of one is one person's result. Add a second and the median is halfway between two people. Week 16 is not much safer: its fifth result, the median, is 56.9 and its sixth is 65." }
        ]
      }
    },
    {
      id: "july", title: "Two months later",
      advance: { date: "2012-07-31", after_days: 1 },
      do: [{ open: { kind: "resultsOverTime", settings: { start_value: "Alkaline Phosphatase (U/L)" } } }],
      checks: [
        { read: "state.measure", is: "Alkaline Phosphatase (U/L)" },
        { read: "state.groupBy", is: "srot_none" },
        { read: "boxSpecs.0.visit", is: "Screening 1" },
        { read: "boxSpecs.0.stats.n", is: 81 },
        { read: "boxSpecs.0.stats.median", is: 69.7 },
        { read: "boxSpecs.5.visit", is: "Week 12" },
        { read: "boxSpecs.5.stats.n", is: 46 },
        { read: "boxSpecs.5.stats.median", is: 71.95 },
        { read: "boxSpecs.6.visit", is: "Week 16" },
        { read: "boxSpecs.6.stats.n", is: 33 },
        { read: "boxSpecs.6.stats.median", is: 69 },
        { read: "boxSpecs.7.visit", is: "Week 20" },
        { read: "boxSpecs.7.stats.n", is: 20 },
        { read: "boxSpecs.7.stats.median", is: 68.4 },
        { read: "boxSpecs.2.visit", is: "Week 4" },
        // The median at Week 4 is stored as 70.80000000000001; the text says 70.8.
        { read: "boxSpecs.2.stats.median", is: 70.80000000000001 },
        { read: "boxSpecs.3.visit", is: "Week 6" },
        { read: "boxSpecs.3.stats.median", is: 72.85 },
        { read: "boxSpecs.4.visit", is: "Week 8" },
        { read: "boxSpecs.4.stats.median", is: 71.7 }
      ],
      say: [
        "It is the day after the seventh review, the end of July. Same chart, same test, more people.",
        "Screening 1 now holds 81 results, median 69.7. Week 12: 46 results, median 71.95. Week 16: 33, median 69. Week 20: 20, median 68.4."
      ],
      ask: {
        question: "In May, Week 12 read 79.25 and Week 16 read 56.9. What changed?",
        choices: [
          { text: "More people reached Weeks 12 to 20: the Week 12 jump shrank and the swing is gone", right: true, feedback: "The jump at Week 12 and the swing at Weeks 16 and 20 stood on 20, 9 and 1 results in May. Week 12 is now about 2 above screening, 71.95 against 69.7, in line with Weeks 4 to 8: 70.8, 72.85 and 71.7. Weeks 16 and 20 now sit at screening, 69 and 68.4, so the swing is gone and a small rise remains. Neither tells you what the test does on treatment." },
          { text: "Alkaline phosphatase came down on the drug", feedback: "This chart cannot say that. The boxes hold different people than in May, and the arms are pooled." },
          { text: "The May results were wrong", feedback: "They were right. There were just few of them." },
          { text: "It proves the drug does nothing to alkaline phosphatase", feedback: "It does not. Pooled boxes of different people could hide a change inside each person, or a difference between arms." }
        ]
      }
    },
    {
      id: "habit", title: "The habit to keep",
      do: [{ set: { start_value: "Alkaline Phosphatase (U/L)" } }],
      checks: [
        { read: "boxSpecs.length", is: 10 },
        { read: "boxSpecs.8.visit", is: "Week 24" },
        { read: "boxSpecs.8.stats.n", is: 10 },
        { read: "boxSpecs.8.stats.median", is: 75.2 },
        { read: "boxSpecs.9.visit", is: "Week 26" },
        { read: "boxSpecs.9.stats.n", is: 6 },
        { read: "boxSpecs.9.stats.median", is: 62.9 }
      ],
      say: ["Look at the right end now. Two new boxes have appeared: Week 24 holds 10 results, median 75.2, and Week 26 holds 6, median 62.9. The thin boxes have moved, not gone."],
      ask: {
        question: "What do you do each time you open a chart like this?",
        choices: [
          { text: "Read the N of each box before its median, and for change over time ask for each person's change from their own baseline", right: true, feedback: "This chart pools different people at each visit, so it cannot show change within a person. A table or chart of change from baseline can." },
          { text: "Read the last box: it is the newest", feedback: "The last box is usually the smallest. Today Week 26 stands on 6 results." },
          { text: "Trust the medians once the chart has ten boxes", feedback: "The number of boxes says nothing about how many results are in each." },
          { text: "Leave it until the study is unblinded", feedback: "It is read blinded too. Counting the results in each box does not need the arms." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a chart of lab results by visit, and checked what each box stands on:"],
    points: [
      "One box is everyone's result at one visit: the middle line the median, the box the middle half.",
      "On 31 May the medians of alkaline phosphatase rose a little from screening to Week 8, jumped at Week 12, then swung at Weeks 16 and 20. The jump and the swing stood on boxes of 20, 9 and 1 results.",
      "The later boxes hold fewer, different people: those who joined early enough to reach that visit, and stayed in the study.",
      "By 31 July Weeks 12, 16 and 20 held 46, 33 and 20 results. The Week 12 jump had shrunk to about 2 above screening, in line with Weeks 4 to 8, and Weeks 16 and 20 sat at screening: the swing was gone, and a small rise remained. The thin boxes had moved to Weeks 24 and 26.",
      "Read N before the median. For change over time, ask for each person's change from their own baseline, which this chart does not show.",
      "None of this says whether the drug changes alkaline phosphatase. It is about what this chart can show."
    ]
  }
});
