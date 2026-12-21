<!--
Notes on the CDISC pilot study for the sim.study.viz helper's DATA.md. Written by the skill's
tools/pilot-notes.mjs from these files of Sim Study (sha256, path). The helper compares them and copies
the notes; it runs nothing.
sha256 9474c05b8a5f10b9d314592125cc55c7da2a9e9e09b0645be5c87a7dad12f768 data/cdisc-pilot-protocol.study.js
sha256 df7b42db56e0385a75e0e2e6d0f87e4784bd850b6ea2f539269140f3635f5d00 vendor/study.builder/study.builder.js
sha256 2d23aa014a0b01534fc6e6940e34a90b11c22b8d44b1f29a35b1dfd749fa7f3f vendor/study.machine/adapter/studybuilder.js
sha256 b4e93467c9af6a1a954ef01d036dd220241ae4056f46be7b2ec78c75bfe70e94 vendor/sim.data/prebuilt.json
-->
## 2. The CDISC pilot study

From Sim Study's data/cdisc-pilot-protocol.study.js, opened with study.builder (vendor/study.builder/study.builder.js) and Study Machine's study.builder adapter, as Sim Study's page opens it. All of it is simulated.

- Title: "CDISC PILOT - LZZT"
- Days: 0 (2012-01-31) to 182
- Sites: 12
- Participants: 120; outcomes: screen-failed 39, ongoing 72, withdrew 8, completed 1
- Arms: Placebo 33, "Xanomeline Low Dose" 21, "Xanomeline High Dose" 27 (enrolled participants)
- Events: 15858; by type: study 1, site 12, participant 120, enrollment 120, randomization 72, visit 826, lab_panel 569, lab 13397, ae 360, pd 360, treatment_end 12, study_end 9
- Each row's day column (`dayColumn`): row_dt

