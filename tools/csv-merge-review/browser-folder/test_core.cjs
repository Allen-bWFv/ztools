const test=require('node:test'),assert=require('node:assert/strict'),C=require('./merge-core.js');
test('CSV handles quoted fields, escaped quotes and CRLF',()=>{
  assert.deepEqual(C.parseCsv('a,b\r\n"x, y","a""b"\r\n"line\n2",z'),[['a','b'],['x, y','a"b'],['line\n2','z']]);
  assert.throws(()=>C.parseCsv('a,b\n"unfinished'),/Unclosed/);
  assert.throws(()=>C.parseCsv('a,b\n"bad"x,y'),/Malformed/);
});
test('mapping, provenance and exact dedupe',async()=>{
  const f=(name,text)=>new File([text],name);
  const r=await C.mergeFiles([f('a.csv','ID,Name\n001,A\n002,B'),f('b.csv','OrderID,Name,Extra\n001,A,\n003,C,X')],
    {'OrderID':'ID','ID':'ID','Name':'Name'});
  assert.equal(r.report.inputRows,4);assert.equal(r.report.outputRows,3);
  assert.equal(r.report.duplicates.length,1);assert.ok(r.report.warnings.some(x=>x.includes('Extra')));
  assert.deepEqual(r.output[0].origin,['a.csv','',2]);
});
test('reject conflicting mappings and unsafe archives',async()=>{
  await assert.rejects(C.mergeFiles([new File(['a,b\n1,2'],'a.csv')],{'a':'X','b':'X'}),/duplicate/);
  assert.throws(()=>C.zipIndex(new Uint8Array([1,2,3])),/ZIP/);
});
test('reject archive traversal and check CRC',async()=>{
  const blob=C.makeZip({'../bad.xml':'x'}),bytes=new Uint8Array(await blob.arrayBuffer());
  assert.throws(()=>C.zipIndex(bytes),/Unsafe/);
  assert.equal(C.crc32(new TextEncoder().encode('123456789')),0xcbf43926);
});
