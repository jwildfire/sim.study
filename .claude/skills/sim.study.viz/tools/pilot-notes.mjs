#!/usr/bin/env node
// For the skill's maintainers, not the agent: write data-notes/pilot.md, the
// notes on the CDISC pilot study that the helper copies into the playground's
// DATA.md. The helper runs no code to describe the pilot; this tool does, once,
// when the pilot study, study.builder or study.machine's study.builder adapter
// in vendor/ changes:
//
//   node .claude/skills/sim.study.viz/tools/pilot-notes.mjs          write the notes
//   node .claude/skills/sim.study.viz/tools/pilot-notes.mjs --check  exit 1 if they are not current
//
// It opens the pilot as Sim Study's page does: study.builder's openStudy on
// data/cdisc-pilot-protocol.study.js (built.js), then study.machine's
// study.builder adapter (views-stage.js). The two scripts are run with node:vm in
// a context that holds only TextEncoder, TextDecoder and crypto.subtle. The
// notes record the sha256 of each file they were written from.

import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createContext, runInContext } from 'node:vm';
import { gunzipSync } from 'node:zlib';
import { REPO_ROOT, SB, PILOT_FILE, PILOT_NOTES, PILOT_SOURCES, studyNotes, studyDifferences } from '../scripts/playground.mjs';

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SM = 'vendor/study.machine';
const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

/**
 * The clone's pilot study, opened as Sim Study's page opens it.
 * @param {string} repo
 * @returns {Promise<object>} a study in study.machine's shape
 */
export async function openPilot(repo = REPO_ROOT) {
  const context = createContext({ TextEncoder, TextDecoder, crypto: Object.freeze({ subtle: webcrypto.subtle }) });
  const run = (rel) => runInContext(readFileSync(join(repo, rel), 'utf8'), context, { filename: rel, timeout: 20000 });
  run(`${SB}/study.builder.js`);
  runInContext('var window = this;', context);
  run(PILOT_FILE);
  const file = context.SIM_STUDY_FILE;
  if (!file || typeof file.gz !== 'string') throw new Error(`${PILOT_FILE} sets no SIM_STUDY_FILE with a gz field`);
  const opened = await context.StudyBuilder.openStudy(JSON.parse(gunzipSync(Buffer.from(file.gz, 'base64')).toString('utf8')));
  const { fromStudyBuilder } = await import(pathToFileURL(join(repo, SM, 'adapter', 'studybuilder.js')).href);
  const { validateStudy } = await import(pathToFileURL(join(repo, SM, 'core', 'study.js')).href);
  const title = (opened.protocol && (opened.protocol.name || opened.protocol.title)) || opened.id || 'pilot';
  const study = fromStudyBuilder(opened, { title: String(title) });
  const problems = validateStudy(study);
  if (problems.length) throw new Error(`the pilot study does not pass the study rules: ${problems.slice(0, 5).join('; ')}`);
  return study;
}

/**
 * The text of data-notes/pilot.md for a clone: a header with the sha256 of each
 * file it is written from, then the pilot's section of DATA.md and how it
 * differs from sim.data's example study.
 * @param {string} repo
 * @returns {Promise<string>}
 */
export async function pilotNotesText(repo = REPO_ROOT) {
  const pilot = await openPilot(repo);
  const { fromDatasimPrebuilt } = await import(pathToFileURL(join(repo, SM, 'adapter', 'datasim.js')).href);
  const example = fromDatasimPrebuilt(JSON.parse(readFileSync(join(repo, 'vendor/sim.data/prebuilt.json'), 'utf8')));
  return [
    '<!--',
    "Notes on the CDISC pilot study for the sim.study.viz helper's DATA.md. Written by the skill's",
    'tools/pilot-notes.mjs from these files of Sim Study (sha256, path). The helper compares them and copies',
    'the notes; it runs nothing.',
    ...PILOT_SOURCES.map((rel) => `sha256 ${sha256(join(repo, rel))} ${rel}`),
    '-->',
    ...studyNotes(pilot, '2. The CDISC pilot study', `Sim Study's ${PILOT_FILE}, opened with study.builder (${SB}/study.builder.js) and Study Machine's study.builder adapter, as Sim Study's page opens it`),
    ...studyDifferences(example, pilot),
  ].join('\n');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = join(SKILL_DIR, PILOT_NOTES);
  const text = await pilotNotesText();
  if (process.argv.includes('--check')) {
    const same = readFileSync(target, 'utf8') === text;
    console.log(same ? `${PILOT_NOTES} is current.` : `${PILOT_NOTES} is not current; run this tool without --check.`);
    process.exitCode = same ? 0 : 1;
  } else {
    writeFileSync(target, text);
    console.log(`Wrote ${PILOT_NOTES}.`);
  }
}
