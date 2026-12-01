/* Scenario: First look at a liver signal.

   Every word the player reads about the case is in this file. The wording about what the labs mean was drafted by
   an agent from safety.viz's guide to the Hepatic Safety Explorer and has NOT yet had a clinical review.
   Everything is synthetic: the study is simulated, and the cases are the simulator's own, not a designed story.
   Teaching material about reading a chart; not medical or regulatory advice.

   The numbers are those of the pilot study file with the key below, as it stood on 30 April 2012. `checks` lists
   the facts the text leans on; the engine tests them against the chart before step 1 and does not start if one fails. */
SimStudy.scenario({
  format: "sim.study/scenario/1",
  id: "hys-law-first-look",
  title: "First look at a liver signal",
  line: "Safety review · the hepatic chart · six questions",
  minutes: 5,
  notice: "Synthetic data. Teaching material, not medical advice.",
  // Shown under the notice until the wording has been reviewed; remove this line then.
  status: "Draft wording. It has not had a clinical review yet.",
  story: [
    "You are the safety reviewer on the pilot study. It is the day after the fourth monthly review. 45 participants are enrolled, and the arms are still blinded.",
    "The liver chart shows a few participants in the top-right corner. Work out what that means for one of them, and decide what happens next."
  ],
  study: { id: "preset:cdisc-pilot-protocol", key: "sha256:9e41ba70f50756281cc1d75663231303257bf61c7dcb1eed6bfc0297c5923cd1" },
  stop: { date: "2012-04-30", after_days: 1 },
  chart: { kind: "hepExplorer", fold_controls: true, settings: {} },
  checks: [
    { read: "points.length", is: 45 },
    { read: "quadrants.counts.upper-right", is: 3 },
    { read: "quadrants.counts.lower-right", is: 1 },
    { read: "quadrants.counts.upper-left", is: 1 },
    { point: "S91387", read: "x", is: 60 },
    { point: "S91387", read: "days_x", is: 46 },
    { point: "S91387", read: "days_y", is: 60 },
    { point: "S97427", read: "days_x", is: 60 },
    { point: "S97427", read: "days_y", is: 32 }
  ],
  steps: [
    {
      id: "read", title: "Read the plot",
      say: ["One point per participant. Across: the highest ALT each has had, as a multiple of the upper limit of normal. Up: the highest bilirubin. Two dashed lines cut the plot into four named corners."],
      ask: {
        question: "How many participants are in the \"Possible Hy's Law Range\" corner?",
        choices: [
          { text: "1", feedback: "Look again at the top-right corner, or at the summary table under the chart." },
          { text: "3", right: true, feedback: "Three of 45. The table under the chart counts each corner for you." },
          { text: "5", feedback: "Five are outside the normal corner, but only three are top right." },
          { text: "45", feedback: "That is everyone on the chart. Most sit in the normal corner, bottom left." }
        ]
      }
    },
    {
      id: "corner", title: "What the corner means",
      do: [{ ring: [{ x: [3, null], y: [2, null] }] }],
      say: ["The top-right corner is ringed: ALT above 3 times its limit and bilirubin above 2 times its limit."],
      ask: {
        question: "What does a point in that corner tell you?",
        choices: [
          { text: "The drug has injured this participant's liver", feedback: "Not yet. The corner is a screen. A case counts only when nothing else explains it." },
          { text: "This participant needs a closer look", right: true, feedback: "Both ALT and bilirubin went high at some point. The plot flags the case; it does not diagnose." },
          { text: "The lab made an error", feedback: "Possible, but you cannot tell from here. A repeat sample would say." },
          { text: "Nothing until the study is unblinded", feedback: "Safety review does not wait for unblinding. A flag is reviewed now, blinded." }
        ]
      }
    },
    {
      id: "open", title: "Open a case",
      do: [{ ring: [{ participant: "S91387" }] }],
      say: ["Click the point furthest to the right. It is ringed. That opens the participant's own results over time."],
      wait: { selected: "S91387", other: "That is another participant. The one to open is furthest to the right, inside the ring." },
      show_me: [{ select: "S91387" }],
      ask: {
        question: "This is participant S91387. ALT peaked on day 46 and bilirubin on day 60. Does the timing fit liver injury from a drug?",
        choices: [
          { text: "Yes: ALT rose first and bilirubin followed within a few weeks", right: true, feedback: "That is the pattern to look for. ALT was already 21 times its limit on day 18, when bilirubin was still normal." },
          { text: "No: the peaks are two weeks apart, which is too far", feedback: "Up to about four weeks apart can still be linked. Two weeks is close." },
          { text: "No: bilirubin rose first", feedback: "Check the lines again. ALT moved first." }
        ]
      }
    },
    {
      id: "duct", title: "Rule out a blocked bile duct",
      say: ["Stay with S91387. Look at the R ratio at the head of the panel, and at the alkaline phosphatase (ALP) line and its row in the table."],
      ask: {
        question: "Alkaline phosphatase never passed its upper limit, and the R ratio is 74. What does that suggest?",
        choices: [
          { text: "Injury to liver cells, not a blockage", right: true, feedback: "Alkaline phosphatase under twice its limit, and an R ratio above 5, point to liver-cell injury." },
          { text: "A blocked bile duct", feedback: "A blockage would push alkaline phosphatase up. Here it stayed normal." },
          { text: "It tells you nothing", feedback: "It is one of the four checks in the shortcut. It makes a common other cause less likely." }
        ]
      }
    },
    {
      id: "compare", title: "Compare a second case",
      do: [{ ring: [{ participant: "S97427" }] }, { select: "S97427" }],
      say: ["Now participant S97427, another of the three. ALT went just over 3 times its limit and peaked on day 60. Bilirubin peaked on day 32."],
      ask: {
        question: "Is this case as typical as the first?",
        choices: [
          { text: "Less typical: bilirubin peaked before ALT, and ALT only just crossed the line", right: true, feedback: "It still gets reviewed, but the first case is the stronger signal." },
          { text: "More typical", feedback: "Bilirubin peaking before ALT is not the usual pattern for liver-cell injury." },
          { text: "The same", feedback: "Compare the order of the peaks and how high ALT went." }
        ]
      }
    },
    {
      id: "decide", title: "Decide",
      do: [{ clear: true }, { ring: [{ participant: "S91387" }, { participant: "S97427" }] }],
      say: ["Both cases are ringed on the plot. S91387 is the one furthest to the right."],
      ask: {
        question: "The study is blinded and still enrolling. What do you do about S91387?",
        choices: [
          { text: "Send the case for a full review by liver specialists, and ask the site for more facts", right: true, feedback: "The chart has done its job. The reviewers will want other causes checked: viral hepatitis, alcohol, other medicines." },
          { text: "Unblind the whole study", feedback: "Too much. A case review can be done without unblinding the study team." },
          { text: "Wait for database lock", feedback: "Too slow. A possible Hy's Law case is reviewed when it is seen." },
          { text: "Report that the drug causes liver injury", feedback: "Too soon. One flagged case is a question, not an answer." }
        ]
      }
    }
  ],
  summary: {
    say: ["You ran the four checks of the short evaluation on participant S91387:"],
    points: [
      "ALT above 3 times its limit and bilirubin above 2 times its limit: yes.",
      "The two peaks within four weeks of each other: yes, 14 days apart.",
      "ALT rose before bilirubin: yes.",
      "Alkaline phosphatase under twice its limit: yes.",
      "So the case goes to a full review. The chart flags; the review decides."
    ],
    links: [{ text: "The full guide to the Hepatic Safety Explorer, on safety.viz", href: "https://github.com/jwildfire/safety.viz/blob/main/docs/guides/hep-explorer.md" }]
  }
});
