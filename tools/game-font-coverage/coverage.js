/* Local OpenType cmap coverage. No DOM, network, or file access. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FontCoverage = api;
})(globalThis, function () {
  'use strict';
  const MAX_FONT = 64 * 1024 * 1024;
  const MAX_TEXT = 2 * 1024 * 1024;
  const MAX_PAIRS = 50000;
  const fail = message => { throw new Error(message); };

  function parseFont(input) {
    const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) :
      new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if (bytes.byteLength < 12 || bytes.byteLength > MAX_FONT) fail('fontSize');
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const bound = (offset, size, end = v.byteLength) => {
      if (!Number.isSafeInteger(offset) || offset < 0 || size < 0 || offset + size > end) fail('invalidFont');
    };
    const u16 = p => { bound(p, 2); return v.getUint16(p); };
    const i16 = p => { bound(p, 2); return v.getInt16(p); };
    const u32 = p => { bound(p, 4); return v.getUint32(p); };
    const signature = u32(0);
    if (signature !== 0x00010000 && signature !== 0x4f54544f && signature !== 0x74727565) fail('fontFormat');
    const count = u16(4);
    if (!count || count > 4096) fail('invalidFont');
    bound(12, 16 * count);
    const tables = new Map();
    for (let i = 0; i < count; i++) {
      const p = 12 + i * 16;
      const tag = String.fromCharCode(...bytes.subarray(p, p + 4));
      const offset = u32(p + 8), length = u32(p + 12);
      bound(offset, length);
      if (tables.has(tag)) fail('invalidFont');
      tables.set(tag, { offset, length });
    }
    const cmap = tables.get('cmap'), maxp = tables.get('maxp');
    if (!cmap || !maxp || cmap.length < 4 || maxp.length < 6) fail('invalidFont');
    const glyphCount = u16(maxp.offset + 4);
    if (!glyphCount || u16(cmap.offset) !== 0) fail('invalidFont');
    const cmapEnd = cmap.offset + cmap.length, n = u16(cmap.offset + 2);
    bound(cmap.offset + 4, n * 8, cmapEnd);
    const priority = ['3:10', '0:6', '0:4', '3:1', '0:3', '0:2', '0:1', '0:0'];
    const choices = [];
    for (let i = 0; i < n; i++) {
      const p = cmap.offset + 4 + i * 8;
      const rank = priority.indexOf(u16(p) + ':' + u16(p + 2));
      const relative = u32(p + 4), start = cmap.offset + relative;
      bound(start, 2, cmapEnd);
      const format = u16(start);
      if (rank >= 0) choices.push({ rank, start, format });
    }
    choices.sort((a, b) => a.rank - b.rank);
    if (!choices.length) fail('noUnicodeMap');
    const { start, format } = choices[0];
    if (![4, 12, 13].includes(format)) fail('cmapFormat');
    let lookup;
    if (format === 4) {
      bound(start, 14, cmapEnd);
      const length = u16(start + 2), segCount = u16(start + 6) / 2;
      if (!Number.isInteger(segCount) || !segCount || length < 16 + 8 * segCount) fail('invalidFont');
      const end = start + length;
      bound(start, length, cmapEnd);
      const ends = start + 14, starts = ends + 2 * segCount + 2;
      const deltas = starts + 2 * segCount, ranges = deltas + 2 * segCount;
      const glyphStart = ranges + 2 * segCount;
      if (u16(ends + 2 * segCount) !== 0) fail('invalidFont');
      let last = -1;
      for (let i = 0; i < segCount; i++) {
        const hi = u16(ends + 2 * i), lo = u16(starts + 2 * i), off = u16(ranges + 2 * i);
        if (lo > hi || lo <= last || off % 2) fail('invalidFont');
        if (off) {
          const first = ranges + 2 * i + off;
          if (first < glyphStart) fail('invalidFont');
          bound(first, 2 * (hi - lo + 1), end);
        }
        last = hi;
      }
      if (last !== 0xffff) fail('invalidFont');
      lookup = cp => {
        if (cp > 0xffff) return 0;
        let lo = 0, hi = segCount - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >>> 1;
          if (cp > u16(ends + 2 * mid)) lo = mid + 1;
          else hi = mid - 1;
        }
        if (lo >= segCount || cp < u16(starts + 2 * lo)) return 0;
        const delta = i16(deltas + 2 * lo), range = ranges + 2 * lo, offset = u16(range);
        if (!offset) return (cp + delta) & 0xffff;
        const glyph = u16(range + offset + 2 * (cp - u16(starts + 2 * lo)));
        return glyph ? (glyph + delta) & 0xffff : 0;
      };
    } else {
      bound(start, 16, cmapEnd);
      const length = u32(start + 4), groups = u32(start + 12);
      if (u16(start + 2) !== 0 || length < 16 || groups > 0x110000 || 16 + groups * 12 > length) fail('invalidFont');
      bound(start, length, cmapEnd);
      let last = -1;
      for (let i = 0; i < groups; i++) {
        const p = start + 16 + i * 12, first = u32(p), end = u32(p + 4), glyph = u32(p + 8);
        if (first > end || first <= last || end > 0x10ffff || glyph + (format === 12 ? end - first : 0) >= glyphCount) fail('invalidFont');
        last = end;
      }
      lookup = cp => {
        let lo = 0, hi = groups - 1;
        while (lo <= hi) {
          const mid = (lo + hi) >>> 1, p = start + 16 + mid * 12;
          const first = u32(p), end = u32(p + 4);
          if (cp < first) hi = mid - 1;
          else if (cp > end) lo = mid + 1;
          else return u32(p + 8) + (format === 12 ? cp - first : 0);
        }
        return 0;
      };
    }
    return { format, lookup(cp) {
      if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) return 0;
      const glyph = lookup(cp);
      if (glyph >= glyphCount) fail('invalidFont');
      return glyph;
    }};
  }

  function parseCSV(text) {
    if (text.length > MAX_TEXT) fail('textSize');
    text = text.replace(/^\uFEFF/, '');
    const counts = { ',': 0, ';': 0, '\t': 0 };
    let quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (c === '"') { if (quoted && text[i + 1] === '"') i++; else quoted = !quoted; }
      else if (!quoted && (c === '\r' || c === '\n')) break;
      else if (!quoted && Object.hasOwn(counts, c)) counts[c]++;
    }
    const sep = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    const rows = [];
    let cells = [], field = '', after = false, line = 1, first = 1;
    quoted = false;
    function cell() {
      cells.push(field); field = ''; after = false;
      if (cells.length > 60) fail('csvColumns');
    }
    function record() {
      cell();
      if (cells.some(x => x !== '')) rows.push({ cells, line: first });
      cells = [];
      if (rows.length > 30001) fail('csvRows');
    }
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else { quoted = false; after = true; } }
        else if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; field += '\n'; line++; }
        else field += c;
      } else if (c === sep) cell();
      else if (c === '\r' || c === '\n') {
        record(); if (c === '\r' && text[i + 1] === '\n') i++; line++; first = line;
      } else if (c === '"') {
        if (field || after) fail('csvQuote');
        quoted = true;
      } else if (after) { if (c !== ' ' && c !== '\t') fail('csvQuote'); }
      else field += c;
    }
    if (quoted) fail('csvQuote');
    if (field || cells.length || after) record();
    if (rows.length < 2) fail('csvHeader');
    const headers = rows.shift().cells.map(s => s.trim());
    if (headers.length < 2 || headers.some(s => !s) || new Set(headers).size !== headers.length) fail('csvHeader');
    if (rows.some(row => row.cells.length !== headers.length)) fail('csvColumns');
    return { headers, rows };
  }

  function scan(entries, fonts) {
    if (!Array.isArray(fonts) || !fonts.length || fonts.length > 4) fail('fontRequired');
    let length = 0, occurrences = 0, ignored = 0;
    const records = new Map(), cache = new Map();
    for (const entry of entries) {
      length += entry.text.length;
      if (length > MAX_TEXT) fail('textSize');
      for (const ch of entry.text) {
        const cp = ch.codePointAt(0);
        if (cp >= 0xd800 && cp <= 0xdfff) fail('invalidUnicode');
        if (/[\p{Cc}\p{Cf}\p{Z}\uFE00-\uFE0F\u{E0100}-\u{E01EF}]/u.test(ch)) { ignored++; continue; }
        occurrences++;
        if (!cache.has(cp)) {
          let provider = -1;
          for (let i = 0; i < fonts.length; i++) if (fonts[i].lookup(cp)) { provider = i; break; }
          cache.set(cp, provider);
        }
        const provider = cache.get(cp), id = JSON.stringify([entry.locale, cp]);
        let row = records.get(id);
        if (!row) {
          if (records.size >= MAX_PAIRS) fail('tooMany');
          row = { cp, char: ch, locale: entry.locale, provider, count: 0, locations: [] };
          records.set(id, row);
        }
        row.count++;
        const location = String(entry.key) + ' · ' + String(entry.line);
        if (row.locations.length < 4 && !row.locations.includes(location)) row.locations.push(location);
      }
    }
    const rows = [...records.values()].sort((a, b) => a.provider - b.provider || a.locale.localeCompare(b.locale) || a.cp - b.cp);
    return { rows, occurrences, ignored, unique: cache.size,
      missing: [...cache.values()].filter(x => x < 0).length,
      fallback: [...cache.values()].filter(x => x > 0).length };
  }
  const codepoint = cp => 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
  function csvCell(value) {
    let s = String(value == null ? '' : value);
    if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function reportCSV(report, names) {
    const rows = [['codepoint', 'character', 'locale', 'provider', 'occurrences', 'sample locations']];
    for (const r of report.rows) rows.push([codepoint(r.cp), r.char, r.locale,
      r.provider < 0 ? 'Missing' : names[r.provider], r.count, r.locations.join(' | ')]);
    return rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }
  return { parseFont, parseCSV, scan, codepoint, reportCSV, MAX_FONT, MAX_TEXT };
});
