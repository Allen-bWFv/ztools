/* Strict, read-only PO reader for structural review. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PoCheck = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const LIMIT = 3000000, MAX_ENTRIES = 10000;
  const escapes = {n:'\n', r:'\r', t:'\t', a:'\x07', b:'\b', f:'\f', v:'\x0b', '"':'"', '\\':'\\'};
  function fail(line, reason) { throw Error('PO line ' + line + ': ' + reason); }
  function quoted(s, line) {
    if (s[0] !== '"') fail(line, 'expected a quoted string');
    let out = '', i = 1;
    while (i < s.length) {
      const c = s[i++];
      if (c === '"') {
        if (s.slice(i).trim()) fail(line, 'unexpected text after string');
        return out;
      }
      if (c !== '\\') { out += c; continue; }
      const e = s[i++];
      if (Object.prototype.hasOwnProperty.call(escapes, e)) out += escapes[e];
      else if (/[0-7]/.test(e || '')) {
        let digits = e;
        while (digits.length < 3 && /[0-7]/.test(s[i] || '')) digits += s[i++];
        const value = parseInt(digits, 8);
        if (value > 127) fail(line, 'non-ASCII byte escape is unsupported; use UTF-8 text');
        out += String.fromCharCode(value);
      } else if (e === 'x') {
        const m = /^[0-9a-fA-F]{1,2}/.exec(s.slice(i));
        if (!m || /[0-9a-fA-F]/.test(s[i + m[0].length] || '')) fail(line, 'invalid hexadecimal escape');
        const value = parseInt(m[0], 16);
        if (value > 127) fail(line, 'non-ASCII byte escape is unsupported; use UTF-8 text');
        out += String.fromCharCode(value); i += m[0].length;
      } else fail(line, 'unsupported escape');
    }
    fail(line, 'unterminated string');
  }
  const identity = (context, id) => JSON.stringify([context, id]);
  function parse(text) {
    if (typeof text !== 'string' || text.length > LIMIT || text.includes('\0')) throw Error('Invalid or oversized PO input');
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/), entries = new Map();
    let item = null, field = null, flags = [], header = '', count = 0;
    function begin(line) { if (!item) item = {line, context:null, id:null, plural:null, values:new Map(), flags:[...flags]}; }
    function finish(line) {
      if (!item) { flags = []; field = null; return; }
      if (item.id === null || !item.values.size) fail(item.line, 'entry needs msgid and msgstr');
      if (item.plural === null && (item.values.size !== 1 || !item.values.has(0) || item.indexed))
        fail(item.line, 'singular entry must use msgstr');
      if (item.plural !== null && !item.indexed) fail(item.line, 'plural entry must use indexed msgstr');
      if (item.id === '' && item.context === null) {
        if (header) fail(item.line, 'duplicate header');
        header = item.values.get(0) || '';
      } else {
        if (!item.id) fail(item.line, 'empty msgid with context');
        const k = identity(item.context, item.id);
        if (entries.has(k)) fail(item.line, 'duplicate context and msgid');
        if (++count > MAX_ENTRIES) fail(line, 'too many entries');
        entries.set(k, item);
      }
      item = null; field = null; flags = [];
    }
    function append(value, line) {
      if (!item || field === null) fail(line, 'unexpected continuation');
      if (typeof field === 'number') item.values.set(field, item.values.get(field) + value);
      else item[field] += value;
    }
    lines.forEach((raw, index) => {
      const line = index + 1, s = raw.trim();
      if (!s) { finish(line); return; }
      if (s.startsWith('#')) {
        if (item && item.values.size) finish(line);
        if (s.startsWith('#~')) { if (item) fail(line, 'obsolete entry inside active entry'); flags = []; return; }
        if (s.startsWith('#,')) flags.push(...s.slice(2).split(',').map(x => x.trim()));
        return;
      }
      if (s.startsWith('"')) { append(quoted(s, line), line); return; }
      const m = /^(msgctxt|msgid_plural|msgid|msgstr(?:\[(\d+)\])?)\s+(".*)$/.exec(s);
      if (!m) fail(line, 'unsupported directive');
      const directive = m[1], value = quoted(m[3], line);
      if ((directive === 'msgctxt' || directive === 'msgid') && item && item.values.size) finish(line);
      begin(line);
      if (directive === 'msgctxt') {
        if (item.context !== null || item.id !== null) fail(line, 'misplaced msgctxt');
        item.context = value; field = 'context';
      } else if (directive === 'msgid') {
        if (item.id !== null) fail(line, 'duplicate msgid');
        item.id = value; field = 'id';
      } else if (directive === 'msgid_plural') {
        if (item.id === null || item.plural !== null || item.values.size) fail(line, 'misplaced msgid_plural');
        item.plural = value; field = 'plural';
      } else {
        if (item.id === null) fail(line, 'msgstr before msgid');
        const indexed = m[2] !== undefined, slot = indexed ? Number(m[2]) : 0;
        if (slot > 11 || item.values.has(slot) || (item.values.size && item.indexed !== indexed)) fail(line, 'invalid or duplicate msgstr slot');
        item.indexed = indexed; item.values.set(slot, value); field = slot;
      }
    });
    finish(lines.length + 1);
    if (!entries.size) throw Error('No active PO entries');
    const charset = /charset\s*=\s*([^\s;\\]+)/i.exec(header);
    if (charset && !/^(?:utf-?8|charset)$/i.test(charset[1])) throw Error('Only UTF-8 PO files are supported');
    const plural = /nplurals\s*=\s*(\d+)/i.exec(header);
    const nplurals = plural ? Number(plural[1]) : null;
    if (nplurals !== null && (nplurals < 1 || nplurals > 12)) throw Error('Unsupported nplurals');
    return {entries, nplurals};
  }
  function compare(templateText, targetText, engine, options = {}) {
    const src = parse(templateText), dst = parse(targetText), errorItems = [], warningItems = [], sourceRows = [], targetRows = [];
    let total = 0, errors = 0, warnings = 0;
    function issue(severity, code, key, line, detail) {
      total++; if (severity === 'error') errors++; else warnings++;
      const bucket = severity === 'error' ? errorItems : warningItems;
      if (bucket.length < 5000) bucket.push({severity, code, key, locale:'PO', line, detail});
    }
    const label = x => (x.context === null ? '' : '[' + x.context + '] ') + x.id;
    const tokenSig = s => JSON.stringify([engine.tokens(s, !!options.doubleBraces), engine.tags(s)]);
    for (const [key, original] of src.entries) {
      const translated = dst.entries.get(key), name = label(original);
      if (!translated) { issue('error', 'missing_entry', name, original.line); continue; }
      if (original.flags.includes('fuzzy') || translated.flags.includes('fuzzy')) {
        issue('warning', 'fuzzy_entry', name, translated.line); continue;
      }
      if (original.plural !== translated.plural) { issue('error', 'plural_shape_mismatch', name, translated.line); continue; }
      const plural = original.plural !== null;
      if (plural && dst.nplurals === null) { issue('warning', 'manual_plural', name, translated.line); continue; }
      const slots = plural ? dst.nplurals : 1;
      for (const slot of translated.values.keys()) if (slot >= slots) issue('error', 'extra_plural', name, translated.line);
      const manual = plural && tokenSig(original.id) !== tokenSig(original.plural);
      if (manual) issue('warning', 'manual_plural', name, translated.line);
      for (let slot = 0; slot < slots; slot++) {
        const value = translated.values.get(slot), rowKey = JSON.stringify([key, slot]);
        const display = name + (plural ? ' [' + slot + ']' : '');
        if (!value || !value.trim()) { issue('error', 'empty_translation', display, translated.line); continue; }
        if (manual) continue;
        sourceRows.push({key:rowKey, value:original.id, line:original.line});
        targetRows.push({key:rowKey, value, line:translated.line});
      }
    }
    for (const [key, entry] of dst.entries) if (!src.entries.has(key)) issue('warning', 'target_only', label(entry), entry.line);
    const result = engine.analyze({name:'Source',rows:sourceRows}, [{name:'PO',rows:targetRows}],
      {unchanged:options.unchanged === true, doubleBraces:!!options.doubleBraces});
    const names = new Map();
    for (const [key, original] of src.entries) {
      const n = original.plural === null ? 1 : (dst.nplurals || 0);
      for (let slot = 0; slot < n; slot++) names.set(JSON.stringify([key, slot]), label(original) + (n > 1 ? ' [' + slot + ']' : ''));
    }
    for (const f of result.findings) issue(f.severity, f.code, names.get(f.key) || f.key, f.line, f.detail);
    // The engine can truncate its own findings before the combined limit.
    if (result.truncated) { total += result.total - result.findings.length; errors += result.errors - result.findings.filter(f => f.severity === 'error').length; warnings = total - errors; }
    const findings = errorItems.concat(warningItems).slice(0,5000);
    return {total, errors, warnings, findings, truncated:total > findings.length};
  }
  return {parse, compare};
});
