const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('./coverage.js');
const font = name => C.parseFont(fs.readFileSync(path.join(__dirname, name + '.ttf')));

test('real TTF fixtures map BMP and supplementary Unicode', () => {
  const primary = font('ExampleLatin'), fallback = font('ExampleFallback');
  assert.equal(primary.format, 4);
  assert.equal(fallback.format, 12);
  assert.ok(primary.lookup(65));
  assert.equal(primary.lookup(0x1f680), 0);
  assert.ok(fallback.lookup(0x1f680));
  assert.equal(fallback.lookup(0x1f681), 0);
  assert.equal(fallback.lookup(0xd800), 0);
});
test('rejects malformed or unsupported font files', () => {
  assert.throws(() => C.parseFont(Buffer.from('not a font')), /fontSize/);
  assert.throws(() => C.parseFont(Buffer.alloc(20)), /fontFormat/);
  const broken = Buffer.from(fs.readFileSync(path.join(__dirname, 'ExampleLatin.ttf')));
  broken.writeUInt32BE(0xffffffff, 20);
  assert.throws(() => C.parseFont(broken), /invalidFont/);
  assert.throws(() => C.parseFont(Buffer.from('wOF2' + '\0'.repeat(30))), /fontFormat/);
});
test('CSV handles quoted fields, BOM, tabs and physical line numbers', () => {
  const t = C.parseCSV('\uFEFFkey\tfr\tja\r\n"one"\t"hello\nworld"\t"遊"\r\ntwo\t"say ""hi"""\t設定');
  assert.deepEqual(t.headers, ['key','fr','ja']);
  assert.equal(t.rows[0].cells[1], 'hello\nworld');
  assert.equal(t.rows[1].line, 4);
  assert.equal(t.rows[1].cells[1], 'say "hi"');
  assert.throws(() => C.parseCSV('key,en\na,"broken'), /csvQuote/);
  assert.throws(() => C.parseCSV('key,en\na,b,c'), /csvColumns/);
  assert.throws(() => C.parseCSV('key,key\na,b'), /csvHeader/);
});
test('ordered fallback, missing characters, locations, and ignored selectors', () => {
  const r = C.scan([{text:'Aéé中Ω\n\uFE0F',key:'menu',line:2,locale:'fr'},
    {text:'é',key:'other',line:5,locale:'ja'}], [font('ExampleLatin'),font('ExampleFallback')]);
  assert.equal(r.unique, 4);
  assert.equal(r.missing, 1);
  assert.equal(r.fallback, 2);
  assert.equal(r.ignored, 2);
  assert.equal(r.rows.find(x => x.char === 'é' && x.locale === 'fr').count, 2);
  assert.equal(r.rows.find(x => x.char === '中').provider, 1);
  assert.equal(r.rows.find(x => x.char === 'Ω').provider, -1);
  assert.deepEqual(r.rows.find(x => x.char === 'Ω').locations, ['menu · 2']);
});
test('invalid Unicode and spreadsheet formulas are handled safely', () => {
  assert.throws(() => C.scan([{text:'\ud800',key:'a',line:1,locale:'en'}],[font('ExampleLatin')]), /invalidUnicode/);
  const r = C.scan([{text:'Ω',key:'=HYPERLINK("x")',line:1,locale:'en'}],[font('ExampleLatin')]);
  const csv = C.reportCSV(r, ['font.ttf']);
  assert.match(csv, /U\+03A9/);
  assert.match(csv, /"'=HYPERLINK/);
});
