(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MonthlySplit = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const currencies = new Set(['USD','EUR','GBP','CAD','AUD','CNY','SGD','HKD','NZD']);
  // Prefer explicit net columns over gross, regardless of CSV column order.
  function suggestMapping(headers) {
    const names=headers.map(h=>String(h).trim().toLowerCase());
    const aliases={date:['date','created_at','purchase_date','month'],
      project:['project','project_title','object_name','game','title'],
      currency:['currency','currency_code'],amount:['amount_delivered','net_amount','net','amount']};
    const itch=names.some(h=>['object_name','marketplace_fee','source_fee','amount_delivered'].includes(h));
    const result={};
    for (const [field,options] of Object.entries(aliases)) {
      result[field]=-1;
      for (const option of options) {
        if (field==='amount' && option==='amount' && itch) continue;
        const matches=names.flatMap((h,i)=>h===option?[i]:[]);
        if (matches.length>1) break;
        if (matches.length===1) {result[field]=matches[0];break;}
      }
    }
    return result;
  }
  function csv(text) {
    const s = String(text).replace(/^\uFEFF/, '');
    if (s.length > 1000000) throw Error('CSV exceeds 1 MB.');
    const rows = []; let row = [], cell = '', quoted = false, closed = false;
    const field = () => { row.push(cell); cell = ''; closed = false; };
    const line = () => {
      field(); if (row.some(v => v !== '')) rows.push(row);
      row = []; if (rows.length > 2001) throw Error('Maximum 2,000 data rows.');
    };
    for (let i=0; i<s.length; i++) {
      const c=s[i];
      if (quoted) {
        if (c === '"') {
          if (s[i+1] === '"') { cell+='"'; i++; }
          else { quoted=false; closed=true; }
        } else cell+=c;
      } else if (c === ',') field();
      else if (c === '\r' || c === '\n') { if (c === '\r' && s[i+1] === '\n') i++; line(); }
      else if (closed) throw Error('Unexpected text after a quoted field.');
      else if (c === '"') { if (cell) throw Error('Unexpected quote in a field.'); quoted=true; }
      else cell+=c;
    }
    if (quoted) throw Error('Unclosed CSV quote.');
    if (cell || row.length || closed) line();
    if (rows.length < 2) throw Error('CSV needs a header and data.');
    const headers = rows.shift().map(v=>v.trim());
    if (headers.some(v=>!v) || new Set(headers).size !== headers.length) throw Error('Headers must be unique and nonempty.');
    if (rows.some(r=>r.length !== headers.length)) throw Error('Every row must match the header width.');
    return {headers, rows};
  }
  function cents(s) {
    s=String(s).trim();
    if (!/^-?\d{1,12}(\.\d{1,2})?$/.test(s)) throw Error('Amounts need a signed or unsigned decimal with at most two places.');
    const negative=s[0]==='-'; if (negative) s=s.slice(1);
    const [a,b='']=s.split('.');
    const n=BigInt(a)*100n+BigInt(b.padEnd(2,'0'));
    return negative ? -n : n;
  }
  function money(n) {
    const sign=n<0n?'-':''; if (n<0n) n=-n;
    return sign+(n/100n)+'.'+String(n%100n).padStart(2,'0');
  }
  function month(s) {
    s=String(s).trim();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) throw Error('Use YYYY-MM for months.');
    return s;
  }
  function dateMonth(s) {
    s=String(s).trim();
    const m=/^(\d{4}-\d{2})(?:-(\d{2})(?:[T ].*)?)?$/.exec(s);
    if (!m) throw Error('Use ISO dates or YYYY-MM.');
    month(m[1]);
    if (m[2]) {
      const d=new Date(m[1]+'-'+m[2]+'T00:00:00Z');
      if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0,10)!==m[1]+'-'+m[2]) throw Error('Invalid calendar date.');
    }
    return m[1];
  }
  function label(s, what) {
    s=String(s).trim();
    if (!s || s.length>100 || /[\x00-\x1f\x7f]/.test(s)) throw Error('Invalid '+what+'.');
    return s;
  }
  function rules(text) {
    const {headers,rows}=csv(text);
    const idx=['project','effective_month','collaborator','percent'].map(k=>headers.indexOf(k));
    if (idx.some(i=>i<0)) throw Error('Rules need project,effective_month,collaborator,percent headers.');
    const projects=new Map();
    for (const row of rows) {
      const [p,m,n,v]=idx.map(i=>row[i]);
      const project=label(p,'project'), effective=month(m), name=label(n,'collaborator'), percent=cents(v);
      if (percent<=0n || percent>10000n) throw Error('Percent must be greater than 0 and at most 100.');
      if (!projects.has(project)) projects.set(project,new Map());
      const versions=projects.get(project);
      if (!versions.has(effective)) versions.set(effective,[]);
      const people=versions.get(effective);
      if (people.some(x=>x.name.toLowerCase()===name.toLowerCase())) throw Error('Duplicate collaborator in a rule.');
      people.push({name,percent});
    }
    for (const versions of projects.values()) for (const people of versions.values()) {
      if (people.length>20 || people.reduce((a,p)=>a+p.percent,0n)!==10000n) throw Error('Each rule must total 100% with at most 20 collaborators.');
    }
    return projects;
  }
  function allocate(total, people) {
    const sign=total<0n?-1n:1n, abs=total*sign;
    const parts=people.map((p,i)=>({...p,i,amount:abs*p.percent/10000n,rem:abs*p.percent%10000n}));
    let left=abs-parts.reduce((a,p)=>a+p.amount,0n);
    const ranked=parts.slice().sort((a,b)=>a.rem===b.rem?a.i-b.i:a.rem>b.rem?-1:1);
    for (let i=0;left>0n;i++,left--) ranked[i].amount++;
    return parts.map(p=>({...p,amount:p.amount*sign}));
  }
  function calculate(sales, mapping, ruleText, from='', to='') {
    if (from) month(from); if (to) month(to);
    if (from && to && from>to) throw Error('Start month must not follow end month.');
    const indices=['date','project','currency','amount'].map(k=>mapping[k]);
    if (indices.some(i=>!Number.isInteger(i) || i<0 || i>=sales.headers.length) ||
        new Set(indices).size!==4) throw Error('Choose four distinct source columns.');
    const byProject=rules(ruleText), groups=new Map();
    for (let i=0;i<sales.rows.length;i++) {
      const row=sales.rows[i];
      try {
        const [d,p,c,a]=indices.map(j=>row[j]);
        const period=dateMonth(d);
        if ((from && period<from) || (to && period>to)) continue;
        const project=label(p,'project'), currency=c.trim().toUpperCase(), amount=cents(a);
        if (!currencies.has(currency)) throw Error('Unsupported currency.');
        const key=JSON.stringify([period,project,currency]);
        if (!groups.has(key)) groups.set(key,{period,project,currency,total:0n,rows:0});
        const g=groups.get(key); g.total+=amount; g.rows++;
      } catch (e) { throw Error('Sales row '+(i+2)+': '+e.message); }
    }
    if (!groups.size) throw Error('No sales rows in the selected period.');
    const out=[];
    for (const g of groups.values()) {
      const versions=byProject.get(g.project);
      const eligible=versions ? [...versions.keys()].filter(m=>m<=g.period).sort() : [];
      if (!eligible.length) throw Error('No effective rule for '+g.project+' in '+g.period+'.');
      const effective=eligible[eligible.length-1];
      out.push({...g,effective,parts:allocate(g.total,versions.get(effective))});
    }
    return out.sort((a,b)=>JSON.stringify([a.period,a.project,a.currency]).localeCompare(JSON.stringify([b.period,b.project,b.currency])));
  }
  function exportCSV(groups) {
    const rows=[['month','project','currency','net','effective_month','collaborator','percent','allocation']];
    for (const g of groups) for (const p of g.parts)
      rows.push([g.period,g.project,g.currency,money(g.total),g.effective,p.name,money(p.percent),money(p.amount)]);
    return rows.map((r,i)=>r.map((v,j)=>{
      let s=String(v);
      if ((i===0 || j===1 || j===2 || j===5) && /^[\s]*[=+\-@\t\r]/.test(s)) s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n')+'\r\n';
  }
  // Explicit opt-in. A refund is booked in its recorded month using the rule
  // effective on the referenced sale date. IDs never appear in exported rows.
  function calculateLinked(sales, mapping, ruleText, from='', to='') {
    if (from) month(from); if (to) month(to);
    if (from && to && from>to) throw Error('Start month must not follow end month.');
    const indices=['date','project','currency','amount','id','original'].map(k=>mapping[k]);
    if (indices.some(i=>!Number.isInteger(i) || i<0 || i>=sales.headers.length) ||
        new Set(indices).size!==6) throw Error('Choose six distinct source columns.');
    const byProject=rules(ruleText), records=new Map(), entries=[];
    for (let i=0;i<sales.rows.length;i++) {
      try {
        const [d,p,c,a,id,original]=indices.map(j=>sales.rows[i][j].trim());
        const period=dateMonth(d), day=d.slice(0,10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error('Linked refunds require full ISO dates.');
        const project=label(p,'project'), currency=c.toUpperCase(), amount=cents(a);
        if (!currencies.has(currency)) throw Error('Unsupported currency.');
        if (!id || id.length>200 || original.length>200 || /[\x00-\x1f\x7f]/.test(id+original)) throw Error('Invalid transaction ID.');
        if (records.has(id)) throw Error('Duplicate transaction ID.');
        if (amount<0n && !original) throw Error('Refund needs an original transaction ID.');
        if (amount>=0n && original) throw Error('Only refunds may reference an original transaction.');
        const entry={period,day,project,currency,amount,id,original,row:i+2,refunded:0n};
        records.set(id,entry); entries.push(entry);
      } catch(e) { throw Error('Sales row '+(i+2)+': '+e.message); }
    }
    for (const entry of entries) if (entry.amount<0n) {
      const sale=records.get(entry.original);
      if (!sale || sale.amount<=0n) throw Error('Sales row '+entry.row+': Original positive sale not found.');
      if (sale.project!==entry.project || sale.currency!==entry.currency) throw Error('Sales row '+entry.row+': Original project or currency differs.');
      if (sale.day>entry.day) throw Error('Sales row '+entry.row+': Refund precedes the original sale.');
      sale.refunded-=entry.amount;
      if (sale.refunded>sale.amount) throw Error('Sales row '+entry.row+': Refunds exceed the original net amount.');
    }
    const groups=new Map();
    for (const entry of entries) {
      const {period,project,currency,amount}=entry;
      if ((from && period<from) || (to && period>to)) continue;
      const rateMonth=amount<0n?records.get(entry.original).period:period;
      const versions=byProject.get(project);
      const eligible=versions?[...versions.keys()].filter(m=>m<=rateMonth).sort():[];
      if (!eligible.length) throw Error('No effective rule for '+project+' in '+rateMonth+'.');
      const effective=eligible[eligible.length-1], key=JSON.stringify([period,project,currency,effective]);
      if (!groups.has(key)) groups.set(key,{period,project,currency,effective,total:0n,rows:0});
      const g=groups.get(key); g.total+=amount; g.rows++;
    }
    if (!groups.size) throw Error('No sales rows in the selected period.');
    return [...groups.values()].map(g=>({...g,parts:allocate(g.total,byProject.get(g.project).get(g.effective))}))
      .sort((a,b)=>JSON.stringify([a.period,a.project,a.currency,a.effective]).localeCompare(JSON.stringify([b.period,b.project,b.currency,b.effective])));
  }
  function quarterly(groups) {
    const totals=new Map();
    for (const g of groups) {
      const q=g.period.slice(0,4)+'-Q'+Math.ceil(Number(g.period.slice(5,7))/3);
      for (const p of g.parts) {
        const key=JSON.stringify([q,g.project,g.currency,p.name]);
        if (!totals.has(key)) totals.set(key,{quarter:q,project:g.project,currency:g.currency,
          name:p.name,amount:0n,months:new Set()});
        const row=totals.get(key); row.amount+=p.amount; row.months.add(g.period);
      }
    }
    return [...totals.values()].sort((a,b)=>JSON.stringify([a.quarter,a.project,a.currency,a.name])
      .localeCompare(JSON.stringify([b.quarter,b.project,b.currency,b.name])));
  }
  function exportQuarterCSV(rows) {
    const data=[['quarter','project','currency','collaborator','months_included','allocation']];
    for (const r of rows) data.push([r.quarter,r.project,r.currency,r.name,r.months.size,money(r.amount)]);
    return data.map((r,i)=>r.map((v,j)=>{
      let s=String(v);
      if ((i===0 || j<4) && /^[\s]*[=+\-@\t\r]/.test(s)) s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n')+'\r\n';
  }
  return {csv,cents,money,month,dateMonth,rules,allocate,calculate,calculateLinked,exportCSV,quarterly,exportQuarterCSV,suggestMapping};
});
