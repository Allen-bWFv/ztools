(function(root) {
  'use strict';
  function join(a,b,keys) {
    if (!keys.length || new Set(keys).size!==keys.length ||
        keys.some(k=>!a.headers.includes(k)||!b.headers.includes(k)))
      throw Error('Choose unique key columns present in both files.');
    const headers=[...a.headers,...b.headers.filter(h=>!a.headers.includes(h))];
    const maps=[new Map(),new Map()];
    const positions=[a,b].map(f=>new Map(f.headers.map((h,i)=>[h,i])));
    [a,b].forEach((file,source)=>file.rows.forEach((values,i)=>{
      const parts=keys.map(k=>values[positions[source].get(k)]);
      if(parts.some(v=>!v.trim())) throw Error('File '+(source?'B':'A')+' record '+(i+2)+' has an empty key.');
      const key=JSON.stringify(parts);
      if(maps[source].has(key)) throw Error('File '+(source?'B':'A')+' repeats key '+parts.join(' / ')+
        ' at records '+maps[source].get(key).number+' and '+(i+2)+'. Resolve duplicates before joining.');
      maps[source].set(key,{number:i+2,values});
    }));
    const union=new Set([...maps[0].keys(),...maps[1].keys()]);
    if(union.size*headers.length>2000000) throw Error('The joined table exceeds 2 million cells. Split the files into smaller batches.');
    const rows=[],conflicts=[]; let matched=0,onlyA=0,onlyB=0;
    for(const key of union) {
      const left=maps[0].get(key),right=maps[1].get(key);
      if(left&&right) matched++; else if(left) onlyA++; else onlyB++;
      const rowIndex=rows.length;
      const parts=JSON.parse(key);
      const row=headers.map((h,colIndex)=>{
        const ai=positions[0].get(h),bi=positions[1].get(h);
        const av=left&&ai!==undefined?left.values[ai]:undefined;
        const bv=right&&bi!==undefined?right.values[bi]:undefined;
        if(av!==undefined&&bv!==undefined&&av!==bv) {
          if(conflicts.length>=20000) throw Error('More than 20,000 conflicting fields. Split the files into smaller batches.');
          conflicts.push({id:conflicts.length,rowIndex,colIndex,key:parts,header:h,
            a:av,b:bv,recordA:left.number,recordB:right.number});
        }
        return av!==undefined?av:bv!==undefined?bv:'';
      });
      rows.push(row);
    }
    return {headers,rows,conflicts,matched,onlyA,onlyB};
  }
  function resolve(result,choices) {
    const rows=result.rows.map(r=>r.slice());
    for(const c of result.conflicts) {
      const choice=choices.get(c.id);
      if(choice!=='A'&&choice!=='B') throw Error('Resolve every conflicting field before exporting.');
      rows[c.rowIndex][c.colIndex]=choice==='A'?c.a:c.b;
    }
    return rows;
  }
  const api={join,resolve};
  if(typeof module==='object'&&module.exports) module.exports=api; else root.CsvJoin=api;
})(typeof globalThis==='object'?globalThis:this);
