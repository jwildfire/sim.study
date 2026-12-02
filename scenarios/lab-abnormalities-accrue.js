/* Scenario: Too few to score.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed site
   806 to behave this way, and the simulator keeps no record of why a site differs. The chart counts lab samples,
   not participants: nobody has counted how many participants site 806's abnormal samples come from, and the case
   says so. It claims nothing about the participants' health or about the study drug. The simulator does not act on
   anything the player decides; the case says so. It is about reading a chart where most sites have no score yet.
   Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's reviews of 31 May, 30 June and
   31 July 2012. Two steps move the clock on a month (`advance`). `checks` lists the facts the text leans on; the
   engine tests them before step 1, and a step's own `checks` against the chart that step opens. It does not go on
   if one fails.

   gsm scores a site on this metric only once it has 10 abnormal samples, and flags it amber past a score of 2. Both
   settings are pinned from the chart's own copy of the metric (scatterChart.data.config: AccrualThreshold 10,
   AccrualMetric "Numerator", Threshold "2,3"). The checks also pin what shows the rule at work: at review 5 every
   unscored site has fewer than 10 and the one scored site has 16; at review 7 site 8554 has 9 and no score, and
   site 5716 has 14 and a score.

   Second pass (2 December 2026). A second reader found that the first draft's story was wrong: site 806 did not
   stand out in May. Reviews are cumulative, so the story is told from what each month ADDED (this review minus the
   last, from the dump of every review; each side of each difference is pinned in this file):
     June (review 6 - review 5): site 806 added 15-8 = 7 abnormal samples in 594-423 = 171 (4.09%, "about 4%");
       the study added 58-42 = 16 in 4812-3569 = 1243 (1.29%, "about 1.3%"). That month made the flag.
     July (review 7 - review 6): site 806 added 21-15 = 6 in 799-594 = 205 (2.93%, "about 2.9%"); the study added
       87-58 = 29 in 6306-4812 = 1494 (1.94%, "about 1.9%"). July's review shares 594 of its 799 samples with June's.
     May (review 5 - review 4), not in the text: site 806 added 4 in 137; the study 12 in 1286.
   May's own 8 in 423 would have scored inside the limits (about 1.4, by the reader's sum), but the chart gives no
   score for an unscored site, so the text says only that by the end of May all its samples together gave a rate
   above the study's, on 8 abnormal samples, too few to score.

   Sums the text gives as "about" (both numbers in each are pinned):
     review 5: site 806, 8/423 = 1.89%, "about 1.9%"; study, 42/3569 = 1.18%, "about 1.2%".
     review 6: site 806 expected 58/4812*594 = 7.2, "about 7".
     review 7: site 806 expected 87/6306*799 = 11.0, "about 11"; site 8554 expected 87/6306*803 = 11.1, "about 11".

   The guide link is to the {gsm} Guide's page on this metric (link only; none of its text is used). */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "lab-abnormalities-accrue",
  title: "Too few to score",
  line: "Risk-based monitoring · lab abnormalities by site · seven questions",
  minutes: 7,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the fifth monthly risk review. You are reading one metric: how often each site's lab samples come back graded 3 or worse.",
    "Most sites on this chart have no score at all. Work out why, what that does and does not tell you, and what to ask. You will follow one site through three reviews, a month apart.",
    "One thing to know first: the simulator does not act on your decisions. What the next review shows is the same whatever you choose."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-05-31", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0005" },
  checks: [
    { read: "review", is: 5 },
    { read: "points.length", is: 8 },
    { read: "scored", is: 1 },
    { read: "high", is: 0 },
    { read: "low", is: 0 },
    { read: "numerator", is: 42 },
    { read: "denominator", is: 3569 },
    { point: "SITE2956", read: "y", is: 16 },
    { point: "SITE2956", read: "x", is: 1414 },
    { point: "SITE2956", read: "flag", is: 0 },
    { point: "SITE806", read: "y", is: 8 },
    { point: "SITE806", read: "x", is: 423 },
    { point: "SITE806", read: "flag", is: null },
    { point: "SITE806", read: "score", is: null },
    // Every other site is under ten and unscored.
    { point: "SITE5716", read: "y", is: 5 },
    { point: "SITE5716", read: "x", is: 735 },
    { point: "SITE5716", read: "flag", is: null },
    { point: "SITE5754", read: "y", is: 0 },
    { point: "SITE5754", read: "flag", is: null },
    { point: "SITE6414", read: "y", is: 5 },
    { point: "SITE6414", read: "flag", is: null },
    { point: "SITE7015", read: "y", is: 0 },
    { point: "SITE7015", read: "flag", is: null },
    { point: "SITE8554", read: "y", is: 6 },
    { point: "SITE8554", read: "flag", is: null },
    { point: "SITE9432", read: "y", is: 2 },
    { point: "SITE9432", read: "flag", is: null },
    // The metric's own settings, as gsm gave them to the chart.
    { read: "scatterChart.data.config.AccrualThreshold", is: 10 },
    { read: "scatterChart.data.config.AccrualMetric", is: "Numerator" },
    { read: "scatterChart.data.config.Threshold", is: "2,3" }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: [
        "One point per site. Across: all the lab samples taken there. Up: how many of those samples were graded 3 or worse on a standard severity scale, which is what \"grade 3+\" means. Both are counts of samples, not of participants: one participant gives many samples.",
        "The curved lines are the limits above the study's own rate. On this metric only a high rate is flagged. Hover a point to see its numbers."
      ],
      ask: {
        question: "How many of the 8 sites has gsm given a score on this metric?",
        choices: [
          { text: "All 8", feedback: "Every site has a point, but a point is not a score. Hover them: only one has a score." },
          { text: "1", right: true, feedback: "Only site 2956, with 16 abnormal samples in 1,414. The other seven have a point but no score, and so no flag either way." },
          { text: "None", feedback: "One site has a score: site 2956, with 16 abnormal samples in 1,414." },
          { text: "2", feedback: "Only one. Hover the points: just site 2956 has a score." }
        ]
      }
    },
    {
      id: "why", title: "Why no score",
      do: [{ ring: [{ participant: "SITE806" }] }],
      say: ["Site 806 is ringed. It has 8 abnormal samples in 423, a point on the chart, and no score."],
      guide: { text: "Grade 3+ lab abnormality rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-lab-rate.html" },
      ask: {
        question: "Why has gsm not scored site 806?",
        choices: [
          { text: "Its rate matches the study's, so there is nothing to score", feedback: "A site is scored whatever its rate. What holds the score back is how many abnormal samples it has." },
          { text: "It has fewer than ten abnormal samples, and gsm waits for ten before it scores a site on this metric", right: true, feedback: "It has 8. A rate built on a handful of events swings a lot with each new one, so gsm waits until a site has ten." },
          { text: "It has too few lab samples in all", feedback: "Site 5716 has 735 samples and no score either. What gsm counts before it scores is the abnormal ones." },
          { text: "Its data has not arrived", feedback: "Its numbers are there: 8 abnormal samples in 423. Hover its point." }
        ]
      }
    },
    {
      id: "silent", title: "What no flag says",
      do: [{ ring: [{ participant: "SITE806" }] }],
      say: ["Site 806 has 8 abnormal samples in 423. Across the whole study there are 42 in 3,569."],
      ask: {
        question: "Site 806 is not flagged. What does that tell you about it?",
        choices: [
          { text: "Its rate is fine", feedback: "No flag here means no score, not a good score. What you can read is its counts: 8 in 423, about 1.9%, against the study's 42 in 3,569, about 1.2%." },
          { text: "Nothing either way: it has not been scored", right: true, feedback: "Not scored is neither fine nor a hidden problem: it is too few to say. Read its counts: by the end of May, all its samples together gave a rate above the study's, about 1.9% against about 1.2%, on 8 abnormal samples, too few to score. One month can move that a lot either way." },
          { text: "It has a safety problem", feedback: "Far too strong. Eight samples is a handful, and the chart counts samples, not people." },
          { text: "Its rate is below the study's", feedback: "It is above: 8 in 423 is about 1.9%, and the study's 42 in 3,569 is about 1.2%." }
        ]
      }
    },
    {
      id: "june", title: "A month later",
      advance: { date: "2012-06-30", after_days: 1 },
      do: [{ open: { kind: "kri", metric: "Analysis_kri0005" } }, { ring: [{ participant: "SITE806" }] }],
      checks: [
        { read: "scatterChart.data.config.Threshold", is: "2,3" },
        { read: "review", is: 6 },
        { read: "points.length", is: 10 },
        { read: "scored", is: 2 },
        { read: "high", is: 1 },
        { read: "numerator", is: 58 },
        { read: "denominator", is: 4812 },
        { point: "SITE806", read: "y", is: 15 },
        { point: "SITE806", read: "x", is: 594 },
        { point: "SITE806", read: "score", is: 2.51 },
        { point: "SITE806", read: "flag", is: 1 },
        { point: "SITE806", read: "in_a_row", is: 1 }
      ],
      say: ["It is the day after the sixth review. Two of the 10 sites now have a score. Site 806, ringed, has 15 abnormal samples in 594 and is amber, at 2.51: past the limit of 2. At the study's rate, 58 in 4,812, its 594 samples would give about 7.", "A month ago it had 8 in 423."],
      ask: {
        question: "Site 806 went from no score to amber in one month. What happened?",
        choices: [
          { text: "It was high all along, and scoring it showed that", feedback: "Partly. Through May it ran above the study's rate, but on 8 abnormal samples, too few to score. June's 7 in 171 new samples is what carried it past 2." },
          { text: "It passed ten, and June alone added 7 abnormal samples in 171 new ones", right: true, feedback: "Seven in 171 is about 4%. Across the study, June added 16 in 1,243, about 1.3%. That one month is what pushed it past 2. The flag is mostly a question about June's samples." },
          { text: "Something went wrong at the site in June", feedback: "The chart shows counts, not causes. June's samples were high; whether that is a few participants or many, or chance, it cannot say." },
          { text: "The chart's limits were changed this month", feedback: "They were not: the same limits are used at every review." }
        ]
      }
    },
    {
      id: "july", title: "The third review",
      advance: { date: "2012-07-31", after_days: 1 },
      do: [{ open: { kind: "kri", metric: "Analysis_kri0005" } }, { ring: [{ participant: "SITE806" }] }],
      checks: [
        { read: "review", is: 7 },
        { read: "points.length", is: 11 },
        { read: "scored", is: 3 },
        { read: "high", is: 1 },
        { read: "numerator", is: 87 },
        { read: "denominator", is: 6306 },
        { point: "SITE806", read: "y", is: 21 },
        { point: "SITE806", read: "x", is: 799 },
        { point: "SITE806", read: "score", is: 2.25 },
        { point: "SITE806", read: "flag", is: 1 },
        { point: "SITE806", read: "in_a_row", is: 2 }
      ],
      say: ["Another month on. Site 806 has 21 abnormal samples in 799, where the study's rate, 87 in 6,306, would give about 11. It is amber for the second review in a row, at 2.25.", "Each review counts everything since the study began. A month ago it had 15 in 594."],
      ask: {
        question: "How much does this second amber add to the first?",
        choices: [
          { text: "Twice the evidence: two reviews, two flags", feedback: "The two reviews share 594 of the 799 samples. It is largely one finding seen twice." },
          { text: "Less than it looks: 594 of its 799 samples were already counted in June", right: true, feedback: "July itself added 6 abnormal samples in 205, about 2.9%, where the study added 29 in 1,494, about 1.9%. Above the study's month, but less so than June. Look at what each month adds, not only at the run of colors." },
          { text: "It shows things at the site got worse", feedback: "Its score went down, from 2.51 to 2.25, and July's new samples were less unusual than June's." },
          { text: "Nothing: July's review counts only July", feedback: "It counts everything since the study began, which is why June's samples are still in it." }
        ]
      }
    },
    {
      id: "counts", title: "Read the counts, not only the colors",
      do: [{ ring: [{ participant: "SITE8554" }, { participant: "SITE806" }] }],
      checks: [
        { point: "SITE8554", read: "y", is: 9 },
        { point: "SITE8554", read: "x", is: 803 },
        { point: "SITE8554", read: "flag", is: null },
        { point: "SITE8554", read: "score", is: null },
        { point: "SITE5716", read: "y", is: 14 },
        { point: "SITE5716", read: "flag", is: 0 }
      ],
      say: ["Three of the 11 sites have a score this month. Site 8554 is ringed beside site 806. It has about as many samples, 803, but 9 abnormal ones, and still no score."],
      ask: {
        question: "Most points on this chart have no score. How do you read them?",
        choices: [
          { text: "No score means fine", feedback: "It means not scored yet: too few abnormal samples to say, either way." },
          { text: "Leave them until gsm scores them", feedback: "A site under ten can still be read by its counts. They say little on a handful of samples, but they are there before any color." },
          { text: "By their counts: no score means too few to score, so look at the numbers", right: true, feedback: "Site 8554's 9 in 803 is close to the 11 or so the study's rate would give, so nothing stands out there. Not scored is neither fine nor a hidden problem; the counts tell you which way it leans." },
          { text: "Treat each of them as amber until it is scored", feedback: "That would flag sites on nothing. Reading the counts is for asking questions, not for making flags of your own." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ ring: [{ participant: "SITE806" }, { participant: "SITE8554" }] }],
      checks: [{ point: "SITE806", read: "in_a_row", is: 2 }, { point: "SITE806", read: "y", is: 21 }, { point: "SITE8554", read: "flag", is: null }],
      say: ["Site 806 is amber at two reviews, on samples that are mostly the same: 21 abnormal where about 11 were expected. Site 8554, ringed too, is still not scored. You are writing up this metric for the review."],
      guide: { text: "Investigating this metric, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-lab-rate.html" },
      ask: {
        question: "What goes in your write-up?",
        choices: [
          { text: "Site 806: count from the lab listing how many participants its 21 abnormal samples come from, and pass that to the medical monitor. The unscored sites: read by their counts, not cleared", right: true, feedback: "The chart counts samples, so the first question is about people: one or two participants with repeated results is a different picture from many with one each. You can count that yourself. And not scored means too few to say, not fine." },
          { text: "Site 806 is amber; every site with no score is fine", feedback: "Not scored means fewer than ten abnormal samples: too few to say, not a clean result." },
          { text: "Site 806's participants are sicker than the rest; tell the site", feedback: "The chart cannot show that. It counts samples, and a few participants with repeated results give the same picture as many with one each." },
          { text: "Ask to see which treatment site 806's participants are on", feedback: "Safety is reviewed blinded, and that is not the monitor's call. A count of samples is not a finding about the study drug." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a chart where most sites have no score:"],
    points: [
      "gsm waits until a site has ten abnormal samples before it scores it on this metric. Below that, a point has no score and no flag.",
      "Not scored is neither fine nor a hidden problem: it is too few to say. Read such a site by its counts. By the end of May, all of site 806's samples together gave a rate above the study's, about 1.9% against about 1.2%, on 8 abnormal samples: too few to score.",
      "June added 7 abnormal samples in 171 new ones at site 806. That month made the flag: 2.51, amber at once.",
      "July's second amber shares 594 of its 799 samples with June's. Each review counts everything since the start, so look at what each month added.",
      "The chart counts samples, not people. How many participants they come from is the first question, counted from the lab listing; the medical review is the medical monitor's.",
      "Nothing you chose changed the data: the simulator does not act on a monitor's decision. Nobody designed site 806 to differ, and the simulator keeps no record of why it does."
    ],
    links: [{ text: "Grade 3+ lab abnormality rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-lab-rate.html" }]
  }
});
