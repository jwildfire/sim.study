/* Scenario: How to read a risk chart.

   Every word the player reads about the case is in this file. The wording is an agent's draft and has NOT been
   reviewed by anyone who runs risk-based monitoring. Everything is synthetic: the study is simulated. Nobody designed
   any site to screen differently, and the simulator (gsm.datasim) keeps no record of why a site differs. The chart
   counts screen failures; it shows no reasons for them, and the case says none. It is the first monitoring case: it
   teaches how to read gsm's chart of one metric by site, before any case about a particular problem. It asks for no
   decision. Teaching material; not advice.

   The numbers are those of the pilot study file with the key below, at gsm's review of 30 April 2012 (review 4), on
   Screen Failure Rate (Analysis_kri0012). `checks` lists the facts the text leans on, the chart's own axis titles and
   thresholds among them; the engine tests them against the review before step 1 and does not go on if one fails.

   Worked numbers in the text, each from two pinned values:
   - study: 19 of 64 failed = 29.7%, written "about 30%" (numerator 19, denominator 64)
   - site 806: 6 of 11 = 54.5%, written "about 55%"; "almost twice" the study's rate is 54.5 / 29.7 = 1.84
   - site 806 expected at the study's rate: 11 x 19 / 64 = 3.27, written "about 3"
   - site 2956: 4 of 20 = 20% */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "read-the-chart",
  title: "How to read a risk chart",
  line: "Risk-based monitoring · reading one metric's chart by site · six questions",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not been reviewed yet.",
  story: [
    "You are the central monitor on the pilot study. It is the day after the fourth monthly risk review.",
    "Before you look for problems, learn to read the chart every review is built on. You will read one metric, the screen failure rate: of the people a site screened, how many did not get into the study."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-04-30", after_days: 1 },
  chart: { kind: "kri", metric: "Analysis_kri0012" },
  checks: [
    { read: "review", is: 4 },
    { read: "metric", is: "Screen Failure Rate" },
    { read: "points.length", is: 6 },
    { read: "scored", is: 6 },
    { read: "low", is: 0 },
    { read: "high", is: 0 },
    { read: "numerator", is: 19 },
    { read: "denominator", is: 64 },
    // The chart's own axis titles and thresholds, as gsm.viz drew them.
    { read: "scatterChart.options.scales.x.title.text", is: "Screened Subjects (Log Scale)" },
    { read: "scatterChart.options.scales.y.title.text", is: "Screen Failures" },
    { read: "scatterChart.data.config.Threshold", is: "-3,-2,2,3" },
    { point: "SITE806", read: "y", is: 6 },
    { point: "SITE806", read: "x", is: 11 },
    { point: "SITE806", read: "score", is: 1.9 },
    { point: "SITE806", read: "flag", is: 0 },
    { point: "SITE2956", read: "y", is: 4 },
    { point: "SITE2956", read: "x", is: 20 },
    { point: "SITE2956", read: "score", is: -1 },
    { point: "SITE2956", read: "flag", is: 0 },
    // "More people than any other site": the next largest site screened 12.
    { point: "SITE5716", read: "x", is: 12 }
  ],
  steps: [
    {
      id: "point", title: "One point, one site",
      say: ["This is gsm's chart of one metric, the screen failure rate, at the fourth review. Each point is one site. Hover a point to see which site it is and its numbers."],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html" },
      ask: {
        question: "How many sites are on this chart?",
        choices: [
          { text: "6", right: true, feedback: "Six points, six sites. All six have screened enough people to get a score at this review." },
          { text: "19", feedback: "19 is how many people failed screening across the study. Count the points: one per site." },
          { text: "64", feedback: "64 is how many people the study has screened. Each point is a site, not a person." },
          { text: "None: the chart shows people", feedback: "Each point is a site, with all the people it screened added up." }
        ]
      }
    },
    {
      id: "axes", title: "Across and up",
      do: [{ ring: [{ participant: "SITE2956" }] }],
      say: [
        "The chart's own labels say what the axes are. Across: \"Screened Subjects (Log Scale)\", the people a site has screened. On a log scale, 1 to 10 takes as much room as 10 to 100, so small sites are not squeezed into a corner. Up: \"Screen Failures\", how many of those people did not get into the study.",
        "Site 2956 is ringed."
      ],
      guide: { text: "Screen failure rate, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-screen-failure.html" },
      ask: {
        question: "Site 2956 is the point furthest to the right. What does that tell you?",
        choices: [
          { text: "It has screened more people than any other site: 20", right: true, feedback: "Across is people screened. Up, it has 4 screen failures: 4 of 20, which is 20%." },
          { text: "It has the most screen failures", feedback: "Failures are read up, not across. Site 2956 has 4; one site sits higher, with 6." },
          { text: "It has the worst screen failure rate", feedback: "Far right means most people screened. The rate is failures out of screened, and site 2956's is 4 of 20, below the study's." },
          { text: "It joined the study last", feedback: "The chart does not show when a site opened. Across is how many people it has screened." }
        ]
      }
    },
    {
      id: "band", title: "The curves",
      do: [{ unring: true }],
      say: ["Across the study, 19 of 64 people screened failed screening, about 30%. The dashed curves are drawn around that rate. Between the two amber curves a site gets no flag. Past an amber curve it is amber; past a red curve it is red. Every point here is green: no site is flagged on this metric at this review."],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html" },
      ask: {
        question: "What does a point between the two amber curves mean?",
        choices: [
          { text: "The site's count is close enough to the study's rate that gsm does not flag it", right: true, feedback: "That is all a green point says: not far enough from the study's rate, for its size, to raise a flag." },
          { text: "The site is screening well", feedback: "Green means no flag, nothing more. The chart compares counts with the study's rate; it does not grade the site." },
          { text: "The site has the study's exact rate", feedback: "Very few sites sit exactly on the study's rate. The space between the curves is wide on purpose." },
          { text: "The site has too few people to judge", feedback: "Every site here has a score, so each one was judged against the curves." }
        ]
      }
    },
    {
      id: "score", title: "Score and flag",
      do: [{ ring: [{ participant: "SITE806" }, { participant: "SITE2956" }] }],
      say: ["Each site gets a score: how far its count is from what the study's rate would give a site of its size. On this metric amber starts at a score of 2 or -2, and red at 3 or -3. The curves are where those scores fall. Two sites are ringed: site 2956 scores -1.0, and site 806, the highest point, scores 1.9."],
      ask: {
        question: "Site 806 scores 1.9. Is it flagged?",
        choices: [
          { text: "No: amber starts at 2, and 1.9 is just short of it", right: true, feedback: "That is why its point sits just under the upper amber curve, and why it is green." },
          { text: "Yes, amber: it is above the study's rate", feedback: "Being above the study's rate is not enough. The flag starts at a score of 2, and site 806 is at 1.9." },
          { text: "Yes, red: it is the highest point", feedback: "Red starts at a score of 3. Height alone is not the test; the score is." },
          { text: "It cannot be told from the score", feedback: "It can: the flag comes straight from the score and the thresholds, 2 and 3 on either side." }
        ]
      }
    },
    {
      id: "small", title: "Almost twice the rate",
      do: [{ ring: [{ participant: "SITE806" }] }],
      say: ["Site 806 is ringed. 6 of its 11 people screened failed, about 55%, almost twice the study's 30%. At the study's rate it would have had about 3."],
      ask: {
        question: "Why is site 806 still inside the band?",
        choices: [
          { text: "11 people is very few, so chance alone can move its count a lot", right: true, feedback: "With 11 people, a few more or fewer failures by luck changes the rate a great deal. So a small site has to be much further from the study's rate before it is flagged. This gap is not big enough, for its size, to tell from chance." },
          { text: "Its rate is close to the study's", feedback: "It is not: about 55% against about 30%. The question is whether a gap that size can be told from chance on 11 people." },
          { text: "Its screen failures had good reasons", feedback: "The chart shows counts, not reasons. Nothing on it says why anyone failed screening." },
          { text: "The chart leaves small sites out", feedback: "Site 806 is on the chart and has a score. Small sites are scored; they just have to be further from the study's rate to be flagged." }
        ]
      }
    },
    {
      id: "read", title: "Read it in one line",
      do: [{ ring: [{ participant: "SITE806" }] }],
      say: ["Put it together for site 806: the point, the two axes, the curves and the flag."],
      guide: { text: "Reading a risk indicator chart, in the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html" },
      ask: {
        question: "Which sentence reads site 806 correctly?",
        choices: [
          { text: "One site. It screened 11 people and 6 failed. It sits inside the amber curves, so it has no flag: the chart cannot yet tell its rate from the study's.", right: true, feedback: "Every part is right. No flag does not mean fine: it means the chart cannot tell yet." },
          { text: "One site. It screened 6 people and 11 failed, so it is red.", feedback: "The axes are the other way round: across is people screened (11), up is failures (6). And it is green, not red." },
          { text: "One site. It has no flag, so its screening is fine.", feedback: "No flag is not the same as fine. Its rate is almost twice the study's; the chart just cannot tell that from chance on 11 people." },
          { text: "One site, flagged amber, with a screening problem.", feedback: "It is not flagged: its score is 1.9, and amber starts at 2. And a flag would be a question, not a finding of a problem." }
        ]
      }
    }
  ],
  summary: {
    say: ["You read gsm's chart of one metric by site:"],
    points: [
      "Each point is a site. Across is what the rate is out of (here, people screened); up is what is counted (screen failures).",
      "The dashed curves are drawn around the study's own rate. Inside the amber curves, no flag; past them, amber; past the red ones, red.",
      "The flag comes from the score: on this metric amber starts at 2 or -2, red at 3 or -3. Site 806 scored 1.9, so it has no flag.",
      "A small site has to be further from the study's rate to be flagged, because chance alone moves a small count a lot.",
      "No flag is not the same as fine. Site 806's rate is almost twice the study's; the chart cannot tell yet whether that is more than chance. The chart shows no reasons, and this study is simulated: nobody designed any site to screen differently."
    ],
    links: [{ text: "gsm.kri, the open-source package that works out the metrics", href: "https://github.com/Gilead-Public/gsm.kri" }]
  }
});