| Table | Rows | Columns | First row |
|---|---|---|---|
| Raw_STUDY | 1 | studyid, nickname, protocol_title, status, num_plan_site, num_plan_subj, act_fpfv, est_fpfv, est_lplv, est_lpfv, db_lock_dt, therapeutic_area, protocol_indication, phase, product, event_id | "PILOT-PROTOCOL", "TREE-35", "Protocol Title K", "Active", 12, 120, "2012-02-27", "2012-02-22", "2012-11-17", "2012-07-31", "2012-08-28", "Inflammation", "Alzheimer's disease", "P2", "Product Name 31", "study" |
| Raw_SITE | 12 | studyid, invid, InvestigatorFirstName, InvestigatorLastName, site_status, site_active_dt, City, State, Country, event_id, row_dt | "PILOT-PROTOCOL", "SITE2956", "John", "Doe", "Closed", "2012-01-31", "Newtown Square", "PA", "US", "study/site:SITE2956", "2012-01-31" |
| Raw_SUBJ | 120 | studyid, agerep, sex, race, mincreated_dts, invid, country, subjid, subject_nsv, enrollyn, enrolldt, timeonstudy, firstparticipantdate, firstdosedate, timeontreatment, drv_enrollment_dt, drv_ip_dosed, drv_ip_first_dose_dt, drv_enrl_first_dose_days, drv_days_lapsed_since_enrl, drv_ip_nonstarter_status, drv_kit_assigned, drv_treatment_discontinuation_dt, drv_premature_discontinuation_reason, drv_days_lapsed_enrl_discontinuation, drv_drg_completion, arm, event_id, row_dt | "PILOT-PROTOCOL", 28, "F", "Other", "2012-01-31", "SITE2956", "US", "S59877", "S59877-XXXX", "N", null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, "", null, "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_ENROLL | 120 | studyid, enroll_dt, subjid, invid, country, enrollyn, subjectid, event_id, row_dt | "PILOT-PROTOCOL", "2012-01-31", "S59877", "SITE2956", "US", "N", "XX-S59877", "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_VISIT | 826 | studyid, visit_dt, visit, instancename, subjid, invid, event_id, row_dt | "PILOT-PROTOCOL", "2012-01-31", "Screening 1", "Screening 1", "S59877", "SITE2956", "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_AE | 360 | studyid, subjid, aeser, mdrpt_nsv, mdrsoc_nsv, aetoxgr, aeongo, aerel, mincreated_dts, aest_dt, aeen_dt, event_id, row_dt | "PILOT-PROTOCOL", "S54756", "N", "Application site pruritus", "General disorders and administra...", 1, "Y", "N", "2012-01-31", "2012-02-10", "2012-02-12", "study/site:SITE2956/participant:...", "2012-02-10" |
| Raw_LB | 13397 | studyid, toxgrg_nsv, lb_dt, battrnam, lbtstnam, subjid, visnam, lbresn, lbresu, lbnrlo, lbnrhi, event_id, row_dt | "PILOT-PROTOCOL", "", "2012-01-31", "HEMATOLOGY", "Basophils", "S59877", "Screening 1", 0.0182, "10^9/L", 0.01, 0.1, "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_VS | 689 | studyid, vs_dt, vsperf_std, weight, height, sysbp, diabp, pulse, temp, resp, bsa, subjid, visit, event_id, row_dt | "PILOT-PROTOCOL", "2012-01-31", "Y", 81.1, 166.5, 149, 79, 68, 36.8, 18, 2.09, "S59877", "Screening 1", "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_EG | 2478 | studyid, subjid, visnam, eg_dt, egtstnam, egresn, egresu, event_id, row_dt | "PILOT-PROTOCOL", "S10301", "Screening 1", "2012-08-12", "ECG Mean Heart Rate", 61, "beats/min", "study/site:SITE806/participant:S...", "2012-07-31" |
| Raw_QS | 181 | studyid, subjid, visnam, qs_dt, qststnam, qsresn, event_id, row_dt | "PILOT-PROTOCOL", "S10301", "Baseline", "2012-08-26", "ADAS-Cog (11)", 40, "study/site:SITE806/participant:S...", "2012-07-31" |
| Raw_PD | 360 | studyid, subjid, deemedimportant, dvdecod, dvterm, dvdtm, event_id, row_dt | "PILOT-PROTOCOL", "S26891", "Yes", "Inclusion Criteria", "Inclusion/Exclusion description", "2012-01-31", "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_STUDCOMP | 14 | studyid, compyn, compreas, mincreated_dts, subjid, invid, event_id, row_dt | "PILOT-PROTOCOL", null, "", "2012-01-31", "S59877", "SITE2956", "study/site:SITE2956/participant:...", "2012-01-31" |
| Raw_SDRGCOMP | 12 | studyid, subjid, sdrgyn, phase, mincreated_dts, event_id, row_dt | "PILOT-PROTOCOL", "S50500", "N", "2012-01-31", "2012-01-31", "study/site:SITE2956/participant:...", "2012-01-31" |

## How the pilot study differs from sim.data's example study

The view contract is the same for both: the same study object, the same handle (`setDay`, `follow`, `select`,
`on`, `destroy`). The data differ, as they do on Sim Study's own page (`views-stage.js` draws the pilot study
through the same adapter):

- The pilot's file has no event log. Study Machine's study.builder adapter (`adapter/studybuilder.js`, new in
  study.machine 0.2.0) makes the events from the dated rows and names them as datasim names its own, so a view
  routes them the same way. Before 0.2.0 no view could draw the pilot study.
- A row's day: the pilot's tables count it from the row's own date (`row_dt`); the example's from the day it was
  entered (`entered_dt`), which can be a few days after its event.
- Days: the example runs to day 365, the pilot to day 182.
- Tables only in the example: Raw_AntiCancer, Raw_Baseline, Raw_ConMeds, Raw_Consents, Raw_DATACHG, Raw_DATAENT, Raw_Death, Raw_IE, Raw_OverallResponse, Raw_PK, Raw_QUERY, Raw_Randomization.
- Tables only in the pilot: Raw_EG, Raw_QS.
- Event types only in the example: ie, baseline, pk, entry, datachg, query, conmed, anticancer, consent, death.
- Event types only in the pilot: none.
- Columns differ within tables of the same name (the pilot's `Raw_AE` has no `invid`; read the site from the
  row's event). Look every table and column up by name and skip what is missing, so one view works on both.
