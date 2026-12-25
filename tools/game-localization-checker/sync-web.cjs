'use strict';
// Keep the browser worker and CLI on the same checking engine.
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, 'engine.cjs'), 'utf8').replace(/\r\n/g, '\n');
const destination = path.join(__dirname, 'web', 'engine.js');
if (process.argv.includes('--check')) {
  const current = fs.readFileSync(destination, 'utf8').replace(/\r\n/g, '\n');
  if (source !== current) {
    console.error('Browser engine differs. Run node sync-web.cjs.');
    process.exitCode = 1;
  }
} else {
  fs.writeFileSync(destination, source);
}
