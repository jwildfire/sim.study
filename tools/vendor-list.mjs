// vendor-list.mjs: writes vendor/SOURCE.json's entries for the copied study.machine and sim.data files,
// so they are not typed by hand.
//
//   node tools/vendor-list.mjs <study.machine clone> <study.machine commit> <sim.data clone> <sim.data tag> [--tagged]
//
// Each file under vendor/study.machine/ and vendor/sim.data/ gets one entry: where it came from, the project,
// version, tag and commit, the license, its size and its sha256. study.machine entries also carry the commit's
// root tree id and the file's git blob id at that commit, and the script stops if a copied file's blob id does
// not match the commit's (so a copy that differs by one byte is refused here, before it is listed).
//
// study.machine's tag and commit stay "to be filled after the tag exists on GitHub": a commit id changes when
// the branch is pushed and merged. The tree id is the commit's root tree, so it covers study.machine's tests, README
// and package.json too: it survives a push unchanged, but a rebase or merge that touches any file changes it even when
// no copied file changed. What ties the copy to its source is each file's blob id and sha256. Once the tag exists, run again with the tagged commit and --tagged to fill them in. sim.data's tag
// already exists, so its entries carry the tag's commit.
//
// The clone paths are read, never written into the file. Entries for other vendored files are kept as they
// are, apart from the key "licence", which is spelled "license".

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { createHash } from 'crypto';
import { execFileSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TAGGED = process.argv.includes('--tagged');
const [smClone, smCommit, sdClone, sdTag] = process.argv.slice(2).filter((a) => a !== '--tagged');
if (!smClone || !smCommit || !sdClone || !sdTag) {
  console.error('usage: node tools/vendor-list.mjs <study.machine clone> <study.machine commit> <sim.data clone> <sim.data tag> [--tagged]');
  process.exit(2);
}

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const gitBlob = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');
const walk = (dir) => readdirSync(dir).sort().flatMap((n) => { const p = path.join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// ---- study.machine -----------------------------------------------------------
const smFull = git(smClone, 'rev-parse', smCommit + '^{commit}');
const smTree = git(smClone, 'rev-parse', smCommit + '^{tree}');
const smVersion = JSON.parse(git(smClone, 'show', smFull + ':package.json')).version;
const blobs = new Map(git(smClone, 'ls-tree', '-r', smFull).split('\n').map((line) => { const [meta, name] = line.split('\t'); return [name, meta.split(' ')[2]]; }));
const TO_FILL = '(to be filled after the tag exists on GitHub)';
const smEntries = walk(path.join(ROOT, 'vendor/study.machine')).map((p) => {
  const buf = readFileSync(p), inRepo = rel(p).slice('vendor/study.machine/'.length), blob = blobs.get(inRepo);
  if (!blob) throw new Error(`${rel(p)}: not in study.machine at ${smFull}`);
  if (gitBlob(buf) !== blob) throw new Error(`${rel(p)}: differs from study.machine at ${smFull}`);
  return {
    file: rel(p),
    from: `https://github.com/jwildfire/study.machine (tag v${smVersion})`,
    project: 'jwildfire/study.machine',
    version: smVersion,
    tag: TAGGED ? `v${smVersion}` : `v${smVersion} ${TO_FILL}`,
    commit: TAGGED ? smFull : TO_FILL,
    tree: smTree,
    blob,
    license: 'Apache-2.0',
    bytes: buf.length,
    sha256: sha256(buf)
  };
});

// ---- sim.data ----------------------------------------------------------------
const sdCommit = git(sdClone, 'rev-parse', sdTag + '^{commit}');
const sdVersion = sdTag.replace(/^v/, '');
const SD_FROM = { 'prebuilt.json': 'site/data/prebuilt.json', 'LICENSE.md': 'LICENSE.md', 'NOTICE': 'NOTICE' };
const sdEntries = walk(path.join(ROOT, 'vendor/sim.data')).map((p) => {
  const buf = readFileSync(p), name = path.basename(p), src = SD_FROM[name];
  if (!src) throw new Error(`${rel(p)}: not a file this script knows where to find in sim.data`);
  const want = execFileSync('git', ['-C', sdClone, 'cat-file', 'blob', `${sdTag}:${src}`], { maxBuffer: 1 << 26 });
  if (!want.equals(buf)) throw new Error(`${rel(p)}: differs from sim.data ${sdTag}:${src}`);
  return {
    file: rel(p),
    from: `https://github.com/jwildfire/sim.data/blob/${sdTag}/${src}`,
    project: 'jwildfire/sim.data',
    version: sdVersion,
    tag: sdTag,
    commit: sdCommit,
    license: 'Apache-2.0; all data simulated',
    bytes: buf.length,
    sha256: sha256(buf)
  };
});

// ---- the file ----------------------------------------------------------------
const FILE = path.join(ROOT, 'vendor/SOURCE.json');
const source = JSON.parse(readFileSync(FILE, 'utf8'));
const spell = (e) => { const out = {}; for (const [k, v] of Object.entries(e)) out[k === 'licence' ? 'license' : k] = v; return out; };
const kept = source.files.filter((e) => !/^vendor\/(study\.machine|sim\.data)\//.test(e.file)).map(spell);
source.files = [...kept, ...smEntries, ...sdEntries];
writeFileSync(FILE, JSON.stringify(source, null, 1) + '\n');
console.log(`vendor/SOURCE.json: ${smEntries.length} study.machine entries (tree ${smTree}), ${sdEntries.length} sim.data entries (${sdTag}, ${sdCommit.slice(0, 10)}), ${kept.length} others kept.`);
