(function(){
  'use strict';
  const $=id=>document.getElementById(id), core=MonthlySplit, planner=CreatorRecoup;
  let rows=null, zh=false;
  const t=(en,cn)=>zh?cn:en;
  function clear(){rows=null;$('results').hidden=true;$('status').textContent='';}
  function draw(){
    const table=document.createElement('table'), head=document.createElement('thead'), hr=document.createElement('tr');
    const headings=t(['Month','Net','Recovery','Advance left','To split','Collaborator shares'],
                     ['月份','净额','回收额','未回收余额','可分配额','合作者分配']);
    for(const h of headings){const th=document.createElement('th');th.scope='col';th.textContent=h;hr.append(th);}
    head.append(hr);table.append(head);
    const body=document.createElement('tbody');table.append(body);
    for(const r of rows){
      const tr=document.createElement('tr');
      for(const v of [r.month,core.money(r.net),core.money(r.recovery),core.money(r.balance),core.money(r.distributable)]){
        const td=document.createElement('td');td.textContent=v;tr.append(td);
      }
      const td=document.createElement('td');
      for(const p of r.parts){const line=document.createElement('div');line.textContent=p.name+' · '+core.money(p.amount);td.append(line);}
      tr.append(td);body.append(tr);
    }
    $('table').replaceChildren(table);
    $('summary').textContent=t('Recovery recipient: ','回收收款人：')+rows[0].recipient+' · '+rows[0].currency+
      ' · '+t('Final advance left: ','期末未回收余额：')+core.money(rows[rows.length-1].balance);
    $('results').hidden=false;
  }
  for(const id of ['recipient','advance','rate','currency','months','shares']) $(id).addEventListener('input',clear);
  $('sample').addEventListener('click',()=>{
    clear();$('recipient').value='Producer';$('advance').value='120.00';$('rate').value='50';$('currency').value='USD';
    $('months').value='month,net\n2026-01,100.00\n2026-02,180.00\n2026-03,100.00';
    $('shares').value='collaborator,percent\nWriter,60\nArtist,40';
  });
  $('calculate').addEventListener('click',()=>{
    clear();
    try{
      rows=planner.calculate(Object.fromEntries(['recipient','advance','rate','currency','months','shares'].map(k=>[k,$(k).value])));
      draw();$('status').textContent=t('Calculated. Review before exporting.','已计算，请核对后导出。');
    }catch(e){rows=null;$('status').textContent=t('Check the inputs. ','请核对输入。')+e.message;}
  });
  $('export').addEventListener('click',()=>{
    if(!rows)return;
    const url=URL.createObjectURL(new Blob([planner.exportCSV(rows)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='creator-cost-recovery.csv';document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  $('language').addEventListener('click',()=>{
    zh=!zh;document.documentElement.lang=zh?'zh-CN':'en';$('language').textContent=zh?'English':'简体中文';
    for(const n of document.querySelectorAll('[data-en][data-zh]')) n.textContent=zh?n.dataset.zh:n.dataset.en;
    if(rows)draw();
  });
})();
