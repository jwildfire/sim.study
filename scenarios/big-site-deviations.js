/* Scenario: An early excess crosses the line.

   Every word the player reads about the case is in this file. It was written by an agent and has NOT been reviewed
   by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed site
   2956 to record more important deviations than the others, and the simulator keeps no record of why a site
   differs. The chart counts deviations; it does not say which kinds, which participants or which procedures, so the
   case does not say the site is badly run. The simulator does not act on anything the player decides, and the
   summary says so. The case is about reading a flag at a large site, which can come from a modest excess, and
   about a cumulative score, which can cross a line after the excess behind it has stopped (here: has not continued in the last three months). Teaching material; not
   advice.

   The numbers are those of the pilot study file with the key below, at gsm's review of 31 July 2012, the seventh
   and last review the study reaches. `checks` lists the facts the text leans on; the engine tests them before
   step 1, and a step's own `checks` when that step has opened another chart. It does not go on if one fails.

   Sums the text rounds, each from pinned numbers:
   - Expected at site 2956 at the study's rate: 116 / 7,686 x 2,726 = 41.1, "about 41". 54 - 41 = 13 "more".
   - Expected at site 5754: 116 / 7,686 x 131 = 1.98, "about 2".
   - Site 2956's share of the study's days: 2,726 / 7,686 = 0.35, "about a third".
   - The other sites together: 116 - 54 = 62 deviations in 7,686 - 2,726 = 4,960 days. At their rate, 2,726 days
     would give 62 / 4,960 x 2,726 = 34.1, "about 34".
   - 54 / 41.1 = 1.31, "about a third more than 41".

   Month by month (each review's count minus the last one's, from the study file's reviews; site 2956 against the
   other sites together, deviations / days):
     Feb 11/227 v 4/87; Mar 10/333 v 12/344; Apr 10/433 v 8/653; May 6/539 v 13/1010; Jun 4/561 v 11/1252;
     Jul 5/589 v 14/1614. In January site 2956 was the only site (8 in 44 days, score 0).
   The text uses two blocks of these, each pinned in the "trend" step:
   - Up to review 4 (30 April): site 39 in 1,037 days; the other five sites 2+12+6+1+3 = 24 in 31+483+290+67+213
     = 1,084 days (sites 6414, 5716, 806, 9432, 8554). About 3.8 per 100 days against 2.2.
   - Reviews 5 to 7: site 54 - 39 = 15 in 2,726 - 1,037 = 1,689 days (0.89 per 100); the others 62 - 24 = 38 in
     4,960 - 1,084 = 3,876 days (0.98 per 100): "about the same rate" (15 against about 16.6 expected: within noise).
   - The study's own rate fell too: 39 + 24 = 63 in 1,037 + 1,084 = 2,121 days at the fourth review (about 3 per 100
     days), 116 in 7,686 now (about 1.5 per 100).
   - The site's first 44 days gave 8; its last month, 54 - 49 = 5 in 2,726 - 2,137 = 589 days; June 49 - 45 = 4 in
     2,137 - 1,576 = 561 days.
   The other sites' counts at review 4 are read from the trend chart's own rows (gsm.viz keeps every review's rows
   in `timeSeries.data._results_`, newest review first). If gsm.viz orders them differently, the checks fail and the
   case does not start: it never shows a wrong number. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "big-site-deviations",
  title: "An early excess crosses the line",
  line: "Risk-based monitoring · a large site's cumulative score · six questions",
  minutes: 6,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the seventh monthly risk review, and you are reading the important protocol deviation rate: deviations that could affect participants' safety or the study's results.",
    "One site has turned amber on it. It is the study's biggest site. Work out how far over the line it is, how it got there, and what to ask next.",
    "The simulator does not act on your decisions: nothing you choose changes the data."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-07-31", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0004" },
  checks: [
    { read: "review", is: 7 },
    { read: "points.length", is: 11 },
    { read: "scored", is: 10 },
    { read: "high", is: 1 },
    { read: "low", is: 0 },
    { read: "numerator", is: 116 },
    { read: "denominator", is: 7686 },
    // The limits the text gives (amber at 2 or -2, red at 3 or -3), as the drawn chart carries them.
    { read: "scatterChart.data.config.Threshold", is: "-3,-2,2,3" },
    { point: "SITE2956", read: "y", is: 54 },
    { point: "SITE2956", read: "x", is: 2726 },
    { point: "SITE2956", read: "score", is: 2.1 },
    { point: "SITE2956", read: "flag", is: 1 },
    { point: "SITE2956", read: "in_a_row", is: 1 },
    { point: "SITE5754", read: "y", is: 0 },
    { point: "SITE5754", read: "x", is: 131 },
    { point: "SITE5754", read: "score", is: -1.47 },
    { point: "SITE5754", read: "flag", is: 0 },
    { point: "SITE189", read: "x", is: 1 },
    { point: "SITE189", read: "flag", is: null },
    { point: "SITE189", read: "score", is: null },
    // "The study's biggest site": every other site has fewer days on study than 2,726.
    { read: "sites.SITE5716.Analysis_kri0004.x", is: 1551 },
    { read: "sites.SITE8554.Analysis_kri0004.x", is: 962 },
    { read: "sites.SITE806.Analysis_kri0004.x", is: 926 },
    { read: "sites.SITE9432.Analysis_kri0004.x", is: 565 },
    { read: "sites.SITE6414.Analysis_kri0004.x", is: 529 },
    { read: "sites.SITE5754.Analysis_kri0004.x", is: 131 },
    { read: "sites.SITE7015.Analysis_kri0004.x", is: 123 },
    { read: "sites.SITE8926.Analysis_kri0004.x", is: 95 },
    { read: "sites.SITE4544.Analysis_kri0004.x", is: 77 },
    { read: "sites.SITE189.Analysis_kri0004.x", is: 1 }
  ],
  steps: [
    {
      id: "read", title: "Read the chart",
      say: ["One point per site. Across: the days its participants have spent on the study. Up: the important deviations it has recorded. The curved lines are the limits around the study's own rate: how far from it a site of that size can sit before it is flagged. On this metric a site turns amber at a score of 2, or -2, and red at 3, or -3."],
      guide: { text: "Important protocol deviation rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ipd-rate.html" },
      ask: {
        question: "How many sites are flagged on this metric at this review?",
        choices: [
          { text: "None", feedback: "One point is amber, on the high side, far to the right. Hover it to see its numbers." },
          { text: "One, amber on the high side", right: true, feedback: "Site 2956, with 54 important deviations in 2,726 days. No site is red, and none is flagged low." },
          { text: "10", feedback: "Ten sites were scored. One of the ten is flagged." },
          { text: "11", feedback: "Eleven sites are on the chart. One, site 189, has a single day on study and is too new to score." }
        ]
      }
    },
    {
      id: "howfar", title: "How far over",
      do: [{ ring: [{ participant: "SITE2956" }] }],
      say: ["Site 2956 is ringed: 54 important deviations in 2,726 days. Across the study there are 116 in 7,686 days."],
      ask: {
        question: "At the study's rate, about how many would you expect from site 2956, and how far over the line is it?",
        choices: [
          { text: "About 41 expected; its score is 2.1, just past the amber limit of 2", right: true, feedback: "2,726 days at the study's rate gives about 41. The site has 13 more, and its score of 2.1 is only just over the line, which starts at 2. A flag worth a question, not a serious signal. The sum assumes deviations come as often early in the study as late, which, as the next step shows, they do not." },
          { text: "About 54 expected; it is where it should be", feedback: "54 is what it recorded. The study's rate, 116 in 7,686 days, gives about 41 for 2,726 days." },
          { text: "About 20 expected; it is far over the line", feedback: "Too few. The study's rate, 116 in 7,686 days, gives about 41 for 2,726 days, and 54 is only 13 more." },
          { text: "About 41 expected; its score of 2.1 is red", feedback: "Red starts at 3 on this metric. 2.1 is amber, just past the limit of 2." }
        ]
      }
    },
    {
      id: "trend", title: "How it got there",
      do: [{ open: { kind: "trend", metric: "Analysis_kri0004", settings: { site: "SITE2956" } } }],
      checks: [
        { read: "review", is: 7 },
        { read: "reviews.length", is: 7 },
        { read: "reviews.0.y", is: 8 },
        { read: "reviews.0.x", is: 44 },
        { read: "reviews.0.score", is: 0 },
        { read: "reviews.1.score", is: 0.84 },
        { read: "reviews.2.score", is: 1.07 },
        { read: "reviews.3.score", is: 1.38 },
        { read: "reviews.3.y", is: 39 },
        { read: "reviews.3.x", is: 1037 },
        { read: "reviews.4.score", is: 1.35 },
        { read: "reviews.4.y", is: 45 },
        { read: "reviews.4.x", is: 1576 },
        { read: "reviews.5.score", is: 1.78 },
        { read: "reviews.5.flag", is: 0 },
        { read: "reviews.5.y", is: 49 },
        { read: "reviews.5.x", is: 2137 },
        { read: "last.y", is: 54 },
        { read: "last.x", is: 2726 },
        { read: "last.score", is: 2.1 },
        { read: "last.flag", is: 1 },
        { read: "flagged", is: 1 },
        { read: "in_a_row", is: 1 },
        // Every site's rows at every review, newest first. Site 2956 was the only site at the first review: the
        // last row is 31 January and the one before it is 29 February.
        { read: "timeSeries.data._results_.length", is: 43 },
        { read: "timeSeries.data._results_.42.SnapshotDate", is: "2012-01-31" },
        { read: "timeSeries.data._results_.42.GroupID", is: "SITE2956" },
        { read: "timeSeries.data._results_.41.SnapshotDate", is: "2012-02-29" },
        // The six rows of review 4 (30 April) are rows 29 to 34: row 28 is 31 May and row 35 is 31 March.
        { read: "timeSeries.data._results_.28.SnapshotDate", is: "2012-05-31" },
        { read: "timeSeries.data._results_.29.SnapshotDate", is: "2012-04-30" },
        { read: "timeSeries.data._results_.34.SnapshotDate", is: "2012-04-30" },
        { read: "timeSeries.data._results_.35.SnapshotDate", is: "2012-03-31" },
        { read: "timeSeries.data._results_.30.GroupID", is: "SITE2956" },
        { read: "timeSeries.data._results_.29.GroupID", is: "SITE6414" },
        { read: "timeSeries.data._results_.29.Numerator", is: 2 },
        { read: "timeSeries.data._results_.29.Denominator", is: 31 },
        { read: "timeSeries.data._results_.31.GroupID", is: "SITE5716" },
        { read: "timeSeries.data._results_.31.Numerator", is: 12 },
        { read: "timeSeries.data._results_.31.Denominator", is: 483 },
        { read: "timeSeries.data._results_.32.GroupID", is: "SITE806" },
        { read: "timeSeries.data._results_.32.Numerator", is: 6 },
        { read: "timeSeries.data._results_.32.Denominator", is: 290 },
        { read: "timeSeries.data._results_.33.GroupID", is: "SITE9432" },
        { read: "timeSeries.data._results_.33.Numerator", is: 1 },
        { read: "timeSeries.data._results_.33.Denominator", is: 67 },
        { read: "timeSeries.data._results_.34.GroupID", is: "SITE8554" },
        { read: "timeSeries.data._results_.34.Numerator", is: 3 },
        { read: "timeSeries.data._results_.34.Denominator", is: 213 }
      ],
      say: [
        "The same metric at every review, with site 2956 as the line. At the first review it was the only site with data, so its score was 0. Since then its score has gone 0.84, 1.07, 1.38, 1.35, 1.78 and now 2.1.",
        "Each review counts everything since the study began, so look at what the months added. Up to the fourth review, site 2956 recorded 39 deviations in 1,037 days; the other sites together, 24 in 1,084. In the three months since, it added 15 in 1,689 days; the other sites, 38 in 3,876. That is about the same rate."
      ],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html#kri-visualizations" },
      ask: {
        question: "The site's last three months look like the other sites'. Why did its score cross 2 only now?",
        choices: [
          { text: "Something happened at the site this month", feedback: "July added 5 deviations in 589 days, much like June's 4 in 561. Nothing new shows in this month's numbers." },
          { text: "The early excess is still in the pile, and as the pile grows the score is surer of it", right: true, feedback: "Each review adds to one pile, and a bigger pile gives a more precise score. Most of the excess came by the fourth review, and it has not continued in the last three months. The rate the site is compared with has also fallen: about 3 per 100 days across the study at the fourth review (63 in 2,121), about 1.5 now (116 in 7,686), as later days with fewer deviations pile up. So a cumulative score can cross a line after the excess behind it has stopped. It is one pile looked at six times, not six findings in a row." },
          { text: "The site has been getting worse month by month", feedback: "The months say otherwise. Its first 44 days gave 8 deviations; its last 589 days gave 5. Most of its excess came by the fourth review." },
          { text: "The flag is an error", feedback: "It is worked out as the plan says. It answers a question about the whole pile since the start, not about last month." }
        ]
      }
    },
    {
      id: "size", title: "Why a big site flags on a modest excess",
      do: [{ open: { kind: "kri", metric: "Analysis_kri0004" } }, { ring: [{ participant: "SITE2956" }, { participant: "SITE5754" }] }],
      checks: [
        { read: "review", is: 7 },
        { point: "SITE2956", read: "flag", is: 1 },
        { point: "SITE5754", read: "y", is: 0 },
        { point: "SITE5754", read: "x", is: 131 },
        { point: "SITE5754", read: "score", is: -1.47 },
        { point: "SITE5754", read: "flag", is: 0 }
      ],
      say: ["Two sites are ringed. Site 2956 has about 13 more deviations than expected, out of about 41, and it is flagged. Site 5754, on the bottom line, has none at all in 131 days, where about 2 were expected. Its score is -1.47, and it is not flagged."],
      ask: {
        question: "Why is the big site flagged and the small one not?",
        choices: [
          { text: "A count built on many days is precise, so a modest excess stands out; a small count can swing a long way by chance", right: true, feedback: "The score allows for how much a count can wander. A count of about 41 wanders little in proportion to its size, so 54 stands out. A count of about 2 can easily come out as 0." },
          { text: "High flags count and low ones do not", feedback: "Both directions are scored on this metric, with the same limits of 2 and -2." },
          { text: "Site 2956 is further from expected in proportion", feedback: "It is not. 54 is about a third more than 41; 0 is all of 2 missing. The difference is how big the numbers are." },
          { text: "Small sites are left out of the score", feedback: "Site 5754 has a score, -1.47. Only site 189, with one day, is too new to score." }
        ]
      }
    },
    {
      id: "pull", title: "A third of the study",
      do: [{ ring: [{ participant: "SITE2956" }] }],
      checks: [
        { read: "numerator", is: 116 },
        { read: "denominator", is: 7686 },
        { point: "SITE2956", read: "y", is: 54 },
        { point: "SITE2956", read: "x", is: 2726 }
      ],
      say: ["The line each site is measured against is the study's own rate, and site 2956 is part of the study: 2,726 of its 7,686 days, about a third. Take the site out, and the other sites together have 62 important deviations in 4,960 days. At their rate, 2,726 days would give about 34, not 41."],
      ask: {
        question: "What does the site's size do to how its excess looks?",
        choices: [
          { text: "Nothing: the study's rate is the same whoever is in it", feedback: "The study's rate is worked out from every site, this one included. A site this big moves it." },
          { text: "It pulls the study's rate toward its own, so its excess looks smaller than against the other sites alone", right: true, feedback: "Against the study it is 54 where about 41 were expected; against the other sites alone, 54 where about 34. Keep that in mind when a big site sits just over the line." },
          { text: "It makes the excess look bigger than it is", feedback: "The other way round. Its own high count raises the study's rate, which raises what it is expected to have." },
          { text: "It means the flag is wrong", feedback: "The flag is worked out as the plan says. The point is only that a big site's excess is partly hidden in the rate it is compared with." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ ring: [{ participant: "SITE2956" }] }],
      checks: [{ point: "SITE2956", read: "flag", is: 1 }, { point: "SITE2956", read: "score", is: 2.1 }],
      say: ["Site 2956 is ringed: amber for the first time, at 2.1 against a limit of 2. Most of its excess came by the fourth review; for three months its new deviations have come in at about the same rate as the other sites'. The chart counts deviations. It does not say when each one happened, which kinds they are, which participants they belong to, or which procedures they came from."],
      guide: { text: "Important protocol deviation rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ipd-rate.html" },
      ask: {
        question: "A big site's cumulative score has crossed the line after its excess slowed. What do you check first?",
        choices: [
          { text: "Pull the site's list of important deviations with their dates: when the excess happened, and whether a few kinds, procedures or participants account for it", right: true, feedback: "The dates say whether the excess is old or still going on; the kinds say whether it is a few repeating things. An excess that is old, and explained, may leave nothing to fix today. One that is still going on would show in the dates." },
          { text: "Tell the site it is badly run", feedback: "Nothing here shows that. The chart has counts, not reasons, and the score is only just over the line." },
          { text: "Wait for it to turn red", feedback: "The list is already there and cheap to read. A cumulative score can move on old data alone, so waiting for its color tells you little about the site today." },
          { text: "Close the site to enrollment", feedback: "Far too much for a first amber flag just past the limit." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read a high flag at a large site:"],
    points: [
      "Site 2956 recorded 54 important deviations where about 41 were expected. Its score, 2.1, is just past the amber limit of 2.",
      "The score rose over six reviews, with one small dip, but each review adds to the same pile. Most of the excess came by the fourth review; in the three months since, the site's new deviations came in at about the same rate as the other sites'.",
      "A cumulative score can cross a line after the excess has stopped: here it has not continued in the last three months, but the early excess stays in the pile, and the pile grows more precise.",
      "A big site's count is precise, so a modest excess flags it, where a small site needs a large one.",
      "A site this big is also part of the rate it is compared with: against the other sites alone, about 34 would be expected.",
      "The next step is the list behind the count, with dates: when the deviations happened, which kinds, and whether a few procedures or participants account for them. The chart cannot say.",
      "Nothing you chose changed the data: the simulator does not act on a monitor's decision. This study is simulated, and nobody designed site 2956 to differ."
    ],
    links: [{ text: "Important protocol deviation rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-ipd-rate.html" }]
  }
});
