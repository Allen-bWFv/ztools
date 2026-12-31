const assert=require('node:assert/strict');
const core=require('./monthly-core.js');
const headers=['created_at','object_name','currency','amount','source_fee','marketplace_fee','amount_delivered'];
assert.deepEqual(core.suggestMapping(headers),{date:0,project:1,currency:2,amount:6});
assert.deepEqual(core.suggestMapping(['amount_delivered','currency','object_name','created_at','amount']),
  {date:3,project:2,currency:1,amount:0});
assert.equal(core.suggestMapping(headers.slice(0,-1)).amount,-1);
assert.equal(core.suggestMapping(['amount','currency','project','date']).amount,0);
assert.equal(core.suggestMapping(['NET','net','amount']).amount,-1);
assert.equal(core.suggestMapping([' Amount_Delivered ',' CURRENCY ']).amount,0);
const sales=core.csv('created_at,object_name,currency,amount,source_fee,marketplace_fee,amount_delivered\n'+
  '2026-01-04 12:00:00,Moon Harbor,USD,10.00,0.59,1.00,8.41\n'+
  '2026-01-20 09:00:00,Moon Harbor,USD,-5.00,-0.15,-0.50,-4.35\n');
const rules='project,effective_month,collaborator,percent\nMoon Harbor,2026-01,Writer,60\nMoon Harbor,2026-01,Artist,40\n';
const groups=core.calculate(sales,core.suggestMapping(sales.headers),rules);
assert.equal(groups.length,1);
assert.equal(core.money(groups[0].total),'4.06');
assert.equal(groups[0].parts.reduce((a,p)=>a+p.amount,0n),406n);
console.log('7 mapping and allocation assertions passed');
