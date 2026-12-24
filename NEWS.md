# sim.study v0.11.0

**See it:** [Sim Study](https://jwildfire.github.io/sim.study/): press Play and watch the site roofs. Then open the case [Three who left](https://jwildfire.github.io/sim.study/#scenario=three-who-left) for its chart over time.

A site's roof shows its risk color in the Classic city, and a chart over time no longer draws a missing score as 0. Monitoring is ready for study files that carry gsm's results by country, its site risk score and its study limits. No study on the page has those yet.

## What was wrong

- **Gray roofs.** The Classic city, the view the page opens with, left every site's roof gray, whatever gsm's review said.
- **Scores that were not there.** A chart of a metric over time drew a site with no score at 0. On the pilot's study discontinuation rate, 42 of the 43 values drawn were such zeros.
- **One sentence in a case.** "First read of the adverse event table" called nausea the most common event. It is tied with fatigue, at 12 of 57 participants each, and the step now says so.

## What's new

- **Roofs in risk colors.** study.machine 0.3.4 colors a roof green, amber or red by gsm's latest review of the site. The status line and each site's label for a screen reader say the color too. A site gsm has not reviewed stays gray.
- **Only real scores.** A chart over time has a dot or a box only where gsm gave a score. The case "Three who left" used to explain the zeros; two of its texts now describe the one dot that is there. Its questions, answers and checked numbers are the same.
- **Country risk.** For a study file with gsm's country metrics, Monitoring adds a table with a row for each country and a column for each metric. A column head opens gsm.viz's chart by country.
- **Site risk score.** For a file that has it, it is the last column of the site table, from 0 to 100, higher for more risk.
- **Study limits.** For a file with gsm's study limits, a line for each: the study's rate, the limit, and whether it is crossed. gsm's own flag decides that.

## Good to know

- Country risk, the site risk score and study limits show only for a study built with gsm's full results. The built-in pilot and the ready-made studies on study.builder's list were built before that, so none of them shows these parts today. Their Monitoring tab reads as before.
- Roof colors, the news and the counts of red and amber sites come from gsm's site metrics alone, with or without the fuller results.
- The file does not hold a study limit itself. The page works it out with gsm.qtl's formula, from the expected rate in the file and the number of participants.
- gsm also has a metric for each participant. The page does not show it.

## Network and storage

- Nothing new: no new request, font, tracker or storage.
- Every script's version moved to 0.11.0, and the portfolio stylesheet's to 0.3.4. The copied study.machine modules still load at plain addresses, as before. A browser that opened the page in the ten minutes before the update can hold old and new copies side by side. Until the old ones expire, roofs can stay gray, or the page can show its own built-in city, with roofs in risk colors, and none of the views in the View menu.

## Checked

- `node test/browser.mjs`: 553 checks pass, none fail. `node test/browser.mjs --offline`: 560 checks pass, none fail, the portfolio checks included.
- New checks on a small study cut from one built with gsm's full results: the country table, the risk score and the study limits match the file's own rows at each of three reviews, playing forward, going back and jumping. A rate exactly on its limit reads as gsm flags it, HTML in a name shows as text, and the same file without these results shows the site table alone.
- New checks on the pilot: every dot and box on 16 charts over time is a score gsm gave, and the roof colors match the page's own flags at the last review and at an earlier one.
- The side panel of the pilot, and of copies of the 11 ready-made studies, was compared with 0.10.5 through each whole study: Monitoring every day, the other departments and HQ every 15 days. Nothing differs.
- `node test/vendor.mjs`: 71 checks pass. `node test/viz-skill.mjs`: 37 pass. `node test/portfolio.mjs`: 8 tests pass.
- Screenshots at 1280 and 390 wide were looked at by eye: the city and Monitoring on the pilot, and the new parts on a study that has them.

## Not checked

- Real phones and tablets, Safari, Firefox, a screen reader in use, and the copy on GitHub Pages.

# sim.study v0.10.5

**See it:** [Sim Study](https://jwildfire.github.io/sim.study/): in the Study list, pick "CDISC pilot protocol, for monitoring", press Play and open Data cleaning. Then open HQ on the pilot for its protocol.

Data cleaning shows a study's queries, data entry and data changes as they happen. HQ shows what the study's protocol says.

## What was wrong

- **"Nothing to clean".** Data cleaning said a study had no query, data-entry or data-change tables even when it had them. The page looked for date columns those tables do not have, and skipped the tables.

## What's new

- **Queries on the clock.** On a study with these tables, Data cleaning counts queries raised, closed and open now, and draws open queries over time. The building in the city lights up too.
- **Each row on the day it could first exist.** A query counts from the day it was raised, and closes after the age the file gives it. A data entry counts on the day it was entered, not the day of the visit. A data change counts from the entry of its form, and only if the field did change.
- **Which sites sent data.** The Data hub's daily count of sending sites now includes sites that sent only data entry or data changes.
- **Ready for fuller study files.** study.builder is about to add gsm's country and study metrics and a site risk score to its files. The site table keeps to site metrics until those have a place of their own.
- **The protocol on HQ.** For a study built from a protocol: its title, its visit schedule with days and windows, and its objectives and endpoints. It is at the end of the tab. The two long parts are folded, and stay open once opened while the study plays.

## Good to know

- The monitoring study dates every query to one of seven month-ends, so its open-queries line moves in steps. That is how the study was made.
- Rows the file dates after the study's last day are counted on the last day. In the monitoring study that is a big jump: 3,310 queries close and 7,680 data entries arrive on day 182, and open queries fall from 1,658 to 268.
- The pilot has none of these tables, and its Data cleaning tab reads as before. Its protocol gives its title only as LZZT.

## Network and storage

- Nothing new: no new request, font, tracker or storage.
- Every script's version moved to 0.10.5, so a browser fetches them together.

## Checked

- `node test/browser.mjs`: 519 checks pass, none fail. `node test/browser.mjs --offline`: 526 checks pass, none fail, the portfolio checks included.
- New checks on a small study cut from the monitoring study: raised, closed and open queries, data entry and data changes match a separate count on every day, playing forward, going back and jumping. They fail on 0.10.4. Odd values in the file, such as a negative or fractional lag, do not stop the study from opening.
- New checks on the protocol part: the visits match the file, HTML in a title or a visit name shows as text, a study with no protocol shows nothing new, and an opened part stays open, clickable and out of the way of scrolling while the study plays.
- The pilot's Data cleaning tab reads word for word as before.
- `node test/vendor.mjs`: 71 checks pass. `node test/viz-skill.mjs`: 37 pass. `node test/portfolio.mjs`: 8 tests pass.
- Screenshots of both tabs at 1280 and 390 wide were looked at by eye.

## Not checked

- Real phones and tablets, Safari, Firefox, a screen reader in use, and the copy on GitHub Pages.

# sim.study v0.10.4

**See it:** [Sim Study](https://jwildfire.github.io/sim.study/): press the info icon beside the title.

The About panel says what Sim Study is, how it is made and what works so far. The side panel's small charts are drawn again.

## What was wrong

- **Blank charts.** Since 0.7.1 the small charts in the side panel, such as enrollment on Monitoring and adverse events by week on Safety, were empty white boxes.
- Why: building a tab lists the charts to draw. The page emptied that list after building the tab, so nothing was left to draw. It now empties the list first.

## What's new

- **Play first.** Play is near the top of the panel. Beside it, "Try a guided case" opens the Training tab, on a study that has cases.
- **How it is made.** A chart of four steps, Simulate, Build, Draw and Play, names the package behind each and links to it.
- **What works so far.** A table with a row for each department replaces the list of ticks and crosses: what works now, and what does not yet.
- **One name.** The panel and its info icon say Sim Study, where they said simstudy.
- **Narrow panels.** The steps stack one under another when the panel is narrow.

## Network and storage

- Nothing new: no new request, font, tracker or storage. The links open in a new tab.
- Every script's version moved to 0.10.4, so a browser fetches them together.

## Checked

- `node test/browser.mjs`: 491 checks pass, none fail. `node test/browser.mjs --offline`: 498 checks pass, none fail, the portfolio checks included.
- New checks, at 1280 by 800, 768 by 1024 and 390 by 844: the four steps are in order, the table has its five rows, the links open outside the page, and nothing is wider than the panel. The steps are side by side at the two wider sizes and stacked at 390. "Try a guided case" opens Training, and Play closes the panel and starts the clock.
- New checks that every small chart on the Data hub, Monitoring and Safety tabs has something drawn on it. The same measurement on 0.10.1 finds none.
- One older check changed: it expects the info icon's new name.
- `node test/vendor.mjs`: 71 checks pass. `node test/viz-skill.mjs`: 37 pass. `node test/portfolio.mjs`: 8 tests pass.
- Screenshots of the panel at 1280 and 390 wide were looked at by eye.

## Not checked

- Real phones and tablets, Safari, Firefox, a screen reader in use, and the copy on GitHub Pages.

# sim.study v0.10.3

**See it:** [Sim Study's portfolio map](https://jwildfire.github.io/sim.study/#portfolio-view): turn on a layer and use a screen reader on a town.

A screen reader now names each town on the portfolio map by its study first, at every map size and with any layer on.

## What was wrong

- GitHub Copilot's review of 0.10.0 pointed out that a town button was not read by its study's name. 0.10.2 explained it and waited for the fix in study.machine, which has now been released as 0.3.2.
- **Names on the map.** A town button was read to a screen reader as its count (for example "♟ 12") or its plan line on the smallest map, and as the rate badge with a layer on. The study's name came late or not at all.

## What's new

- **Names first.** study.machine 0.3.2 gives each town button a name that starts with its study's name, then its phase, therapeutic area, status, any flag, and its counts. Sim Study's `vendor/` now holds 0.3.2's copy.
- Only one copied file changed in code: `portfolio/portfolio.js`. study.machine's `PROVENANCE.md` changed too, with a note about its own demo page. The 0.3.1 demo page and home card are not copied here.
- Every script's version moved to 0.10.3, and the portfolio stylesheet's to 0.3.2. The copied study.machine modules, `portfolio.js` among them, still load at plain addresses, as before: a browser that opened the map in the ten minutes before the update can keep the old names until its copy expires.

## Network and storage

- Nothing new: the same hosts as 0.10.2, and no new request, font, tracker or storage.

## Checked

- The new browser check in `test/portfolio-browser.mjs`: with the portfolio map open, every town button's label starts with the study's name, at 1280 and 390 pixels wide, with no layer, with the monitoring layer and with the enrollment layer. It also checks the three towns of the made-up list (a missing file, a planned study and a copy). It failed on the 0.3.0 copy, where the button had no name of its own, and passes on 0.3.2.
- `node test/vendor.mjs` now also checks that every study.machine entry is pinned to v0.3.2 (its commit and tree) and that each file's git blob id matches. Every file under `vendor/study.machine/` equals the same path at study.machine's tag v0.3.2.
- `node test/browser.mjs --offline`: 484 checks pass, none fail, the portfolio checks included. `node test/browser.mjs`: 477 pass, none fail. The new name assertions sit inside the existing portfolio checks, so the counts did not change.
- `node test/vendor.mjs`: 71 checks pass (two new). `node test/viz-skill.mjs`: 37 pass. `node test/portfolio.mjs`: 8 tests pass, none fail.

## Not checked

- A screen reader in use. The check reads each button's label (its `aria-label`, which Chromium uses as the button's name); no screen reader was run.
- The smallest of study.machine's four map sizes, apart from the 390 pixel page. The test does not set the map's size directly.
- Real phones and tablets, Safari, Firefox, and the copy on GitHub Pages.

# sim.study v0.10.2

**See it:** [Sim Study's portfolio map](https://jwildfire.github.io/sim.study/#portfolio-view): press Play.

The portfolio map's flags now change on the same day as the study's own panels.

## What was wrong

- GitHub Copilot's review of 0.10.0 raised two points: stale flags and names on the smallest map. A third fault, a late review counted twice, turned up while fixing the first. Each was checked with a test that failed first; the names test is in study.machine.
- **Stale flags.** A study file can hold a monthly review dated after the file's last day. The clock applies such a review on the file's last day, and the study's panels show it then. The portfolio map waited for the review's own date instead. Until then its red and amber flags were a month old. A review dated after the analysis never reached the map at all.
- Why: the portfolio watched for the day of the latest review to match the clock's day. For a late review, those two days are never the same on the day it is applied.
- **A late review counted twice.** The same review was applied a second time when the clock reached its own date, if that date fell before the analysis. The risk review was told twice in the news, the list of reviews held it twice, and the deliverables row counted one review too many.
- Why: the clock's check for a review's own day did not ask whether that review had already been applied.
- **A file the site did not update.** The 0.10.1 site went up with 0.10.0's `views.js`. The only change in that file was its version string, from 0.10.0 to 0.10.1, which left it the same size. The publish step copies a file only when its size or time differs, and here the time matched too. On the live site `views.js` still asked for `views-stage.js` by its 0.10.0 address. The new file was served under it, so only a browser holding the old one for a few minutes was affected.
- **Names on the smallest map.** On the smallest map, a town button is read to a screen reader as its count (for example "♟ 12") or its plan line, not as its study's name. With a layer on, at any size, the rate badge is read first. That is study.machine's code, copied unchanged into `vendor/`, so it is fixed in study.machine, not here.

## What's new

- **Flags on time.** The portfolio now takes each review on the day the clock applies it, whatever date the review carries. The map's flags and the study's panels agree on every day. The pilot study's own reviews all fall inside its file, so its map looks the same as in 0.10.1.
- **Each review once.** The clock applies each review exactly once: on its own day if that falls inside the file, else on the file's last day.
- **Names first: waiting for study.machine.** A fix is ready for study.machine 0.3.2, not yet released: each town button is named for its study first, at every map size and with any layer on. Sim Study gets it when that release is copied into `vendor/`. 0.10.2 still has study.machine 0.3.0 and the old names.

- **The site gets every changed file.** The publish step now compares files by their contents, so a file whose only change keeps its size is copied too. 0.10.2's `views.js` is such a file.

## Network and storage

- Nothing new: the same hosts as 0.10.1, and no new request, font, tracker or storage. `vendor/` is unchanged.
- Every script's version moved to 0.10.2, so a browser fetches them together. That now includes `portfolio-host.js` and `portfolio-feed.js`, which are loaded by other scripts and had no version before. Each is loaded under one address only, `?v=0.10.2`, so the page never runs two copies of either.

## Checked

- `node test/browser.mjs`: 477 checks pass, none fail. `node test/browser.mjs --offline`: 484 checks pass, none fail, the portfolio checks included.
- `node test/portfolio.mjs`: 8 tests pass, none fail. Three are new. Each runs a small made-up study through the real clock in `built.js`. It has one review inside the file and one dated after the file's last day: in one test before the analysis, in the other past it. The map's flags must turn red on the file's last day and stay red through the analysis. Both tests failed on 0.10.1, with the map still amber on that day. A third test runs the earlier case to the end: the late review is in the list once and counted once, and on every day the map's red and amber counts equal the study's own site flags. It failed before the fix, with the late review applied a second time on 10 February (day 40).
- The pilot study's clock was run to the end in Chromium before and after the fix: the same 7 reviews on the same days, with the same red and amber counts.
- In Chromium, with the portfolio map open, `portfolio-host.js` and `portfolio-feed.js` were each fetched once, both under `?v=0.10.2`.
- `node test/vendor.mjs`: 69 checks pass. `node test/viz-skill.mjs`: 37 pass.
- In study.machine, on its branch for 0.3.2: its tests pass (456), and Chromium's accessible name for each town starts with the study's name at all four map sizes (112 of 112, against 42 of 112 before).

## Not checked

- A real study file with a review dated after its last day. The pilot study has none, and the studies in study.builder's online list were not looked at. The case is checked with the made-up study only.
- The study.machine fix inside Sim Study: it waits for study.machine 0.3.2 and a new copy in `vendor/`.
- Real phones and tablets, Safari, Firefox, a screen reader in use, and the copy on GitHub Pages.

# sim.study v0.10.1

**See it:** [Sim Study](https://jwildfire.github.io/sim.study/): on the HQ tab, press "Open the full study view".

The full study view is readable again. It fits its panel, works from the keyboard and shows study.builder 0.9.0's viewer.

## What was wrong

- Since 0.8.0 the study view was hard to use: dark words on a dark background, content running past the panel over the news and the side panel, and its Close button covered. 0.9.0 and 0.10.0 had the same fault.
- Why: Sim Study gave its own stage the class name `sv`, the name study.builder gives its viewer, so each project's styles reached the other's page.

## What's new

- **Readable.** Sim Study's stage has names of its own now (`ss-view`, `ss-view-cap`, `ss-view-host` and `ss-view-msg`). study.builder's viewer draws as it does on its own site: dark words on white.
- **Fits.** Everything in the study view stays inside its panel, and the panel scrolls. The list of tables stays inside it too. On a screen 820 pixels wide or less, the study view takes the whole screen.
- **The keyboard.** Every panel over the stage (a chart, About and the study view) puts the keyboard on its Close button when it opens. Escape closes it, and the keyboard goes back to the button that opened it. In a search box with words in it (the study view's "Find a table", the AE explorer's search), the first Escape clears the words and the next one closes the panel. In a guided case Escape leaves the chart open, since Close is hidden there. Space inside a panel no longer starts the clock.
- **study.builder 0.9.0.** The viewer has study.builder's redesign: a "Where next" row on the Overview, Data opens on its tables, and the list of tables sits beside the table on a wide screen and becomes a drop-down on a narrow one. The study file and the copied pilot study are unchanged.
- **The stage stays whole.** With study.builder 0.9.0 and the old shared name, opening and closing the study view would shrink the stage's view to nothing until a reload. The new names prevent that.
- **After a safety chart.** A safety chart leaves styles for its own side list in the page. The study view's list of tables keeps study.builder's look after one.

## Network and storage

- Nothing new: the same hosts as 0.10.0, and no new request, font, tracker or storage. study.builder's file is still a copy in `vendor/`: 205,485 bytes, the same bytes as `dist/study.builder.js` at study.builder's v0.9.0 tag.
- Every script's version moved to 0.10.1, so a browser fetches them together.

## Checked

- `node test/browser.mjs`: 477 checks pass, none fail. `node test/browser.mjs --offline`: 484 checks pass, none fail, the portfolio checks included.
- New checks, at 1280 by 800, 768 by 1024 and 390 by 844, with the pilot study's study view open: the Close button is on top and has the keyboard; on all five tabs (Overview, Design, Data, Operations, Reporting) every part of the view stays inside the panel and nothing is drawn outside it; the panel scrolls; the chosen tab's words stand 15.8 to 1 against their background; the list of tables stays inside the panel and its last entry can be reached; Space leaves the clock alone; Escape closes the view and the keyboard goes back to "Open the full study view".
- After opening and closing the study view, the stage's view is as wide as the stage, in Classic city and in the portfolio map. On 0.10.0 with study.builder 0.9.0 swapped in, the same view is 0 pixels wide.
- A safety chart, then the study view: the view fits, and its list of tables sits and looks as it does without the chart. Escape closes a safety chart and About, with the keyboard back on their buttons. Escape in "Find a table" with words in it clears them and keeps the view open, and the next Escape closes it.
- One older check changed: in full screen, Escape with About open now closes About and keeps full screen; the next Escape ends it.
- `node test/vendor.mjs`: 69 checks pass, with study.builder 0.9.0's size and sha256. `node test/viz-skill.mjs`: 37 pass. The skill's notes on the pilot study were written again by its own tool, and only study.builder's checksum line changed.
- Screenshots of all five tabs at both sizes, before and after, were looked at by eye.

## Not checked

- Real phones and tablets, Safari, Firefox, a screen reader in use, and the copy on GitHub Pages.
- Sizes other than 1280 by 800, 768 by 1024 and 390 by 844 for the study view in the tests. 820 by 1180 was looked at once by eye.
- study.builder 0.9.0's own known issue: on a phone the Reporting tab sits past the edge until the tab row is scrolled sideways.

# sim.study v0.10.0

**Portfolio map** puts the studies on one clock. Choose it in View or open `#portfolio-view`.
Press Play to watch the cities grow. A country groups studies in one therapeutic area.
Drag the day bar to move every study together. The turn bar counts active studies, people enrolled, sites open and sites flagged.

Choose a country to see its totals. Watch houses, fields and towers fill in. The green
numbers show enrollment over the last week. Zoom into a town for a new city drawing built
on Classic’s layout. Pick a site for Monitoring or a department for its tab. Zoom out or
press Back to return to the same place and turn. A link can go straight to one city.

Choose Enrollment, Monitoring, Safety or Deviations to shade the map. Gray means unknown.
Find study highlights a settlement and shows a playable study in the side panel. In a city
the same menu switches studies without changing the turn.

The portfolio map and illustrated city come from study.machine 0.3.0.
The copied pilot works offline. Plans have no rows to play. A file that cannot open gets
a message in its own city. All the data are synthetic.

# sim.study v0.9.0

**See it move:** [Sim Study](https://jwildfire.github.io/sim.study/): grab the right edge of the green readout and drag.

The readout in the top bar is now a day bar: "Day X of N" over a bar of the run gone by, with a handle to drag to any day.

## What's new

- **The day bar.** The readout reads "Day X of N" and the phase, for example "Day 98 of 219 · Enrolling". Behind the words a bar fills with the share of the run gone by, day X over N, and its right edge is a handle: two pale notches on the track's top and bottom edges, clear of the words.
- **N, the last day the clock reaches.** For the CDISC pilot study it is day 219 (6 Sep 2012), when the analysis is out, past the data's last day (day 182, 31 Jul 2012); a study from study.builder's list knows its own the same way, nine days after its lock. The made-up trial's end depends on its seed, on Autopilot and on the monitors you send, so the page steps a fresh copy to its end, out of sight, with what you have done so far, and does it again when that changes (a few milliseconds). Seed 301 ends on day 272.
- **Drag, press or use the keys.** Drag the handle, or press anywhere on the bar to jump there, with a mouse or a finger. With the bar focused (Tab from Forward one day), the arrow keys move a day, Page Up and Page Down a week, Home and End go to day 0 and day N. Space still plays and pauses. Before day 0 (a fresh page, or after Restart), Home, the left arrow, Page Down or a press on the handle leave the clock where it is.
- **What you see is what playing shows.** Going back makes the study afresh and replays it, monitors you sent included, as Back one day does; going forward steps the study on, out of sight and without the vans. The clock pauses, and the stage's view, the departments and the news follow. On the pilot study a seek takes about 20 ms back and a few forward, so the clock follows the handle while you drag; where going back has been slower than 50 ms (a large study made afresh), the words follow at once and the clock on release. Until the clock is on the day you aimed at, the words leave the phase out, so a day is never shown with another day's phase. A drag that passes the end and comes back leaves the tab you were on: the results open, and an open chart closes, only when the clock settles.
- **The date moved to the tooltip.** Point at the readout for the date, the week and the phase. The weekday, the week and the enrolled count stay at the top of the HQ tab.
- **For the keyboard and screen readers.** The bar is a slider named "Day of the study", 0 to N, its value read as "Day 98 of 219, Enrolling", with a focus ring. After a drag or a press, a screen reader is told the day it landed on.
- **Held as Back is.** While a guided case runs the bar is held: grey, with no handle, out of the tab order.
- **The colors.** The fill is a steel blue under the green words (4.98:1), the empty track a shade darker than the readout (15.65:1), and the fill stands 3.14:1 off the track. The handle's notches are a pale green (#e8ffe0) that stands 5.91:1 off the fill and 18.55:1 off the track, and no letter ever sits on them.
- **The bar stays put.** The phase has the width of the longest one the study shown can reach ("Treatment" for a built study, "Ready to submit" for the made-up trial), so the bar does not move when the phase changes, and a built study's top bar is no wider than in 0.8.1, and a drag reads the bar's place from when it was pressed. On a phone the keys and the words are a little smaller and the phase drops its dot, so the whole phase fits beside the bar at 360 wide; narrower still, the made-up trial's "Ready to submit" ends in an ellipsis inside the readout.

## Network and storage

- Nothing new: no new request, site, font, tracker or storage. The page still has no content security policy; the bar adds no inline script and no style attribute (its width is set from script).
- Every script's version moved to 0.9.0, so a browser fetches them together.

## Tests

- `test/browser.mjs --offline`: N for the pilot study and the made-up trial against a fresh copy stepped to its end, and N again after Autopilot is switched; "Day X of N" and the bar's width against day/N; the tooltip; the colors' contrast, the handle's included, and its notches clear of the words; dragging the handle forward and back, a click and a tap that jump, a touch drag; each key; a key pauses play; nothing moves before day 0, on a fresh page and after Restart; a drag past the end and back keeps the tab; a drag a pixel at a time across a phase change never goes back; no phase while a day is aimed at; a seek forward, back and forward again, and a seek to the end, against stepping (the day, the HQ tab, the news, the counts, the view); the bar held in a guided case and freed after; the bar at 1280 by 800 in light and dark (the top bar on one line, with a long study name too), and at 390 by 844 and 360 by 780, where every phase of the pilot study and the made-up trial's "Ready to submit" fit whole; at 320 wide, where "Ready to submit" stays inside the readout; at 761 wide, where the pilot's top bar is no wider than 0.8.1's; and at 761 and 1280 wide, where every phase of both studies fits whole, with no ellipsis. The run prints the seek times.
- One older check, of the readout on day 98, looked for the date in its words; it now looks for "Day 98 of 219". The Restart check, which looked for the readout to start with "Day 0 · ", now looks for "Day 0 of 219".
- `node test/vendor.mjs` and `node test/viz-skill.mjs` pass as before.
- Not checked: real phones, Safari, Firefox, a screen reader in use, and the seek times on the largest study on study.builder's list (the run that reaches it needs the network).
# sim.study v0.8.1

**See it move:** [the pilot study's flow chart](https://jwildfire.github.io/sim.study/#flow-view), live: press Play and watch every table's bar fill.

The flow chart's table bars now fill against each table's own total, so you can see how far along each table is.

## What's new

- **Flow chart: every table bar fills against its own total.** In the views' flow chart, each raw table's bar now fills against that table's own total at the close of the study, so every bar ends full and you can see how far along each table is. The counts under the bars still give the real sizes.
- This comes with study.machine 0.2.1, copied unchanged into `vendor/study.machine/` (four files differ from 0.2.0: `views/flow/index.js`, `views/flow/world.js`, NOTICE and PROVENANCE.md). The other views are unchanged.

## Network and storage

- Nothing new.

## Tests

- `node test/vendor.mjs`: passes, all 61 checks, with the copy at study.machine 0.2.1, tree d06e319.
- `node test/browser.mjs --offline`: passes, 365 checks, none failed.
- `node test/viz-skill.mjs`: passes, 37 checks.
- By hand, in a browser at 1280 by 800: the flow chart for the pilot study at day 89 (bars part-filled) and on the data's last day, day 182 (31 Jul 2012), where all 13 bars are full; no console error and no request off the test server.

## Not checked

- Real phones, Safari, Firefox, and the copy on GitHub Pages.
- A cached copy of the old flow chart files in a browser that has visited before: the page's script version strings were not changed.

# sim.study v0.8.0

**See it move:** [the pilot study as a Christmas tree](https://jwildfire.github.io/sim.study/#tree-view), live: press Play and watch it fill.

study.machine's six views now draw the study you are playing, in the city's place, on the page's own clock. Sim Study calls study.machine and copies it unchanged; it does not draw the views itself.

## What's new

- **A new top bar.** The title with a small ⓘ for About, the study's name in the Study button, and at the right a tape deck: Restart, back one day, Play/Pause, forward one day, one green readout (day, date and phase) and a speed key with a menu. The keys are icons, each with a tooltip. The weekday, the week and the enrolled count (or the money spent, in the made-up trial) moved to the top of the HQ tab.
- **Back one day and Restart.** Back steps to the day before, paused; Restart goes to day 0 of the same study, or the same made-up trial. Both replay the study from its start out of sight, so what you see is exactly what playing forward to that day gives, monitors you sent included.
- **New trial and Autopilot** are in the Study menu, under the list, while the made-up trial is on.
- **A View menu on the line over the stage.** Six views: Classic city, Under the city, Subway map, Flow chart, Factory and Christmas tree. Classic city is the default for every study the views can draw; Sim Study's own city drawing stays for the made-up trial and for a study the views cannot read. The departments, the news and the clock stay where they were.
- **The study on the page.** The CDISC pilot study and every study on study.builder's list draw in the views, turned into study.machine's shape by its own study.builder adapter. Nothing is made up to fit.
- **One clock.** Play, the speed, single days, a new study and the guided cases move the view with the page. The line over the view names the view in its menu button, then the study, the phase, the day and the enrollment. After the last day of the data the page goes on to the lock and the analysis, and the view holds on that day and says so.
- **Picking goes both ways.** Pick a site in a view and the page picks it, as a click in the city does, with Monitoring open on it; a department building in a view opens its tab. A site picked on the page is marked in the views that draw sites.
- **A link for every view.** [Classic city](https://jwildfire.github.io/sim.study/#classic-view), [Under the city](https://jwildfire.github.io/sim.study/#under-city-view), [Subway map](https://jwildfire.github.io/sim.study/#subway-view), [Flow chart](https://jwildfire.github.io/sim.study/#flow-view), [Factory](https://jwildfire.github.io/sim.study/#factory-view), [Christmas tree](https://jwildfire.github.io/sim.study/#tree-view). Choosing a view puts it in the address, and an address with no view shows Classic city, so the address is always a link to what you see. A reload keeps the view, Back goes to the one before, and the view stays chosen when you open another study.
- **The made-up trial.** It has no dated tables for the views to read yet. With it on the page, a view opens in a panel over the whole page on sim.data's example study (DS-001, seed 1, all simulated), and the panel says so at the top. The panel has its own clock, links to the other views and a Copy link button; Close, Escape or Back gives the page back.
- **Full screen.** The Full screen button, at the right end of the line over the stage, hides the sidebar and the footer so the stage fills the page; the top bar stays, so you can still press Play. Press it again (now an exit icon), or Escape, to bring them back. On a narrow screen it is an icon alone and the stage takes the whole height.

## Also in this release

- **Copies, checked.** study.machine 0.2.0's `core/`, `views/` and `adapter/` folders (now with its study.builder adapter), with its LICENSE, NOTICE and PROVENANCE.md, are copied byte for byte into `vendor/study.machine/`; sim.data 0.2.0's built study, LICENSE.md and NOTICE into `vendor/sim.data/`. `vendor/SOURCE.json` lists each file with its size, sha256 and source; its tag and commit fields name where it came from on GitHub once that tag exists, and `test/vendor.mjs` fails if one byte differs.
- **`vendor/SOURCE.json` spells the key `license`**, and lists the pilot study script beside the file it carries.
- **About stays shut** on a first visit that comes through a view's link.
- A study the views cannot read says so in the stage, with a button back to the city.

## Make your own view: `/sim.study.viz` (experimental)

**Try it:** clone the repository, open Claude Code in it, and type `/sim.study.viz` with what you want to see. The skill is experimental: it is new, and how it works may change between releases.

- **A Claude Code skill, `/sim.study.viz` (experimental).** It explains how sim.data, study.machine, study.builder and Sim Study fit together, then turns a plain-language prompt into a study.machine view, in a playground folder in your clone that git ignores. It checks the view's source and serves it at 127.0.0.1, on your computer only, on a small host page with a day slider, play and pause, a follow picker, a site picker that calls the view's `select`, and the last click.
- **Both studies.** The host page's Study menu switches between sim.data's example study (through study.machine's datasim adapter) and the CDISC pilot study from `data/`, opened as the page opens it: study.builder's `openStudy`, then study.machine 0.2.0's study.builder adapter, as `views-stage.js` does. Nothing is fetched for the pilot. The skill tells the agent to try the view on both, and its `DATA.md` lists both studies' tables and how they differ (the pilot carries no event log of its own; the adapter makes one from the dated rows).
- **Propose it to study.machine, if you like.** On request it writes the files a study.machine pull request needs (the view, a test that runs it on study.machine's two made-up fixtures and its datasim study, the lines for the registry, front page, README and provenance) and a checklist that lists every file. You open the pull request; the skill runs no git and sends nothing.
- **What it does not promise.** Its source check is a lint, not a sandbox, and the page's content security policy does not stop a page from navigating away or opening a WebRTC connection. Read a view's code before you serve it or run study.machine's tests on it: they run it in Node with your rights.

## Network and storage

- New requests, all to this page's own site: on every page load, `views.js`, `views-stage.js` and the study.machine modules they import (37 files, about 750 KB before compression), whether or not a view is chosen; a view's stylesheets the first time it is shown; sim.data's study file (5.8 MB) only the first time the made-up trial's panel opens. No new site, font, tracker or storage. The page still has no content security policy, as before; the views would need nothing beyond `script-src 'self'; style-src 'self'; connect-src 'self'`.
- The views do not open from a folder opened on disk (browsers do not run module scripts from files); the rest of the page does.

## Tests and provenance

- `node test/vendor.mjs`: every copied file against its size and sha256, and the views and both adapters the page imports among them.
- `test/browser.mjs --offline`: each view for the pilot study from its address, at 1280 by 800 in light and dark and at 390 by 844, drawn in the city's place on the page's day, with no console error and no request outside the test server; the View menu by mouse and keyboard, Play, the data's last day, a study switch, picking both ways, a chart over a view, Back and Classic city as the default, a reload, a sharp canvas when the stage grows, a study the views cannot read; the made-up trial's city and panel, its notice, links, Back, Close, Escape, Space, Tab and clock. The top bar: the deck's order and names, the speed menu, one line at 1280 with the pilot study and with a long name, the finished state, Restart, and Back one day against stepping forward, for the pilot study and for the made-up trial. The checks from 0.7.2 pass, with their selectors moved to the new controls. With `--all`, also one built study from study.builder's list in the stage.
- `node test/viz-skill.mjs` checks the `/sim.study.viz` skill (experimental) with no network: its instructions and allowed tools, what its helper may read, write and run, every way around the source rules a review found, its local server, the pilot study in its host page, and the files it prepares. It is not yet a step in GitHub's checks. The skill's source rules follow study.machine's `test/hygiene.test.js` and go further; its scanner, `scripts/source.js`, is study.machine's `test/helpers/source.js`, unchanged but for a note, under the same license.
- Not checked: real phones, Safari, Firefox, the `/dev/` copy on GitHub Pages, a light look for the views (they are dark in both schemes), and what the added modules cost a page load that never shows a view. In a narrow window the stage is small and a view's labels are hard to read.

# sim.study v0.7.2

**See it move:** [Sim Study with the Training tab open](https://jwildfire.github.io/sim.study/#training), live: eleven cases to start.

Seven more guided cases on the pilot study make eleven in all. Each stops the study on a review, opens a chart and asks six or seven questions; some move the clock on to a later review. The numbers a case states are checked against the study before it runs, or worked from ones that are.

## What's new

- **A first monitoring case, "How to read a risk chart".** Six questions on one chart: what a point, the two axes, the curves and a flag each mean, on a site at almost twice the study's screen failure rate that is still not flagged.
- **Four cases, each on one site metric.** "A low flag on a rare event" (serious adverse events): work out the expected count first. "An early excess crosses the line" (important deviations): a cumulative score can cross a line after the excess has stopped. "Too few to score" (grade 3+ lab abnormalities): what "not scored" means, and samples against people. "Three who left" (study discontinuation): a flag on three participants.
- **"Fewer people in every box", on Results Over Time.** Lab medians that seem to climb visit by visit stand on boxes of 20, 9 and 1 results; two months later, with more people in them, the jump and the swing are gone and a small rise remains.
- **"Before day 1", on the Adverse Event Timelines.** A third of the events on the chart began before day 1, before any study treatment. Find day 1 before weighing an event, and do not read "after day 1" as "caused by treatment".

## Also in this release

- **The required check runs with no request to study.builder's site.** "Browser checks" now depends on this repository alone and also runs on every push to dev and main. A second check, not required, still opens every built study on study.builder's live list.
- **The three-review case comes last in the course.** "Three reviews at one site" now follows the cases that stop on one review.

## Tests and provenance

`test/browser.mjs --offline` and `--all` both run on GitHub on every pull request and on pushes to dev and main.

# sim.study v0.7.1

**See it move:** [Sim Study with the Training tab open](https://jwildfire.github.io/sim.study/#training), live.

Training is a tab in the side panel, beside the departments, and no longer a button in the top bar. It opens on the cases alone, and the address `#training` still opens it. In the Study menu, a study's cases now show beside it.

## What's new

- **Training opens as a tab in the side panel.** It sits after Regulatory and lists the cases, numbered in the order they are taught, each with a Start button; the next one to do is marked. The top bar no longer has a Training button.
- **The tab shows the cases and little else.** Topics with no case yet, and the notes on how a case works, are each behind a button. The progress kept in the browser and the links to the guide are as before.
- **The Training tab shows only on a study that has cases.** Every case is written for one study, today the CDISC pilot protocol study. On any other study there is no Training tab.
- **The Study menu shows a study's cases beside it.** A study with cases says how many. Point at its row, press the right arrow key on it, or press its "cases" mark, and the cases open to the side; the list of scenarios at the bottom of the menu is gone.

## Also in this release

- **"Leave the scenario" comes back to the Training tab.** While a case holds the side panel the tabs are away, Training with them, so a case can no longer be left by accident from the bar.
- **Release notes are kept in this file from now on.** A release goes out only after its release candidate is approved; the notes for v0.7.0 and earlier are on the [releases page](https://github.com/jwildfire/sim.study/releases).

## Tests and provenance

The browser test (`test/browser.mjs --all`) now runs on GitHub on every pull request, as the check "Browser checks"; no branch rule requires it yet. The wording of every case and of the Training tab is still an agent's draft and has not been reviewed.
