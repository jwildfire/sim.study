// Makes test/fixtures/full-results-study.json, the small study the browser checks use for gsm's fuller results:
// metrics by country and by participant, the site risk score and the study limits, beside the site metrics.
//
//   node test/fixtures/make-full-results-study.mjs path/to/all-domains.study.json[.gz]
//
// The input is a study file that study.builder made with every domain and every snapshot, all its metrics run (every row
// synthetic): 20 sites in three countries, six monthly snapshots. The script keeps whole rows of it, as they are written
// there, and nothing else:
//   - snapshots: 29 February, 30 April and 30 June 2012 (the last), so three reviews;
//   - sites: six, in all three countries; one of them (SITE3328) opens on the last day and is in no review;
//   - raw: STUDY; those SITE rows; up to three participants of each site in SUBJ and ENROLL;
//   - Metrics: seven site metrics, the same seven by country, the participant metric, the risk score, both study limits;
//   - Results: the rows of those metrics, for those sites and participants, every country and the study;
//   - Groups: those sites, every country and the study;
//   - Bounds: every 40th row of the site and country adverse event rate and of one study limit.
// No name, number or flag is changed. gsm worked the scores out over all 20 sites, so they are not what these rows alone
// would give. Run it again and the file comes out the same.
import { readFileSync, writeFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import path from 'path';
import { fileURLToPath } from 'url';

const from = process.argv[2];
if (!from) { console.error('Give the path of the study file with every domain (.study.json or .study.json.gz).'); process.exit(2); }
const bytes = readFileSync(from), file = JSON.parse((from.endsWith('.gz') ? gunzipSync(bytes) : bytes).toString());

const DATES = ['2012-02-29', '2012-04-30', '2012-06-30'], SITES = ['SITE4006', 'SITE4507', 'SITE9078', 'SITE2375', 'SITE1947', 'SITE3328'];
const NUMBERS = ['0001', '0002', '0006', '0012', '0013', '0014', '0015'];
const METRICS = [...NUMBERS.map((n) => 'kri' + n), ...NUMBERS.map((n) => 'cou' + n), 'pat0015', 'qtl0001', 'qtl0002', 'srs0001'].map((id) => 'Analysis_' + id);
const THINNED = ['Analysis_kri0001', 'Analysis_cou0001', 'Analysis_qtl0002'];

// one line of a table as its values; the lines themselves are kept as they are, so what is quoted stays quoted
const values = (line) => [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => m[1].replace(/^"|"$/g, '').replace(/""/g, '"'));
const tableOf = (layers, layer, id) => layers.find((l) => l.id === layer).tables.find((t) => t.id === id);
const cut = (layers, layer, id, keep) => {
  const t = tableOf(layers, layer, id), [head, ...lines] = t.text.trimEnd().split('\n'), names = values(head);
  const kept = lines.filter((line, i) => { const v = values(line); return keep(Object.fromEntries(names.map((n, k) => [n, v[k]])), i); });
  const { definition: _definition, ...rest } = t; // the workflow file the table was made by: long, and no check reads it
  return { ...rest, rows: kept.length, text: [head, ...kept].join('\n') + '\n' };
};

const people = new Set(), each = {};
cut(file.study.layers, 'raw', 'SUBJ', (r) => { if (SITES.includes(r.invid) && r.enrollyn === 'Y' && (each[r.invid] = (each[r.invid] || 0) + 1) <= 3) people.add(r.subjid); return false; });
const layersOf = (layers) => [
  { ...layers.find((l) => l.id === 'raw'), tables: [
    cut(layers, 'raw', 'STUDY', () => true),
    cut(layers, 'raw', 'SITE', (r) => SITES.includes(r.invid)),
    cut(layers, 'raw', 'SUBJ', (r) => people.has(r.subjid)),
    cut(layers, 'raw', 'ENROLL', (r) => people.has(r.subjid)),
  ] },
  { ...layers.find((l) => l.id === 'reporting'), tables: [
    cut(layers, 'reporting', 'Groups', (r) => (r.GroupLevel === 'Site' ? SITES.includes(r.GroupID) : r.GroupLevel !== 'Subject')),
    cut(layers, 'reporting', 'Metrics', (r) => METRICS.includes(r.MetricID)),
    cut(layers, 'reporting', 'Results', (r) => METRICS.includes(r.MetricID) && (r.GroupLevel === 'Site' ? SITES.includes(r.GroupID) : r.GroupLevel === 'Subject' ? people.has(r.GroupID) : true)),
    cut(layers, 'reporting', 'Bounds', (r, i) => THINNED.includes(r.MetricID) && i % 40 === 0),
  ] },
];

const s = file.study;
const study = { ...s, snapshots: DATES.length, history: s.history.filter((h) => DATES.includes(h.snapshot_date)).map((h) => ({ ...h, layers: layersOf(h.layers) })), layers: layersOf(s.layers) };
if (study.history.length !== 2 || study.snapshot_date !== DATES[2]) { console.error('This file does not have the snapshots ' + DATES.join(', ') + '.'); process.exit(1); }
const out = { format: file.format, name: 'Small study with gsm’s fuller results', about: 'Six sites and three reviews of a study with every domain, cut by test/fixtures/make-full-results-study.mjs.', settings: file.settings, study };
writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'full-results-study.json'), JSON.stringify(out) + '\n');
console.log(study.layers.flatMap((l) => l.tables).map((t) => t.id + ' ' + t.rows).join(', '));
