// vendor.mjs: checks that every copied file is the copy vendor/SOURCE.json says it is.
//
//   node test/vendor.mjs
//
// No dependencies. For each entry in vendor/SOURCE.json: the file is there, its size is `bytes` and its sha256 is
// `sha256`. A file kept out of the repository (`committed: false`) is checked inside the file that carries it.
// vendor/study.machine/ and vendor/sim.data/ must hold exactly the files listed, no more and no fewer, and the
// study.machine files the page imports (the views and both adapters) must be among them, all at one version.
// Exits 1 if anything is off.

import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { createHash } from 'crypto';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const check = (ok, what) => { console.log((ok ? '✓ ' : '✗ ') + what); if (!ok) failed++; };
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const walk = (dir) => readdirSync(dir).sort().flatMap((n) => { const p = path.join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');
const TO_FILL = /to be filled/;
const HEX40 = /^[0-9a-f]{40}$/;

const source = JSON.parse(readFileSync(path.join(ROOT, 'vendor/SOURCE.json'), 'utf8'));
const files = source.files;
check(Array.isArray(files) && files.length > 0, `vendor/SOURCE.json lists ${files.length} files`);

// The hash test catches a change of one byte: flip one in a copy held in memory (nothing is written).
{
  const buf = Buffer.from(readFileSync(path.join(ROOT, files[0].file)));
  const before = sha256(buf); buf[buf.length >> 1] ^= 1;
  check(before === files[0].sha256 && sha256(buf) !== files[0].sha256, 'a copy with one byte changed fails the hash check');
}

const isSM = (e) => e.project === 'jwildfire/study.machine';
const isSD = (e) => e.project === 'jwildfire/sim.data';
let reminders = 0;
const trees = new Set();
for (const e of files) {
  const need = ['file', 'project', 'version', 'license', 'bytes', 'sha256'];
  if (isSM(e) || isSD(e)) need.push('tag', 'commit');
  if (isSM(e)) need.push('tree', 'blob');
  const missing = need.filter((k) => e[k] === undefined || e[k] === '');
  if (missing.length) { check(false, `${e.file || '(no file)'}: entry has no ${missing.join(', ')}`); continue; }
  if ('licence' in e) check(false, `${e.file}: key "licence" is spelled "license" now`);
  if (isSM(e)) {
    trees.add(e.tree);
    if (!HEX40.test(e.blob) || !HEX40.test(e.tree)) check(false, `${e.file}: tree and blob are 40-hex git ids`);
    if (TO_FILL.test(e.tag) || TO_FILL.test(e.commit)) reminders++;
    else if (!HEX40.test(e.commit)) check(false, `${e.file}: commit is a 40-hex git id`);
  } else if (TO_FILL.test(String(e.tag)) || TO_FILL.test(String(e.commit))) {
    check(false, `${e.file}: only study.machine entries may wait for their tag and commit`);
  }
  if (isSD(e) && !HEX40.test(e.commit)) check(false, `${e.file}: sim.data's commit is a 40-hex git id`);

  if (e.committed === false) {
    // Kept out of git; its bytes are inside another file. The one case today: the pilot study, as base64 in a script.
    if (!e.inside) { check(false, `${e.file}: not committed, and no entry says where its bytes are`); continue; }
    const carrier = e.inside.split(' ')[0];
    const w = {};
    vm.runInNewContext(readFileSync(path.join(ROOT, carrier), 'utf8'), { window: w });
    const buf = Buffer.from((w.SIM_STUDY_FILE && w.SIM_STUDY_FILE.gz) || '', 'base64');
    check(buf.length === e.bytes && sha256(buf) === e.sha256, `${e.file}: inside ${carrier}, ${buf.length} bytes, sha256 ${sha256(buf).slice(0, 12)}…`);
    continue;
  }
  const p = path.join(ROOT, e.file);
  if (!existsSync(p)) { check(false, `${e.file}: missing`); continue; }
  const buf = readFileSync(p);
  check(buf.length === e.bytes && sha256(buf) === e.sha256, `${e.file}: ${buf.length} bytes, sha256 ${sha256(buf).slice(0, 12)}…${buf.length === e.bytes && sha256(buf) === e.sha256 ? '' : ` (listed: ${e.bytes} bytes, ${e.sha256.slice(0, 12)}…)`}`);
}

// The copied folders hold exactly what is listed.
for (const dir of ['vendor/study.machine', 'vendor/sim.data']) {
  const on = existsSync(path.join(ROOT, dir)) ? walk(path.join(ROOT, dir)).map(rel) : [];
  const listed = files.map((e) => e.file).filter((f) => f.startsWith(dir + '/'));
  const extra = on.filter((f) => !listed.includes(f)), gone = listed.filter((f) => !on.includes(f));
  check(on.length > 0 && extra.length === 0 && gone.length === 0, `${dir}/ holds exactly the ${listed.length} listed files` + (extra.length ? `; not listed: ${extra.join(', ')}` : '') + (gone.length ? `; missing: ${gone.join(', ')}` : ''));
}
check(existsSync(path.join(ROOT, 'vendor/study.machine/LICENSE')), 'study.machine\'s license file is beside its copy');
check(trees.size === 1, `every study.machine file comes from one tree (${[...trees].join(', ')})`);
// The page imports these by fixed paths (views.js and stage.js): they must be in the copy, at one version.
{
  const need = ['vendor/study.machine/views/index.js', 'vendor/study.machine/adapter/studybuilder.js', 'vendor/study.machine/adapter/datasim.js',
    'vendor/study.machine/portfolio/index.js', 'vendor/study.machine/portfolio/portfolio.css'];
  const versions = new Set(files.filter(isSM).map((e) => e.version));
  check(need.every((f) => files.some((e) => e.file === f)) && versions.size === 1, `the portfolio, views and both adapters the page imports are listed, all of study.machine ${[...versions].join(', ')}`);
}
// study.machine is pinned to v0.3.4: every entry names that tag, commit and tree, and each file's git blob id is the one at that tag.
{
  const PIN = { version: '0.3.4', tag: 'v0.3.4', commit: '64e3906e1abd6d3f92bdcc5b92d61e8e3977ba27', tree: '22e2b438979ba38dc1c7b1cc35e7b36a35a5cc86' };
  const sm = files.filter(isSM);
  check(sm.length > 0 && sm.every((e) => e.version === PIN.version && e.tag === PIN.tag && e.commit === PIN.commit && e.tree === PIN.tree), `every study.machine entry is pinned to ${PIN.tag}, commit ${PIN.commit.slice(0, 10)}, tree ${PIN.tree.slice(0, 10)}`);
  const gitBlob = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
  const off = sm.filter((e) => existsSync(path.join(ROOT, e.file)) && gitBlob(readFileSync(path.join(ROOT, e.file))) !== e.blob);
  check(off.length === 0, `every study.machine file's git blob id matches its entry${off.length ? `; not: ${off.map((e) => e.file).join(', ')}` : ''}`);
}
if (reminders) console.log(`  note: ${reminders} study.machine entries wait for the tag and commit; fill them once the tag exists on GitHub, then run this again.`);

console.log(failed ? `\n${failed} check(s) failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
