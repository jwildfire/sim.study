// viz-skill.mjs: checks of the sim.study.viz skill in .claude/skills/sim.study.viz/: its SKILL.md, its
// helper (what it may read, write and run), the helper's server, the files it prepares for Study Machine,
// the host page and the worked example.
//
//   node test/viz-skill.mjs
//
// No dependencies and no network beyond 127.0.0.1. The skill needs Study Machine and sim.data in vendor/
// (the Study Machine views work); without them this prints one SKIP line and exits 0. Each check works in
// a fresh copy of the parts of this clone the skill reads, made in the system's temporary folder (TMPDIR)
// and removed at the end. Exits 1 if anything is off.

import { existsSync, readFileSync, readdirSync, statSync, mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync, realpathSync, symlinkSync, unlinkSync, copyFileSync } from 'fs';
import { createHash } from 'crypto';
import { request } from 'http';
import { connect } from 'net';
import { tmpdir } from 'os';
import path from 'path';
import assert from 'assert/strict';
import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL = path.join(ROOT, '.claude', 'skills', 'sim.study.viz');
const HELPER = path.join(SKILL, 'scripts', 'playground.mjs');
const NEEDS = ['vendor/study.machine/views/index.js', 'vendor/study.machine/core/contract.js', 'vendor/study.machine/adapter/datasim.js', 'vendor/sim.data/prebuilt.json'];

if (NEEDS.some((p) => !existsSync(path.join(ROOT, p)))) {
  console.log('SKIP viz-skill: the sim.study.viz skill needs vendor/study.machine/ and vendor/sim.data/, which come with the Study Machine views work; merge that first. Nothing was checked.');
  process.exit(0);
}

const pg = await import(pathToFileURL(HELPER).href);
const rules = await import(pathToFileURL(path.join(SKILL, 'scripts', 'view-rules.js')).href);
const { PLAYGROUND_NAME, HOST, CSP } = pg;
const ALLOWED_BASH = 'Bash(node "${CLAUDE_SKILL_DIR}/scripts/playground.mjs" *)';

// --- a small runner in this folder's style: one line per check ------------------------------------------

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const made = [];
const sha = (p) => createHash('sha256').update(readFileSync(p)).digest('hex');

/** Every path under a folder, relative to it. */
function listing(dir, base = dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    out.push(path.relative(base, p));
    if (statSync(p, { throwIfNoEntry: false })?.isDirectory()) listing(p, base, out);
  }
  return out.sort();
}

/** A fresh folder in the temporary folder, removed at the end. */
function scratch(prefix = 'viz-') {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), prefix)));
  made.push(dir);
  return dir;
}

/** A stand-in clone: the vendored copies the skill reads, and a file of the reader's own. */
function clone() {
  const dir = scratch('viz-clone-');
  for (const p of ['vendor/study.machine', 'vendor/sim.data']) cpSync(path.join(ROOT, p), path.join(dir, p), { recursive: true });
  writeFileSync(path.join(dir, 'index.html'), '<!doctype html><title>stand-in</title>\n');
  return dir;
}
const at = (c) => ({ cwd: c, repo: c });
const DATA = () => path.join('study', 'prebuilt.json');

/** SKILL.md's frontmatter, read by hand: plain `key: value` lines and one `- item` list. */
function frontmatter(text) {
  const lines = text.split('\n');
  assert.equal(lines[0], '---', 'frontmatter opens on the first line');
  const end = lines.indexOf('---', 1);
  assert.ok(end > 0, 'frontmatter closes');
  const out = {};
  let list = null;
  for (const line of lines.slice(1, end)) {
    const item = line.match(/^ {2}- (.+)$/);
    if (item) {
      assert.ok(list, `list item without a key: ${line}`);
      out[list].push(item[1]);
      continue;
    }
    const kv = line.match(/^([a-z-]+):(?: (.*))?$/);
    assert.ok(kv, `frontmatter line: ${line}`);
    list = kv[2] === undefined ? kv[1] : null;
    out[kv[1]] = kv[2] === undefined ? [] : kv[2];
  }
  return { meta: out, body: lines.slice(end + 1).join('\n') };
}

// --- SKILL.md and the skill's folder --------------------------------------------------------------

