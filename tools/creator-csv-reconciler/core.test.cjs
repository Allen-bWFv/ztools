const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('./core.cjs');
const map = {id:'id',gross:'gross',net:'net',currency:'currency',kind:'type',date:'date'};
const file = text => ({source:'Store A',map,...C.parseCSV(text)});
test('CSV handles BOM, quoted commas, newlines and escaped quotes', () => {
  assert.deepEqual(C.parseCSV('\uFEFFid,note\r\n1,"a, b\r\n""c"""\r\n').rows, [['1','a, b\r\n"c"']]);
});
test('malformed CSV is rejected', () => {
  for (const s of ['a,a\n1,2','a,b\n1','a,b\n1,"x','a,b\n1,"x"z','a,b\n1,x"y'])
    assert.throws(() => C.parseCSV(s));
});
test('money uses exact decimal arithmetic and rejects ambiguous formatting', () => {
  assert.equal(C.money(C.cents('0.10')+C.cents('0.20')),'0.30');
  assert.equal(C.money(C.cents('-12.5')),'-12.50');
  for (const n of ['1,000','1.234','$5','1e3','']) assert.throws(() => C.cents(n));
});
test('overlaps require explicit decisions and currencies remain separate', () => {
  const a=file('id,gross,net,currency,type,date\n1,10,9,USD,sale,d\n2,5,4,EUR,sale,d');
  const b=file('id,gross,net,currency,type,date\n1,10,8,USD,sale,d\n3,-2,-1,USD,refund,d');
  let r=C.reconcile([a,b]); assert.equal(r.pending,1); assert.equal(r.overlaps[0].conflict,true);
  assert.throws(() => C.summaryCSV(r));
  r=C.reconcile([a,b],{[r.overlaps[0].key]:'first'});
  assert.deepEqual(r.totals,[{currency:'EUR',count:1,gross:'5.00',net:'4.00'},
    {currency:'USD',count:2,gross:'8.00',net:'8.00'}]);
  assert.match(C.summaryCSV(r),/gross_as_reported/);
});
test('identical IDs in different stores or event types are independent', () => {
  const a=file('id,gross,net,currency,type,date\n1,10,9,USD,sale,d\n1,-2,-1,USD,refund,d');
  const b={...file('id,gross,net,currency,type,date\n1,3,2,USD,sale,d'),source:'Store B'};
  const r=C.reconcile([a,b]); assert.equal(r.pending,0); assert.equal(r.included,3);
});
test('invalid rows block export and mapping collisions fail', () => {
  const a=file('id,gross,net,currency,type,date\n1,10,?,USD,sale,d');
  const r=C.reconcile([a]); assert.equal(r.invalid.length,1); assert.throws(() => C.summaryCSV(r));
  assert.throws(() => C.reconcile([{...a,map:{...map,net:'gross'}}]));
});
test('exclude and keep-all decisions are honored', () => {
  const a=file('id,gross,net,currency,type,date\n1,1,1,USD,sale,d\n1,1,1,USD,sale,d');
  const key=C.reconcile([a]).overlaps[0].key;
  assert.equal(C.reconcile([a],{[key]:'none'}).included,0);
  assert.equal(C.reconcile([a],{[key]:'all'}).included,2);
});
