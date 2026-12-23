// Makes test/fixtures/queries-study.json, the small study the browser checks use for Data cleaning and the protocol.
//
//   node test/fixtures/make-queries-study.mjs path/to/cdisc-pilot-monitoring.study.json.gz
//
// The input is study.builder's "monitoring" preset (every row synthetic). The script keeps one site, two of its
// participants and a few dozen rows of each table the checks read, in the file's own order, and nothing else:
//   - SITE, SUBJ, ENROLL, VISIT, AE: that site, those two participants;
//   - QUERY: every query of the two that is Open or Answered, and every 40th Closed one;
//   - DATAENT: the Screening visit, forms 1 and 2, all seven of its monthly dates;
//   - DATACHG: the same forms, fields 1 and 2.
// The protocol is cut down to its title, arms, visits and design (objectives, endpoints). Then three texts get HTML in
// them, so a check can see that Sim Study shows the file's text as text: the title, the first arm and the fourth visit's
// name. (study.builder strips tags from objectives and endpoints when it opens a file, so those cannot carry any.) The study
// has one layer ("raw"), no monthly snapshots and no manifest key. Nothing else is changed, so every date and number
// is the preset's own. Run it again and the file comes out the same.
import { readFileSync, writeFileSync } from 'fs';
import { gunzipSync } from 'zlib';
import path from 'path';
import { fileURLToPath } from 'url';

const from = process.argv[2];
if (!from) { console.error('Give the path of the monitoring preset (.study.json.gz).'); process.exit(2); }
const file = JSON.parse(gunzipSync(readFileSync(from)).toString());

const parse = (text) => {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else if (ch !== '\r') f += ch;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
};
const quote = (v) => '"' + String(v).replace(/"/g, '""') + '"';
const raw = file.study.layers.find((l) => l.id === 'raw');
const tableOf = (id) => raw.tables.find((t) => t.id === id);
const cut = (id, keep) => {
  const t = tableOf(id), [head, ...rows] = parse(t.text), at = (n) => head.indexOf(n);
  const kept = rows.filter((r, i) => r.length === head.length && keep(r, at, i, rows));
  return { ...t, rows: kept.length, text: [head, ...kept].map((r) => r.map(quote).join(',')).join('\n') + '\n' };
};

const SITE = 'SITE2956', SUBJECTS = ['S40862', 'S68268'], NSV = SUBJECTS.map((s) => s + '-XXXX');
const bySubj = (col) => (r, at) => SUBJECTS.includes(r[at(col)]);
let closed = 0;
const tables = [
  cut('STUDY', () => true),
  cut('SITE', (r, at) => r[at('invid')] === SITE),
  cut('SUBJ', bySubj('subjid')),
  cut('ENROLL', bySubj('subjid')),
  cut('VISIT', bySubj('subjid')),
  cut('AE', bySubj('subjid')),
  cut('QUERY', (r, at) => NSV.includes(r[at('subject_nsv')]) && (r[at('querystatus')] !== 'Closed' || closed++ % 40 === 0)),
  cut('DATAENT', (r, at) => NSV.includes(r[at('subject_nsv')]) && r[at('visnam')] === 'Screening' && ['form1', 'form2'].includes(r[at('form')])),
  cut('DATACHG', (r, at) => NSV.includes(r[at('subject_nsv')]) && r[at('visnam')] === 'Screening' && ['form1', 'form2'].includes(r[at('form')]) && ['field1', 'field2'].includes(r[at('field')])),
];

const p = file.settings.protocol, d = p.design;
const protocol = {
  format: p.format, name: p.name, title: 'LZZT <img src=x onerror="window.__protocolXss=1"> & more', source: p.source, phase: p.phase, indication: p.indication, participants: p.participants,
  arms: p.arms.map((a, i) => (i ? a : a + ' <i>arm</i>')), epochs: p.epochs, visits: p.visits.map((v, i) => (i === 3 ? { ...v, name: v.name + ' <b>bold</b>' } : v)), activities: [], schedule: Object.fromEntries(p.visits.map((v) => [v.id, []])),
  design: { model: d.model, blinding: d.blinding, arms: d.arms.map((a, i) => (i ? a : { ...a, name: a.name + ' <i>arm</i>' })), epochs: d.epochs, cells: [],
    objectives: d.objectives.slice(0, 2) },
  notes: [],
};
const study = { ...file.study, snapshots: 0, history: [], layers: [{ ...raw, tables }] };
const out = { format: file.format, name: 'Small study for the data cleaning and protocol checks', about: 'A few dozen rows of the monitoring preset, made by test/fixtures/make-queries-study.mjs.', settings: { ...file.settings, protocol }, study };
writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'queries-study.json'), JSON.stringify(out) + '\n');
console.log(tables.map((t) => t.id + ' ' + t.rows).join(', '));
