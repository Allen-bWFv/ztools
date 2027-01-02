const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./payout-core.cjs');
const shared = require('../creator-monthly-split/src/monthly-core.js');
const header = 'month,project,currency,eligible_net\n';
const sample = header+'2026-01,Moon Harbor,USD,100.00\n2026-01,Paper Islands,USD,60.00\n2026-02,Moon Harbor,USD,40.00\n';
test('allocates a pooled payout with exact cents', () => {
  const r=core.calculate(sample,'USD','194.01');
  assert.equal(r.fee,599n);
  assert.deepEqual(r.parts.map(p=>p.fee),[299n,180n,120n]);
  assert.deepEqual(r.parts.map(p=>p.received),[9701n,5820n,3880n]);
  assert.equal(r.parts.reduce((s,p)=>s+p.received,0n),r.received);
});
test('ties use input order', () => {
  const r=core.calculate(header+'2026-01,A,USD,1\n2026-01,B,USD,1\n','USD','1.99');
  assert.deepEqual(r.parts.map(p=>p.fee),[1n,0n]);
});
test('zero fee and zero received are supported', () => {
  assert.equal(core.calculate(sample,'USD','200').fee,0n);
  assert.ok(core.calculate(sample,'USD','0').parts.every(p=>p.received===0n));
});
test('monthly export maps to existing splitter columns', () => {
  const r=core.calculate(sample,'USD','194.01');
  const csv=shared.csv(core.exportCSV(r,true));
  assert.deepEqual(csv.headers,['date','project','currency','amount']);
  assert.deepEqual(csv.rows[0],['2026-01','Moon Harbor','USD','97.01']);
  const rules='project,effective_month,collaborator,percent\nMoon Harbor,2026-01,Writer,100\nPaper Islands,2026-01,Artist,100\n';
  const split=shared.calculate(csv,{date:0,project:1,currency:2,amount:3},rules);
  assert.equal(split.reduce((sum,g)=>sum+g.total,0n),19401n);
});
test('rejects overpayment, negative and invalid received', () => {
  for (const n of ['200.01','-1','1.001','NaN']) assert.throws(()=>core.calculate(sample,'USD',n));
});
test('rejects mixed currencies and duplicate project-month', () => {
  assert.throws(()=>core.calculate(header+'2026-01,A,EUR,1\n','USD','1'),/currency/);
  assert.throws(()=>core.calculate(header+'2026-01,A,USD,1\n2026-01,A,USD,1\n','USD','1'),/Duplicate/);
});
test('rejects negative, zero and malformed inputs', () => {
  for (const n of ['-1','0','1.001']) assert.throws(()=>core.calculate(header+'2026-01,A,USD,'+n+'\n','USD','0'));
  assert.throws(()=>core.calculate(header+'2026-13,A,USD,1\n','USD','1'));
  assert.throws(()=>core.calculate(header+'2026-01,=A,USD,1\n','USD','1'),/formula/);
});
test('quoted names and export are preserved', () => {
  const r=core.calculate(header+'2026-01,"A, B",EUR,10\n','EUR','9');
  assert.equal(shared.csv(core.exportCSV(r)).rows[0][1],'A, B');
});
test('large amounts preserve conservation', () => {
  const r=core.calculate(header+'2026-01,A,USD,999999999999.99\n2026-02,B,USD,999999999999.99\n','USD','999999999999.98');
  assert.equal(r.parts.reduce((s,p)=>s+p.received,0n),r.received);
  assert.equal(r.parts.reduce((s,p)=>s+p.fee,0n),r.fee);
});
