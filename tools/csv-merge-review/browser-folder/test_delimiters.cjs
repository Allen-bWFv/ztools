const test=require('node:test'),assert=require('node:assert/strict'),C=require('./merge-core.js');
const f=(name,text)=>new File([text],name);
test('detect comma, semicolon and tab with quoted delimiters and newlines',()=>{
  assert.equal(C.detectDelimiter('id,name\n1,"a;b"'),',');
  assert.equal(C.detectDelimiter('id;name\r\n1;"a,b"'),';');
  assert.equal(C.detectDelimiter('id\tname\n1\t"two\nlines"'),'\t');
  assert.deepEqual(C.parseCsv('id;name\r\n1;"a;""b"',';'),[['id','name'],['1','a;"b']]);
});
test('ambiguous headers require an explicit choice',async()=>{
  const text='id,name;region\n1,A;West';
  assert.throws(()=>C.detectDelimiter(text),/Ambiguous/);
  await assert.rejects(C.mergeFiles([f('a.csv',text)]),/Ambiguous/);
  const result=await C.mergeFiles([f('a.csv',text)],{},true,';');
  assert.deepEqual(result.columns,['id,name','region']);
});
test('mixed formats merge and deduplicate without losing leading zeros',async()=>{
  const result=await C.mergeFiles([f('a.csv','id;name\n001;Mira'),f('b.tsv','id\tname\n001\tMira'),
    f('c.csv','id,name\n002,Jon')]);
  assert.equal(result.report.inputRows,3);
  assert.equal(result.report.outputRows,2);
  assert.equal(result.report.duplicates.length,1);
  assert.equal(result.output[0].data[0][1],'001');
});
test('single column remains supported and invalid quoting is rejected',async()=>{
  const result=await C.mergeFiles([f('a.csv','name\nMira\nJon')]);
  assert.equal(result.report.outputRows,2);
  await assert.rejects(C.mergeFiles([f('a.csv','id;name\n1;"bad')],{},true,';'),/Unclosed/);
});