test('SKILL.md has valid frontmatter, stays under 500 lines, and allows only Read, Write, Edit and the helper', () => {
  const text = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  assert.ok(text.split('\n').length < 500, 'under 500 lines');
  const { meta, body } = frontmatter(text);
  assert.deepEqual(Object.keys(meta).sort(), ['allowed-tools', 'argument-hint', 'description', 'name']);
  assert.equal(meta.name, 'sim.study.viz');
  assert.equal(path.basename(SKILL), meta.name, 'the folder is named as the skill');
  assert.ok(meta.description.length > 80 && meta.description.length < 1536, 'a description of when to use it, within the listing limit');
  assert.doesNotMatch(meta.description, /anthropic|official|claude/i);
  assert.ok(meta['argument-hint'].length > 5);
  assert.deepEqual(meta['allowed-tools'], ['Read', 'Write', 'Edit', ALLOWED_BASH], 'Read, Write, Edit and the helper command only');
  assert.match(body, /\$ARGUMENTS/, 'the prompt reaches the body');
  // every command line the body asks for is the helper, written as the allowed rule expects
  const commands = body.split('\n').filter((l) => /^\s*(?:node|npm|npx|python|curl|wget|cd|sudo|git|gh)\b/.test(l));
  assert.ok(commands.length >= 5, `${commands.length} command lines`);
  for (const c of commands) assert.match(c.trim(), /^node "\$\{CLAUDE_SKILL_DIR\}\/scripts\/playground\.mjs" (?:init|add <id>|check <id>|serve|contribute <id>)$/, c);
  // the one other command named is Study Machine's test run, which the reader runs in their own clone
  for (const m of body.matchAll(/`node ([^`]+)`/g)) if (m[1] !== '--test test/*.test.js') assert.match(m[1], /^"\$\{CLAUDE_SKILL_DIR\}\/scripts\/playground\.mjs" (?:init|init --data data\/<their-file>\.json|example|<command>)$/, m[0]);
});

test('SKILL.md explains the packages, keeps the guardrails, and leaves git and the pull request to the reader', () => {
  const text = readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8');
  const readme = readFileSync(path.join(SKILL, 'examples', 'swimmer', 'README.md'), 'utf8');
  for (const doc of [text, readme]) {
    assert.doesNotMatch(doc, /^\s*(?:npm|npx|pip|brew|apt|yarn|pnpm|curl|wget|sudo|chmod|chown|git|gh)\b/m, 'no command lines but the helper');
    assert.doesNotMatch(doc, /process\.env|\$HOME|~\/|\.ssh|\.aws|\.env\b|settings\.json|hooks?\.json/);
    assert.doesNotMatch(doc, /CLAUDE_PLUGIN_ROOT|CLAUDE_PLUGIN_DATA/);
    for (const m of doc.matchAll(/\bhttps?:\/\/[^\s)`'"]+/g)) assert.match(m[0], /^http:\/\/127\.0\.0\.1:/, `only the local address: ${m[0]}`);
  }
  for (const [phrase, what] of [
    [/## How the packages fit together/, 'the explainer'],
    [/sim\.data \(an R package\) simulates[\s\S]*YAML workflows of SQL\s+steps/, 'what sim.data is'],
    [/Study Machine turns a simulated study[\s\S]*replay it day by day/, 'what Study Machine is'],
    [/Sim Study, this repository, is the guided case-study site/, 'what Sim Study is'],
    [/vendor\/sim\.data\/prebuilt\.json/, 'where sim.data is pinned'],
    [/vendor\/study\.machine\//, 'where Study Machine is pinned'],
    [/Simulated data only/, 'simulated data'],
    [/Nothing leaves this computer/, 'nothing leaves'],
    [/Never fetch or install/, 'no fetch or install'],
    [/no sudo/, 'no sudo'],
    [/Do not change settings, permissions or hooks/, 'no settings'],
    [/Work only inside the clone/, 'only the clone'],
    [/local address only/, 'local address only'],
    [/a lint,\s+not a sandbox/, 'a lint'],
    [/This step is required/, 'looking is required'],
    [/Only when the reader asks/, 'contribute only on request'],
    [/You do not run git, push or open pull requests/, 'the reader opens the pull request'],
    [/test\/hygiene\.test\.js/, 'the hygiene folder list'],
    [/demo\/previews\/<id>\.gif/, 'the previews'],
    [/node --test test\/\*\.test\.js/, 'the Study Machine tests'],
    [/init --data data\/<their-file>\.json/, 'the reader\'s own data'],
  ]) {
    assert.match(text, phrase, what);
  }
  for (const p of ['core/contract.js', 'core/study.js', 'core/replay.js', 'core/dom.js', 'DATA.md', 'examples/swimmer/index.js']) {
    assert.ok(text.includes(p), `SKILL.md points the agent at the playground's ${p}`);
  }
});

test('the skill folder holds the skill, its helper, the host page, the example and the templates, and nothing else', () => {
  assert.deepEqual(readdirSync(path.join(ROOT, '.claude')), ['skills'], 'no settings or hooks next to the skill');
  assert.deepEqual(readdirSync(path.join(ROOT, '.claude', 'skills')), ['sim.study.viz']);
  assert.deepEqual(listing(SKILL), [
    'SKILL.md', 'examples', 'examples/swimmer', 'examples/swimmer/README.md', 'examples/swimmer/index.js', 'examples/swimmer/swimmer.css',
    'host', 'host/host.css', 'host/host.js', 'host/index.html',
    'scripts', 'scripts/playground.mjs', 'scripts/source.js', 'scripts/view-rules.js',
    'templates', 'templates/CHECKLIST.md.txt', 'templates/view.test.js.txt',
  ].map((p) => p.split('/').join(path.sep)));
  const home = new RegExp(['/', '(?:Users|home)', '/[^/\\s]+'].join(''));
  for (const p of [...listing(SKILL).map((r) => path.join(SKILL, r)), fileURLToPath(import.meta.url)]) {
    if (statSync(p).isFile()) assert.doesNotMatch(readFileSync(p, 'utf8'), home, `${path.relative(ROOT, p)} names a local path`);
  }
});

test('the host page carries the server\'s policy, with no inline script, style or handler', () => {
  const html = readFileSync(path.join(SKILL, 'host', 'index.html'), 'utf8');
  assert.equal(html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1], CSP);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i);
  assert.doesNotMatch(html, /<style\b|\sstyle\s*=|\son[a-z]+\s*=/i);
  for (const m of html.matchAll(/\b(?:src|href)="([^"]*)"/g)) assert.doesNotMatch(m[1], /\/\/|http/i, m[1]);
  const js = readFileSync(path.join(SKILL, 'host', 'host.js'), 'utf8');
  assert.deepEqual(Array.from(js.matchAll(/^import .* from '([^']+)';$/gm), (m) => m[1]), ['../views/index.js', '../core/contract.js', '../adapter/datasim.js', './reader-views.js']);
  assert.equal((js.match(/\bfetch\(/g) || []).length, 1, 'one fetch');
  assert.match(js, /fetch\(new URL\(DATA\.url, import\.meta\.url\), \{ credentials: 'omit' \}\)/, 'the study, from this site, without credentials');
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|localStorage|sessionStorage|indexedDB|\beval\(|new Function/);
});

// --- the helper's source ----------------------------------------------------------------------------

test('the helper uses Node built-ins only: no child processes, outbound network, environment or opener', () => {
  const src = readFileSync(HELPER, 'utf8');
  for (const m of src.matchAll(/^import\b[^;]*?from '([^']+)';/gms)) assert.match(m[1], /^node:(?:http|crypto|fs|path|url)$/, m[1]);
  // it loads code in one place, three fixed files; the other import( is text it writes for the browser
  const loads = Array.from(src.matchAll(/\bimport\s*\(([^)]*\))?/g), (m) => m[0]).filter((m) => !m.startsWith("import('node:")); // JSDoc types
  assert.deepEqual(loads, [
    "import(pathToFileURL(join(SKILL_DIR, 'scripts', 'view-rules.js')",
    "import(pathToFileURL(join(repo, SM, 'adapter', 'datasim.js')",
    "import(pathToFileURL(join(repo, SM, 'core', 'study.js')",
    'import(${q(`../views/${v.id}/index.js`)',
  ], loads.join(' | '));
  for (const [pattern, what] of [
    [/child_process|\bspawn\b|\bexecFile\b|\bexecSync\b|\bfork\s*\(/, 'child processes'],
    [/process\.env|\benv\b\s*\[|os\.homedir|\bhomedir\b/, 'the environment'],
    [/\bfetch\s*\(|\bhttps?\.(?:request|get)\b|\brequest\s*\(|node:(?:https|net|tls|dgram|dns|http2)|\bWebSocket\b|\bconnect\s*\(/, 'an outbound network call'],
    [/\bopen\b|xdg-|\bstart\s+http|\bexplorer\b/, 'opening a browser or file'],
    [/\brequire\s*\(|\beval\s*\(|new Function\b/, 'other code loading'],
    [/\b(?:rmSync|rmdirSync|unlinkSync|renameSync|rm|unlink|rename|symlinkSync|chmodSync|chownSync)\s*\(/, 'removing, moving or linking files'],
    [/\bsudo\b|\bgit\b\s+(?:push|commit|clone)|\bgh\b\s/, 'sudo or git'],
  ]) {
    assert.doesNotMatch(src, pattern, `the helper has ${what}`);
  }
  assert.match(src, /^export const HOST = '127\.0\.0\.1';$/m);
  assert.deepEqual(src.match(/\.listen\([^)]*\)/g), ['.listen(port, HOST, done)'], 'one listen, on HOST');
  assert.equal(HOST, '127.0.0.1');
  // the rules it carries import only each other
  const vr = readFileSync(path.join(SKILL, 'scripts', 'view-rules.js'), 'utf8');
  assert.deepEqual(Array.from(vr.matchAll(/from '([^']+)'/g), (m) => m[1]), ['./source.js']);
  assert.doesNotMatch(readFileSync(path.join(SKILL, 'scripts', 'source.js'), 'utf8'), /^import /m);
});

// --- the playground flow ------------------------------------------------------------------------------

test('init, example, add and check work in a clone and write nothing outside the playground', async () => {
  const c = clone();
  const before = listing(c);
  const lines = [];
  assert.equal(await pg.main(['init'], { ...at(c), log: (l) => lines.push(l) }), 0);
  const root = path.join(c, PLAYGROUND_NAME);
  for (const p of ['core/contract.js', 'core/study.js', 'core/replay.js', 'core/dom.js', 'core/stage.css', 'adapter/datasim.js', 'views/index.js', 'views/tree/index.js',
    'host/index.html', 'host/host.js', 'host/host.css', 'host/reader-views.js', 'study/prebuilt.json', 'study/LICENSE.md', 'examples/swimmer/index.js',
    'DATA.md', 'README.md', 'index.html', 'playground.json', 'LICENSE', 'NOTICE', '.gitignore']) {
    assert.ok(existsSync(path.join(root, p)), `${p} is in the playground`);
  }
  assert.equal(readFileSync(path.join(root, '.gitignore'), 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).join(), '*', 'git ignores the whole playground');
  for (const f of readdirSync(path.join(c, 'vendor/study.machine/core'))) assert.equal(sha(path.join(root, 'core', f)), sha(path.join(c, 'vendor/study.machine/core', f)), f);
  assert.equal(sha(path.join(root, 'views/index.js')), sha(path.join(c, 'vendor/study.machine/views/index.js')));
  assert.equal(sha(path.join(root, 'study/prebuilt.json')), sha(path.join(c, 'vendor/sim.data/prebuilt.json')));
  assert.match(readFileSync(path.join(root, 'DATA.md'), 'utf8'), /\| `Raw_AE` \| \d+ \|/);
  assert.match(readFileSync(path.join(root, 'host/reader-views.js'), 'utf8'), /label: "sim\.data [0-9.]+ example study, seed 1 \(simulated\)"/);

  assert.equal(await pg.main(['example'], { ...at(c), log: () => {} }), 0);
  const registry = readFileSync(path.join(root, 'host', 'reader-views.js'), 'utf8');
  assert.match(registry, /Object\.freeze\(\{ id: "swimmer", css: "swimmer\/swimmer\.css", load: \(\) => import\("\.\.\/views\/swimmer\/index\.js"\) \}\),/);
  const result = await pg.checkPlaygroundView({ ...at(c), id: 'swimmer' });
  assert.deepEqual(result.problems, []);
  assert.ok(result.ok);
  assert.ok(result.notes.some((n) => /nothing in the view was run/.test(n)));
  const out = [];
  assert.equal(await pg.main(['check', 'swimmer'], { ...at(c), log: (l) => out.push(l) }), 0);
  assert.equal(out.at(-1), 'PASS views/swimmer/');

  // a second init is safe: the reader's view and its registration stay
  writeFileSync(path.join(root, 'views', 'swimmer', 'README.md'), 'changed by the reader\n');
  await pg.initPlayground(at(c));
  assert.equal(readFileSync(path.join(root, 'views', 'swimmer', 'README.md'), 'utf8'), 'changed by the reader\n');
  assert.match(readFileSync(path.join(root, 'host', 'reader-views.js'), 'utf8'), /id: "swimmer"/);
  // nothing else in the clone changed
  assert.deepEqual(listing(c).filter((p) => !p.startsWith(PLAYGROUND_NAME)), before);
});

test('the worked example passes check and the contract\'s shape check, and matches the skill\'s copy', async () => {
  const c = clone();
  await pg.initPlayground(at(c));
  await pg.copyExample(at(c));
  const root = path.join(c, PLAYGROUND_NAME);
  assert.ok((await pg.checkPlaygroundView({ ...at(c), id: 'swimmer' })).ok);
  for (const f of ['index.js', 'swimmer.css', 'README.md']) assert.equal(sha(path.join(root, 'views/swimmer', f)), sha(path.join(SKILL, 'examples/swimmer', f)), f);
  // loading the module runs only its top level (this repository's own code); it draws nothing here
  const mod = await import(pathToFileURL(path.join(root, 'views', 'swimmer', 'index.js')).href);
  const { checkView } = await import(pathToFileURL(path.join(root, 'core', 'contract.js')).href);
  assert.deepEqual(checkView(mod), []);
  assert.deepEqual({ ...mod.meta }, { id: 'swimmer', name: 'Swimmer plot', pixel: false, version: 0 });
  assert.equal(mod.laneEnd({ enrollDay: 10, endDay: 50 }, 30), 30);
});

/** A playground with views written by the test: write(id, files) puts files in views/<id>/. */
async function scratchPlayground() {
  const c = clone();
  await pg.initPlayground(at(c));
  const root = path.join(c, PLAYGROUND_NAME);
  const write = (id, files) => {
    for (const [name, src] of Object.entries(typeof files === 'string' ? { 'index.js': files } : files)) {
      mkdirSync(path.join(root, 'views', id, name, '..'), { recursive: true });
      writeFileSync(path.join(root, 'views', id, name), src);
    }
  };
  const check = (id) => pg.checkPlaygroundView({ ...at(c), id });
  return { c, root, write, check };
}

const HEAD = "import { CONTRACT_VERSION } from '../../core/contract.js';\n";
/** A view that keeps every rule, with `body` added at the end of the file. */
const viewSource = (id, body = '') =>
  `${HEAD}/** m */\nexport const meta = { id: '${id}', name: 'T', pixel: false, version: CONTRACT_VERSION };\n/** m */\nexport function mount(el) {\n  return { setDay() {}, follow() {}, on: () => () => {}, destroy() {} };\n}\n${body}`;
const rulesOf = (result) => result.problems.map((p) => p.rule);

test('check is static: a view that would break when run is read, never run', async () => {
  const { write, check } = await scratchPlayground();
  write('broken', viewSource('broken', 'const = ;\nthrow new Error("loaded");\n'));
  const result = await check('broken');
  assert.deepEqual(result.problems, []);
  assert.ok(result.notes.some((n) => /static checks only/.test(n)));
});

test('check fails a view with innerHTML, a fetch, a missing export, the wrong id, a bad import, Node or no JSDoc', async () => {
  const { c, write, check } = await scratchPlayground();
  write('bad-html', `${HEAD}/** m */\nexport const meta = { id: 'bad-html', name: 'Bad', pixel: false, version: CONTRACT_VERSION };\n/** m */\nexport function mount(el) {\n  el.innerHTML = '<b>x</b>';\n  fetch('/x');\n  return {};\n}\n`);
  const html = await check('bad-html');
  assert.equal(html.ok, false);
  assert.ok(html.problems.some((p) => p.rule === 'innerHTML/outerHTML' && p.line === 6), JSON.stringify(html.problems));
  assert.ok(html.problems.some((p) => p.rule === 'fetch' && p.line === 7));
  write('no-mount', `${HEAD}/** m */\nexport const meta = { id: 'no-mount', name: 'No mount', pixel: false, version: CONTRACT_VERSION };\n`);
  assert.ok((await check('no-mount')).problems.some((p) => p.rule === 'contract' && /mount/.test(p.why)));
  write('no-meta', '/** m */\nexport function mount(el) {\n  return {};\n}\n');
  assert.ok((await check('no-meta')).problems.some((p) => p.rule === 'contract' && /meta/.test(p.why)));
  write('wrong-id', viewSource('other'));
  assert.ok((await check('wrong-id')).problems.some((p) => p.rule === 'meta.id' && /"other"/.test(p.why)));
  write('bad-import', `import x from 'https://example.com/x.js';\n${viewSource('bad-import')}`);
  assert.ok((await check('bad-import')).problems.some((p) => p.rule === 'import path' && p.line === 1));
  write('node-reach', viewSource('node-reach', 'const home = process.cwd();\n'));
  assert.ok((await check('node-reach')).problems.some((p) => p.rule === 'Node global' && p.line === 8));
  write('no-doc', viewSource('no-doc', 'export const extra = 1;\n'));
  assert.ok((await check('no-doc')).problems.some((p) => p.rule === 'JSDoc' && p.line === 8));
  write('tree', viewSource('tree'));
  assert.ok((await check('tree')).problems.some((p) => p.rule === 'id'), 'a Study Machine id is refused');
  write('unclosed', viewSource('unclosed', 'const s = `open;\n'));
  assert.ok(rulesOf(await check('unclosed')).includes('unreadable'));
  const out = [];
  assert.equal(await pg.main(['check', 'bad-html'], { ...at(c), log: (l) => out.push(l) }), 1);
  assert.ok(out.some((l) => /FAIL views\/bad-html\/index\.js:6 {2}\[innerHTML\/outerHTML\]/.test(l)), out.join('\n'));
});

test('check fails every way around the rules the review found, and the ones next to them', async () => {
  const { write, check } = await scratchPlayground();
  const cases = [
    ['fn-no-new', "const g = Function('return globalThis')();\n", 'Function'],
    ['fn-new', "const g = new Function('return 1');\n", 'Function'],
    ['ctor-chain', 'const F = ({}).constructor.constructor;\n', 'constructor access'],
    ['ctor-spaced', 'const F = (() => 1) . constructor ;\n', 'constructor access'],
    ['ctor-bracket', "const F = (() => 1)['constructor'];\n", 'constructor access'],
    ['ctor-key', 'const F = Object.getPrototypeOf(f).constructor;\n', 'constructor access'],
    ['dyn-import', "const m = import('./x.js');\n", 'dynamic import'],
    ['import-meta', 'const u = import.meta.url;\n', 'import.meta'],
    ['builtin', "const fs = process.getBuiltinModule('node:fs');\n", 'getBuiltinModule'],
    ['reflect', "const w = Reflect.get(Object, 'x');\n", 'Reflect'],
    ['global-this', 'const g = globalThis;\n', 'globalThis'],
    ['self-ref', 'const loc = self.location;\n', 'self'],
    ['top-ref', 'const loc = top.location;\n', 'top'],
    ['node-buffer', "const b = Buffer.from('x');\n", 'Node global'],
  ];
  for (const [id, body, rule] of cases) {
    write(id, viewSource(id, body));
    const r = await check(id);
    assert.equal(r.ok, false, id);
    assert.ok(rulesOf(r).includes(rule), `${id}: ${JSON.stringify(r.problems)}`);
  }
  const imports = [
    ['from-tight', "import { readFileSync } from'node:fs';\n", 'import path'],
    ['from-tab', 'import { readFileSync } from\t"node:fs";\n', 'import path'],
    ['side-effect', "import 'node:child_process';\n", 'side-effect import'],
    ['side-effect-dq', 'import "./helper.js";\n', 'side-effect import'],
    ['template-spec', 'import { x } from `./x.js`;\n', 'template-literal specifier'],
    ['reexport', "export * from'node:fs';\n", 'import path'],
  ];
  for (const [id, line, rule] of imports) {
    write(id, line + viewSource(id));
    const r = await check(id);
    assert.equal(r.ok, false, id);
    assert.ok(rulesOf(r).includes(rule), `${id}: ${JSON.stringify(r.problems)}`);
  }
  assert.deepEqual(rules.importsOf("import a from'./a.js';\nimport './b.js';\nexport { c } from \"./c.js\";"), [
    { path: './a.js', line: 1 },
    { path: './b.js', line: 2 },
    { path: './c.js', line: 3 },
  ]);
  assert.deepEqual(rules.importsOf("const s = 'import x from \"node:fs\"';"), [], 'text in a string is not an import');
  write('local-top', viewSource('local-top', 'const top = 4;\nconst box = { top: 1, self: 2 };\nconst y = box.top + top;\n'));
  assert.deepEqual((await check('local-top')).problems, [], 'names that only look like the globals are fine');
});

test('core must be vendor/study.machine/core/ by sha256: a changed, extra or missing file fails; a view imports only those files', async () => {
  const { root, write, check } = await scratchPlayground();
  write('good', viewSource('good'));
  assert.deepEqual((await check('good')).problems, []);
  writeFileSync(path.join(root, 'core', 'helper-c.js'), 'export const x = 1;\n');
  write('planted', "import { x } from '../../core/helper-c.js';\n" + viewSource('planted'));
  const planted = await check('planted');
  assert.ok(planted.problems.some((p) => p.rule === 'core changed' && p.file === 'core/helper-c.js'), JSON.stringify(planted.problems));
  assert.ok(planted.problems.some((p) => p.rule === 'import path' && /helper-c/.test(p.why)));
  assert.equal((await check('good')).ok, false, 'an extra core file fails every view');
  unlinkSync(path.join(root, 'core', 'helper-c.js'));
  const dom = path.join(root, 'core', 'dom.js');
  const saved = readFileSync(dom);
  writeFileSync(dom, saved + '\n// changed\n');
  assert.deepEqual((await check('good')).problems.map((p) => [p.file, p.rule]), [['core/dom.js', 'core changed']]);
  unlinkSync(dom);
  assert.ok((await check('good')).problems.some((p) => p.file === 'core/dom.js' && /missing/.test(p.why)));
  writeFileSync(dom, saved);
  assert.deepEqual((await check('good')).problems, []);
  write('allow', {
    'index.js': "import { createDom } from '../../core/dom.js';\nimport { scale } from './parts/scale.js';\n" + viewSource('allow'),
    'parts/scale.js': "import { CONTRACT_VERSION } from '../../core/contract.js';\n/** s */\nexport const scale = CONTRACT_VERSION;\n",
  });
  assert.deepEqual((await check('allow')).problems.map((p) => [p.file, p.rule]), [['views/allow/parts/scale.js', 'import path']], 'core is imported from index.js\'s folder only');
  write('missing-own', "import { x } from './nothere.js';\n" + viewSource('missing-own'));
  assert.ok((await check('missing-own')).problems.some((p) => p.rule === 'import path' && /not in the view's folder/.test(p.why)));
  write('no-such-core', "import { x } from '../../core/secrets.js';\n" + viewSource('no-such-core'));
  assert.ok(rulesOf(await check('no-such-core')).includes('import path'));
  write('up-one', "import { VIEWS } from '../index.js';\n" + viewSource('up-one'));
  assert.ok(rulesOf(await check('up-one')).includes('import path'));
  write('adapter-reach', "import { fromDatasimPrebuilt } from '../../adapter/datasim.js';\n" + viewSource('adapter-reach'));
  assert.ok(rulesOf(await check('adapter-reach')).includes('import path'));
});

test('check holds stylesheets to the CSS rules and to the one the View menu links', async () => {
  const id = 'demo-view';
  const css = (s) => pg.cssProblems(s, id).problems.map((p) => p.rule);
  assert.deepEqual(css('.sm-demo-view-a { color: red; background: url(data:image/png;base64,AAAA); }'), []);
  assert.deepEqual(css('.sm-demo-view-a { background: image-set("data:image/png;base64,AA" 1x, url(data:image/png;base64,BB) 2x); }'), []);
  assert.deepEqual(css('.sm-demo-view-a { background: url(https://example.com/x.png); }'), ['url()']);
  assert.deepEqual(css('.sm-demo-view-a { background: url(/x.png); }'), ['url()']);
  assert.deepEqual(css('.sm-demo-view-a { background: u\\72l(https://example.com/x.png); }'), ['CSS escape']);
  assert.deepEqual(css('.sm-demo-view-a { background: image-set("https://example.com/x.png" 1x); }'), ['image-set()']);
  assert.deepEqual(css('.sm-demo-view-a { background: image("x.png"); }'), ['CSS image function']);
  assert.deepEqual(css('@import "x.css";'), ['@import']);
  assert.deepEqual(css('.sm-demo-view-a { width: expression(alert(1)); }'), ['script in CSS']);
  assert.deepEqual(pg.cssProblems('p { color: red; }', id).warnings.map((w) => w.rule), ['unscoped selector']);
  const { c, root, write, check } = await scratchPlayground();
  write(id, viewSource(id));
  await pg.addView({ ...at(c), id });
  assert.deepEqual((await check(id)).problems, []);
  writeFileSync(path.join(root, 'views', id, `${id}.css`), '.sm-demo-view-a { color: red; }\n');
  assert.ok((await check(id)).problems.some((p) => p.rule === 'stylesheet' && /run: add demo-view/.test(p.why)), 'a stylesheet added after add is not linked until add runs again');
  await pg.addView({ ...at(c), id });
  assert.deepEqual((await check(id)).problems, []);
  writeFileSync(path.join(root, 'views', id, `${id}.css`), '.sm-demo-view-a {\n  background: url(https://example.com/x.png);\n}\n');
  assert.ok((await check(id)).problems.some((p) => p.rule === 'url()' && p.line === 2 && p.file === `views/${id}/${id}.css`));
});

test('check refuses hidden files, links, odd names and deep folders; names cannot break the View menu', async () => {
  const { c, root, write, check } = await scratchPlayground();
  write('hidden', { 'index.js': viewSource('hidden'), '.env': 'x=1\n' });
  assert.ok((await check('hidden')).problems.some((p) => p.rule === 'hidden file' && p.file === 'views/hidden/.env'));
  write('linked', viewSource('linked'));
  symlinkSync(path.join(root, 'core', 'dom.js'), path.join(root, 'views', 'linked', 'dom.js'));
  assert.ok(rulesOf(await check('linked')).includes('symbolic link'));
  write('quoted', { 'index.js': viewSource('quoted'), "it's.css": '.sm-quoted-a { color: red; }\n' });
  assert.ok((await check('quoted')).problems.some((p) => p.rule === 'file name' && /it's\.css/.test(p.why)));
  await assert.rejects(pg.addView({ ...at(c), id: 'quoted' }), /name the stylesheet/);
  write('deep', { 'index.js': viewSource('deep'), 'a/b/c.js': '/** c */\nexport const c = 1;\n' });
  assert.ok(rulesOf(await check('deep')).includes('folder'));
  assert.throws(() => pg.registrySource([{ id: 'x', css: "x/it's.css" }], 'ok'), /bad view entry/);
  assert.throws(() => pg.registrySource([{ id: 'x"y', css: null }], 'ok'), /bad view entry/);
  assert.throws(() => pg.registrySource([], 'a\n<script>'), /bad data label/);
});

// --- what the helper refuses --------------------------------------------------------------------------

test('the helper refuses to write outside the playground, through links, into folders it did not make, or from another folder', async () => {
  const outside = scratch('viz-outside-');
  // the playground folder itself is a link to elsewhere
  const c1 = clone();
  symlinkSync(outside, path.join(c1, PLAYGROUND_NAME));
  await assert.rejects(pg.initPlayground(at(c1)), /symbolic link/);
  assert.deepEqual(readdirSync(outside), [], 'nothing written through the link');
  // a link inside the playground
  const c2 = clone();
  await pg.initPlayground(at(c2));
  const root = path.join(c2, PLAYGROUND_NAME);
  symlinkSync(outside, path.join(root, 'views', 'evil'));
  assert.throws(() => pg.safePath(root, 'views/evil/index.js'), /symbolic link/);
  assert.throws(() => pg.safePath(root, '../escape.txt'), /outside/);
  assert.throws(() => pg.safePath(root, '/etc/passwd'), /outside/);
  await assert.rejects(pg.addView({ ...at(c2), id: 'evil' }), /symbolic link/);
  await assert.rejects(pg.checkPlaygroundView({ ...at(c2), id: 'evil' }), /symbolic link/);
  await assert.rejects(pg.contributeView({ ...at(c2), id: 'evil' }), /symbolic link/);
  await assert.rejects(pg.addView({ ...at(c2), id: '../escape' }), /lower-case/);
  await assert.rejects(pg.addView({ ...at(c2), id: 'flow' }), /Study Machine's own/);
  assert.deepEqual(readdirSync(outside), []);
  // host/reader-views.js replaced by a link: the registry is not written through it
  const target = path.join(outside, 'registry.js');
  writeFileSync(target, 'outside\n');
  const c3 = clone();
  await pg.initPlayground(at(c3));
  const reg = path.join(c3, PLAYGROUND_NAME, 'host', 'reader-views.js');
  unlinkSync(reg);
  symlinkSync(target, reg);
  await assert.rejects(pg.initPlayground(at(c3)), /symbolic link/);
  assert.equal(readFileSync(target, 'utf8'), 'outside\n');
  // a contribute folder replaced by a link
  const c3b = clone();
  await pg.initPlayground(at(c3b));
  await pg.copyExample(at(c3b));
  symlinkSync(outside, path.join(c3b, PLAYGROUND_NAME, 'contribute'));
  await assert.rejects(pg.contributeView({ ...at(c3b), id: 'swimmer' }), /symbolic link/);
  assert.deepEqual(readdirSync(outside), ['registry.js']);
  // a folder of the same name that the helper did not make
  const c4 = clone();
  mkdirSync(path.join(c4, PLAYGROUND_NAME));
  writeFileSync(path.join(c4, PLAYGROUND_NAME, 'keep.txt'), 'keep\n');
  await assert.rejects(pg.initPlayground(at(c4)), /not made by this helper/);
  assert.deepEqual(readdirSync(path.join(c4, PLAYGROUND_NAME)), ['keep.txt']);
  // run from anywhere but the clone's top folder, or with a folder argument
  mkdirSync(path.join(c4, 'docs'));
  await assert.rejects(pg.initPlayground({ cwd: path.join(c4, 'docs'), repo: c4 }), /top folder of your sim\.study clone/);
  await assert.rejects(pg.initPlayground({ cwd: outside, repo: c4 }), /top folder of your sim\.study clone/);
  assert.ok(!existsSync(path.join(c4, 'docs', PLAYGROUND_NAME)));
  await assert.rejects(pg.main(['init', 'elsewhere'], { ...at(c4), log: () => {} }), /takes no folder/);
  assert.ok(!existsSync(path.join(c4, 'elsewhere')));
  // a clone without the vendored copies says what is missing and writes nothing
  const bare = scratch('viz-bare-');
  await assert.rejects(pg.initPlayground(at(bare)), /needs Sim Study with the Study Machine views work merged/);
  assert.deepEqual(readdirSync(bare), []);
});

test('--data reads only a sim.data prebuilt file inside the playground, and bundled goes back', async () => {
  const c = clone();
  await pg.initPlayground(at(c));
  const root = path.join(c, PLAYGROUND_NAME);
  const bundled = path.join(c, 'vendor', 'sim.data', 'prebuilt.json');
  copyFileSync(bundled, path.join(c, 'outside.json'));
  await assert.rejects(pg.initPlayground({ ...at(c), data: 'outside.json' }), /inside study-machine-playground/);
  await assert.rejects(pg.initPlayground({ ...at(c), data: '../outside.json' }), /inside study-machine-playground/);
  await assert.rejects(pg.initPlayground({ ...at(c), data: path.join(c, 'outside.json') }), /inside study-machine-playground/);
  symlinkSync(path.join(c, 'outside.json'), path.join(root, 'data', 'linked.json'));
  await assert.rejects(pg.initPlayground({ ...at(c), data: 'data/linked.json' }), /symbolic link|outside/);
  writeFileSync(path.join(root, 'data', 'wrong.json'), JSON.stringify({ format: 'something-else/1' }));
  await assert.rejects(pg.initPlayground({ ...at(c), data: 'data/wrong.json' }), /datasim-prebuilt\/1/);
  writeFileSync(path.join(root, 'data', 'broken.json'), '{ not json');
  await assert.rejects(pg.initPlayground({ ...at(c), data: 'data/broken.json' }), /not JSON/);
  assert.equal(sha(path.join(root, DATA())), sha(bundled), 'the data did not change');
  copyFileSync(bundled, path.join(root, 'data', 'my-study.json'));
  assert.equal(await pg.main(['init', '--data', 'data/my-study.json'], { ...at(c), log: () => {} }), 0);
  assert.deepEqual(JSON.parse(readFileSync(path.join(root, 'playground.json'), 'utf8')).data, { source: 'reader', file: 'data/my-study.json' });
  assert.match(readFileSync(path.join(root, 'host', 'reader-views.js'), 'utf8'), /label: "Your sim\.data study \(my-study\.json\)"/);
  await pg.initPlayground(at(c));
  assert.match(readFileSync(path.join(root, 'DATA.md'), 'utf8'), /your file data\/my-study\.json/, 'a second init keeps the reader\'s data');
  await pg.main(['init', '--data', 'bundled'], { ...at(c), log: () => {} });
  assert.doesNotMatch(readFileSync(path.join(root, 'host', 'reader-views.js'), 'utf8'), /Your sim\.data study/);
  // the documented first run: the reader makes data/ and puts the file there before any init
  const c2 = clone();
  mkdirSync(path.join(c2, PLAYGROUND_NAME, 'data'), { recursive: true });
  copyFileSync(bundled, path.join(c2, PLAYGROUND_NAME, 'data', 'mine.json'));
  await pg.initPlayground({ ...at(c2), data: 'data/mine.json' });
  assert.match(readFileSync(path.join(c2, PLAYGROUND_NAME, 'DATA.md'), 'utf8'), /your file data\/mine\.json/);
});

// --- contribute ------------------------------------------------------------------------------------------

test('contribute writes only inside the playground: the view, a test, the snippets and a checklist that follows CONTRIBUTING.md', async () => {
  const c = clone();
  await pg.initPlayground(at(c));
  await pg.copyExample(at(c));
  const root = path.join(c, PLAYGROUND_NAME);
  const before = listing(c);
  const lines = [];
  assert.equal(await pg.main(['contribute', 'swimmer'], { ...at(c), log: (l) => lines.push(l) }), 0);
  const added = listing(c).filter((p) => !before.includes(p));
  const out = path.join(PLAYGROUND_NAME, 'contribute', 'swimmer');
  assert.ok(added.length > 0 && added.every((p) => p === path.join(PLAYGROUND_NAME, 'contribute') || p.startsWith(out)), added.join(', '));
  assert.deepEqual(listing(path.join(c, out)), [
    'CHECKLIST.md', 'snippets', 'snippets/front-page-card.html', 'snippets/provenance.md', 'snippets/readme-row.md', 'snippets/views-index.txt',
    'test', 'test/swimmer.test.js', 'views', 'views/swimmer', 'views/swimmer/README.md', 'views/swimmer/index.js', 'views/swimmer/swimmer.css',
  ].map((p) => p.split('/').join(path.sep)));
  for (const f of ['index.js', 'swimmer.css', 'README.md']) assert.equal(sha(path.join(c, out, 'views/swimmer', f)), sha(path.join(root, 'views/swimmer', f)), f);
  assert.ok(lines.some((l) => /Nothing was sent anywhere/.test(l)));
  const t = readFileSync(path.join(c, out, 'test', 'swimmer.test.js'), 'utf8');
  assert.doesNotMatch(t, /__[A-Z_]+__/, 'every placeholder filled');
  assert.match(t, /import \* as view from '\.\.\/views\/swimmer\/index\.js';/);
  assert.match(t, /assert\.equal\(entry\.css, 'swimmer\/swimmer\.css'\);/);
  assert.match(t, /\.\.\/vendor\/datasim\/0\.1\.0\/prebuilt\.json/, 'Study Machine\'s own vendored study');
  assert.match(readFileSync(path.join(c, out, 'snippets', 'views-index.txt'), 'utf8'), /import \* as swimmer from '\.\/swimmer\/index\.js';[\s\S]*Object\.freeze\(\{ view: swimmer, css: 'swimmer\/swimmer\.css' \}\),/);
  assert.match(readFileSync(path.join(c, out, 'snippets', 'front-page-card.html'), 'utf8'), /<li><a href="demo\/\?view=swimmer"><picture><source media="\(prefers-reduced-motion: reduce\)" srcset="demo\/previews\/swimmer\.png"><img src="demo\/previews\/swimmer\.gif" width="480" height="300" loading="lazy" alt="Swimmer plot: [^"]+"><\/picture><span>Swimmer plot<\/span><\/a><\/li>/);
  const list = readFileSync(path.join(c, out, 'CHECKLIST.md'), 'utf8');
  assert.doesNotMatch(list, /__[A-Z_]+__/);
  for (const must of ['CONTRIBUTING.md', 'views/index.js', 'index.html', 'demo/previews/swimmer.gif', 'demo/previews/swimmer.png', '480 x 300', 'README.md', 'PROVENANCE.md',
    'test/hygiene.test.js', "'swimmer'", 'test/embed.test.js', 'node --test test/*.test.js', 'pull request', 'simulated', 'ran no git']) {
    assert.ok(list.includes(must), `CHECKLIST.md names ${must}`);
  }
  const home = new RegExp(['/', '(?:Users|home)', '/'].join(''));
  for (const p of listing(path.join(c, out))) {
    const f = path.join(c, out, p);
    if (statSync(f).isFile()) assert.doesNotMatch(readFileSync(f, 'utf8'), home, `${p} names a local path`);
  }
  // a view that does not pass check is not prepared
  writeFileSync(path.join(root, 'views', 'swimmer', 'index.js'), readFileSync(path.join(root, 'views', 'swimmer', 'index.js'), 'utf8') + '\nfetch("/x");\n');
  await assert.rejects(pg.contributeView({ ...at(c), id: 'swimmer' }), /does not pass check yet/);
  await assert.rejects(pg.contributeView({ ...at(c), id: 'no-such-view' }), /is not there/);
});

// --- the server --------------------------------------------------------------------------------------------

/** One raw request: the path is sent exactly as given. */
function fetchRaw(port, p, method = 'GET', headers = {}) {
  return new Promise((done, fail) => {
    const req = request({ host: HOST, port, path: p, method, headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => done({ status: res.statusCode, headers: res.headers, body }));
    });
    req.on('error', fail);
    req.end();
  });
}

test('the server binds 127.0.0.1, checks Host, answers GET and HEAD only, sends the policy and nosniff, and refuses escapes', async () => {
  const c = clone();
  await pg.initPlayground(at(c));
  await pg.copyExample(at(c));
  const root = path.join(c, PLAYGROUND_NAME);
  writeFileSync(path.join(c, 'secret.txt'), 'SECRET\n');
  symlinkSync(path.join(c, 'secret.txt'), path.join(root, 'link.txt'));
  const server = await pg.servePlayground({ ...at(c), port: 0 });
  try {
    const { address, port } = server.address();
    assert.equal(address, '127.0.0.1');
    const page = await fetchRaw(port, '/host/?view=swimmer');
    assert.equal(page.status, 200);
    assert.match(page.headers['content-type'], /^text\/html/);
    assert.match(page.body, /<main class="pg">/);
    assert.equal((await fetchRaw(port, '/views/swimmer/index.js')).headers['content-type'], 'text/javascript; charset=utf-8');
    assert.equal((await fetchRaw(port, '/study/prebuilt.json')).status, 200);
    const head = await fetchRaw(port, '/host/', 'HEAD');
    assert.equal(head.status, 200);
    assert.equal(head.body, '');
    assert.equal((await fetchRaw(port, '/host')).headers.location, '/host/');
    assert.equal((await fetchRaw(port, '/host?view=swimmer')).headers.location, '/host/?view=swimmer');
    const redirects = [];
    for (const p of ['//host', '///host', '//host?x=1', '/views//swimmer', '/%2fhost', '/host/%2f', '//127.0.0.1']) {
      const r = await fetchRaw(port, p);
      redirects.push(r);
      if (r.headers.location !== undefined) assert.match(r.headers.location, /^\/(?!\/)/, `${p} -> ${r.headers.location}`);
      assert.ok([301, 400, 404].includes(r.status), `${p} answered ${r.status}`);
    }
    assert.deepEqual(pg.resolveRequest(root, '/ho%73t?view=swimmer'), { file: null, status: 301, redirect: '/host/?view=swimmer' });
    assert.equal(pg.resolveRequest(root, '/host?x="><script>').redirect, '/host/', 'an odd query is dropped');
    const hosts = [];
    for (const host of ['evil.example:' + port, '127.0.0.1', 'localhost', `127.0.0.1:${port + 1}`, `[::1]:${port}`, `127.0.0.1:${port}.evil.example`]) {
      const r = await fetchRaw(port, '/host/', 'GET', { Host: host });
      assert.equal(r.status, 421, `Host ${JSON.stringify(host)} answered ${r.status}`);
      assert.doesNotMatch(r.body, /<main/);
      hosts.push(r);
    }
    assert.equal((await fetchRaw(port, '/host/', 'GET', { Host: `localhost:${port}` })).status, 200);
    const noHost = await new Promise((done, fail) => {
      let text = '';
      const sock = connect(port, HOST, () => sock.end('GET /host/ HTTP/1.0\r\n\r\n'));
      sock.setEncoding('utf8');
      sock.on('data', (chunk) => (text += chunk));
      sock.on('end', () => done(text));
      sock.on('error', fail);
    });
    assert.match(noHost, /^HTTP\/1\.1 421 /, 'no Host header at all');
    const responses = [page, head, ...redirects, ...hosts];
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      const r = await fetchRaw(port, '/host/', method);
      assert.equal(r.status, 405, method);
      assert.equal(r.headers.allow, 'GET, HEAD');
      responses.push(r);
    }
    for (const p of ['/../secret.txt', '/../../secret.txt', '/%2e%2e/secret.txt', '/%2E%2E/secret.txt', '/..%2fsecret.txt', '/%2e%2e%2fsecret.txt', '/host/../../secret.txt',
      '/host/%2e%2e/%2e%2e/secret.txt', '/..\\secret.txt', '/..%5csecret.txt', '/%5c..%5csecret.txt', '/%252e%252e/secret.txt', '/%00/secret.txt', '/%zz', '/link.txt',
      '/.gitignore', '/.hidden', `/${encodeURIComponent(path.join(c, 'secret.txt'))}`]) {
      const r = await fetchRaw(port, p);
      assert.ok(r.status === 400 || r.status === 404, `${p} answered ${r.status}`);
      assert.doesNotMatch(r.body, /SECRET/, p);
      responses.push(r);
    }
    for (const r of responses) {
      assert.equal(r.headers['content-security-policy'], CSP);
      assert.equal(r.headers['x-content-type-options'], 'nosniff');
      for (const name of Object.keys(r.headers)) assert.doesNotMatch(name, /^access-control-/, `CORS header ${name}`);
    }
  } finally {
    await new Promise((done) => server.close(done));
  }
});

test('the server does not listen until told, serve takes only a port, and a busy port names the next', async () => {
  const c = clone();
  await pg.initPlayground(at(c));
  const first = await pg.servePlayground({ ...at(c), port: 0 });
  try {
    const { port } = first.address();
    await assert.rejects(pg.servePlayground({ ...at(c), port }), new RegExp(`port ${port} is busy; try: serve ${port + 1}$`));
  } finally {
    await new Promise((done) => first.close(done));
  }
  assert.equal(pg.createPlaygroundServer(path.join(c, PLAYGROUND_NAME)).listening, false);
  await assert.rejects(pg.main(['serve', '0.0.0.0'], { ...at(c), log: () => {} }), /port must be a whole number/);
  assert.equal(await pg.main(['serve', '8765', '0.0.0.0'], { ...at(c), log: () => {} }), 1, 'no host argument');
});

// --- run ---------------------------------------------------------------------------------------------------

let failed = 0;
for (const [name, fn] of tests) {
  try {
    await fn();
    console.log('✓ ' + name);
  } catch (err) {
    failed++;
    console.log('✗ ' + name + '\n    ' + String(err && err.stack ? err.stack : err).split('\n').slice(0, 6).join('\n    '));
  }
}
for (const dir of made) rmSync(dir, { recursive: true, force: true });
console.log(failed ? `\n${failed} of ${tests.length} check(s) failed.` : `\nAll ${tests.length} checks passed.`);
process.exit(failed ? 1 : 0);
