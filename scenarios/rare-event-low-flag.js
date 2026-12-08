/* Scenario: A low flag on a rare event.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed site
   5716 to behave this way, and the simulator keeps no record of why a site differs. It does not act on anything the
   player decides either: what the next review shows is the same whatever was chosen. The case says so. It is about
   how little a low flag says when the event is rare and the site is new. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's reviews of 29 February and 31 March
   2012. One step moves the clock on a month (`advance`). `checks` lists the facts the text leans on; the engine
   tests them against the chart before step 1, and a step's own `checks` against the chart that step opens. It does
   not go on if one fails.

   Sums in the text, from pinned numbers only:
   - Review 2: study 4 serious events in 358 days, about 1.1 per 100 days. Site 5716's 47 days at that rate:
     4 / 358 * 47 = 0.53, "about half an event".
   - Review 3: study 14 in 1,035 days. Site 5716's 211 days at that rate: 14 / 1035 * 211 = 2.85, "about 3".

   Month-by-month increments (reviews count everything since the study began; review 3 minus review 2):
   - Site 5716: 0/47 -> 5/211, so +5 serious events in +164 days. All five entered the count after review 2.
   - Study: 4/358 -> 14/1035, so +10 events in +677 days.
   The text says only that the five are new to the count. Whether they began after 29 February or are late entries
   of earlier events is not something the case's charts can show, so the case tells the player to check it and
   does not say which. Thresholds on this metric, pinned from the drawn chart: -2,-1,2,3 (amber low at -1). */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "rare-event-low-flag",
  title: "A low flag on a rare event",
  line: "Risk-based monitoring · serious adverse events by site · seven questions",
  minutes: 6,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the second monthly risk review, and the study is young. Three sites have data so far, and all three are scored.",
    "One of them is amber on its serious adverse event rate, on the low side. Work out how much that flag can tell you, and what to do about it. Then you will see the next review.",
    "One thing to know first: the simulator does not act on your decisions. What the next review shows is the same whatever you choose."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-02-29", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0002" },
  checks: [
    { read: "review", is: 2 },
    { read: "points.length", is: 3 },
    { read: "scored", is: 3 },
    { read: "low", is: 1 },
    { read: "high", is: 0 },
    { read: "numerator", is: 4 },
    { read: "denominator", is: 358 },
    { point: "SITE5716", read: "y", is: 0 },
    { point: "SITE5716", read: "x", is: 47 },
    { point: "SITE5716", read: "score", is: -1.14 },
    { point: "SITE5716", read: "flag", is: -1 },
    { point: "SITE5716", read: "in_a_row", is: 1 },
    { point: "SITE806", read: "flag", is: 0 },
    { point: "SITE2956", read: "flag", is: 0 },
    // The limits as gsm drew them: red low, amber low, amber high, red high.
    { read: "scatterChart.data.config.Threshold", is: "-2,-1,2,3" }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["This is the serious adverse event rate by site. One point per site. Across: the days its participants have spent on the study. Up: the serious adverse events it has recorded. A point outside the inner limits is amber; outside the outer ones, red."],
      guide: { text: "Serious adverse event reporting rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-sae-rate.html" },
      ask: {
        question: "How many sites are flagged on this metric, and on which side?",
        choices: [
          { text: "None", feedback: "One point is amber. Hover a point to see its site and its numbers." },
          { text: "One, on the low side", right: true, feedback: "Site 5716 is amber, on the low side: fewer serious events than its days on study would predict. The other two sites are inside the limits." },
          { text: "One, on the high side", feedback: "The amber point is on the low side, not the high side. Low means fewer events than expected." },
          { text: "All three", feedback: "Three sites were scored. Only one of them is flagged." }
        ]
      }
    },
    {
      id: "meaning", title: "What low would mean",
      do: [{ ring: [{ participant: "SITE5716" }] }],
      say: ["Site 5716 is ringed: 0 serious adverse events in 47 days on study. Its score is -1.14. On this metric the amber limit on the low side is a score of -1, and red is -2. So a low flag comes easily here: -1.14 is just past the line."],
      ask: {
        question: "If a low flag like this pointed at a real problem, what would the problem be?",
        choices: [
          { text: "Serious events that happened were not recorded", right: true, feedback: "That is the worry behind any low flag on events: an event nobody wrote down is an event nobody reviews. Whether that is happening here is a separate question." },
          { text: "The site's participants are sicker than the rest", feedback: "Sicker participants would push the count up, not down." },
          { text: "The study drug is safer at this site", feedback: "A site's count does not measure the drug. And a low count is not good news until you know it is complete." },
          { text: "Too many events in the rest of the study", feedback: "The limits are drawn around the study's own rate. The flag says this site is below it, not that the others are wrong." }
        ]
      }
    },
    {
      id: "expect", title: "How many would you expect",
      do: [{ ring: [{ participant: "SITE5716" }] }],
      say: ["Across the study there are 4 serious adverse events in 358 days on study: about 1.1 per 100 days. Serious events are rare. Site 5716 has 47 days."],
      ask: {
        question: "At the study's rate, about how many serious events would 47 days give?",
        choices: [
          { text: "About half of one", right: true, feedback: "47 days at about 1.1 per 100 days is about half an event. The site recorded none." },
          { text: "About 4", feedback: "That is the whole study's count, over 358 days. This site has 47 of them." },
          { text: "About 5", feedback: "Too many. 47 days at about 1.1 per 100 days is well under one event." },
          { text: "About 47", feedback: "That is the site's days on study, not its events." }
        ]
      }
    },
    {
      id: "zero", title: "What zero tells you",
      say: ["About half an event expected, and none recorded."],
      ask: {
        question: "What does a count of zero tell you here?",
        choices: [
          { text: "That events are going unrecorded", feedback: "Too strong. With about half an event expected, zero is what you would see most often, even at a site that records everything." },
          { text: "Very little: zero is the most likely count, even at a site doing everything right", right: true, feedback: "When less than one event is expected, no events at all is the commonest result. The flag is real arithmetic on a very small number." },
          { text: "That the site is the safest in the study", feedback: "Zero in 47 days says almost nothing about safety either way." },
          { text: "That the chart is wrong", feedback: "The chart is right: 0 in 47 days is below the study's rate. The question is how much that is worth." }
        ]
      }
    },
    {
      id: "decide", title: "Decide at this review",
      say: ["It is still the day after the second review. Site 5716 is amber for the first time, on 0 events where about half of one was expected."],
      guide: { text: "Serious adverse event reporting rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-sae-rate.html" },
      ask: {
        question: "What do you do today?",
        choices: [
          { text: "Send a monitor to check the site's source records", feedback: "A visit is far more than this signal can carry. Half an event expected is not enough to say anything is missing." },
          { text: "Note the flag and the reason it is weak, and look again at the next review", right: true, feedback: "The flag is written down, so next month's review can pick it up. Nobody is sent on a count this small." },
          { text: "Ask the site to report more serious events", feedback: "You want complete recording, not more of it. And nothing here says the recording is incomplete." },
          { text: "Ignore it and keep no record", feedback: "A weak flag is still recorded. Without a note, next month nobody knows it was seen." }
        ]
      }
    },
    {
      id: "march", title: "A month later",
      advance: { date: "2012-03-31", after_days: 1 },
      do: [{ open: { kind: "kri", metric: "Analysis_kri0002" } }, { ring: [{ participant: "SITE5716" }] }],
      checks: [
        { read: "review", is: 3 },
        { read: "low", is: 0 },
        { read: "high", is: 0 },
        { read: "numerator", is: 14 },
        { read: "denominator", is: 1035 },
        { point: "SITE5716", read: "y", is: 5 },
        { point: "SITE5716", read: "x", is: 211 },
        { point: "SITE5716", read: "score", is: 1.46 },
        { point: "SITE5716", read: "flag", is: 0 },
        { point: "SITE5716", read: "in_a_row", is: 0 }
      ],
      say: ["It is the day after the third review. Site 5716 is ringed. It now has 5 serious adverse events in 211 days, where the study's rate (14 in 1,035 days) would give about 3. Its score is 1.46, inside the limits. No site is flagged on this metric this month."],
      ask: {
        question: "What do you make of site 5716 now?",
        choices: [
          { text: "A new problem: too many serious events", feedback: "A score of 1.46 is inside the limits, so 5 where about 3 were expected raises no flag." },
          { text: "Proof that the site was hiding events last month", feedback: "The counts cannot say that. Zero in 47 days was a likely result for any site. The events' start dates are what would show whether any belong to February." },
          { text: "Not flagged either way; check the five events' start dates, then close the note", right: true, feedback: "All five are new to the count since the last review. Before closing, a monitor checks when they began: events that started after the last review fit a site recording as it goes; events from February entered late would be a question of their own. If they are new, the note is closed with the numbers that closed it." },
          { text: "The site changed what it does because of the flag", feedback: "Nobody was sent, and the simulator does not act on decisions. The counts show what was recorded, not why." }
        ]
      }
    },
    {
      id: "lesson", title: "What the two reviews show",
      say: ["One site, two reviews: 0 events in 47 days and amber, then 5 in 211 days and not flagged. The number that told you how to read the first flag was the expected count: about half an event."],
      ask: {
        question: "Next time a site is amber low on a rare event, what do you work out before you read the flag?",
        choices: [
          { text: "How many events the study's rate would give that site; if it is below one, zero is the ordinary result", right: true, feedback: "That one sum sets the weight of the flag. Here it was about half an event, so zero told you almost nothing. Where the same sum gives several events and the site has none, the flag is worth following up." },
          { text: "How long the site has been open", feedback: "Days on study matter, but only once they are turned into events. 47 days of a rare event is under one; 47 days of a common one could be several." },
          { text: "How many other sites are flagged", feedback: "Other sites do not change what this site's count can show. The study's rate and this site's days do." },
          { text: "Nothing: wait a month and see", feedback: "Waiting was the right call here, but because the sum said zero was ordinary. Without the sum you would not know whether waiting was safe." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a low flag on a rare event:"],
    points: [
      "At the second review, site 5716 was amber low on serious adverse events: 0 in 47 days.",
      "Before reading a low flag, work out the expected count: the study's rate times the site's days. Here it was about half an event.",
      "When the expected count is below one, zero is the ordinary result, even at a site recording everything.",
      "The careful answer was to note it and look again, without sending anyone.",
      "On this metric amber starts at a score of -1 on the low side, so a low flag comes easily.",
      "A month later the site had 5 serious events in 211 days, inside the limits. Before closing the note, check that the five began after the last review and were not entered late.",
      "Nothing you chose changed the data: the simulator does not act on a monitor's decision. This study is simulated, and nobody designed site 5716 to behave this way."
    ],
    links: [{ text: "Serious adverse event reporting rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-sae-rate.html" }]
  }
});
