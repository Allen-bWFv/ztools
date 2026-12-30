#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const C = require('./core.cjs');

function main(args) {
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i];
    if (!['--config','--out','--review','--decisions'].includes(key) ||
        !args[i+1] || args[i+1].startsWith('--') || options[key])
      throw Error('Usage: node reconcile.cjs --config config.json --out summary.csv [--review review.json] [--decisions review.json]');
    options[key] = args[i+1];
  }
  if (!options['--config'] || !options['--out']) throw Error('Both --config and --out are required.');
  const configPath = path.resolve(options['--config']);
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  if (!Array.isArray(config.files) || config.files.length < 1 || config.files.length > 2)
    throw Error('The free CLI accepts one or two files.');
  const hash = createHash('sha256').update(JSON.stringify(config));
  let bytes = 0;
  const files = config.files.map(f => {
    if (!f || typeof f.path !== 'string' || typeof f.source !== 'string' || !f.map)
      throw Error('Each file needs path, source and map.');
    const filename = path.resolve(path.dirname(configPath), f.path);
    const stat = fs.statSync(filename);
    if (!stat.isFile() || (bytes += stat.size) > 10 * 1024 * 1024)
      throw Error('Input must be regular files, at most 10 MB combined.');
    const data = fs.readFileSync(filename);
    if (data.length !== stat.size) throw Error('An input changed while reading.');
    hash.update(String(data.length) + ':').update(data);
    const text = new TextDecoder('utf-8', {fatal:true}).decode(data);
    if (text.includes('\0')) throw Error('CSV must be UTF-8 text.');
    return {source:f.source, map:f.map, ...C.parseCSV(text)};
  });
  const fingerprint = hash.digest('hex');
  const initial = C.reconcile(files);
  let choices = Object.create(null);
  if (options['--decisions']) {
    const review = JSON.parse(fs.readFileSync(options['--decisions'], 'utf8'));
    if (review.fingerprint !== fingerprint || !review.choices || Array.isArray(review.choices))
      throw Error('Decisions do not match these inputs. Generate a new review.');
    const keys = new Set(initial.overlaps.map(g => g.key));
    for (const [key, value] of Object.entries(review.choices)) {
      if (!keys.has(key) || !['','first','all','none'].includes(value))
        throw Error('Invalid review decision.');
      choices[key] = value;
    }
  }
  const result = C.reconcile(files, choices);
  if (options['--review']) {
    const review = {fingerprint, choices: Object.fromEntries(result.overlaps.map(g => [g.key,g.choice || ''])),
      overlaps:result.overlaps.map(g => ({key:g.key, conflict:g.conflict,
        records:g.items.map(x => ({file:x.file+1, record:x.row, currency:x.currency,
          gross:C.money(x.gross), net:C.money(x.net), date:x.date}))})),
      invalid:result.invalid.map(x => ({file:x.file+1, record:x.row, reason:x.reason}))};
    fs.writeFileSync(options['--review'], JSON.stringify(review,null,2)+'\n', {flag:'wx', mode:0o600});
  }
  if (result.pending || result.invalid.length) {
    console.error(JSON.stringify({status:'review_required', pending:result.pending, invalid:result.invalid.length}));
    return 2;
  }
  fs.writeFileSync(options['--out'], C.summaryCSV(result), {flag:'wx', mode:0o600});
  console.log(JSON.stringify({status:'complete', included:result.included, currencies:result.totals.length}));
  return 0;
}
try { process.exitCode = main(process.argv.slice(2)); }
catch (error) { console.error('Reconciliation failed: '+error.message); process.exitCode = 1; }
