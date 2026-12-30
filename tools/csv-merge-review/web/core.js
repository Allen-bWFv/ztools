(function (root) {
  'use strict';
  function parse(text) {
    text = String(text).replace(/^\uFEFF/, '');
    const rows = []; let row = [], field = '', quoted = false, closed = false, started = false;
    function endField() { row.push(field); field = ''; closed = false; started = false; }
    function endRow() { endField(); rows.push(row); row = []; }
    for (let i=0; i<text.length; i++) {
      const c=text[i];
      if (quoted) {
        if (c === '"') {
          if (text[i+1] === '"') { field += '"'; i++; } else { quoted=false; closed=true; }
        } else field += c;
      } else if (c === ',') endField();
      else if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i+1] === '\n') i++;
        endRow();
      } else if (closed) throw Error('Unexpected character after a closing quote.');
      else if (c === '"') {
        if (started) throw Error('Unexpected quote in an unquoted field.');
        quoted=true; started=true;
      } else { field += c; started=true; }
      if (rows.length > 50001) throw Error('Each file is limited to 50,000 data rows.');
    }
    if (quoted) throw Error('Unclosed quoted field.');
    if (started || closed || row.length || field.length) endRow();
    while (rows.length && rows[rows.length-1].length === 1 && rows[rows.length-1][0] === '') rows.pop();
    if (!rows.length) throw Error('The CSV is empty.');
    const headers=rows.shift();
    if (headers.some(h=>!h.trim()) || new Set(headers).size !== headers.length)
      throw Error('Headers must be nonempty and unique.');
    if (headers.length > 200) throw Error('At most 200 columns are supported.');
    if (rows.length > 50000) throw Error('Each file is limited to 50,000 data rows.');
    rows.forEach((r,i)=>{if(r.length !== headers.length) throw Error('Record '+(i+2)+' has '+r.length+' fields; expected '+headers.length+'.');});
    return {headers,rows};
  }
  function merge(a,b,keys) {
    if (!keys.length || keys.some(k=>!a.headers.includes(k)||!b.headers.includes(k)))
      throw Error('Choose at least one column present in both files.');
    const headers=[...a.headers,...b.headers.filter(h=>!a.headers.includes(h))];
    if ((a.rows.length+b.rows.length)*headers.length>2000000)
      throw Error('This merge exceeds 2 million output cells. Split the files into smaller batches.');
    const groups=new Map(); let blank=0;
    [a,b].forEach((file,source)=>file.rows.forEach((values,index)=>{
      const obj=Object.fromEntries(file.headers.map((h,i)=>[h,values[i]]));
      const parts=keys.map(k=>obj[k]);
      if (parts.some(v=>!v.trim())) { blank++; return; }
      const key=JSON.stringify(parts);
      const record={source:source?'B':'A',number:index+2,values:headers.map(h=>Object.hasOwn(obj,h)?obj[h]:'')};
      if (!groups.has(key)) groups.set(key,{key,parts,records:[]});
      groups.get(key).records.push(record);
    }));
    const all=[...groups.values()];
    for (const g of all) {
      g.different=g.records.some(r=>JSON.stringify(r.values)!==JSON.stringify(g.records[0].values));
    }
    return {headers,groups:all,duplicates:all.filter(g=>g.records.length>1),blank};
  }
  function resolve(result,choices) {
    if (result.blank) throw Error('Rows with empty key fields must be corrected in the source files.');
    const rows=[];
    for (const g of result.groups) {
      if (g.records.length === 1) { rows.push(g.records[0].values); continue; }
      const choice=choices.get(g.key);
      if (choice === 'first') rows.push(g.records[0].values);
      else if (choice === 'last') rows.push(g.records[g.records.length-1].values);
      else if (choice === 'all') { for (const r of g.records) rows.push(r.values); }
      else if (typeof choice === 'string' && /^row:[1-9]\d*$/.test(choice)) {
        const index=Number(choice.slice(4))-1;
        if (!Number.isSafeInteger(index) || index>=g.records.length) throw Error('Choose a row within the repeated group.');
        rows.push(g.records[index].values);
      }
      else throw Error('Resolve every repeated key before exporting.');
    }
    return rows;
  }
  function serialize(headers,rows,protect) {
    function cell(v) {
      let s=String(v);
      if (protect && /^[\s\u0000-\u001f]*[=+@-]/.test(s)) s="'"+s;
      return /[",\r\n]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s;
    }
    return [headers,...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  const api={parse,merge,resolve,serialize};
  if (typeof module==='object' && module.exports) module.exports=api; else root.CsvReview=api;
})(typeof globalThis==='object'?globalThis:this);
