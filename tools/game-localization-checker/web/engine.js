/* Local-only localization checks. No network, storage or DOM access. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LocCheck = api;
})(globalThis, function () {
  'use strict';
  const MAX_ROWS = 30000;
  const MAX_COLUMNS = 60;
  const MAX_FINDINGS = 5000;
  const clean = text => String(text).replace(/^\uFEFF/, '');
  function detectDelimiter(input) {
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let quoted = false;
    for (let i = 0; i < input.length; i++) {
      const c = input[i];
      if (c === '"') {
        if (quoted && input[i + 1] === '"') i++;
        else quoted = !quoted;
      } else if (!quoted && (c === '\n' || c === '\r')) break;
      else if (!quoted && Object.hasOwn(counts, c)) counts[c]++;
    }
    return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  }
  function parseCSV(raw, separator = 'auto') {
    const input = clean(raw), sep = separator === 'auto' ? detectDelimiter(input) : separator;
    if (![',', ';', '\t'].includes(sep)) throw new Error('Invalid delimiter');
    const records = [];
    let cells = [], field = '', quoted = false, afterQuote = false, line = 1, start = 1;
    function cell() {
      cells.push(field); field = ''; afterQuote = false;
      if (cells.length > MAX_COLUMNS) throw new Error('CSV has more than 60 columns');
    }
    function record() {
      cell();
      if (cells.some(x => x !== '')) records.push({ cells, line: start });
      cells = [];
      if (records.length > MAX_ROWS + 1) throw new Error('CSV has more than 30,000 data rows');
    }
    for (let i = 0; i < input.length; i++) {
      const c = input[i];
      if (quoted) {
        if (c === '"') {
          if (input[i + 1] === '"') { field += '"'; i++; }
          else { quoted = false; afterQuote = true; }
        } else if (c === '\r' || c === '\n') {
          if (c === '\r' && input[i + 1] === '\n') i++;
          field += '\n'; line++;
        } else field += c;
      } else if (c === sep) cell();
      else if (c === '\r' || c === '\n') {
        record();
        if (c === '\r' && input[i + 1] === '\n') i++;
        line++; start = line;
      } else if (c === '"') {
        if (field || afterQuote) throw new Error('Unexpected quote on line ' + line);
        quoted = true;
      } else if (afterQuote) {
        if (c !== ' ' && c !== '\t') throw new Error('Unexpected character after quote on line ' + line);
      } else field += c;
    }
    if (quoted) throw new Error('Unclosed quote starting before line ' + line);
    if (field || cells.length || afterQuote) record();
    if (records.length < 2) throw new Error('CSV needs a header and at least one data row');
    const headers = records.shift().cells.map(x => x.trim());
    if (!headers[0]) headers[0] = 'Key (column 1)';
    if (headers.length < 2 || headers.some(x => !x)) throw new Error('CSV needs at least two nonempty column names');
    for (const row of records) {
      if (row.cells.length !== headers.length) throw new Error('Column count differs from header on line ' + row.line);
    }
    return { headers, records, separator: sep };
  }
  function csvRows(table, keyIndex, valueIndex) {
    const { headers, records } = table;
    if (headers.some(h => /^\?plural$/i.test(h)))
      throw new Error('Godot ?plural rows are not supported yet. / 暂不支持 Godot ?plural 复数行，请先使用不含复数行的表格。');
    const contexts = headers.flatMap((h, i) => /^\?context$/i.test(h) ? [i] : []);
    if (contexts.length > 1 || (contexts.length && (keyIndex !== 0 || contexts[0] === 0 || valueIndex === contexts[0])))
      throw new Error('Godot ?context requires the first column as key and a separate context column. / 请将首列映射为键，保留独立的 ?context 列。');
    const context = contexts.length ? contexts[0] : -1;
    return records.map(row => {
      const rawKey = row.cells[keyIndex];
      if (context < 0) return { key: rawKey, value: row.cells[valueIndex], line: row.line };
      return { key: rawKey.trim() ? JSON.stringify([rawKey, row.cells[context]]) : '',
        rawKey, value: row.cells[valueIndex], line: row.line };
    });
  }
  function previousCSV(current, previous, keyIndex, sourceIndex, targetIndices) {
    const selected = [keyIndex, sourceIndex, ...targetIndices];
    const indices = new Map();
    for (const index of selected) {
      const name = current.headers[index];
      const matches = previous.headers.flatMap((h, i) => h === name ? [i] : []);
      if (current.headers.filter(h => h === name).length !== 1 || matches.length !== 1)
        throw new Error('Previous CSV needs the same unique mapped headers. / 上一版 CSV 必须包含相同且唯一的映射列名。');
      indices.set(index, matches[0]);
    }
    const contextual = table => table.headers.some(h => /^\?context$/i.test(h));
    if (contextual(current) !== contextual(previous))
      throw new Error('Both releases must use the same ?context format. / 两版 CSV 的 ?context 格式必须一致。');
    const column = index => ({ name: current.headers[index], rows: csvRows(previous, indices.get(keyIndex), indices.get(index)) });
    return { source: column(sourceIndex), targets: targetIndices.map(column) };
  }
  function parseJSON(raw) {
    const input = clean(raw); let p = 0, line = 1; const rows = [];
    function ws() {
      while (p < input.length && /\s/.test(input[p])) {
        if (input[p] === '\n') line++;
        p++;
      }
    }
    function string() {
      if (input[p] !== '"') throw new Error('Expected a JSON string on line ' + line);
      const start = p++;
      while (p < input.length) {
        const c = input[p++];
        if (c === '\\') { p++; continue; }
        if (c === '"') {
          try { return JSON.parse(input.slice(start, p)); }
          catch (_) { throw new Error('Invalid JSON string on line ' + line); }
        }
        if (c === '\n' || c === '\r') throw new Error('Unescaped newline in JSON string on line ' + line);
      }
      throw new Error('Unclosed JSON string on line ' + line);
    }
    ws(); if (input[p++] !== '{') throw new Error('JSON must be a flat object of strings');
    ws();
    if (input[p] !== '}') {
      while (true) {
        const rowLine = line, key = string(); ws();
        if (input[p++] !== ':') throw new Error('Expected colon on line ' + line);
        ws(); const value = string(); rows.push({ key, value, line: rowLine });
        if (rows.length > MAX_ROWS) throw new Error('JSON has more than 30,000 entries');
        ws(); if (input[p] === '}') break;
        if (input[p++] !== ',') throw new Error('Expected comma on line ' + line);
        ws();
      }
    }
    p++; ws(); if (p !== input.length) throw new Error('Unexpected content after JSON object');
    if (!rows.length) throw new Error('JSON object is empty');
    return rows;
  }
  // Inspect a conservative subset of Ren'Py interpolation without evaluating Python.
  function renpyTokens(value) {
    const list = []; let manual = false;
    for (let i = 0; i < value.length; i++) {
      if (value[i] !== '[') continue;
      if (value[i + 1] === '[') { i++; continue; }
      const start = i; let depth = 1, quote = '';
      for (i++; i < value.length && depth; i++) {
        const ch = value[i];
        if (quote) {
          if (ch === '\\') i++;
          else if (ch === quote) quote = '';
        } else if (ch === "'" || ch === '"') quote = ch;
        else if (ch === '[') depth++;
        else if (ch === ']') depth--;
      }
      if (depth) { manual = true; break; }
      const raw = value.slice(start + 1, i - 1);
      const m = raw.match(/^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*|\[\d+\])*)((?:![srtqifcul]+)*)(?::([^{}\[\]\r\n]*))?$/);
      if (!m) manual = true;
      else list.push('renpy:' + raw);
      i--;
    }
    return { list: list.sort(), manual, mixed: false };
  }
  function hasRenpyTextTags(value) {
    for (let i = 0; i < value.length; i++) {
      if (value.startsWith('{{', i)) { i++; continue; }
      if (value[i] === '{' && /^\{\/?[A-Za-z_][\w]*(?:=[^{}\r\n]*)?\}/.test(value.slice(i))) return true;
    }
    return false;
  }
  function tokens(value, doubleBraces) {
    const named = [], formats = []; let position = 0, explicit = false, implicit = false;
    let manual = /\{\s*\w+\s*,\s*(?:plural|select|selectordinal)\s*,|:\s*plural\s*:/i.test(value);
    for (let i = 0; i < value.length; i++) {
      if (value.startsWith('%%', i)) { i++; continue; }
      if (value[i] === '%') {
        const m = value.slice(i).match(/^%(?:(\d+)\$|\(([A-Za-z_][\w.]*)\))?[-+#0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?[sdifgeouxXc]/);
        if (m) {
          if (m[0].includes('*')) manual = true;
          const type = m[0].slice(-1);
          if (m[2]) formats.push('py:' + m[2] + ':' + type);
          else if (m[1]) { explicit = true; formats.push('arg:' + m[1] + ':' + type); }
          else { implicit = true; formats.push('arg:' + (++position) + ':' + type); }
          i += m[0].length - 1; continue;
        }
      }
      if (value.startsWith('{{', i)) {
        if (doubleBraces) {
          const m = value.slice(i).match(/^\{\{\s*([A-Za-z_][\w.]*|\d+)\s*\}\}/);
          if (m) { named.push('double:' + m[1]); i += m[0].length - 1; continue; }
        }
        i++; continue;
      }
      if (value.startsWith('}}', i)) { i++; continue; }
      if (value[i] === '{') {
        const m = value.slice(i).match(/^\{\s*([A-Za-z_][\w.]*|\d+)(?:\s*,\s*-?\d+)?(?:\s*:[^{}]*)?\s*\}/);
        if (m) { named.push('brace:' + m[1]); i += m[0].length - 1; }
      }
    }
    return { list: named.concat(formats).sort(), manual, mixed: explicit && implicit };
  }
  const angle = new Set('b i u s color size font link sprite br mark nobr sub sup voffset indent align rotate alpha material space'.split(' '));
  const square = new Set('b i u s color size font url center left right indent outline_size lang'.split(' '));
  const voids = new Set(['sprite', 'br', 'space']);
  function tagIdentity(name, tail) {
    // TextMesh Pro uses link IDs and sprite names/indices as runtime identifiers.
    // Ignore styling attributes and normalize the documented sprite shorthand.
    const value = m => m ? (m[1] ?? m[2] ?? m[3]) : null;
    const direct = value(tail.match(/^\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/]+))/));
    if (name === 'link') return direct === null ? null : 'link:' + JSON.stringify(direct);
    if (name !== 'sprite') return null;
    const attrs = {};
    const re = /(?:^|\s)(name|index)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/]+))/gi;
    for (const m of tail.matchAll(re)) attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
    if (attrs.index !== undefined && /^\d+$/.test(attrs.index)) attrs.index = attrs.index.replace(/^0+(?=\d)/, '');
    if (direct !== null) {
      if (!Object.keys(attrs).length && /^\d+$/.test(direct)) attrs.index = direct.replace(/^0+(?=\d)/, '');
      else attrs.asset = direct;
    }
    if (!Object.keys(attrs).length) return null;
    return 'sprite:' + JSON.stringify([attrs.asset ?? null, attrs.name ?? null, attrs.index ?? null]);
  }
  function tags(value, options = {}) {
    const entries = [], identities = [], stack = []; let broken = false;
    const re = /<\/?[A-Za-z][\w-]*[^<>]*>|\[\/?[A-Za-z][\w-]*(?:=[^\]\n]*)?\]/g;
    for (const m of value.matchAll(re)) {
      const raw = m[0], kind = raw[0] === '<' ? 'angle' : 'square';
      // An escaped opening bracket is literal text, as in [[B] in libGDX.
      if (kind === 'square' && options.renpy) continue;
      if (kind === 'square') {
        let preceding = 0;
        for (let i = m.index - 1; i >= 0 && value[i] === '['; i--) preceding++;
        if (preceding % 2 === 1) continue;
      }
      const match = raw.slice(1, -1).match(/^(\/?)([A-Za-z][\w-]*)(.*)$/);
      if (!match) continue;
      const name = match[2].toLowerCase(), tail = match[3].trim();
      if (!(kind === 'angle' ? angle : square).has(name)) continue;
      if (tail && !/^[\s=/]/.test(match[3])) continue;
      const id = kind + ':' + name, closing = !!match[1];
      if (kind === 'angle' && !closing && (name === 'sprite' || name === 'link')) {
        const identity = tagIdentity(name, match[3]);
        if (identity !== null) identities.push(identity);
      }
      if (closing) {
        entries.push(id + ':close');
        if (stack.pop() !== id) broken = true;
      } else if (kind === 'angle' && (voids.has(name) || tail.endsWith('/'))) entries.push(id + ':single');
      else { entries.push(id + ':open'); stack.push(id); }
    }
    return { list: entries.sort(), identities: identities.sort(), broken: broken || stack.length > 0 };
  }
  function difference(a, b) {
    const counts = new Map();
    for (const x of a) counts.set(x, (counts.get(x) || 0) + 1);
    for (const x of b) counts.set(x, (counts.get(x) || 0) - 1);
    const missing = [], extra = [];
    for (const [x, n] of counts) for (let i = 0; i < Math.min(Math.abs(n), 8); i++) (n > 0 ? missing : extra).push(x);
    return { missing, extra };
  }
  function analyze(source, targets, options = {}) {
    const errorFindings = [], warningFindings = []; let total = 0, errors = 0, warnings = 0;
    function issue(severity, code, key, locale, line, detail = {}) {
      total++; if (severity === 'error') errors++; else warnings++;
      const bucket = severity === 'error' ? errorFindings : warningFindings;
      if (bucket.length < MAX_FINDINGS) bucket.push({ severity, code, key, locale, line: line || '', detail });
    }
    function index(rows, locale) {
      const map = new Map(), duplicates = new Set();
      for (const row of rows) {
        const rawKey = row.rawKey ?? row.key;
        if (!rawKey.trim()) { issue('error', 'blank_key', row.key, locale, row.line); continue; }
        if (rawKey !== rawKey.trim()) issue('warning', 'space_key', row.key, locale, row.line);
        if (map.has(row.key)) {
          if (!duplicates.has(row.key)) issue('error', 'duplicate_key', row.key, locale, map.get(row.key).line);
          issue('error', 'duplicate_key', row.key, locale, row.line); duplicates.add(row.key);
        } else map.set(row.key, row);
      }
      return { map, duplicates };
    }
    function priorIndex(rows) {
      const map = new Map();
      for (const row of rows) {
        if (!(row.rawKey ?? row.key).trim() || map.has(row.key))
          throw new Error('Previous CSV has blank or duplicate keys. / 上一版 CSV 含空键或重复键，请先修正。');
        map.set(row.key, row);
      }
      return map;
    }
    const previous = options.previous;
    const oldSource = previous ? priorIndex(previous.source.rows) : null;
    const oldTargets = previous ? new Map(previous.targets.map(t => [t.name, priorIndex(t.rows)])) : null;
    const preview = value => value.length > 160 ? value.slice(0, 160) + '…' : value;
    const src = index(source.rows, source.name);
    for (const target of targets) {
      const dst = index(target.rows, target.name);
      const oldTarget = oldTargets && oldTargets.get(target.name);
      if (previous && !oldTarget) throw new Error('Previous target is missing. / 上一版缺少目标语言列。');
      for (const [key, row] of src.map) {
        if (src.duplicates.has(key) || dst.duplicates.has(key)) continue;
        const other = dst.map.get(key);
        if (!other) { issue('error', 'missing_key', key, target.name, '', {}); continue; }
        if (!other.value.trim() && row.value.trim()) { issue('error', 'empty_value', key, target.name, other.line); continue; }
        if (!row.value.trim()) { issue('warning', 'source_empty', key, source.name, row.line); continue; }
        const before = oldSource && oldSource.get(key), translated = oldTarget && oldTarget.get(key);
        if (before && translated && before.value.trim() && translated.value.trim() &&
            before.value !== row.value && translated.value === other.value)
          issue('warning', 'source_changed', key, target.name, other.line,
            { previousSource: preview(before.value), currentSource: preview(row.value) });
        if (options.unchanged !== false && row.value === other.value && /[\p{L}]/u.test(row.value))
          issue('warning', 'unchanged', key, target.name, other.line);
        const scan = value => options.renpy ? renpyTokens(value) : tokens(value, !!options.doubleBraces);
        const a = scan(row.value), b = scan(other.value);
        if (options.renpy && (hasRenpyTextTags(row.value) || hasRenpyTextTags(other.value)))
          issue('warning', 'manual_renpy_tags', key, target.name, other.line);
        if (a.manual || b.manual || a.mixed || b.mixed) issue('warning', 'manual_format', key, target.name, other.line);
        else {
          const d = difference(a.list, b.list);
          if (d.missing.length || d.extra.length) issue('error', 'placeholders', key, target.name, other.line, d);
        }
        const at = tags(row.value, options), bt = tags(other.value, options);
        if (at.broken || bt.broken) issue('error', 'broken_tags', key, target.name, other.line);
        else {
          const d = difference(at.list, bt.list);
          if (d.missing.length || d.extra.length) issue('error', 'rich_tags', key, target.name, other.line, d);
          else {
            const ids = difference(at.identities, bt.identities);
            if (ids.missing.length || ids.extra.length) issue('warning', 'rich_identity', key, target.name, other.line, ids);
          }
        }
      }
      for (const [key, row] of dst.map) if (!src.map.has(key)) issue('warning', 'extra_key', key, target.name, row.line);
    }
    const findings = errorFindings.concat(warningFindings).slice(0, MAX_FINDINGS);
    return { total, errors, warnings, findings, truncated: total > findings.length };
  }
  function csvCell(value) {
    let s = String(value == null ? '' : value);
    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return { parseCSV, csvRows, previousCSV, parseJSON, analyze, csvCell, detectDelimiter, tokens, tags, renpyTokens };
});
