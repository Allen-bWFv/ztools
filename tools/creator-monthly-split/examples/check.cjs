const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../src/monthly-core.js');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const groups = core.calculate(core.csv(read('sales.csv')),
  {date: 0, project: 1, currency: 2, amount: 3}, read('agreements.csv'));
const rows = groups.flatMap(g => g.parts.map(p =>
  [g.period, g.project, g.currency, p.name, core.money(p.amount)].join('|'))).sort();
assert.deepEqual(rows, [
  '2026-01|Moon Harbor|USD|Writer|54.01', '2026-01|Moon Harbor|USD|Artist|36.00',
  '2026-02|Moon Harbor|USD|Writer|40.00', '2026-02|Moon Harbor|USD|Artist|40.00',
  '2026-02|Paper Islands|EUR|Composer|20.00',
].sort());
console.log('PASS: packaged synthetic example matches all five expected allocations');
