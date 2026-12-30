const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./engine.cjs');
function run(a,b,options={renpy:true}) {
  return L.analyze({name:'en',rows:[{key:'k',value:a}]},[{name:'zh',rows:[{key:'k',value:b}]}],options);
}
const codes = r=>r.findings.map(f=>f.code);
test('RenPy interpolation is opt-in and never evaluates expressions',()=>{
  assert.equal(run('[player.name]','[player.name]').errors,0);
  assert.ok(codes(run('[name!q]','[name]')).includes('placeholders'));
  assert.ok(codes(run('[points:.2f]','[points:.1f]')).includes('placeholders'));
  assert.ok(codes(run('[a + b]','[a + b]')).includes('manual_format'));
  assert.ok(codes(run('{b}Hi{/b}','{b}你好{/b}')).includes('manual_renpy_tags'));
  assert.equal(run('[[name]','literal').errors,0);
  assert.equal(run('[b]','[b]').errors,0);
  assert.ok(codes(run('{name}','{other}',{})).includes('placeholders'));
});

test('RenPy CLI reports new errors and accepts the repaired fixture',()=>{
  const {spawnSync}=require('node:child_process');
  const path=require('node:path');
  const run=name=>spawnSync(process.execPath,[path.join(__dirname,'check.cjs'),'check',
    path.join(__dirname,'examples',name),path.join(__dirname,'examples','renpy-baseline.json')],{encoding:'utf8'});
  const before=run('renpy-project.json'), after=run('renpy-repaired.json');
  assert.equal(before.status,1,before.stderr);
  assert.equal(JSON.parse(before.stdout).newErrors,2);
  assert.equal(after.status,0,after.stderr);
  assert.equal(JSON.parse(after.stdout).newErrors,0);
});
