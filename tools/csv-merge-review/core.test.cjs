const test=require('node:test'), assert=require('node:assert/strict');
const C=require('./web/core.js');
test('quoted fields, BOM, newlines and leading zeros round trip',()=>{
  const input='\uFEFFid,text\r\n001,"a,b"\r\n002,"line 1\r\nline ""2"""\r\n';
  const a=C.parse(input);
  assert.deepEqual(a.rows,[['001','a,b'],['002','line 1\r\nline "2"']]);
  assert.deepEqual(C.parse(C.serialize(a.headers,a.rows,false)),a);
});
test('invalid syntax, headers and widths are rejected',()=>{
  for(const x of ['', 'a,a\n1,2','a,\n1,2','a,b\n1','a\n"open','a\n"x"z','a\nx"y'])
    assert.throws(()=>C.parse(x));
});
test('conflicts and identical repeats both require decisions',()=>{
  const a=C.parse('id,value\n001,x\n002,y\n003,z\n');
  const b=C.parse('id,value,extra\n002,y,\n003,new,v\n004,q,w\n');
  const m=C.merge(a,b,['id']);
  assert.equal(m.duplicates.length,2);
  assert.equal(m.duplicates[0].different,false);
  assert.equal(m.duplicates[1].different,true);
  assert.throws(()=>C.resolve(m,new Map()));
  const choices=new Map(m.duplicates.map(g=>[g.key,'last']));
  assert.deepEqual(C.resolve(m,choices),[['001','x',''],['002','y',''],['003','new','v'],['004','q','w']]);
});
test('composite keys preserve distinct values and blanks block export',()=>{
  const a=C.parse('id,line\n1,01\n1,02\n2,\n');
  const b=C.parse('id,line\n1,01\n01,01\n');
  const m=C.merge(a,b,['id','line']);
  assert.equal(m.groups.length,3); assert.equal(m.blank,1);
  assert.throws(()=>C.resolve(m,new Map()));
});
test('keep all and first preserve repeated rows in source order',()=>{
  const a=C.parse('id,v\nx,one\nx,two'); const b=C.parse('id,v\nx,three');
  const m=C.merge(a,b,['id']), key=m.duplicates[0].key;
  assert.deepEqual(C.resolve(m,new Map([[key,'all']])),[['x','one'],['x','two'],['x','three']]);
  assert.deepEqual(C.resolve(m,new Map([[key,'first']])),[['x','one']]);
});
test('a specific row can be kept and invalid positions are rejected',()=>{
  const a=C.parse('id,v\nx,one\nx,two'); const b=C.parse('id,v\nx,three');
  const m=C.merge(a,b,['id']), key=m.duplicates[0].key;
  assert.deepEqual(C.resolve(m,new Map([[key,'row:2']])),[['x','two']]);
  assert.deepEqual(C.resolve(m,new Map([[key,'row:3']])),[['x','three']]);
  for(const choice of ['row:0','row:4','row:-1','row:1.5','row:02','row:99999999999999999999'])
    assert.throws(()=>C.resolve(m,new Map([[key,choice]])));
});
test('formula protection and CSV quoting are explicit',()=>{
  assert.equal(C.serialize(['id','v'],[['001','=1+1'],['002','-12'],['003','a,b']],true),
    "id,v\r\n001,'=1+1\r\n002,'-12\r\n003,\"a,b\"\r\n");
  assert.equal(C.parse(C.serialize(['v'],[['=1+1']],false)).rows[0][0],'=1+1');
});
test('large repeated groups resolve without argument limits',()=>{
  const a={headers:['id'],rows:Array.from({length:50000},()=>['same'])};
  const m=C.merge(a,a,['id']);
  assert.equal(C.resolve(m,new Map([[m.duplicates[0].key,'all']])).length,100000);
});
test('overlarge expanded tables are rejected',()=>{
  const headers=Array.from({length:100},(_,i)=>'h'+i);
  assert.throws(()=>C.merge({headers,rows:Array(11000).fill([])},
    {headers,rows:Array(11000).fill([])},['h0']),/2 million/);
});
