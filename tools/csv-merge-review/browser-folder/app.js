(function(){
  'use strict';
  const C=FolderMerge,$=s=>document.querySelector(s);
  let files=[],result=null,workbook=null,busy=false;
  function status(message,error=false){$('#status').textContent=message;$('#status').classList.toggle('error',error);}
  function clearResult(){
    result=null;workbook=null;$('#results').hidden=true;$('#empty').hidden=false;
  }
  function renderFiles(){
    const list=$('#file-list');list.replaceChildren();
    files.forEach((f,i)=>{
      const li=document.createElement('li'),name=document.createElement('span'),remove=document.createElement('button');
      name.textContent=f.name+' · '+Math.max(1,Math.ceil(f.size/1024))+' KB';
      remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove '+f.name);
      remove.disabled=busy;remove.addEventListener('click',()=>{files.splice(i,1);clearResult();renderFiles();status('');});
      li.append(name,remove);list.append(li);
    });
    $('#merge').disabled=busy||!files.length;
  }
  function select(next){
    if(busy)return;
    if(next.length>C.MAX.files||next.some(f=>f.size>C.MAX.file||! /\.(csv|tsv|xlsx)$/i.test(f.name))||
       next.reduce((n,f)=>n+f.size,0)>C.MAX.total){status('Choose up to 20 CSV/TSV/XLSX files, 10 MB each and 20 MB total.',true);return;}
    const names=next.map(f=>f.name.toLowerCase());
    if(new Set(names).size!==names.length){status('File names must be unique. Rename duplicate files first.',true);return;}
    files=next;clearResult();renderFiles();status(files.length+' file(s) ready.');
  }
  function renderResult(r){
    $('#input-count').textContent=r.report.inputRows;
    $('#output-count').textContent=r.report.outputRows;
    $('#dup-count').textContent=r.report.duplicates.length;
    const table=$('#preview');table.replaceChildren();
    const head=document.createElement('thead'),hr=document.createElement('tr'),body=document.createElement('tbody');
    for(const name of r.report.columns){const th=document.createElement('th');th.scope='col';th.textContent=name;hr.append(th);}
    head.append(hr);
    for(const item of r.output.slice(0,8)){
      const tr=document.createElement('tr'),values=Array(r.columns.length).fill('');
      for(const [i,v] of item.data)values[i]=v;
      for(const value of [...values,...item.origin]){const td=document.createElement('td');td.textContent=value;tr.append(td);}
      body.append(tr);
    }
    table.append(head,body);
    const warnings=$('#warnings');warnings.replaceChildren();
    const lines=r.report.warnings.length?r.report.warnings:['No column warnings.'];
    for(const line of lines){const li=document.createElement('li');li.textContent=line;warnings.append(li);}
    $('#empty').hidden=true;$('#results').hidden=false;
  }
  function save(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('#files').addEventListener('change',e=>{select(Array.from(e.target.files));e.target.value='';});
  const folder=$('#folder-files'),folderButton=$('#folder-button');
  if('webkitdirectory' in folder)folderButton.hidden=false;
  folderButton.addEventListener('click',()=>folder.click());
  folder.addEventListener('change',()=>{
    const all=Array.from(folder.files);
    const direct=all.filter(f=>f.webkitRelativePath.split('/').length===2&&/\.(csv|tsv|xlsx)$/i.test(f.name));
    if(!direct.length)status('No CSV, TSV or XLSX files directly inside that folder.',true);
    else {select(direct);if(files===direct&&all.length>direct.length)status(direct.length+' file(s) ready. Nested or unsupported files were skipped.');}
    folder.value='';
  });
  const drop=$('#drop');
  for(const event of ['dragenter','dragover'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.add('over');});
  for(const event of ['dragleave','drop'])drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('over');});
  drop.addEventListener('drop',e=>select(Array.from(e.dataTransfer.files)));
  $('#sample').addEventListener('click',async()=>{
    if(busy)return;
    const csv=new File(['Order ID,Customer,Amount\n001,Mira,12.50\n002,Jon,8.00\n'],'orders-a.csv',{type:'text/csv'});
    const cols=['OrderID','Customer','Amount','Region'];
    const sample={columns:cols,report:{columns:cols},output:[
      {data:[[0,'001'],[1,'Mira'],[2,'12.50'],[3,'']],origin:[]},
      {data:[[0,'003'],[1,'Lee'],[2,'20.00'],[3,'North']],origin:[]}]};
    const xlsx=new File([C.writeXlsx(sample)],'orders-b.xlsx',{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
    $('#mapping').value=JSON.stringify({'Order ID':'Order ID','OrderID':'Order ID','Customer':'Customer','Amount':'Amount'},null,2);
    $('#dedupe').checked=true;select([csv,xlsx]);
  });
  for(const id of ['#mapping','#dedupe','#delimiter'])$(id).addEventListener('input',()=>{clearResult();status('Settings changed. Merge again to update results.');});
  $('#merge').addEventListener('click',async()=>{
    if(busy||!files.length)return;
    busy=true;clearResult();renderFiles();$('#sample').disabled=true;$('#files').disabled=true;folderButton.disabled=true;
    $('#mapping').disabled=true;$('#dedupe').disabled=true;$('#delimiter').disabled=true;status('Processing locally…');
    try{
      const mapping=JSON.parse($('#mapping').value||'{}');
      const delimiter=$('#delimiter').value;
      const merged=await C.mergeFiles(files,mapping,$('#dedupe').checked,delimiter==='tab'?'\t':delimiter);
      const xlsx=C.writeXlsx(merged);
      result=merged;workbook=xlsx;renderResult(result);status('Merge ready. Review the preview and warnings before downloading.');
    }catch(e){status(e.message||'Could not merge these files.',true);}
    finally{busy=false;$('#sample').disabled=false;$('#files').disabled=false;folderButton.disabled=false;$('#mapping').disabled=false;$('#dedupe').disabled=false;$('#delimiter').disabled=false;renderFiles();}
  });
  $('#xlsx').addEventListener('click',()=>{if(workbook)save(workbook,'merged.xlsx');});
  $('#report').addEventListener('click',()=>{if(result)save(new Blob([JSON.stringify(result.report,null,2)+'\n'],{type:'application/json'}),'merge-report.json');});
  renderFiles();
})();
