const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('Pages engine matches the CLI engine', () => {
  const result = spawnSync(process.execPath, [path.join(__dirname, 'sync-web.cjs'), '--check']);
  assert.equal(result.status, 0, String(result.stderr));
});

test('Pages contains its local assets and a distinct review link', () => {
  const web = path.join(__dirname, 'web');
  for (const name of ['index.html', 'app.js', 'engine.js', 'worker.js', 'style.css']) {
    assert.ok(fs.statSync(path.join(web, name)).isFile(), name);
  }
  const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
  assert.ok(html.includes('utm_source=ztools_pages'));
  assert.ok(html.includes('https://easyfunny.fun/game-localization-checker/guide/'));
  assert.ok(html.includes('connect-src \'none\''));
  const app=fs.readFileSync(path.join(web,'app.js'),'utf8');
  const worker=fs.readFileSync(path.join(web,'worker.js'),'utf8');
  assert.ok(html.includes('engine.js?v=20261230-renpy'));
  assert.ok(html.includes('app.js?v=20270107-review-handoff'));
  assert.ok(html.includes('href="./po/"'));
  for (const name of ['index.html', 'app.js', 'po.js', 'worker.js', 'style.css']) {
    assert.ok(fs.statSync(path.join(web, 'po', name)).isFile(), name);
  }
  assert.ok(html.includes('id="sample-release"'));
  assert.ok(html.includes('id="renpy"'));
  assert.ok(app.includes('worker.js?v=20261230-renpy'));
  assert.ok(worker.includes('engine.js?v=20261230-renpy'));
});
