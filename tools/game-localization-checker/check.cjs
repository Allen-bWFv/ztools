#!/usr/bin/env node
// Offline localization regression checks. Node.js 18 or newer.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const L = require('./engine.cjs');

function readText(file) {
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > 3_000_000) throw Error('Input must be a file of at most 3 MB: ' + file);
  return fs.readFileSync(file, 'utf8');
}
function readJSON(file) { return JSON.parse(readText(file)); }
function hash(value) { return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex'); }
function run(configFile) {
  const root = path.dirname(path.resolve(configFile)), cfg = readJSON(configFile);
  if (!cfg || !['csv','json'].includes(cfg.format)) throw Error('format must be csv or json');
  const options = { unchanged: cfg.options?.unchanged !== false, doubleBraces: !!cfg.options?.doubleBraces, ...(cfg.options?.renpy === true ? { renpy:true } : {}) };
  let source, targets, schema, previous;
  if (cfg.format === 'csv') {
    if (typeof cfg.file !== 'string' || typeof cfg.key !== 'string' || typeof cfg.source !== 'string' ||
        !Array.isArray(cfg.targets) || !cfg.targets.length || cfg.targets.length > 16 ||
        cfg.targets.some(x => typeof x !== 'string' || !x)) throw Error('Invalid CSV mapping');
    const names = [cfg.key, ...(cfg.source === cfg.key ? [] : [cfg.source]), ...cfg.targets];
    if (new Set(names).size !== names.length) throw Error('Mapped columns must be distinct');
    const table = L.parseCSV(readText(path.resolve(root, cfg.file)));
    for (const name of names) {
      if (table.headers.filter(h => h === name).length !== 1) throw Error('Missing or ambiguous column: ' + name);
    }
    const keyIndex = table.headers.indexOf(cfg.key);
    function column(name) {
      const col = table.headers.indexOf(name);
      return { name, rows: L.csvRows(table, keyIndex, col) };
    }
    source = column(cfg.source); targets = cfg.targets.map(column);
    schema = { format:'csv', key:cfg.key, source:cfg.source, targets:cfg.targets, options };
    if (table.headers.some(h => /^\?context$/i.test(h))) schema.context = '?context';
    if (cfg.previousFile !== undefined) {
      if (typeof cfg.previousFile !== 'string' || !cfg.previousFile) throw Error('Invalid previousFile');
      const old = L.parseCSV(readText(path.resolve(root, cfg.previousFile)));
      previous = L.previousCSV(table, old, keyIndex, table.headers.indexOf(cfg.source), cfg.targets.map(n => table.headers.indexOf(n)));
      schema.previous = true;
    }
  } else {
    if (cfg.previousFile !== undefined) throw Error('previousFile is supported for CSV only');
    if (typeof cfg.sourceFile !== 'string' || !cfg.targets || Array.isArray(cfg.targets) ||
        typeof cfg.targets !== 'object') throw Error('Invalid JSON mapping');
    const entries = Object.entries(cfg.targets);
    if (!entries.length || entries.length > 16 || entries.some(([n,f]) => !n || typeof f !== 'string'))
      throw Error('Invalid JSON targets');
    source = { name:'source', rows:L.parseJSON(readText(path.resolve(root, cfg.sourceFile))) };
    targets = entries.map(([name,file]) => ({ name, rows:L.parseJSON(readText(path.resolve(root, file))) }));
    schema = { format:'json', targets:entries.map(([name])=>name), options };
  }
  const result = L.analyze(source, targets, { ...options, previous });
  if (result.truncated) throw Error('More than 5,000 findings. Split the input before comparing baselines.');
  return { schema:hash(schema), result, comparePrevious:!!previous };
}
function countErrors(findings) {
  const counts = {};
  for (const f of findings.filter(f => f.severity === 'error')) {
    // Line numbers may change when tables are sorted. Details distinguish changes to placeholders.
    const id = hash([f.code, f.locale, f.key, f.detail]);
    counts[id] = (counts[id] || 0) + 1;
  }
  return counts;
}
function main(args) {
  const [command, config, baseline, consent] = args;
  if (!['snapshot','check'].includes(command) || !config || !baseline || args.length > 4)
    throw Error('Usage: node check.cjs snapshot project.json baseline.json [--accept-current-errors] | check project.json baseline.json');
  if (command === 'check' && consent) throw Error('Unexpected argument');
  const current = run(config), errors = countErrors(current.result.findings);
  if (command === 'snapshot') {
    if (consent && consent !== '--accept-current-errors') throw Error('Unknown option');
    if (current.result.errors && consent !== '--accept-current-errors') throw Error('Existing errors require --accept-current-errors');
    const data = { version:1, schema:current.schema, errors };
    fs.writeFileSync(baseline, JSON.stringify(data, null, 2) + '\n', { flag:'wx' });
    process.stdout.write(JSON.stringify({ snapshot:true, errors:current.result.errors, warnings:current.result.warnings }) + '\n');
    return;
  }
  const saved = readJSON(baseline);
  if (saved.version !== 1 || saved.schema !== current.schema || !saved.errors || typeof saved.errors !== 'object')
    throw Error('Baseline version or column mapping differs. Review and explicitly create a new baseline.');
  const remaining = { ...saved.errors }, introduced = [];
  for (const f of current.result.findings.filter(f=>f.severity==='error')) {
    const id = hash([f.code, f.locale, f.key, f.detail]);
    if (Number.isInteger(remaining[id]) && remaining[id] > 0) remaining[id]--;
    else introduced.push(f);
  }
  const resolved = Object.values(remaining).reduce((sum,n)=>sum + (Number.isInteger(n) && n > 0 ? n : 0), 0);
  const report = { errors:current.result.errors, warnings:current.result.warnings,
    newErrors:introduced.length, resolvedErrors:resolved, introduced };
  if (current.comparePrevious) report.sourceChanges = current.result.findings.filter(f => f.code === 'source_changed');
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  if (introduced.length) process.exitCode = 1;
}
try { main(process.argv.slice(2)); }
catch (error) { process.stderr.write(String(error.message || error) + '\n'); process.exitCode = 2; }
