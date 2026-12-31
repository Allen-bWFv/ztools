const test=require('node:test');
const assert=require('node:assert/strict');
const c=require('./monthly-core.js');
const header='date,project,currency,amount,transaction_id,original_transaction_id\n';
const map={date:0,project:1,currency:2,amount:3,id:4,original:5};
const rules='project,effective_month,collaborator,percent\nP,2026-01,A,60\nP,2026-01,B,40\nP,2026-02,A,50\nP,2026-02,B,50\n';
const run=(rows,from='',to='')=>c.calculateLinked(c.csv(header+rows),map,rules,from,to);
const parts=g=>Object.fromEntries(g.parts.map(p=>[p.name,c.money(p.amount)]));

test('refund uses original agreement while booked in refund month',()=>{
  const groups=run('2026-01-04,P,USD,100,S1,\n2026-02-07,P,USD,80,S2,\n2026-02-10,P,USD,-20,R1,S1\n');
  const feb=groups.filter(g=>g.period==='2026-02');
  assert.equal(feb.length,2);
  assert.deepEqual(parts(feb.find(g=>g.effective==='2026-01')),{A:'-12.00',B:'-8.00'});
  assert.deepEqual(parts(feb.find(g=>g.effective==='2026-02')),{A:'40.00',B:'40.00'});
  const exported=c.exportCSV(groups);
  for (const id of ['S1','S2','R1']) assert.ok(!exported.includes(id));
  assert.equal(c.quarterly(groups).reduce((s,g)=>s+g.amount,0n),16000n);
});
test('filter includes original sales outside selected months for matching',()=>{
  const groups=run('2026-01-04,P,USD,100,S1,\n2026-02-10,P,USD,-20,R1,S1\n','2026-02','2026-02');
  assert.equal(groups.length,1); assert.equal(groups[0].effective,'2026-01');
  assert.deepEqual(parts(groups[0]),{A:'-12.00',B:'-8.00'});
});
test('multiple partial refunds may not exceed original net',()=>{
  const base='2026-01-04,P,USD,100,S1,\n2026-02-10,P,USD,-60,R1,S1\n';
  assert.doesNotThrow(()=>run(base+'2026-02-11,P,USD,-40,R2,S1\n'));
  assert.throws(()=>run(base+'2026-02-11,P,USD,-40.01,R2,S1\n'),/exceed/);
});
test('reject missing, duplicate, mismatched, future and refund references',()=>{
  const sale='2026-01-04,P,USD,100,S1,\n';
  for (const row of ['2026-02-10,P,USD,-1,R1,missing\n','2026-02-10,P,EUR,-1,R1,S1\n',
    '2026-02-10,Q,USD,-1,R1,S1\n','2026-01-03,P,USD,-1,R1,S1\n',
    '2026-02-10,P,USD,-1,S1,S1\n','2026-02-10,P,USD,1,R1,S1\n',
    '2026-02-10,P,USD,-1,R1,\n']) assert.throws(()=>run(sale+row));
  assert.throws(()=>run(sale+'2026-02-10,P,USD,-1,R1,S1\n2026-02-11,P,USD,-1,R2,R1\n'));
});
test('row order does not affect linking and fractional cents conserve totals',()=>{
  const groups=run('2026-02-10,P,USD,-0.01,R1,S1\n2026-01-04,P,USD,0.03,S1,\n');
  for (const g of groups) assert.equal(g.parts.reduce((s,p)=>s+p.amount,0n),g.total);
  assert.equal(groups.reduce((s,g)=>s+g.total,0n),2n);
});
test('legacy mode still uses the recorded month agreement',()=>{
  const sales=c.csv(header+'2026-01-04,P,USD,100,S1,\n2026-02-10,P,USD,-20,R1,S1\n');
  const feb=c.calculate(sales,map,rules,'2026-02','2026-02')[0];
  assert.equal(feb.effective,'2026-02'); assert.deepEqual(parts(feb),{A:'-10.00',B:'-10.00'});
});
