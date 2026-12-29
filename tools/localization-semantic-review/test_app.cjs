const assert = require("node:assert/strict");
const {parseCSV} = require("./app.js");
assert.deepEqual(parseCSV('\uFEFFkey,source,target\r\na,"Hello, world","你好，世界"\r\n'),
  [{key:"a",source:"Hello, world",target:"你好，世界"}]);
assert.equal(parseCSV('source,target\n"one\nline","two ""quotes"""')[0].target, 'two "quotes"');
assert.throws(() => parseCSV('source,target\n"bad,x'));
assert.throws(() => parseCSV('source,source,target\na,b,c'));
assert.throws(() => parseCSV('source,target\na,'));
assert.throws(() => parseCSV('source,target\n' + 'a,b\n'.repeat(9)));
console.log("CSV parser tests passed");
