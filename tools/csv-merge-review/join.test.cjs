const test=require('node:test'),assert=require('node:assert/strict');
const C=require('./web/core.js'),J=require('./web/join-core.js');
const parse=C.parse;
test('full outer join combines columns and retains unmatched records in source order',()=>{
  const a=parse('id,name\n001,Map\n002,Compass'),b=parse('id,amount\n001,12\n003,7');
  const r=J.join(a,b,['id']);
  assert.deepEqual(r.headers,['id','name','amount']);
  assert.deepEqual([r.matched,r.onlyA,r.onlyB],[1,1,1]);
  assert.deepEqual(J.resolve(r,new Map()),[['001','Map','12'],['002','Compass',''],['003','','7']]);
});
test('every differing shared field including empty values needs a decision',()=>{
  const r=J.join(parse('id,x,y\n1,old,\n'),parse('id,x,y\n1,new,filled\n'),['id']);
  assert.equal(r.conflicts.length,2);
  assert.throws(()=>J.resolve(r,new Map([[0,'B']])));
  assert.deepEqual(J.resolve(r,new Map([[0,'B'],[1,'A']])),[['1','new','']]);
  assert.deepEqual(J.resolve(r,new Map([[0,'A'],[1,'B']])),[['1','old','filled']]);
});
test('duplicate and empty keys are rejected on either side',()=>{
  const good=parse('id,x\n1,a');
  for(const bad of [parse('id,x\n1,a\n1,a'),parse('id,x\n,blank')]) {
    assert.throws(()=>J.join(bad,good,['id']));
    assert.throws(()=>J.join(good,bad,['id']));
  }
});
test('composite keys preserve exact text and prevent false duplicates',()=>{
  const a=parse('id,line,x\n001,1,a\n001,2,b\n1,1,c');
  const b=parse('id,line,y\n001,2,z\n1,1,q');
  const r=J.join(a,b,['id','line']);
  assert.deepEqual([r.matched,r.onlyA,r.onlyB],[2,1,0]);
  assert.deepEqual(J.resolve(r,new Map())[1],['001','2','b','z']);
  assert.throws(()=>J.join(a,b,['id']));
  assert.throws(()=>J.join(a,b,['id','id']));
});
test('export still uses CSV quoting and formula protection',()=>{
  const r=J.join(parse('id,x\n1,"a,b"'),parse('id,y\n1,=1+1'),['id']);
  assert.equal(C.serialize(r.headers,J.resolve(r,new Map()),true),"id,x,y\r\n1,\"a,b\",'=1+1\r\n");
});
test('oversized output is rejected',()=>{
  const a={headers:['id',...Array.from({length:99},(_,i)=>'x'+i)],
    rows:Array.from({length:20001},(_,i)=>[String(i),...Array(99).fill('')])};
  assert.throws(()=>J.join(a,{headers:['id'],rows:[]},['id']),/2 million/);
});
