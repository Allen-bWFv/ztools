const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {run}=require('./payout.cjs');
test('writes auditable and monthly CSVs without overwriting',t=>{
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'payout-batch-test-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const input=path.join(tmp,'input.csv'),out=path.join(tmp,'output');
  fs.writeFileSync(input,'month,project,currency,eligible_net\n2026-01,A,USD,100\n2026-02,B,USD,60\n');
  const args=['--input',input,'--currency','USD','--received','156.01','--out-dir',out];
  assert.equal(run(args).rows,2);
  assert.match(fs.readFileSync(path.join(out,'audit.csv'),'utf8'),/"allocated_fee"/);
  assert.match(fs.readFileSync(path.join(out,'monthly-input.csv'),'utf8'),/"date","project","currency","amount"/);
  assert.throws(()=>run(args),/EEXIST/);
});
test('rejects invalid arguments before creating output',()=>{
  assert.throws(()=>run(['--unknown','x']),/Use --input/);
  assert.throws(()=>run(['--input','x','--input','y']),/Use --input/);
});
