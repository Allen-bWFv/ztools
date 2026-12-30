'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const po = require('./web/po/po.js');
const engine = require('./engine.cjs');
const entry = (id, value) => 'msgid ' + JSON.stringify(id) + '\nmsgstr ' + JSON.stringify(value) + '\n\n';
const header = n => 'msgid ""\nmsgstr ""\n"Plural-Forms: nplurals=' + n + '; plural=0;\\n"\n\n';
const codes = r => r.findings.map(f => f.code).sort();

test('multiline strings, escapes, contexts, obsolete entries and fuzzy flags', () => {
  const text = '#, fuzzy\nmsgctxt "menu"\nmsgid "Open "\n"\\\"file\\\"\\n"\nmsgstr "打开"\n\n#~ msgid "old"\n#~ msgstr "旧"\n';
  const p = po.parse(text), item = [...p.entries.values()][0];
  assert.equal(p.entries.size, 1); assert.equal(item.context, 'menu');
  assert.equal(item.id, 'Open "file"\n'); assert.deepEqual(item.flags, ['fuzzy']);
});
test('reject duplicate identifiers, malformed escapes and invalid slots', () => {
  assert.throws(() => po.parse(entry('x','a') + entry('x','b')), /duplicate/);
  assert.throws(() => po.parse('msgid "\\303"\nmsgstr "x"'), /non-ASCII/);
  assert.throws(() => po.parse('msgid "x"\nmsgstr[0] "a"'), /singular/);
  assert.throws(() => po.parse('msgid "x"\nmsgid_plural "xs"\nmsgstr[12] "x"'), /slot/);
});
test('compare missing, empty, fuzzy, extra and placeholder changes', () => {
  const src = entry('Hello {name}','') + entry('Save','') + entry('Open','') + entry('Quit','');
  const dst = entry('Hello {name}','你好 {other}') + entry('Save','') + '#, fuzzy\n' + entry('Open','打开') + entry('Extra','额外');
  const r = po.compare(src,dst,engine);
  assert.deepEqual(codes(r), ['empty_translation','fuzzy_entry','missing_entry','placeholders','target_only']);
  assert.equal(r.errors,3); assert.equal(r.warnings,2);
});
test('plural slots follow declared count without evaluating the expression', () => {
  const src = 'msgid "{n} file"\nmsgid_plural "{n} files"\nmsgstr[0] ""\n';
  const dst = header(2).replace('plural=0','plural=malicious()') + 'msgid "{n} file"\nmsgid_plural "{n} files"\nmsgstr[0] "{n} 文件"\nmsgstr[1] ""\n';
  assert.deepEqual(codes(po.compare(src,dst,engine)), ['empty_translation']);
  assert.deepEqual(codes(po.compare(src,src,engine)), ['manual_plural']);
});
test('context distinguishes equal identifiers and unsafe CSV is escaped by the engine', () => {
  const a = 'msgctxt "verb"\n' + entry('Open','') + 'msgctxt "adjective"\n' + entry('Open','');
  const b = 'msgctxt "verb"\n' + entry('Open','打开');
  assert.deepEqual(codes(po.compare(a,b,engine)), ['missing_entry']);
  assert.equal(engine.csvCell('=1+1'), '"\'=1+1"');
});
test('real pinned Pixelorama catalogs match the published coverage when available', {skip:!process.env.PIXELORAMA_CASE_DIR}, () => {
  const dir = process.env.PIXELORAMA_CASE_DIR;
  const r = po.compare(fs.readFileSync(dir + '/Translations.pot','utf8'),fs.readFileSync(dir + '/zh_CN.po','utf8'),engine);
  assert.deepEqual(codes(r), ['empty_translation','missing_entry']);
});
