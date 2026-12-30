(function () {
  'use strict';
  const el=id=>document.getElementById(id), C=CsvReview;
  let files=null,result=null,choices=new Map(),specific=new Map(),page=0,revision=0;
  const pageSize=15;
  function resetReview() {
    result=null; choices=new Map(); specific=new Map(); page=0;
    el('review-panel').hidden=true; el('download').disabled=true;
    el('error').textContent=''; el('export-status').textContent='';
  }
  function reset() {
    files=null; resetReview(); el('key-panel').hidden=true;
    el('keys').replaceChildren(); el('groups').replaceChildren(); el('summary').textContent='';
  }
  function showFiles(a,b) {
    files=[a,b];
    const shared=a.headers.filter(h=>b.headers.includes(h));
    el('files-status').textContent='A: '+a.rows.length+' records · B: '+b.rows.length+' records · '+shared.length+' shared columns.';
    const field=el('keys'); field.replaceChildren();
    const legend=document.createElement('legend'); legend.textContent='Key columns'; field.append(legend);
    shared.forEach(h=>{
      const label=document.createElement('label'), box=document.createElement('input');
      box.type='checkbox'; box.value=h;
      label.append(box,document.createTextNode(h)); field.append(label);
      box.addEventListener('change',resetReview);
    });
    el('key-panel').hidden=!shared.length;
    if (!shared.length) el('error').textContent='The files need at least one identically named column.';
  }
  async function readFiles() {
    const ticket=++revision; reset();
    const a=el('file-a').files[0], b=el('file-b').files[0];
    el('files-status').textContent='Choose both CSV files to continue.';
    if (!a||!b) return;
    try {
      if (a.size>5*1024*1024||b.size>5*1024*1024) throw Error('Each file must be at most 5 MB.');
      const decode=async f=>new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
      const [at,bt]=await Promise.all([decode(a),decode(b)]);
      if (ticket!==revision) return;
      showFiles(C.parse(at),C.parse(bt));
    } catch(e) { if(ticket===revision) el('error').textContent=e.message; }
  }
  el('file-a').addEventListener('change',readFiles);
  el('file-b').addEventListener('change',readFiles);
  el('example').addEventListener('click',()=>{
    ++revision; reset(); el('file-a').value=''; el('file-b').value='';
    showFiles(C.parse('id,product,amount\n001,Map,12.00\n002,Compass,8.00\n003,Lamp,6.00\n'),
      C.parse('id,product,amount\n002,Compass,8.00\n003,Lamp,7.00\n004,Rope,4.00\n'));
    const first=el('keys').querySelector('input'); if(first) first.checked=true;
  });
  function update() {
    if(!result) return;
    const pending=result.duplicates.filter(g=>!choices.has(g.key)).length;
    el('summary').textContent=result.groups.length+' distinct keys · '+result.duplicates.length+
      ' repeated keys · '+pending+' unresolved · '+result.blank+' rows with empty keys.';
    el('download').disabled=Boolean(pending||result.blank);
  }
  function renderGroups() {
    const container=el('groups'); container.replaceChildren();
    const total=result.duplicates.length;
    const subset=result.duplicates.slice(page*pageSize,(page+1)*pageSize);
    subset.forEach(g=>{
      const section=document.createElement('section'); section.className='group';
      const title=document.createElement('h3'); title.textContent='Key '+g.parts.join(' / '); section.append(title);
      const note=document.createElement('p'); note.textContent=g.records.length+' rows · '+
        (g.different?'values differ':'identical values'); section.append(note);
      const details=document.createElement('pre'); let offset=0;
      function showRows() {
        details.textContent=g.records.slice(offset,offset+5).map(r=>r.source+' record '+r.number+'\n'+
          result.headers.map((h,i)=>h+': '+r.values[i]).join('\n')).join('\n\n');
        label.textContent='Rows '+(offset+1)+'–'+Math.min(offset+5,g.records.length)+' of '+g.records.length;
        back.disabled=offset===0; forward.disabled=offset+5>=g.records.length;
      }
      const nav=document.createElement('nav'), back=document.createElement('button'),
        forward=document.createElement('button'), label=document.createElement('span');
      back.type=forward.type='button'; back.className=forward.className='secondary';
      back.textContent='Earlier rows'; forward.textContent='Later rows';
      back.onclick=()=>{offset=Math.max(0,offset-5);showRows();};
      forward.onclick=()=>{offset+=5;showRows();};
      nav.append(back,label,forward); section.append(details);
      if(g.records.length>5) section.append(nav);
      showRows();
      const field=document.createElement('label'), select=document.createElement('select');
      field.append(document.createTextNode('Keep'),select);
      for(const [value,text] of [['','Choose a rule'],['first','First row'],['last','Last row'],['all','All rows'],['specific','Specific row']]) {
        const option=document.createElement('option'); option.value=value; option.textContent=text; select.append(option);
      }
      const rowField=document.createElement('label'), input=document.createElement('input'), preview=document.createElement('pre');
      rowField.append(document.createTextNode('Row number within this group'),input);
      input.type='number'; input.min='1'; input.max=String(g.records.length); input.step='1';
      input.value=specific.get(g.key)||''; input.required=true;
      preview.setAttribute('aria-live','polite');
      function showSpecific() {
        const raw=input.value, n=Number(raw);
        const valid=/^[1-9]\d*$/.test(raw)&&Number.isSafeInteger(n)&&n<=g.records.length;
        if(valid) {
          choices.set(g.key,'row:'+n);
          const r=g.records[n-1];
          preview.textContent=r.source+' record '+r.number+'\n'+result.headers.map((h,i)=>h+': '+r.values[i]).join('\n');
        } else {
          choices.delete(g.key);
          preview.textContent='Enter a whole row number from 1 to '+g.records.length+'.';
        }
        update();
      }
      function toggleSpecific() {
        const active=select.value==='specific';
        rowField.hidden=preview.hidden=!active;
        if(active) showSpecific();
      }
      select.value=specific.has(g.key)?'specific':(choices.get(g.key)||'');
      select.onchange=()=>{
        if(select.value==='specific') {specific.set(g.key,input.value); toggleSpecific(); return;}
        specific.delete(g.key); input.value='';
        if(select.value) choices.set(g.key,select.value); else choices.delete(g.key);
        toggleSpecific(); update();
      };
      input.oninput=()=>{specific.set(g.key,input.value); showSpecific();};
      toggleSpecific();
      section.append(field,rowField,preview); container.append(section);
    });
    el('pages').hidden=total<=pageSize;
    el('page-label').textContent='Page '+(page+1)+' of '+Math.max(1,Math.ceil(total/pageSize));
    el('prev').disabled=page===0; el('next').disabled=(page+1)*pageSize>=total;
  }
  el('review').onclick=()=>{
    resetReview();
    try {
      if(!files) throw Error('Choose both files first.');
      const keys=[...el('keys').querySelectorAll('input:checked')].map(x=>x.value);
      result=C.merge(files[0],files[1],keys);
      el('review-panel').hidden=false; el('bulk').hidden=!result.duplicates.length;
      el('bulk-choice').value=''; renderGroups(); update();
    } catch(e) {el('error').textContent=e.message;}
  };
  el('apply').onclick=()=>{
    const choice=el('bulk-choice').value;
    if(!result||!choice) return;
    result.duplicates.forEach(g=>choices.set(g.key,choice)); specific.clear(); renderGroups();update();
  };
  el('prev').onclick=()=>{if(page>0){page--;renderGroups();}};
  el('next').onclick=()=>{if(result&&(page+1)*pageSize<result.duplicates.length){page++;renderGroups();}};
  el('download').onclick=()=>{
    try {
      const rows=C.resolve(result,choices), csv=C.serialize(result.headers,rows,el('protect').checked);
      const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a'); a.href=url; a.download='merged-reviewed.csv'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      el('export-status').textContent='Export prepared with '+rows.length+' rows.';
    } catch(e) {el('error').textContent=e.message;}
  };
})();
