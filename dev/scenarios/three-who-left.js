/* Scenario: Three who left.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed site
   8554 to lose participants, and the simulator keeps no record of why anyone left a site, so the case names no
   reason and the player is never told one. Three of ten can be chance. The simulator does not act on anything the
   player decides; the case says so. It is about reading a flag that rests on very few people, and knowing what the
   chart cannot show. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's review of 31 July 2012, the seventh
   and last review of the study. `checks` lists the facts the text leans on; the engine tests them against the
   review before step 1, and a step's own `checks` when that step has opened another chart. It does not go on if
   one fails.

   gsm scores a site on this metric only once three of its participants have left the study (the Metrics table's
   "Numerator >= 3"). The rule is pinned from the drawn chart's own copy of the metric's settings (AccrualThreshold 3,
   AccrualMetric "Numerator"), and the text also shows it by cases: site 8554 scored at 3, unscored at 2 a month
   earlier, and site 2956 unscored at 2.

   The metric's thresholds (2 and 3, the high side only) are pinned the same way (Threshold "2,3"). The text gives
   no threshold number.

   Reviews are cumulative. What was added between the review of 30 June (review 6) and this one, from the study file:
   site 8554 went from 2 of 8 to 3 of 10, so one more participant left and two more enrolled; the study went from
   6 of 66 to 8 of 81, so two more left and fifteen more enrolled. The case says only that the third person at site
   8554 left in that month, which is true of these increments. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "three-who-left",
  title: "Three who left",
  line: "Risk-based monitoring · discontinuation · six questions",
  minutes: 6,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the seventh monthly risk review, the last one in this study.",
    "One site has turned amber on how many of its participants have left the study. Work out what the flag rests on, what the chart cannot tell you, and where to look next."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-07-31", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0006" },
  checks: [
    // The limits (amber at 2, red at 3, the high side only) and the rule of three, as the drawn chart carries them.
    { read: "scatterChart.data.config.Threshold", is: "2,3" },
    { read: "scatterChart.data.config.AccrualThreshold", is: 3 },
    { read: "scatterChart.data.config.AccrualMetric", is: "Numerator" },
    { read: "review", is: 7 },
    { read: "points.length", is: 11 },
    { read: "scored", is: 1 },
    { read: "high", is: 1 },
    { read: "low", is: 0 },
    { read: "numerator", is: 8 },
    { read: "denominator", is: 81 },
    { point: "SITE8554", read: "y", is: 3 },
    { point: "SITE8554", read: "x", is: 10 },
    { point: "SITE8554", read: "score", is: 2.25 },
    { point: "SITE8554", read: "flag", is: 1 },
    { point: "SITE8554", read: "in_a_row", is: 1 },
    // The largest site: 2 of 19, no score.
    { point: "SITE2956", read: "y", is: 2 },
    { point: "SITE2956", read: "x", is: 19 },
    { point: "SITE2956", read: "score", is: null },
    { point: "SITE2956", read: "flag", is: null },
    // A site the same size as 8554: 1 of 10, no score.
    { point: "SITE806", read: "y", is: 1 },
    { point: "SITE806", read: "x", is: 10 },
    { point: "SITE806", read: "flag", is: null },
    // Of the nine unscored sites other than 2956: three where one has left (806 above, 4544, 9432) and six where none has.
    { point: "SITE4544", read: "y", is: 1 },
    { point: "SITE9432", read: "y", is: 1 },
    { point: "SITE189", read: "y", is: 0 },
    { point: "SITE5716", read: "y", is: 0 },
    { point: "SITE5754", read: "y", is: 0 },
    { point: "SITE6414", read: "y", is: 0 },
    { point: "SITE7015", read: "y", is: 0 },
    { point: "SITE8926", read: "y", is: 0 },
    // Every site's enrolled count, so "the study's largest site" (2956, 19) is pinned.
    { point: "SITE189", read: "x", is: 1 },
    { point: "SITE4544", read: "x", is: 3 },
    { point: "SITE5716", read: "x", is: 13 },
    { point: "SITE5754", read: "x", is: 3 },
    { point: "SITE6414", read: "x", is: 8 },
    { point: "SITE7015", read: "x", is: 3 },
    { point: "SITE8926", read: "x", is: 3 },
    { point: "SITE9432", read: "x", is: 8 }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["One point per site. Across: the participants the site has enrolled. Up: how many of them have left the study. The curved lines are the limits above the study's own rate. Only the high side is flagged on this metric."],
      guide: { text: "Study discontinuation, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-study-discontinuation.html" },
      ask: {
        question: "How many sites are flagged on this metric?",
        choices: [
          { text: "None", feedback: "One point is amber. Hover the points to see each site and its numbers." },
          { text: "1", right: true, feedback: "Site 8554 is amber, on the high side. It is also the only site with a score at all: the other 10 have a point but no score." },
          { text: "10", feedback: "Ten sites have no score, which is not the same as a flag. One site is flagged." },
          { text: "11", feedback: "Eleven sites are on the chart. Only one of them is flagged." }
        ]
      }
    },
    {
      id: "unscored", title: "Why the others have no score",
      do: [{ ring: [{ participant: "SITE2956" }] }],
      say: ["Site 2956 is ringed. It is the study's largest site, with 19 participants enrolled, and 2 of them have left. gsm gives it no score. Of the nine other unscored sites, three have had one participant leave, and six have had none."],
      ask: {
        question: "Why does site 2956 have no score?",
        choices: [
          { text: "gsm scores a site on this metric only once three of its participants have left, and two have left here", right: true, feedback: "Below three, gsm does not score the site at all. Site 2956 has a point on the chart and no score." },
          { text: "Its rate is close to the study's, so there is nothing to score", feedback: "A site close to the study's rate still gets a score, near zero. No score means gsm did not work one out." },
          { text: "It has too few participants", feedback: "It has the most: 19. What it lacks is a third participant who has left." },
          { text: "Its data has not arrived", feedback: "Its numbers are on the chart: 2 of 19. They are there; they are just not scored." }
        ]
      }
    },
    {
      id: "three", title: "Three out of ten",
      do: [{ ring: [{ participant: "SITE8554" }] }],
      say: ["Site 8554 is ringed: 3 of its 10 participants have left the study. Across the study, 8 of 81 have left, about 1 in 10."],
      ask: {
        question: "At the study's rate, about how many would you expect to have left site 8554?",
        // 8 / 81 x 10 = 0.99, from numerator 8, denominator 81 and the site's x of 10, all pinned above.
        choices: [
          { text: "About 1", right: true, feedback: "10 participants at about 1 in 10 is about 1. Three have left. The flag rests on a difference of two people." },
          { text: "About 3", feedback: "That is how many have left. At about 1 in 10, 10 participants would give about 1." },
          { text: "About 8", feedback: "That is the whole study's count, across 81 participants." },
          { text: "None", feedback: "The study's rate is not zero: 8 of 81 have left. At that rate, 10 participants would give about 1." }
        ]
      }
    },
    {
      id: "month", title: "When the flag appeared",
      do: [{ open: { kind: "trend", metric: "Analysis_kri0006", settings: { site: "SITE8554" } } }],
      checks: [
        { read: "review", is: 7 },
        { read: "reviews.length", is: 5 },
        // Every review before the last has no score: the chart draws those dots at zero.
        { read: "reviews.0.score", is: null },
        { read: "reviews.1.score", is: null },
        { read: "reviews.2.score", is: null },
        { read: "reviews.3.y", is: 2 },
        { read: "reviews.3.x", is: 8 },
        { read: "reviews.3.score", is: null },
        { read: "reviews.3.flag", is: null },
        { read: "last.y", is: 3 },
        { read: "last.x", is: 10 },
        { read: "last.score", is: 2.25 },
        { read: "last.flag", is: 1 },
        { read: "flagged", is: 1 },
        { read: "in_a_row", is: 1 }
      ],
      say: ["This chart shows the site's score at every review, with site 8554 as the line. Before the last review the site had no score, and the chart draws a review with no score at zero. A month earlier, 2 of its 8 participants had left. Now 3 of 10 have left, and it is scored for the first time."],
      ask: {
        question: "What changed between the two reviews to make the flag appear?",
        choices: [
          { text: "A third participant left, so gsm scored the site for the first time", right: true, feedback: "The signal is one person newer than it was a month ago. Before that person left, there was no score to flag." },
          { text: "The site's score has been rising for months", feedback: "The line sits flat at zero and then jumps, but the flat part is reviews with no score, drawn at zero. There was no score to rise." },
          { text: "The limits were changed this month", feedback: "Nothing on the chart points to that. What changed is the site's count: one more participant left." },
          { text: "Other sites lost fewer participants", feedback: "The other sites have no scores to compare. The change is at site 8554: one more participant left." }
        ]
      }
    },
    {
      id: "weigh", title: "What three can mean",
      do: [{ open: { kind: "kri", metric: "Analysis_kri0006" } }, { ring: [{ participant: "SITE8554" }] }],
      checks: [
        { point: "SITE8554", read: "y", is: 3 },
        { point: "SITE8554", read: "x", is: 10 },
        { point: "SITE8554", read: "flag", is: 1 },
        { point: "SITE8554", read: "score", is: 2.25 },
        { read: "scored", is: 1 }
      ],
      say: ["Back on the site chart, with site 8554 ringed. Three of ten is more than the one you would expect. It is also three people."],
      ask: {
        question: "What can you say about site 8554 from this flag?",
        choices: [
          { text: "More participants have left than expected, which may be chance; it is a question, not a finding", right: true, feedback: "Three of ten can happen by chance at a small site. The flag says to look, not what you will find." },
          { text: "The site has a retention problem", feedback: "Too strong. Two people more than expected is not enough to conclude anything; it is enough to ask." },
          { text: "It is the worst site in the study on this metric", feedback: "It is the only one with a score. The others are unscored, so they cannot be ranked against it." },
          { text: "Its score of 2.25 means twice as many left as expected", feedback: "The score is not a ratio. It says how far the site sits above the study's rate, allowing for its size. The counts are plainer: 3 left where about 1 was expected." }
        ]
      }
    },
    {
      id: "reasons", title: "Where the reasons are",
      say: ["The chart counts who has left. It does not say why each one left, when, or whether the reasons have anything in common. Each participant's own records hold the reason written down when they left the study."],
      ask: {
        question: "Where do you look next, and for what?",
        choices: [
          { text: "In the three participants' records: the reason each one left and when, and whether any reason repeats", right: true, feedback: "That is where the reasons are, and the look is small: three records. It is worth it even on small numbers. A participant who leaves gives the study no more visit data, and reasons that repeat are worth catching early." },
          { text: "On this chart: hover the site for more detail", feedback: "The chart holds counts only: who enrolled and who left. It has no reasons to show." },
          { text: "At next month's chart, to see whether the score holds", feedback: "This is the study's last review, and a later chart would still hold only counts. The reasons are in the participants' records." },
          { text: "Nowhere yet: three is too few to look into", feedback: "Three is too few to conclude anything, not too few to look. Each participant who leaves gives the study no more visit data." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a flag that rests on three people:"],
    points: [
      "Site 8554 was the only site scored on study discontinuation: gsm scores a site only once three of its participants have left.",
      "The other sites were unscored, which is not the same as fine.",
      "3 of 10 had left where about 1 was expected. The flag appeared the month the third one left.",
      "The chart counts who left. Why each one left is in their records, and that is where to look next.",
      "Nothing you chose changed the data: the simulator does not act on a monitor's decision. This study is simulated, and nobody designed site 8554 to lose participants."
    ],
    links: [{ text: "Study discontinuation, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-study-discontinuation.html" }]
  }
});
