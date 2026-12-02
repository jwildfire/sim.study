/* Scenario: A quiet site.

   Every word the player reads about the case is in this file. The case was designed by two agents (the choice of
   site and the lesson follow chief.hq's design of 1 December 2026) and has NOT yet been reviewed by anyone who runs
   risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed this site to under-report.
   The simulator (gsm.datasim) makes some sites differ from the rest at random and keeps no record of which, so no
   one can say whether the quiet here is one of those or plain chance. The case is about how to read the flag and
   what to do when you do not know. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's review of 31 May 2012. `checks` lists
   the facts the text leans on; the engine tests them against the review before step 1, and a step's own `checks`
   when that step has opened another chart. It does not go on if one fails. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "quiet-site",
  title: "A quiet site",
  line: "Risk-based monitoring · adverse events by site · six questions",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the fifth monthly risk review. Eight sites have data, and none is red.",
    "Two sites are amber on their adverse event rate, both on the low side. One of them is quiet in more ways than one. Work out which, what the quiet might mean, and what to do about it."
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
    { point: "SITE9432", read: "y", is: 3 },
    { point: "SITE9432", read: "x", is: 191 },
    { point: "SITE9432", read: "flag", is: -1 },
    { point: "SITE9432", read: "in_a_row", is: 1 },
    { point: "SITE8554", read: "y", is: 15 },
    { point: "SITE8554", read: "x", is: 451 },
    { point: "SITE8554", read: "flag", is: -1 },
    { point: "SITE8554", read: "in_a_row", is: 3 },
    { point: "SITE8554", read: "scores.0", is: -1.71 },
    { point: "SITE8554", read: "scores.1", is: -1.51 },
    { point: "SITE8554", read: "scores.2", is: -1.04 },
    { read: "sites.SITE9432.Analysis_kri0002.y", is: 0 },
    { read: "sites.SITE9432.Analysis_kri0002.flag", is: -1 },
    { read: "sites.SITE9432.Analysis_kri0003.y", is: 0 },
    { read: "sites.SITE9432.Analysis_kri0003.flag", is: 0 },
    { read: "sites.SITE8554.Analysis_kri0003.y", is: 12 },
    { read: "sites.SITE8554.Analysis_kri0003.flag", is: 0 }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["One point per site. Across: the days its participants have spent on the study. Up: the adverse events it has recorded. The curved lines are where a site would sit if it reported at the study's own rate, and the limits around that. A point outside the inner limits is amber; outside the outer ones, red."],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html" },
      ask: {
        question: "How many sites are flagged on this metric?",
        choices: [
          { text: "None", feedback: "Two points are amber. Hover a point to see its site and its numbers." },
          { text: "2", right: true, feedback: "Two amber, none red: site 8554 in Foster City and site 9432 in London. Two more sites are too new to score." },
          { text: "6", feedback: "Six sites were scored. Two of the six were flagged." },
          { text: "8", feedback: "Eight sites are on the chart. Two are flagged." }
        ]
      }
    },
    {
      id: "low", title: "What a low rate can mean",
      do: [{ ring: [{ participant: "SITE8554" }, { participant: "SITE9432" }] }],
      say: ["The two flagged sites are ringed. Both sit below the line: fewer events than their days on study would predict. A low adverse event rate looks like good news. A monitor reads it as a question."],
      guide: { text: "Adverse event reporting rate: low outliers, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ae-rate.html#for-low-outliers" },
      ask: {
        question: "What can you say about a site from a low flag alone?",
        choices: [
          { text: "Too early to say: it could be chance, the participants, or events that were not recorded", right: true, feedback: "An amber flag is a question, not a finding. The next step is to look for what would tell those three apart." },
          { text: "Its participants are healthier, which is good news", feedback: "Possible. But events that happened and were never written down look exactly the same on this chart." },
          { text: "The site is hiding events", feedback: "Too strong. Nothing here shows intent, and these are small numbers." },
          { text: "Nothing: only high rates matter", feedback: "A missing event is a safety problem too: nobody reviews an event that was never recorded." }
        ]
      }
    },
    {
      id: "expect", title: "How big is the gap",
      do: [{ ring: [{ participant: "SITE9432" }] }],
      say: ["Site 9432 is ringed: 3 events in 191 participant-days. Across the study there are 178 events in 3,670 participant-days, which is about 4.9 events per 100 days."],
      ask: {
        question: "At the study's rate, about how many events would you expect from site 9432?",
        choices: [
          { text: "About 3", feedback: "That is what it recorded. At 4.9 per 100 days, 191 days gives more." },
          { text: "About 9", right: true, feedback: "191 days at 4.9 per 100 is about 9. The site recorded 3." },
          { text: "About 19", feedback: "Too many. 191 days at 4.9 per 100 days is about 9." },
          { text: "About 178", feedback: "That is the whole study's count." }
        ]
      }
    },
    {
      id: "across", title: "Look across the metrics",
      do: [{ open: { kind: "kri", metric: "Analysis_kri0003" } }, { ring: [{ participant: "SITE9432" }, { participant: "SITE8554" }] }],
      checks: [
        { read: "numerator", is: 101 },
        { read: "denominator", is: 3670 },
        { point: "SITE9432", read: "y", is: 0 },
        { point: "SITE9432", read: "flag", is: 0 },
        { point: "SITE8554", read: "y", is: 12 }
      ],
      say: ["This is another metric: minor protocol deviations by site. The same two sites are ringed; site 9432 is the one on the bottom line. It has recorded none in 191 days, where the study's rate would give about 5. It is not flagged, because the limits for deviations are set wider. It is also amber on serious adverse events, with none recorded."],
      guide: { text: "Non-important protocol deviation rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-non-ipd-rate.html" },
      ask: {
        question: "What does the pattern add?",
        choices: [
          { text: "Low on several things that only exist if staff write them down points at recording", right: true, feedback: "Adverse events and minor deviations are in the data only if someone enters them. Quiet on both is the usual picture of under-reporting. It is still a picture, not proof." },
          { text: "Nothing: each metric is read alone", feedback: "Each flag is worked out alone, but a monitor reads them together." },
          { text: "The site is run very well", feedback: "It might be. No minor deviations at all is unusual, though." },
          { text: "The participants must be healthier", feedback: "Health would not explain the missing minor deviations." }
        ]
      }
    },
    {
      id: "compare", title: "Compare the other amber site",
      do: [{ open: { kind: "kri", metric: "Analysis_kri0001" } }, { ring: [{ participant: "SITE8554" }, { participant: "SITE9432" }] }],
      say: ["Back on adverse events. Site 8554 recorded 15 where about 22 were expected, and this is the third review in a row to flag it. But its score has moved toward the line each time (-1.71, -1.51, -1.04), and it records minor deviations at an ordinary rate: 12 in 451 days."],
      ask: {
        question: "Which site do you look at first?",
        choices: [
          { text: "Site 9432", right: true, feedback: "It is further from the expected rate and quiet on deviations too. Hold one caution: 191 days is not much, so its number can still move a lot in a month." },
          { text: "Site 8554: it has been flagged three times", feedback: "A flag that lasts does count. But this one is fading, and the site records deviations as other sites do." },
          { text: "Neither: amber is not red", feedback: "Amber is where the cheap questions get asked. Waiting for red can mean months of missing data." },
          { text: "Both the same", feedback: "They share a flag, but only one of them is quiet everywhere." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ ring: [{ participant: "SITE9432" }] }],
      say: ["Site 9432 is ringed. It is amber, not red, on small numbers."],
      guide: { text: "Investigating a signal, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ae-rate.html#investigate-signals" },
      ask: {
        question: "What do you do today?",
        choices: [
          { text: "Ask the site's monitor to check source records for unrecorded events at the next visit, and ask the site how it collects adverse events", right: true, feedback: "A check sized to the signal, and it settles it either way: retraining if events were missed, a note in the file if the site is simply quiet." },
          { text: "Close the site to enrollment", feedback: "Far too much. Nothing here is a finding yet." },
          { text: "Leave its data out of the analysis", feedback: "No. Data is not dropped on a flag, and that is not the monitor's call." },
          { text: "Tell the site to report more events", feedback: "You want accurate recording, not more of it. Ask how events are collected; do not set a target." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a low flag on the adverse event rate:"],
    points: [
      "The chart compares each site with the study's own rate, allowing for how long its participants have been on study.",
      "Low is a signal too: site 9432 recorded 3 events where about 9 were expected.",
      "What made it stand out was the pattern: quiet on adverse events, serious events and minor deviations, all things staff must write down.",
      "The answer was a targeted source check and a conversation, no more.",
      "This study is simulated, and nobody designed site 9432 to under-report. The simulator keeps no record of why a site differs, so the cause here is unknown, as it is in a real review before the check. Carry on playing and watch the site at the next review."
    ],
    links: [{ text: "gsm.kri, the open-source package that works out the metrics", href: "https://github.com/Gilead-Public/gsm.kri" }]
  }
});
