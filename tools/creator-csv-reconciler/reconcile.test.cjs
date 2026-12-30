const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'creator-csv-test-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  for (const name of ['example.json','sample-1.csv','sample-2.csv'])
    fs.copyFileSync(path.join(__dirname,name),path.join(dir,name));
  const run = (...args) => spawnSync(process.execPath,[path.join(__dirname,'reconcile.cjs'),
    '--config',path.join(dir,'example.json'),'--out',path.join(dir,'summary.csv'),...args],
    {encoding:'utf8'});
  return {dir,run};
}
test('overlaps require review before any summary is written', t => {
  const {dir,run} = fixture(t);
  const review = path.join(dir,'review.json');
  assert.equal(run('--review',review).status,2);
  assert.equal(fs.existsSync(path.join(dir,'summary.csv')),false);
  const data = JSON.parse(fs.readFileSync(review));
  assert.equal(data.overlaps.length,1);
  for (const k of Object.keys(data.choices)) data.choices[k] = 'first';
  fs.writeFileSync(review,JSON.stringify(data));
  assert.equal(run('--decisions',review).status,0);
  const csv = fs.readFileSync(path.join(dir,'summary.csv'),'utf8');
  assert.match(csv,/"USD","2","20.00","17.70"/);
  assert.match(csv,/"EUR","1","20.00","18.00"/);
});
test('stale and unknown decisions are rejected', t => {
  const {dir,run} = fixture(t);
  const review = path.join(dir,'review.json');
  run('--review',review);
  const data = JSON.parse(fs.readFileSync(review));
  data.choices.unrecognized = 'first';
  fs.writeFileSync(review,JSON.stringify(data));
  assert.equal(run('--decisions',review).status,1);
  delete data.choices.unrecognized;
  fs.appendFileSync(path.join(dir,'sample-1.csv'),'A999,1,1,USD,sale,2026-12-01\n');
  fs.writeFileSync(review,JSON.stringify(data));
  assert.equal(run('--decisions',review).status,1);
});
test('existing outputs are never overwritten', t => {
  const {dir,run} = fixture(t);
  const review = path.join(dir,'review.json');
  run('--review',review);
  assert.equal(run('--review',review).status,1);
});
test('invalid amounts prevent a summary', t => {
  const {dir,run} = fixture(t);
  fs.writeFileSync(path.join(dir,'sample-1.csv'),'id,gross,net,currency,type,date\nX,?,1,USD,sale,d\n');
  assert.equal(run().status,2);
  assert.equal(fs.existsSync(path.join(dir,'summary.csv')),false);
});
