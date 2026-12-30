/* Creator CSV Reconciler. No network or persistent storage. */
(function (root) {
  'use strict';
  const currencies = new Set(['USD','EUR','GBP','CAD','AUD','NZD','SGD','HKD','CNY','INR','CHF','SEK','NOK','DKK','PLN','BRL','MXN','ZAR']);
  const fields = ['id','gross','net','currency','kind','date'];
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '');
    const rows = []; let row = [], cell = '', quoted = false, closed = false;
    function pushCell() { row.push(cell); cell = ''; closed = false; }
    function pushRow() {
      pushCell();
      if (row.some(x => x !== '')) rows.push(row);
      row = [];
      if (rows.length > 50001) throw Error('More than 50,000 data rows.');
    }
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i+1] === '"') { cell += '"'; i++; }
          else { quoted = false; closed = true; }
        } else cell += c;
      } else if (c === ',') pushCell();
      else if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i+1] === '\n') i++;
        pushRow();
      } else if (closed) throw Error('Unexpected text after a closing quote.');
      else if (c === '"') {
        if (cell !== '') throw Error('Unexpected quote in an unquoted field.');
        quoted = true;
      } else cell += c;
    }
    if (quoted) throw Error('Unclosed quoted field.');
    if (cell !== '' || row.length || closed) pushRow();
    if (rows.length < 2) throw Error('A header and at least one data row are required.');
    const headers = rows.shift().map(x => x.trim());
    if (headers.length > 128 || headers.some(x => x.length > 128) ||
        rows.some(r => r.some(x => x.length > 8192))) throw Error('CSV exceeds the column or cell size limit.');
    if (headers.some(x => !x) || new Set(headers).size !== headers.length)
      throw Error('Headers must be nonempty and unique.');
    if (rows.some(x => x.length !== headers.length)) throw Error('Inconsistent column count.');
    return {headers, rows};
  }
  function cents(s) {
    const m = /^(-?)(\d{1,15})(?:\.(\d{1,2}))?$/.exec(String(s).trim());
    if (!m) throw Error('Expected a plain number with up to two decimal places.');
    const n = BigInt(m[2]) * 100n + BigInt((m[3] || '').padEnd(2, '0') || '0');
    return m[1] ? -n : n;
  }
  function money(n) {
    const sign = n < 0n ? '-' : ''; if (n < 0n) n = -n;
    return sign + (n / 100n).toString() + '.' + (n % 100n).toString().padStart(2,'0');
  }
  function reconcile(files, decisions = {}) {
    const groups = new Map(), invalid = [], valid = [];
    let totalRows = 0;
    files.forEach((file, fi) => {
      const source = String(file.source || '').trim();
      if (!source || source.length > 80) throw Error('Enter a source name for every file.');
      const map = file.map;
      if (!map || ['id','gross','net','currency'].some(k => !file.headers.includes(map[k])))
        throw Error('Map ID, gross, net and currency for every file.');
      const chosen = fields.map(k => map[k]).filter(Boolean);
      if (new Set(chosen).size !== chosen.length || chosen.some(h => !file.headers.includes(h)))
        throw Error('Each mapped column must be valid and used only once.');
      const index = Object.fromEntries(fields.map(k => [k, file.headers.indexOf(map[k])]));
      file.rows.forEach((row, ri) => {
        totalRows++; if (totalRows > 50000) throw Error('More than 50,000 combined rows.');
        const val = k => index[k] < 0 ? '' : row[index[k]].trim();
        const id = val('id'), currency = val('currency').toUpperCase(), kind = val('kind').toLowerCase();
        try {
          if (!id || id.length > 256) throw Error('Missing or overlong ID.');
          if (!currencies.has(currency)) throw Error('Unsupported currency or missing code.');
          const item = {file:fi, row:ri+2, source, id, kind, date:val('date'), currency,
            gross:cents(val('gross')), net:cents(val('net'))};
          const key = JSON.stringify([source.toLowerCase(), id, kind]);
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(item); valid.push(item);
        } catch (e) { invalid.push({file:fi, row:ri+2, reason:e.message}); }
      });
    });
    const overlaps = [], included = [];
    for (const [key, items] of groups) {
      if (items.length === 1) { included.push(items[0]); continue; }
      const signature = x => JSON.stringify([x.currency, money(x.gross), money(x.net), x.date]);
      const conflict = new Set(items.map(signature)).size > 1;
      const choice = Object.prototype.hasOwnProperty.call(decisions,key) ? decisions[key] : '';
      overlaps.push({key, items, conflict, choice});
      if (choice === 'first') included.push(items[0]);
      if (choice === 'all') included.push(...items);
    }
    const totals = new Map();
    for (const x of included) {
      if (!totals.has(x.currency)) totals.set(x.currency,{currency:x.currency,count:0,gross:0n,net:0n});
      const t = totals.get(x.currency); t.count++; t.gross += x.gross; t.net += x.net;
    }
    return {totalRows, invalid, overlaps, included:included.length,
      pending:overlaps.filter(g => !g.choice).length,
      totals:[...totals.values()].sort((a,b) => a.currency.localeCompare(b.currency))
        .map(t => ({...t,gross:money(t.gross),net:money(t.net)}))};
  }
  function csvCell(value) {
    let s = String(value);
    // Prevent spreadsheet formula evaluation in exported text cells.
    if (/^[\s]*[=+\-@\t\r]/.test(s) && !/^-?\d+(?:\.\d+)?$/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g,'""') + '"';
  }
  function summaryCSV(result) {
    if (result.pending || result.invalid.length) throw Error('Resolve overlaps and invalid rows before exporting.');
    return [['currency','included_rows','gross_as_reported','net_as_reported'],
      ...result.totals.map(t => [t.currency,t.count,t.gross,t.net])]
      .map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }
  const api = {parseCSV,cents,money,reconcile,summaryCSV,fields,currencies};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CreatorCSV = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
