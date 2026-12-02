/* The course: the guided cases in the order they are taught, and where each topic is written up.

   The second half follows the order of the {gsm} Guide, Gilead's job aid for central monitors
   (https://github.com/Gilead-Public/gsm.guide). This file links to the guide's pages and copies none of its text or
   pictures: every word here was written for Sim Study, by an agent, and has NOT been reviewed by anyone who runs
   risk-based monitoring. A topic with no `scenario` has no case yet; the page says so and gives the link alone.

   An item is { scenario: a case's id } or { title, guide: an https address }, or both. */
SimStudy.course({
  format: "sim.study/course/1",
  title: "Training",
  line: "Guided cases, in the order they are taught",
  notice: "Synthetic data. Teaching, not advice.",
  status: "Draft wording, not reviewed.",
  say: [
    "Each case is one study stopped on one day, one chart and about six questions. Start anywhere; the numbers are the order we would teach them in.",
    "What you finish is remembered in this browser only."
  ],
  source: { before: "Guide links open ", text: "the {gsm} Guide", href: "https://gilead-public.github.io/gsm.guide/", after: ", a job aid for central monitors, in a new tab. Sim Study is not part of the guide and is not endorsed by its authors." },
  sections: [
    {
      title: "Reading safety charts",
      say: "Charts a safety reviewer opens first. These are not from the guide.",
      items: [{ scenario: "hys-law-first-look" }, { scenario: "ae-explorer-first-read" }, { scenario: "lab-boxes-over-time" }, { scenario: "events-before-day-one" }]
    },
    {
      title: "Central monitoring: the ground rules",
      say: "What is measured, what is written down, and the monthly round.",
      items: [
        { title: "Kinds of analysis: risk indicators, statistical monitoring and tolerance limits", guide: "https://gilead-public.github.io/gsm.guide/pages/analysis-types.html" },
        { title: "The monitoring plan and what gets documented", guide: "https://gilead-public.github.io/gsm.guide/pages/cmp-documentation.html" },
        { title: "Reading a risk indicator chart", scenario: "read-the-chart", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-review.html" }
      ]
    },
    {
      title: "Risk indicators, one at a time",
      say: "One row for each indicator the guide covers.",
      items: [
        { title: "Adverse event reporting rate", scenario: "quiet-site", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-ae-rate.html" },
        { title: "Serious adverse event reporting rate", scenario: "rare-event-low-flag", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-sae-rate.html" },
        { title: "Non-important protocol deviation rate", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-non-ipd-rate.html" },
        { title: "Important protocol deviation rate", scenario: "big-site-deviations", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-ipd-rate.html" },
        { title: "Grade 3+ lab abnormality rate", scenario: "lab-abnormalities-accrue", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-lab-rate.html" },
        { title: "Study discontinuation", scenario: "three-who-left", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-study-discontinuation.html" },
        { title: "Treatment discontinuation", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-treatment-discontinuation.html" },
        { title: "Query rate", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-query-rate.html" },
        { title: "Delayed query resolution", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-delayed-query.html" },
        { title: "Delayed data entry", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-delayed-data-entry.html" },
        { title: "Data change rate", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-data-change-rate.html" },
        { title: "Screen failure rate", guide: "https://gilead-public.github.io/gsm.guide/pages/kri-screen-failure.html" }
      ]
    },
    {
      title: "Quality tolerance limits",
      items: [{ title: "Limits set for the whole study", guide: "https://gilead-public.github.io/gsm.guide/pages/qtls.html" }]
    },
    {
      title: "The monthly round",
      say: "One site followed over several reviews. Best taken after the cases above.",
      items: [{ title: "The review cycle, month by month", scenario: "review-cycle", guide: "https://gilead-public.github.io/gsm.guide/pages/review-cycle.html" }]
    }
  ]
});
