const test=require('node:test');
const assert=require('node:assert/strict');
const planner=require('./recoup-core.js');
const base={currency:'USD',recipient:'Producer',advance:'120.00',rate:'50',
  months:'month,net\n2026-03,100.00\n2026-01,100.00\n2026-02,180.00',
  shares:'collaborator,percent\nWriter,60\nArtist,40'};
test('sorts months, caps recovery and allocates the remainder',()=>{
  const rows=planner.calculate(base);
  assert.deepEqual(rows.map(r=>r.recovery),[5000n,7000n,0n]);
  assert.deepEqual(rows.map(r=>r.balance),[7000n,0n,0n]);
  assert.deepEqual(rows.map(r=>r.distributable),[5000n,11000n,10000n]);
  assert.deepEqual(rows[0].parts.map(p=>p.amount),[3000n,2000n]);
});
test('conserves every cent across many rates, balances and amounts',()=>{
  for(let i=1;i<=300;i++){
    const rows=planner.calculate({...base,advance:(i/100).toFixed(2),rate:((i%100)+1).toString(),
      months:`month,net\n2026-01,${(i/100).toFixed(2)}\n2026-02,${(i/10).toFixed(2)}`,
      shares:'collaborator,percent\nA,33.33\nB,33.33\nC,33.34'});
    let balance=BigInt(i);
    for(const r of rows){
      assert.equal(r.opening,balance);assert.ok(r.recovery<=balance);balance-=r.recovery;
      assert.equal(r.balance,balance);assert.equal(r.recovery+r.parts.reduce((n,p)=>n+p.amount,0n),r.net);
    }
  }
});
test('rounds down recovery and handles zero net',()=>{
  const rows=planner.calculate({...base,advance:'1',rate:'50',months:'month,net\n2026-01,0.01\n2026-02,0.00'});
  assert.deepEqual(rows.map(r=>r.recovery),[0n,0n]);assert.equal(rows[1].balance,100n);
});
test('rejects ambiguous or unsupported agreements',()=>{
  for(const change of [{advance:'0'},{rate:'101'},{rate:'0'},{currency:'XXX'},
    {months:'month,net\n2026-01,-1'},{months:'month,net\n2026-01,1\n2026-01,2'},
    {shares:'collaborator,percent\nA,60\nB,30'},
    {shares:'collaborator,percent\nA,50\na,50'},{months:'month,net\n2026-13,1'}])
    assert.throws(()=>planner.calculate({...base,...change}),JSON.stringify(change));
});
test('CSV separates recoveries from allocations and escapes formula-like names',()=>{
  const csv=planner.exportCSV(planner.calculate({...base,recipient:'=SUM(1,2)',shares:'collaborator,percent\n@Alice,100'}));
  assert.match(csv,/"'=SUM\(1,2\)"/);assert.match(csv,/"'@Alice"/);
  assert.match(csv,/"2026-01","USD","recovery"/);assert.match(csv,/"2026-01","USD","allocation"/);
});
