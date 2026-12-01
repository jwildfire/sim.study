/* Scenario: A site that reports too few adverse events.

   Every word the player reads about the case is in this file. The wording was drafted by an agent and has NOT yet
   been reviewed by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody
   designed this site to under-report. The simulator (gsm.datasim) makes some sites differ from the rest at random and
   keeps no record of which, so no one can say whether this gap is one of those or plain chance. The case is about
   how to read the flag and what to do when you do not know. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's review of 31 May 2012. `checks` lists
   the facts the text leans on; the engine tests them against the review before step 1 and does not start if one fails. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "site-under-reporting",
  title: "A site that reports too few adverse events",
  line: "Risk-based monitoring · the adverse event rate by site · six questions",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the fifth monthly risk review. Eight sites have enrolled 57 participants between them.",
    "The review has flagged two sites amber on their adverse event rate, and both are on the low side. Work out what that means, and decide what the study team does about it."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0001" },
  checks: [
    { read: "review", is: 5 },
    { read: "points.length", is: 8 },
    { read: "scored", is: 6 },
    { read: "low", is: 2 },
    { read: "high", is: 0 },
    { read: "numerator", is: 178 },
    { read: "denominator", is: 3670 },
    { point: "SITE8554", read: "y", is: 15 },
    { point: "SITE8554", read: "x", is: 451 },
    { point: "SITE8554", read: "flag", is: -1 },
    { point: "SITE8554", read: "in_a_row", is: 3 },
    { point: "SITE9432", read: "y", is: 3 },
    { point: "SITE9432", read: "x", is: 191 },
    { point: "SITE9432", read: "flag", is: -1 },
    { point: "SITE9432", read: "in_a_row", is: 1 }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["One point per site. Across: the days its participants have spent on the study. Up: the adverse events it has reported. The curved lines are where a site would sit if it reported at the study's own rate, and the limits around that. A point outside the inner limits is amber; outside the outer ones, red."],
      ask: {
        question: "How many sites are flagged at this review?",
        choices: [
          { text: "None", feedback: "Two points are amber. Hover a point to see its site and its numbers." },
          { text: "2", right: true, feedback: "Two amber, none red. Two more sites are too new to score: under 30 participant-days." },
          { text: "6", feedback: "Six sites were scored. Two of the six were flagged." },
          { text: "8", feedback: "Eight sites are on the chart. Two are flagged." }
        ]
      }
    },
    {
      id: "low", title: "What a low flag means",
      do: [{ ring: [{ participant: "SITE8554" }, { participant: "SITE9432" }] }],
      say: ["The two flagged sites are ringed. Both sit below the line: fewer events than their days on study would predict."],
      ask: {
        question: "What does a low flag on the adverse event rate tell you?",
        choices: [
          { text: "The site has reported fewer events than expected, and under-reporting is one possible reason", right: true, feedback: "The flag says the count is low. It does not say why. Finding out why is the monitor's job." },
          { text: "The site's participants are safer, which is good news", feedback: "Perhaps. But events that happen and are not recorded look exactly the same on this chart." },
          { text: "The site is hiding events", feedback: "Too strong. A low count has several innocent explanations, and chance is one of them." },
          { text: "Nothing: only high rates matter", feedback: "A missing event is a safety problem too: nobody reviews an event that was never reported." }
        ]
      }
    },
    {
      id: "expect", title: "How big is the gap",
      do: [{ ring: [{ participant: "SITE8554" }] }],
      say: ["Site 8554 is ringed: 15 events in 451 participant-days. Across the study there are 178 events in 3,670 participant-days, which is about 4.9 events per 100 days."],
      ask: {
        question: "At the study's rate, about how many events would you expect from site 8554?",
        choices: [
          { text: "About 15", feedback: "That is what it reported. At 4.9 per 100 days, 451 days gives more." },
          { text: "About 22", right: true, feedback: "451 days at 4.9 per 100 is about 22. The site reported 15: seven short." },
          { text: "About 45", feedback: "Too many. 451 days at 4.9 per 100 days is about 22." },
          { text: "About 178", feedback: "That is the whole study's count." }
        ]
      }
    },
    {
      id: "history", title: "One flag or a pattern",
      do: [{ ring: [{ participant: "SITE8554" }, { participant: "SITE9432" }] }],
      say: ["This is the third monthly review in a row to flag site 8554 low. Site 9432 is flagged for the first time, on 3 events in 191 participant-days."],
      ask: {
        question: "What does the history add?",
        choices: [
          { text: "A small gap that comes back three months running is less likely to be chance than a first flag on three events", right: true, feedback: "With 3 events, one more report moves site 9432 a long way. Site 8554's gap is smaller but it has lasted." },
          { text: "Nothing: each review stands alone", feedback: "The reviews share most of their data, but a flag that persists as the data grows is still worth more than one that has just appeared." },
          { text: "Site 9432 matters more, because its score is further from zero", feedback: "Its score is lower, but it rests on three events. Keep watching it." }
        ]
      }
    },
    {
      id: "why", title: "Other explanations",
      say: ["Before anyone calls the site, think about what else could give a low count."],
      ask: {
        question: "Which of these could explain it with no under-reporting at all?",
        choices: [
          { text: "The site's participants happen to have had fewer events: chance, on small numbers", right: true, feedback: "Always possible, and the limits on the chart are there to allow for it. Amber means unusual, not impossible." },
          { text: "The site has enrolled a lot of participants", feedback: "The rate already allows for that: it is events per day on study." },
          { text: "The drug works better at this site", feedback: "The arms are blinded, and how well the drug works is not what this chart measures." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ ring: [{ participant: "SITE8554" }] }],
      say: ["Site 8554 is ringed. It is amber, not red, and has been for three reviews."],
      ask: {
        question: "What does the study team do?",
        choices: [
          { text: "Ask the site's monitor to check source records against the events reported, and look again at the next review", right: true, feedback: "A check sized to the signal. If the records match, the flag was chance; if they do not, you have found it early." },
          { text: "Close the site to enrollment", feedback: "Too much for an amber flag with an innocent explanation still open." },
          { text: "Nothing until it turns red", feedback: "Three reviews in a row is enough to ask a question. Waiting costs events you can no longer recover." },
          { text: "Tell the site to report more events", feedback: "You want accurate reporting, not more of it. Ask how events are collected; do not set a target." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a low flag on the adverse event rate:"],
    points: [
      "The chart compares each site with the study's own rate, allowing for how long its participants have been on study.",
      "Low is a signal too: site 8554 reported 15 events where about 22 were expected.",
      "A flag that lasts three reviews counts for more than a first flag on three events.",
      "The flag says the count is low, not why. Chance is always one answer.",
      "This study is simulated, and nobody designed site 8554 to under-report. The simulator keeps no record of why a site differs, so the answer here is unknown, as it is in a real review before the check."
    ],
    links: [{ text: "gsm.kri, the open-source package that works out the metric", href: "https://github.com/Gilead-Public/gsm.kri" }]
  }
});
