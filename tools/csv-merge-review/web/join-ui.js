(function() {
  'use strict';
  const el=id=>document.getElementById(id), C=CsvReview, J=CsvJoin, pageSize=20;
  let files=null,result=null,choices=new Map(),page=0,revision=0;
  function resetReview() {
    result=null; choices=new Map(); page=0;
    el('review-panel').hidden=true; el('download').disabled=true;
    el('error').textContent=''; el('export-status').textContent='';
  }
  function reset() {
    files=null; resetReview(); el('key-panel').hidden=true;
    el('keys').replaceChildren(); el('conflicts').replaceChildren();
  }
  function showFiles(a,b) {
    files=[a,b];
    const shared=a.headers.filter(h=>b.headers.includes(h));
    el('files-status').textContent='A: '+a.rows.length+' records · B: '+b.rows.length+' records · '+shared.length+' shared columns.';
    const legend=document.createElement('legend'); legend.textContent='Key columns'; el('keys').append(legend);
    for(const h of shared) {
      const label=document.createElement('label'),box=document.createElement('input');
      box.type='checkbox'; box.value=h; label.append(box,document.createTextNode(h)); el('keys').append(label);
      box.onchange=resetReview;
    }
    el('key-panel').hidden=!shared.length;
    if(!shared.length) el('error').textContent='The files need at least one identically named key column.';
  }
  async function readFiles() {
    const ticket=++revision; reset();
    const a=el('file-a').files[0],b=el('file-b').files[0];
    el('files-status').textContent='Choose both CSV files to continue.';
    if(!a||!b) return;
    try {
      if(a.size>5*1024*1024||b.size>5*1024*1024) throw Error('Each file must be at most 5 MB.');
      const decode=async f=>new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
      const [at,bt]=await Promise.all([decode(a),decode(b)]);
      if(ticket===revision) showFiles(C.parse(at),C.parse(bt));
    } catch(e) {if(ticket===revision) el('error').textContent=e.message;}
  }
  el('file-a').onchange=el('file-b').onchange=readFiles;
  el('example').onclick=()=>{
    ++revision; reset(); el('file-a').value=el('file-b').value='';
    showFiles(C.parse('id,name,status\n001,Map,open\n002,Compass,open\n'),
      C.parse('id,status,amount\n001,paid,12.00\n003,open,7.00\n'));
    el('keys').querySelector('input').checked=true;
  };
  function update() {
    const pending=result.conflicts.length-choices.size;
    el('summary').textContent=result.matched+' matched · '+result.onlyA+' only in A · '+result.onlyB+
      ' only in B · '+pending+' unresolved fields.';
    el('download').disabled=Boolean(pending);
  }
  function render() {
    const container=el('conflicts'); container.replaceChildren();
    const total=result.conflicts.length;
    for(const c of result.conflicts.slice(page*pageSize,(page+1)*pageSize)) {
      const section=document.createElement('section'); section.className='group';
      const title=document.createElement('h3'); title.textContent='Key '+c.key.join(' / ')+' · '+c.header;
      const values=document.createElement('pre'); values.style.maxHeight='16rem'; values.style.overflow='auto';
      const display=v=>v===''?'(empty)':v;
      values.textContent='A record '+c.recordA+'\n'+display(c.a)+'\n\nB record '+c.recordB+'\n'+display(c.b);
      const label=document.createElement('label'),select=document.createElement('select');
      label.append(document.createTextNode('Keep value from'),select);
      for(const [value,title] of [['','Choose a side'],['A','File A'],['B','File B']]) {
        const option=document.createElement('option'); option.value=value; option.textContent=title; select.append(option);
      }
      select.value=choices.get(c.id)||'';
      select.onchange=()=>{if(select.value) choices.set(c.id,select.value); else choices.delete(c.id); update();};
      section.append(title,values,label); container.append(section);
    }
    el('pages').hidden=total<=pageSize;
    el('page-label').textContent='Page '+(page+1)+' of '+Math.max(1,Math.ceil(total/pageSize));
    el('prev').disabled=page===0; el('next').disabled=(page+1)*pageSize>=total;
  }
  el('review').onclick=()=>{
    resetReview();
    try {
      if(!files) throw Error('Choose both files first.');
      const keys=[...el('keys').querySelectorAll('input:checked')].map(x=>x.value);
      result=J.join(files[0],files[1],keys);
      el('review-panel').hidden=false; el('bulk').hidden=!result.conflicts.length;
      el('bulk-choice').value=''; render(); update();
    } catch(e) {el('error').textContent=e.message;}
  };
  el('apply').onclick=()=>{
    const choice=el('bulk-choice').value;
    if(!result||!choice) return;
    result.conflicts.forEach(c=>choices.set(c.id,choice)); render(); update();
  };
  el('prev').onclick=()=>{if(page>0){page--;render();}};
  el('next').onclick=()=>{if(result&&(page+1)*pageSize<result.conflicts.length){page++;render();}};
  el('download').onclick=()=>{
    try {
      const rows=J.resolve(result,choices), csv=C.serialize(result.headers,rows,el('protect').checked);
      const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a'); a.href=url; a.download='joined-reviewed.csv'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      el('export-status').textContent='Export prepared with '+rows.length+' rows.';
    } catch(e) {el('error').textContent=e.message;}
  };
})();
