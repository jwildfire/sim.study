/* Scenario: Three reviews at one site.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed site
   9432 to behave this way, and the simulator does not act on anything the player decides: what the next review
   shows is the same whatever was chosen. The case says so. It is about how a signal is followed from one monthly
   review to the next. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's reviews of 31 May, 30 June and
   31 July 2012. Two steps move the clock on a month (`advance`). Each step's `checks` are tested against the chart
   that step opens, and the case stops if one fails.

   The steps follow the order of the review cycle in the {gsm} Guide (links only; none of its text is used). */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "review-cycle",
  title: "Three reviews at one site",
  line: "Risk-based monitoring · one site over three monthly reviews · seven questions",
  minutes: 7,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. At the fifth monthly review, site 9432 in London turned amber on its adverse event rate, on the low side.",
    "A flag is read once and then followed. You will take this one through three reviews, a month apart, and decide what to do at the end.",
    "One thing to know first: the simulator does not act on your decisions. Nobody visits the site. What the next review shows is the same whatever you choose."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "trend", metric: "Analysis_kri0001", settings: { site: "SITE9432" } },
  checks: [
    { read: "review", is: 5 },
    { read: "reviews.length", is: 2 },
    { read: "reviews.0.flag", is: 0 },
    { read: "reviews.0.score", is: -0.93 },
    { read: "last.y", is: 3 },
    { read: "last.x", is: 191 },
    { read: "last.score", is: -1.45 },
    { read: "last.flag", is: -1 },
    { read: "in_a_row", is: 1 }
  ],
  steps: [
    {
      id: "trend", title: "Read the trend",
      say: ["One column per monthly review. Each box is where the sites' scores fell that month. The line is site 9432: its score on the adverse event rate at each review it had data for. A dot turns amber when the score passes -1."],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html#kri-visualizations" },
      ask: {
        question: "At how many reviews so far has site 9432 been amber on its adverse event rate?",
        choices: [
          { text: "None", feedback: "Look at the last dot on the line, at 31 May. It is amber, at -1.45." },
          { text: "One", right: true, feedback: "Only the latest. A month earlier its score was -0.93, inside the limit, on 2 events in 67 days. Now it is 3 events in 191 days." },
          { text: "Two", feedback: "It has two dots, but the first, at 30 April, is inside the limit at -0.93." },
          { text: "Five", feedback: "Five reviews have been run. This site only had data for the last two." }
        ]
      }
    },
    {
      id: "log", title: "Before the next review",
      say: ["A first amber flag on small numbers. You decide to raise it with the site's monitor and look again in a month."],
      guide: { text: "Documenting a review, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/cmp-documentation.html#documenting-cm-review" },
      ask: {
        question: "What must exist before you close this review?",
        choices: [
          { text: "Nothing: amber needs no record", feedback: "Then next month nobody knows the flag was seen, or what was decided about it." },
          { text: "A written note of the signal, what you decided and why, and when it will be looked at again", right: true, feedback: "The record is what makes next month's review a follow-up and not a fresh start. Where it is kept is set by the study's monitoring plan." },
          { text: "A request to close the site", feedback: "Far too much. One amber flag on five participants is a question." },
          { text: "A change to the threshold, so the flag goes away", feedback: "The threshold is set in the plan before the data is seen. It is not moved to quiet a flag." }
        ]
      }
    },
    {
      id: "june", title: "A month later",
      advance: { date: "2012-06-30", after_days: 1 },
      do: [{ open: { kind: "trend", metric: "Analysis_kri0001", settings: { site: "SITE9432" } } }],
      checks: [
        { read: "review", is: 6 },
        { read: "last.y", is: 6 },
        { read: "last.x", is: 347 },
        { read: "last.score", is: -1.11 },
        { read: "last.flag", is: -1 },
        { read: "in_a_row", is: 2 }
      ],
      say: ["It is the day after the sixth review. Start with the signals you already have open, before anything new. Site 9432 now has 6 adverse events in 347 days. Its score has moved from -1.45 to -1.11."],
      guide: { text: "Signals raised at an earlier review, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/review-cycle.html#if-signals-were-raised-during-prior-cm-review-cycles" },
      ask: {
        question: "The score moved toward the line. What does that tell you?",
        choices: [
          { text: "The signal is resolved", feedback: "It is still past -1, so it is still amber. Nothing has been resolved." },
          { text: "The site is getting worse", feedback: "The score moved toward zero, not away from it." },
          { text: "It is amber for a second review running; the move is small, on small numbers", right: true, feedback: "Three more events in a month is closer to the study's rate, but a handful of events moves this score a lot. The signal stays open." },
          { text: "Nothing: scores cannot be compared between reviews", feedback: "They can. The score is worked out the same way each month, which is what makes a trend readable." }
        ]
      }
    },
    {
      id: "deviations", title: "Something new at the same site",
      do: [{ open: { kind: "trend", metric: "Analysis_kri0003", settings: { site: "SITE9432" } } }],
      checks: [
        { read: "review", is: 6 },
        { read: "reviews.length", is: 3 },
        { read: "reviews.0.y", is: 0 },
        { read: "reviews.1.y", is: 0 },
        { read: "last.y", is: 0 },
        { read: "last.x", is: 347 },
        { read: "last.score", is: -2.52 },
        { read: "last.flag", is: -1 },
        { read: "flagged", is: 1 }
      ],
      say: ["This is another metric: minor protocol deviations. Site 9432 has recorded none at any review: 0 in 67 days, 0 in 191, and now 0 in 347. This month it is amber for the first time, at -2.52. The limit for this metric is -2."],
      guide: { text: "Non-important protocol deviation rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-non-ipd-rate.html" },
      ask: {
        question: "The site's count has not changed: it is still zero. Why is it flagged only now?",
        choices: [
          { text: "The threshold was changed this month", feedback: "It was not. The limit has been -2 at every review." },
          { text: "Other sites recorded fewer deviations", feedback: "The study's rate fell a little this month, which makes a zero less surprising, not more. What grew is this site's time on study." },
          { text: "Zero is more surprising over 347 days than over 67", right: true, feedback: "At the study's rate, 67 days would give about 2 deviations and 347 about 7. The longer a site goes with none, the further it sits from what is expected." },
          { text: "It is an error in the chart", feedback: "The sum is deviations over days on study, and both are as recorded." }
        ]
      }
    },
    {
      id: "july", title: "The third review",
      advance: { date: "2012-07-31", after_days: 1 },
      do: [{ open: { kind: "trend", metric: "Analysis_kri0001", settings: { site: "SITE9432" } } }],
      checks: [
        { read: "review", is: 7 },
        { read: "reviews.length", is: 4 },
        { read: "last.y", is: 10 },
        { read: "last.x", is: 565 },
        { read: "last.flag", is: -1 },
        { read: "in_a_row", is: 3 }
      ],
      say: ["Another month on. Site 9432 has 10 adverse events in 565 days, and its score is about -1.5: further from the line than a month ago."],
      guide: { text: "Site level review, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/review-cycle.html#country-and-site-level-review" },
      ask: {
        question: "How many reviews in a row has site 9432 now been amber on its adverse event rate?",
        choices: [
          { text: "One", feedback: "Count the amber dots at the end of the line: May, June and July." },
          { text: "Two", feedback: "June and July, and May before them." },
          { text: "Three", right: true, feedback: "May, June and July. One amber month can be chance. Three in a row is harder to put down to chance, though each review counts the earlier months again, so they are not three separate looks." },
          { text: "Four", feedback: "It has four dots, but the first, at 30 April, was inside the limit." }
        ]
      }
    },
    {
      id: "cleared", title: "A flag that went away",
      do: [{ open: { kind: "trend", metric: "Analysis_kri0003", settings: { site: "SITE9432" } } }],
      checks: [
        { read: "review", is: 7 },
        { read: "last.y", is: 2 },
        { read: "last.x", is: 565 },
        { read: "last.flag", is: 0 },
        { read: "flagged", is: 1 },
        { read: "in_a_row", is: 0 }
      ],
      say: ["Minor deviations again. The site has now recorded its first two, in 565 days, and it is no longer flagged on this metric."],
      ask: {
        question: "The deviation flag has cleared. What do you make of it?",
        choices: [
          { text: "The site is fine now: close both signals", feedback: "The adverse event flag is three reviews old and has not cleared." },
          { text: "The flag was a mistake all along", feedback: "Zero in 347 days was unusual when it was flagged. It was a fair question to ask." },
          { text: "Note that it cleared and why it might have; the adverse event signal stays open", right: true, feedback: "Two deviations may mean the site has started recording them, or may be chance. It does not answer the adverse event question, which is the older one." },
          { text: "A flag that clears should be hidden from the record", feedback: "The record keeps what was seen and when, including what went away." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ open: { kind: "trend", metric: "Analysis_kri0001", settings: { site: "SITE9432" } } }],
      checks: [{ read: "in_a_row", is: 3 }, { read: "last.flag", is: -1 }],
      say: ["Back on adverse events: amber at three reviews in a row, never red."],
      guide: { text: "Investigating a signal, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ae-rate.html#investigate-signals" },
      ask: {
        question: "What do you do today?",
        choices: [
          { text: "Wait for it to turn red", feedback: "It has not gone away in three reviews, and waiting adds months of thin safety data." },
          { text: "Close the site", feedback: "Nothing here is a finding. A low rate has innocent explanations too." },
          { text: "Escalate as the plan says: a check of source records for unrecorded events, and a conversation with the site about how it collects them", right: true, feedback: "A signal that persists is taken a step further, and the step is written down. The check settles it either way: retraining if events were missed, a note in the file if the site is simply quiet." },
          { text: "Drop the site's data from the safety tables", feedback: "Data is not dropped on a flag, and that is not the monitor's call." }
        ]
      }
    }
  ],
  summary: {
    say: ["You followed one signal through three monthly reviews:"],
    points: [
      "A review starts with the signals already open, before anything new.",
      "Site 9432 was amber on its adverse event rate in May, June and July. The score wobbled, but never came back inside the limit.",
      "A second flag, on minor deviations, appeared in June and cleared in July. A count of zero grows more unusual the longer it lasts.",
      "Each month's decision was written down, so the next review could pick it up.",
      "Nothing you chose changed the data: the simulator does not act on a monitor's decision. In a real study, the point of escalating is that it does."
    ],
    links: [{ text: "The review cycle, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/review-cycle.html" }]
  }
});
