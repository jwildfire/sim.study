// Until the next pin, copy only the portfolio sources. Use the already pinned core and Classic.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const source = resolve(process.argv[2] || join(root, '../study.machine'), 'portfolio');
for (const file of ['portfolio.js','portfolio.css','portfolio-art.js','portfolio-town.js','portfolio-city.js','portfolio-data.js']) {
  const text = readFileSync(join(source, file), 'utf8')
    .replaceAll("from '../core/", "from './vendor/study.machine/core/")
    .replaceAll("from '../views/", "from './vendor/study.machine/views/")
    .replace('See PROVENANCE.md.', 'See STUDY-MACHINE-PORT.md.');
  if (process.argv.includes('--write')) writeFileSync(join(root, file), text);
  else assert.ok(readFileSync(join(root, file), 'utf8') === text, file + ' differs from study.machine');
}
