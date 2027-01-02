(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('../creator-monthly-split/src/monthly-core.js'));
  else root.PayoutBatch = factory(root.MonthlySplit);
})(typeof globalThis === 'object' ? globalThis : this, function (shared) {
  'use strict';
  const currencies = new Set(['USD','EUR','GBP','CAD','AUD','CNY','SGD','HKD','NZD']);
  function calculate(text, currency, receivedText) {
    currency = String(currency).trim().toUpperCase();
    if (!currencies.has(currency)) throw Error('Choose a supported currency.');
    const received = shared.cents(receivedText);
    if (received < 0n) throw Error('Received amount cannot be negative.');
    const {headers, rows} = shared.csv(text);
    const indices = ['month','project','currency','eligible_net'].map(h => headers.indexOf(h));
    if (indices.some(i => i < 0)) throw Error('CSV needs month,project,currency,eligible_net headers.');
    const seen = new Set();
    const parts = rows.map((row, i) => {
      try {
        const [m,p,c,a] = indices.map(j => row[j]);
        const month = shared.month(m), project = p.trim(), code = c.trim().toUpperCase();
        if (!project || project.length > 100 || /[\x00-\x1f\x7f]/.test(project) || /^\s*[=+\-@]/.test(project))
          throw Error('Project must be a plain name without a spreadsheet formula prefix.');
        if (code !== currency) throw Error('All rows must use the selected currency.');
        const net = shared.cents(a);
        if (net <= 0n) throw Error('Eligible net must be positive; reconcile refunds first.');
        const key = JSON.stringify([month, project]);
        if (seen.has(key)) throw Error('Duplicate month and project. Combine eligible amounts first.');
        seen.add(key);
        return {month, project, currency, net, index:i};
      } catch (e) { throw Error('Row '+(i+2)+': '+e.message); }
    });
    const total = parts.reduce((sum,p) => sum+p.net, 0n);
    if (received > total) throw Error('Received amount exceeds eligible net. Check adjustments and currency.');
    const fee = total-received;
    for (const p of parts) { p.fee = fee*p.net/total; p.remainder = fee*p.net%total; }
    let left = fee-parts.reduce((sum,p) => sum+p.fee, 0n);
    const ranked = parts.slice().sort((a,b) => a.remainder === b.remainder ? a.index-b.index : a.remainder>b.remainder ? -1 : 1);
    for (let i=0; left>0n; i++,left--) ranked[i].fee++;
    for (const p of parts) p.received = p.net-p.fee;
    return {currency, total, received, fee, parts};
  }
  function exportCSV(result, monthly=false) {
    const rows = monthly ? [['date','project','currency','amount']] :
      [['month','project','currency','eligible_net','allocated_fee','received']];
    for (const p of result.parts) rows.push(monthly ? [p.month,p.project,p.currency,shared.money(p.received)] :
      [p.month,p.project,p.currency,shared.money(p.net),shared.money(p.fee),shared.money(p.received)]);
    return rows.map(row => row.map(v => '"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n';
  }
  return {calculate, exportCSV};
});
