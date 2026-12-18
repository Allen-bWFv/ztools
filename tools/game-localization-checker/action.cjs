'use strict';
// Keep project strings and paths out of public CI logs. No network requests are made.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function inside(root, candidate) {
  const rel = path.relative(root, candidate);
  return rel === '' || (!path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep));
}

function checkedFile(root, base, name) {
  if (typeof name !== 'string' || !name || name.includes('\0')) throw Error('invalid path');
  const file = fs.realpathSync(path.resolve(base, name));
  if (!inside(root, file) || !fs.statSync(file).isFile() || fs.statSync(file).size > 3_000_000)
    throw Error('file outside workspace or too large');
  return file;
}

function main() {
  if (!process.env.GITHUB_WORKSPACE) throw Error('workspace missing');
  const root = fs.realpathSync(process.env.GITHUB_WORKSPACE);
  const config = checkedFile(root, root, process.env.INPUT_CONFIG);
  const baseline = checkedFile(root, root, process.env.INPUT_BASELINE);
  const cfg = JSON.parse(fs.readFileSync(config, 'utf8'));
  const base = path.dirname(config);
  if (cfg.format === 'csv') {
    checkedFile(root, base, cfg.file);
    if (cfg.previousFile !== undefined) checkedFile(root, base, cfg.previousFile);
  }
  else if (cfg.format === 'json' && cfg.targets && !Array.isArray(cfg.targets) && typeof cfg.targets === 'object' && Object.keys(cfg.targets).length <= 16) {
    checkedFile(root, base, cfg.sourceFile);
    for (const file of Object.values(cfg.targets)) checkedFile(root, base, file);
  } else throw Error('invalid format');

  const result = spawnSync(process.execPath, [path.join(__dirname, 'check.cjs'), 'check', config, baseline], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 90000, windowsHide: true,
  });
  if (result.error || ![0, 1].includes(result.status)) throw Error('check could not run');
  const report = JSON.parse(result.stdout);
  const values = {
    errors: report.errors, warnings: report.warnings,
    'new-errors': report.newErrors, 'resolved-errors': report.resolvedErrors,
  };
  if (Object.values(values).some(n => !Number.isSafeInteger(n) || n < 0)) throw Error('invalid report');
  if (process.env.GITHUB_OUTPUT)
    fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(values).map(([k,v]) => `${k}=${v}\n`).join(''));
  const summary = `Localization check: ${values.errors} current errors, ${values.warnings} warnings, ${values['new-errors']} new errors, ${values['resolved-errors']} resolved errors.`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  process.exitCode = result.status;
}

try { main(); }
catch (_) {
  console.error('Localization check could not run. Verify the workspace paths, configuration and baseline locally.');
  process.exitCode = 2;
}
