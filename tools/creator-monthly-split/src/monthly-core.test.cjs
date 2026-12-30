const assert=require('node:assert/strict');
const m=require('./monthly-core.js');
const map={date:0,project:1,currency:2,amount:3};
const rules='project,effective_month,collaborator,percent\nA,2026-01,One,60\nA,2026-01,Two,40\nA,2026-02,One,50\nA,2026-02,Two,50';
const sales=m.csv('date,project,currency,amount_delivered\r\n2026-01-01,A,USD,100.01\r\n2026-01-20,A,USD,-10\r\n2026-02-01,A,USD,0.01\r\n2026-03-01,A,EUR,-0.01');
const result=m.calculate(sales,map,rules);
assert.equal(result.length,3);
assert.deepEqual(result.map(g=>g.total),[9001n,1n,-1n]);
assert.deepEqual(result.map(g=>g.effective),['2026-01','2026-02','2026-02']);
assert.deepEqual(result[0].parts.map(p=>p.amount),[5401n,3600n]);
assert.deepEqual(result[1].parts.map(p=>p.amount),[1n,0n]);
assert.deepEqual(result[2].parts.map(p=>p.amount),[-1n,0n]);
for(const g of result) assert.equal(g.parts.reduce((a,p)=>a+p.amount,0n),g.total);
assert.equal(m.calculate(sales,map,rules,'2026-02','2026-02').length,1);
assert.throws(()=>m.calculate(sales,map,rules,'2026-03','2026-01'));
assert.throws(()=>m.calculate(sales,{...map,amount:0},rules));
assert.throws(()=>m.calculate(sales,map,rules.replace('One,60','One,59')));
assert.throws(()=>m.calculate(sales,map,rules.replace('A,2026-01,One','B,2026-01,One')));
assert.throws(()=>m.dateMonth('2026-02-30'));
assert.equal(m.dateMonth('2026-01-31T23:00:00-08:00'),'2026-01');
assert.throws(()=>m.csv('a,b\n"unclosed,b'));
assert.throws(()=>m.csv('a,a\n1,2'));
assert.deepEqual(m.csv('\uFEFFa,b\n"one, two","a""b"').rows,[['one, two','a"b']]);
assert.throws(()=>m.cents('1.001'));
assert.throws(()=>m.cents('1,000'));
assert.equal(m.money(-1n),'-0.01');
const dangerous=m.calculate(m.csv('date,project,currency,amount\n2026-01,=A,USD,1'),map,
  'project,effective_month,collaborator,percent\n=A,2026-01,=Person,100');
assert.ok(m.exportCSV(dangerous).includes('"'+"'=A"+'"'));
assert.ok(m.exportCSV(dangerous).includes('"'+"'=Person"+'"'));
for(let i=-1000;i<=1000;i++) {
  const parts=m.allocate(BigInt(i),[{name:'a',percent:1725n},{name:'b',percent:3275n},{name:'c',percent:5000n}]);
  assert.equal(parts.reduce((a,p)=>a+p.amount,0n),BigInt(i));
}
console.log('PASS: historical rules, signed refunds, mapping, dates, CSV safety, 2001 conservation cases');
