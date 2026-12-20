// The static source rules a Study Machine view keeps.
//
// Carried from Study Machine (test/lib/view-rules.js on its make-a-view
// branch, which holds that repository's own views to them), with only this
// header and the import path below changed. The sim.study.viz helper
// (playground.mjs, beside this file) holds a reader's new view to them. They
// are as strict as, or stricter than, Study Machine's test/hygiene.test.js, so
// a view that passes here also passes there.
//
// These rules are a lint, not a sandbox: a determined author can write code
// that no pattern catches. They keep honest code inside the contract. What
// keeps a reader's computer safe is that the helper never runs a view's code
// at all; a view runs only in the browser page, under its content security
// policy, served from 127.0.0.1.

import { stripComments } from './source.js';

/** Patterns no core, view, adapter or demo source may contain (comments removed, strings kept). */
export const FORBIDDEN = Object.freeze([
  [/\bfetch\s*\(/, 'fetch'],
  [/XMLHttpRequest/, 'XMLHttpRequest'],
  [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'],
  [/sendBeacon/, 'sendBeacon'],
  [/localStorage|sessionStorage|indexedDB/, 'storage'],
  [/\.cookie\b/, 'cookies'],
  [/\beval\s*\(/, 'eval'],
  [/new\s+Function\b/, 'new Function'],
  [/\bimport\s*\(/, 'dynamic import'],
  [/set(?:Timeout|Interval)\s*\(\s*['"`]/, 'string timer'],
  [/\.(?:inner|outer)HTML\s*=/, 'innerHTML/outerHTML'],
  [/insertAdjacentHTML\s*\(/, 'insertAdjacentHTML'],
  [/document\.write/, 'document.write'],
  [/\b(?:document|ownerDocument|doc)\.(?:query|getElement|body|head|documentElement|forms|all\b)/, 'document-level query'],
  [/\b(?:window|win|defaultView|globalThis|self)\.[\w$]+\s*=(?!=)/, 'global assignment'],
  [/setAttribute\(\s*['"]id['"]/, 'element id'],
  [/setAttribute\(\s*['"]style['"]/, 'style attribute'],
  [/\[\s*(['"`])constructor\1\s*\]/, 'constructor access'],
]);

/**
 * Patterns checked with comments removed and the insides of strings blanked,
 * so words in text do not count. The host page (demo/demo.js) may use
 * `import.meta`, to name the vendored study on its own origin.
 */
export const FORBIDDEN_CODE = Object.freeze([
  [/(?<![.\w$])Function\b/, 'Function'],
  [/\.\s*constructor\b|\bconstructor\s*\[/, 'constructor access'],
  [/\bimport\s*\.\s*meta\b/, 'import.meta'],
  [/\bimport\s*['"`]/, 'side-effect import'],
  [/\b(?:from|import)\s*`/, 'template-literal specifier'],
  [/\bgetBuiltinModule\b/, 'getBuiltinModule'],
  [/(?<![.\w$])Reflect\b/, 'Reflect'],
  [/(?<![.\w$])(?:process|require|module|exports|Buffer|__dirname|__filename|Deno|Bun)\b/, 'Node global'],
]);

/** Rules of FORBIDDEN and FORBIDDEN_CODE the host page is excused from. */
const HOST_PAGE_EXCUSED = new Set(['document-level query', 'import.meta']);

/** Identifiers that reach the page's global objects, checked with strings blanked out. */
export const GLOBAL_REACH = Object.freeze([
  [/(?<![.\w$])document\b/, 'the global document'],
  [/(?<![.\w$])window\b/, 'the global window'],
  [/\bglobalThis\b/, 'globalThis'],
]);

/**
 * The globals `self` and `top`, as identifiers: not after a dot, not an
 * object key (`top: 10`). A file that declares its own `top` or `self` with
 * const, let or var uses that name for its own value, and is not flagged.
 */
const SHADOWABLE = Object.freeze(['self', 'top']);

/** Why each rule exists, in a sentence a reader can act on. */
export const RULE_REASONS = Object.freeze({
  fetch: 'views make no network calls; the host hands the study in',
  XMLHttpRequest: 'views make no network calls',
  WebSocket: 'views make no network calls',
  EventSource: 'views make no network calls',
  sendBeacon: 'views make no network calls',
  storage: 'views keep no storage',
  cookies: 'views touch no cookies',
  eval: 'no code from strings',
  'new Function': 'no code from strings',
  Function: 'no code from strings: Function, with or without new, is refused',
  'constructor access': 'no reaching Function through .constructor',
  'dynamic import': 'imports are fixed paths, written at the top of the file',
  'import.meta': 'a view needs nothing from import.meta',
  'side-effect import': 'every import names what it takes: import { a } from \'./a.js\'',
  'template-literal specifier': 'import paths are plain quoted strings',
  getBuiltinModule: 'a view uses nothing of Node',
  Reflect: 'no reflection on globals',
  'Node global': 'a view runs in the browser and uses nothing of Node',
  'string timer': 'pass a function to setTimeout or setInterval, not a string',
  'innerHTML/outerHTML': 'make elements with createDom (core/dom.js) and set text with textContent',
  insertAdjacentHTML: 'make elements with createDom (core/dom.js)',
  'document.write': 'draw only inside the element you are given',
  'document-level query': 'touch only the element you are given and what you made inside it',
  'global assignment': 'set nothing on the window or globalThis',
  'element id': 'no ids: a view may be mounted twice on one page',
  'style attribute': 'set styles with el.style.setProperty or a class in your CSS file',
  'the global document': 'use el.ownerDocument, from the element you are given',
  'the global window': 'use el.ownerDocument.defaultView, and check it is there',
  globalThis: 'reach nothing global',
  self: 'reach nothing global: self is the window',
  top: 'reach nothing global: top is the top window (name your own value something else)',
});

/** What a view module may import: a file of its own folder (one level down at most) or a core module. */
export const VIEW_IMPORT = /^(?:\.\/[a-z-]+(?:\/[a-z-]+)?\.js|\.\.\/\.\.\/core\/[a-z-]+\.js)$/;
/** What the demo may import. */
export const DEMO_IMPORT = /^(?:\.\.\/(?:core|views|adapter|test\/fixtures)\/[a-z-]+|\.\/[a-z-]+)\.js$/;
/** What the adapter may import. */
export const ADAPTER_IMPORT = /^\.\.\/core\/[a-z-]+\.js$/;
/** What a core module may import. */
export const CORE_IMPORT = /^\.\/[a-z-]+\.js$/;

/**
 * An import or re-export with a source, or a bare `import '...'`, found in the
 * code with strings blanked (so text in strings is not read as code), with any
 * whitespace or none before the quote.
 */
const IMPORT_STATEMENT = /\b(?:import|export)\b[^;'"`]*?\bfrom\s*(['"`])|\bimport\s*(['"`])/g;

/** The 1-based line of a character offset. */
function lineAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

/** Every match of a pattern, as offsets. */
function offsets(pattern, text) {
  const re = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : pattern.flags + 'g');
  return Array.from(text.matchAll(re), (m) => m.index);
}

/** Offsets where `self` or `top` is used as a global (see SHADOWABLE). */
function shadowableHits(bare) {
  const out = [];
  for (const name of SHADOWABLE) {
    if (new RegExp(`\\b(?:const|let|var)\\s+${name}\\b`).test(bare)) continue;
    for (const i of offsets(new RegExp(`(?<![.\\w$])${name}\\b(?!\\s*:)`), bare)) out.push([name, i]);
  }
  return out;
}

/** All hits in one source: [rule, offset] pairs, offsets the same in both stripped forms. */
function hits(src, hostPage) {
  const code = stripComments(src);
  const bare = stripComments(src, { strings: 'blank' });
  const out = [];
  for (const [pattern, rule] of FORBIDDEN) {
    if (hostPage && HOST_PAGE_EXCUSED.has(rule)) continue;
    for (const i of offsets(pattern, code)) out.push([rule, i]);
  }
  for (const [pattern, rule] of FORBIDDEN_CODE) {
    if (hostPage && HOST_PAGE_EXCUSED.has(rule)) continue;
    for (const i of offsets(pattern, bare)) out.push([rule, i]);
  }
  if (!hostPage) {
    for (const [pattern, rule] of GLOBAL_REACH) for (const i of offsets(pattern, bare)) out.push([rule, i]);
    out.push(...shadowableHits(bare));
  }
  return { out, bare };
}

/** The problems one source file has under the rules for core and views. */
export function problemsIn(src, { hostPage = false } = {}) {
  return [...new Set(hits(src, hostPage).out.map(([rule]) => rule))];
}

/**
 * The same rules as {@link problemsIn} for a view, with the line of each hit.
 * Comments are removed first and line breaks kept, so the lines are the file's own.
 *
 * @param {string} src
 * @returns {Array<{rule: string, line: number, why: string}>}  In line order.
 */
export function locateProblems(src) {
  const { out, bare } = hits(src, false);
  return out.map(([rule, i]) => ({ rule, line: lineAt(bare, i), why: RULE_REASONS[rule] })).sort((a, b) => a.line - b.line);
}

/**
 * The paths a module imports or re-exports from, with their lines: static
 * imports with any whitespace or none before the quote, and bare
 * `import '...'` statements. A template-literal path comes back as written,
 * quote included, so no allow-list matches it.
 *
 * @param {string} src
 * @returns {Array<{path: string, line: number}>}
 */
export function importsOf(src) {
  const code = stripComments(src);
  const bare = stripComments(src, { strings: 'blank' });
  const out = [];
  for (const m of bare.matchAll(IMPORT_STATEMENT)) {
    const quote = m[1] || m[2];
    const open = m.index + m[0].length - 1;
    const close = code.indexOf(quote, open + 1);
    const path = close < 0 ? code.slice(open) : code.slice(open + 1, close);
    out.push({ path: quote === '`' ? '`' + path + '`' : path, line: lineAt(bare, m.index) });
  }
  return out;
}

/**
 * Exports that have no JSDoc comment right before them.
 *
 * @param {string} src
 * @returns {Array<{name: string, line: number}>}
 */
export function undocumentedExports(src) {
  const out = [];
  for (const m of src.matchAll(/^export (?:const|function|class) (\w+)/gm)) {
    const before = src.slice(0, m.index).trimEnd();
    if (!before.endsWith('*/')) out.push({ name: m[1], line: lineAt(src, m.index) });
  }
  return out;
}
