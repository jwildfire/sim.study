// The static source rules a Study Machine view keeps.
//
// The rules follow Study Machine's test/hygiene.test.js and go further: a view
// that passes here also passes there. The sim.study.viz helper (playground.mjs,
// beside this file) holds a reader's new view to them. The file is written to be
// shared: Study Machine's own hygiene test could adopt it as it is (its views
// would first need to rename a few local values, such as `open` and `parent`).
//
// These rules are a lint, not a sandbox. They catch honest mistakes and the
// plain ways out of the contract; a determined author can still write code that
// no pattern catches (a property name built from pieces of strings, say). The
// page's content security policy stops network calls to other hosts, but it does
// not stop a page from navigating itself away, or from opening a WebRTC
// connection. And running Study Machine's tests (node --test) runs a view in
// Node with the full rights of whoever runs them. So read a view's code before
// you serve it, run tests on it or merge it.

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
  [/\beval\b/, 'eval'],
  [/\b(?:getOwnPropertyDescriptors?|getPrototypeOf|setPrototypeOf|__proto__|defineProperty|defineProperties|__(?:define|lookup)(?:Getter|Setter)__)\b/, 'prototype reach'],
  [/\b(?:webkit|moz)?RTCPeerConnection\b/, 'WebRTC'],
  [/\b(?:Shared|Service)?Worker\b|\bserviceWorker\b|\bimportScripts\b|\bWorklet\b|\baudioWorklet\b/, 'worker'],
  [/\.\s*(?:location|opener|frames)\b|\[\s*(['"`])(?:location|opener|frames|parent|top)\1\s*\]/, 'page property'],
  [/\.\s*(?:open|click)\s*\(|\[\s*(['"`])(?:open|click)\1\s*\]/, 'page call'],
  [/\b(?:createElement|createElementNS|h|svg)\s*\(\s*(?:[\w$.]+\s*,\s*)?(['"`])\s*(?:script|iframe|frame|frameset|link|meta|object|embed|base|form|portal|fencedframe|a|area)\s*\1/i, 'element kind'],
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
  // `constructor` as a name anywhere (a destructuring key or shorthand, say), except a class's constructor(...) definition
  [/(?<![.\w$])constructor\b(?!\s*\()/, 'constructor access'],
  // a quoted name inside import or export braces, as in: import { "a" as b } ...
  [/\b(?:import|export)\s*(?:[\w$]+\s*,\s*)?\{[^}]*['"`]/, 'string import name'],
  [/\bimport\s*\.\s*meta\b/, 'import.meta'],
  [/\bimport\s*['"`]/, 'side-effect import'],
  [/\b(?:from|import)\s*`/, 'template-literal specifier'],
  [/\bgetBuiltinModule\b/, 'getBuiltinModule'],
  [/(?<![.\w$])Reflect\b/, 'Reflect'],
  [/(?<![.\w$])(?:process|require|module|exports|Buffer|__dirname|__filename|Deno|Bun)\b/, 'Node global'],
  [/\\/, 'backslash'],
  [/[^\x00-\x7e]/, 'non-ASCII code'],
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
 * object key (`top: 10`). A file that binds its own `top` or `self` (with
 * const, let or var, as a parameter or in a destructuring) uses that name for
 * its own value, and is not flagged.
 */
const SHADOWABLE = Object.freeze(['self', 'top']);

/**
 * Globals that move or open the page, or reach other windows, as identifiers
 * (not after a dot, not an object key). `location` and a call `open(...)` are
 * refused always. `open`, `opener`, `parent` and `frames` are common names for a
 * file's own values (open sites, a parent event): a file that binds the name
 * itself (with const, let or var, as a parameter or in a destructuring) uses it
 * for its own value, and is not flagged for it.
 */
const PAGE_GLOBALS = Object.freeze(['open', 'opener', 'parent', 'frames']);

/** True when a file binds `name` itself: a declaration, a destructuring or a parameter. */
function bindsName(bare, name) {
  const word = `(?<![.\\w$])${name}\\b`;
  return (
    new RegExp(`\\b(?:const|let|var)\\s+${name}\\b`).test(bare) ||
    new RegExp(`\\b(?:const|let|var)\\s*[{[][^;=]*?${word}`).test(bare) ||
    new RegExp(`${word}\\s*=>`).test(bare) ||
    Array.from(bare.matchAll(/\(([^()]*)\)\s*(?:=>|\{)/g)).some((m) => new RegExp(word).test(m[1]))
  );
}

/** True when the name at `i` is an object key or shorthand method: after `{` or `,` and before `:`. */
function isKey(bare, i, name) {
  return /[{,]\s*$/.test(bare.slice(Math.max(0, i - 200), i)) && /^\s*:(?!:)/.test(bare.slice(i + name.length));
}

/**
 * Offsets of a slash the scanner could read differently from JavaScript: after
 * `}`, after `++` or `--`, after a string or template, after a word the scanner
 * takes as a keyword (`of`, or `x.in`), after `default` or `extends`, after a
 * private name (`this.#in`), and after the `)` of an if, for, while or with.
 * Each one is refused, so the code and the checks agree.
 */
function ambiguousSlashes(bare) {
  const out = [];
  const words = 'return|typeof|instanceof|in|of|new|delete|void|throw|case|do|else|yield|await';
  const simple = new RegExp(
    `\\}\\s*\\/|(?:\\+\\+|--)\\s*\\/|['"\`]\\s*\\/|\\.\\s*(?:${words})\\s*\\/|(?<![.\\w$])(?:of|default|extends)\\s*\\/|#[\\w$]+\\s*\\/`,
    'g',
  );
  for (const m of bare.matchAll(simple)) out.push(m.index);
  for (const m of bare.matchAll(/(?<![.\w$])(?:if|for|while|with)\s*\(/g)) {
    let depth = 0;
    let j = m.index + m[0].length - 1;
    for (; j < bare.length; j++) {
      if (bare[j] === '(') depth += 1;
      else if (bare[j] === ')' && --depth === 0) break;
    }
    if (/^\s*\//.test(bare.slice(j + 1))) out.push(m.index);
  }
  return out;
}

/** Why each rule exists, in a sentence a reader can act on. */
export const RULE_REASONS = Object.freeze({
  fetch: 'views make no network calls; the host hands the study in',
  XMLHttpRequest: 'views make no network calls',
  WebSocket: 'views make no network calls',
  EventSource: 'views make no network calls',
  sendBeacon: 'views make no network calls',
  storage: 'views keep no storage',
  cookies: 'views touch no cookies',
  eval: 'no code from strings: eval is refused in any form, called or not',
  'prototype reach': 'no reaching prototypes or property descriptors (getPrototypeOf, getOwnPropertyDescriptor, __proto__, defineProperty)',
  WebRTC: 'views make no network calls, and the page policy does not stop WebRTC',
  worker: 'a view starts no workers and loads no other scripts',
  navigation: 'a view never moves, opens or reaches another window: no location or open(...), and no global opener, parent or frames (a value of your own named open, opener, parent or frames must be declared in the file: const, let, a parameter or a destructuring)',
  'page property': 'no property may be named location, opener or frames, not even your own: rename it (sprite.cells, site.place)',
  'page call': 'a view never opens a window or clicks for the reader: no .open(...) or .click()',
  'string import name': 'import and export names are plain names, never quoted: import { a as b } from \'./a.js\'',
  'element kind': 'a view makes no script, frame, link, meta, object, embed, base, form, a or area elements',
  backslash: 'no backslash outside strings, templates and regular expressions (no escaped names)',
  'non-ASCII code': 'code outside strings and comments is plain ASCII; put other characters in strings',
  'line break': 'end lines with \\n (or \\r\\n) only: no lone carriage return, no U+2028 or U+2029',
  hashbang: 'a view module starts with no #! line',
  'ambiguous slash': 'wrap the regular expression or the division in parentheses here, so the checks read the code as JavaScript does',
  'new Function': 'no code from strings',
  Function: 'no code from strings: Function, with or without new, is refused',
  'constructor access': 'no reaching Function through constructor: no .constructor, and no constructor in a destructuring (only a class may define constructor(...))',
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
const IMPORT_STATEMENT = /\b(?:import|export)\b[^;]*?\bfrom\s*(['"`])|\bimport\s*(['"`])/g;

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
    if (bindsName(bare, name)) continue;
    for (const i of offsets(new RegExp(`(?<![.\\w$])${name}\\b`), bare)) if (!isKey(bare, i, name)) out.push([name, i]);
  }
  for (const i of offsets(/(?<![.\w$])location\b|(?<![.\w$])open\s*\(/, bare)) if (!isKey(bare, i, 'location')) out.push(['navigation', i]);
  for (const name of PAGE_GLOBALS) {
    if (bindsName(bare, name)) continue;
    for (const i of offsets(new RegExp(`(?<![.\\w$])${name}\\b`), bare)) if (!isKey(bare, i, name)) out.push(['navigation', i]);
  }
  return out;
}

/** All hits in one source: [rule, offset] pairs, offsets the same in both stripped forms. */
function hits(src, hostPage) {
  const code = stripComments(src);
  const bare = stripComments(src, { strings: 'blank' });
  const out = [];
  // JavaScript ends a // comment at these too; the scanner only at \n
  for (const i of offsets(/\r(?!\n)|[\u2028\u2029]/, src)) out.push(['line break', i]);
  if (src.startsWith('#!')) out.push(['hashbang', 0]);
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
    for (const i of ambiguousSlashes(bare)) out.push(['ambiguous slash', i]);
  }
  return { out, bare };
}

/** The problems one source file has under the rules for core and views. */
export function problemsIn(src, { hostPage = false } = {}) {
  return [...new Set(hits(src, hostPage).out.map(([rule]) => rule))];
}

/**
 * A problem for a source the scanner could not read, with its line. A regular
 * expression the scanner could not close is nearly always a division it took
 * for one (after `}`, `++` or a string): that is reported as an ambiguous slash.
 *
 * @param {Error} err  What stripComments threw.
 * @param {string} src
 * @returns {{rule: string, line: number, why: string}}
 */
export function scanFailure(err, src) {
  const at = /\bat (\d+)/.exec(String(err && err.message));
  const line = at ? lineAt(src, Math.min(Number(at[1]), src.length)) : 0;
  if (/unterminated regex/.test(String(err && err.message))) {
    return { rule: 'ambiguous slash', line, why: `${RULE_REASONS['ambiguous slash']} (the scanner read this slash as the start of a regular expression that never closes)` };
  }
  return { rule: 'unreadable', line, why: `the source could not be scanned (${err && err.message}); close every string, comment and template, and wrap a division after }, ++, -- or a string in parentheses` };
}

/**
 * Names Study Machine's stand-in document (test/helpers/fake-dom.js) does not
 * have. Its tests mount a view, set days, follow and destroy on it, so a view
 * that calls these on that path works in the browser and fails there. It has
 * appendChild, insertBefore, removeChild, firstChild, childNodes, parentNode,
 * textContent, setAttribute, getAttribute, hasAttribute, removeAttribute,
 * style.setProperty, addEventListener, removeEventListener and
 * getBoundingClientRect.
 */
export const STAND_IN_MISSING = Object.freeze([
  [/\.\s*(remove|append|prepend|replaceChildren|replaceWith|before|after|closest|contains|matches|cloneNode|querySelector|querySelectorAll|getElementsByClassName|getElementsByTagName)\s*\(/, 'call'],
  [/\.\s*(classList|dataset|lastChild|nextSibling|previousSibling|firstElementChild|lastElementChild|nextElementSibling|previousElementSibling|parentElement|className|innerText)\b/, 'property'],
]);

/**
 * Uses of what the stand-in document lacks, with their lines, read with
 * comments removed and strings blanked. A warning, not a rule: the call may be
 * off the path the tests run.
 *
 * @param {string} src
 * @returns {Array<{name: string, line: number}>}
 */
export function standInGaps(src) {
  const bare = stripComments(src, { strings: 'blank' });
  const out = [];
  for (const [pattern] of STAND_IN_MISSING) {
    for (const m of bare.matchAll(new RegExp(pattern.source, 'g'))) out.push({ name: m[1], line: lineAt(bare, m.index) });
  }
  return out.sort((a, b) => a.line - b.line);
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
