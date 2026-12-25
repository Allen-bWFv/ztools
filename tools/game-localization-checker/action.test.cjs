'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'localization-action-test-'));
  for (const name of ['before.csv','after.csv','project.json','repaired.json','baseline.json','source.json','zh-CN.json'])
    fs.copyFileSync(path.join(__dirname, 'examples', name), path.join(root, name));
  t.after(() => {
    for (const name of fs.readdirSync(root)) fs.unlinkSync(path.join(root, name));
    fs.rmdirSync(root);
  });
  const run = (config, baseline = 'baseline.json') => spawnSync(process.execPath, [path.join(__dirname, 'action.cjs')], {
    encoding: 'utf8', env: { ...process.env, GITHUB_WORKSPACE: root, INPUT_CONFIG: config,
      INPUT_BASELINE: baseline, GITHUB_OUTPUT: path.join(root, 'outputs'), GITHUB_STEP_SUMMARY: path.join(root, 'summary') },
  });
  return { root, run };
}

test('repaired files pass and expose counts without source text', t => {
  const { root, run } = fixture(t);
  const result = run('repaired.json');
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(path.join(root, 'outputs'), 'utf8'), /new-errors=0\n/);
  assert.match(fs.readFileSync(path.join(root, 'outputs'), 'utf8'), /resolved-errors=5\n/);
  assert.doesNotMatch(result.stdout, /QUEST_COINS|找到|MENU_PLAY/);
  assert.match(fs.readFileSync(path.join(root, 'summary'), 'utf8'), /5 resolved errors/);
});

test('new errors fail and do not print project keys or strings', t => {
  const { root, run } = fixture(t);
  const snapshot = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), 'snapshot',
    path.join(root, 'repaired.json'), path.join(root, 'clean.json')], { encoding: 'utf8' });
  assert.equal(snapshot.status, 0, snapshot.stderr);
  const result = run('project.json', 'clean.json');
  assert.equal(result.status, 1);
  assert.match(fs.readFileSync(path.join(root, 'outputs'), 'utf8'), /new-errors=5\n/);
  assert.doesNotMatch(result.stdout + result.stderr, /QUEST_COINS|找到|MENU_PLAY/);
});

test('invalid and out-of-workspace paths fail without disclosing paths', t => {
  const { root, run } = fixture(t);
  fs.writeFileSync(path.join(root, 'escape.json'), JSON.stringify({ format: 'csv', file: '../private.csv',
    key: 'key', source: 'en', targets: ['fr'] }));
  for (const config of ['escape.json', '../private.json', 'missing.json']) {
    const result = run(config);
    assert.equal(result.status, 2);
    assert.doesNotMatch(result.stdout + result.stderr, /private|missing\.json/);
  }
});

test('flat JSON dictionaries use the same baseline and regression gate', t => {
  const { root, run } = fixture(t);
  fs.writeFileSync(path.join(root, 'json-project.json'), JSON.stringify({ format: 'json',
    sourceFile: 'source.json', targets: { 'zh-CN': 'zh-CN.json' } }));
  const snapshot = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), 'snapshot',
    path.join(root, 'json-project.json'), path.join(root, 'json-baseline.json'), '--accept-current-errors'], { encoding: 'utf8' });
  assert.equal(snapshot.status, 0, snapshot.stderr);
  assert.equal(run('json-project.json', 'json-baseline.json').status, 0);
  const target = JSON.parse(fs.readFileSync(path.join(root, 'zh-CN.json'), 'utf8'));
  delete target['menu.play'];
  fs.writeFileSync(path.join(root, 'zh-CN.json'), JSON.stringify(target));
  assert.equal(run('json-project.json', 'json-baseline.json').status, 1);
  assert.match(fs.readFileSync(path.join(root, 'outputs'), 'utf8'), /new-errors=1\n/);
});

test('Godot contextual keys can also be the source and detect new errors', t => {
  const { root, run } = fixture(t);
  for (const name of ['godot-context.csv','godot-context.json'])
    fs.copyFileSync(path.join(__dirname, 'examples', name), path.join(root, name));
  const snapshot = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), 'snapshot',
    path.join(root, 'godot-context.json'), path.join(root, 'context-baseline.json')], { encoding:'utf8' });
  assert.equal(snapshot.status, 0, snapshot.stderr);
  assert.equal(run('godot-context.json', 'context-baseline.json').status, 0);
  fs.writeFileSync(path.join(root, 'godot-context.csv'), 'en,?context,fr\nLetter,Alphabet,Lettre\nLetter,Message,Courrier %s\n');
  assert.equal(run('godot-context.json', 'context-baseline.json').status, 1);
  assert.match(fs.readFileSync(path.join(root, 'outputs'), 'utf8'), /new-errors=1\n/);
  fs.writeFileSync(path.join(root, 'godot-context.csv'), 'en,?plural,fr\nOne,Many,Un\n');
  assert.equal(run('godot-context.json', 'context-baseline.json').status, 2);
});

test('optional previous CSV produces private review warnings and cannot escape the workspace', t => {
  const { root, run } = fixture(t);
  fs.writeFileSync(path.join(root, 'current.csv'), 'key,en,fr\nshop,Item shop,Boutique\n');
  fs.writeFileSync(path.join(root, 'previous.csv'), 'key,en,fr\nshop,Shop,Boutique\n');
  const config = { format:'csv',file:'current.csv',previousFile:'previous.csv',key:'key',source:'en',targets:['fr'] };
  const configPath=path.join(root,'release.json'), baseline=path.join(root,'release-baseline.json');
  fs.writeFileSync(configPath,JSON.stringify(config));
  const cli=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'check.cjs'),...args],{encoding:'utf8'});
  const snapshot=cli('snapshot',configPath,baseline);
  assert.equal(snapshot.status,0,snapshot.stderr);
  const report=cli('check',configPath,baseline);
  assert.equal(report.status,0,report.stderr);
  assert.equal(JSON.parse(report.stdout).sourceChanges[0].detail.previousSource,'Shop');
  const action=run('release.json','release-baseline.json');
  assert.equal(action.status,0,action.stderr);
  assert.doesNotMatch(action.stdout+action.stderr,/Item shop|Boutique/);
  assert.match(fs.readFileSync(path.join(root,'outputs'),'utf8'),/new-errors=0\n/);
  config.previousFile='../outside.csv';fs.writeFileSync(configPath,JSON.stringify(config));
  assert.equal(run('release.json','release-baseline.json').status,2);
});
