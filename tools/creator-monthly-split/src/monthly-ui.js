(function () {
  'use strict';
  const core=MonthlySplit, $=id=>document.getElementById(id);
  const demo='date,project,currency,amount_delivered\n2026-01-04,Moon Harbor,USD,100.01\n2026-01-20,Moon Harbor,USD,-10.00\n2026-02-07,Moon Harbor,USD,80.00\n2026-02-10,Paper Islands,EUR,20.00\n';
  const itchDemo='created_at,object_name,currency,amount,source_fee,marketplace_fee,amount_delivered\n2026-01-04 12:00:00,Moon Harbor,USD,10.00,0.59,1.00,8.41\n2026-01-20 09:00:00,Moon Harbor,USD,-5.00,-0.15,-0.50,-4.35\n2026-02-10 10:00:00,Paper Islands,EUR,20.00,0.80,2.00,17.20\n';
  const linkedDemo='date,project,currency,amount_delivered,transaction_id,original_transaction_id\n2026-01-04,Moon Harbor,USD,100.00,S1,\n2026-02-07,Moon Harbor,USD,80.00,S2,\n2026-02-10,Moon Harbor,USD,-20.00,R1,S1\n';
  const agreement='project,effective_month,collaborator,percent\nMoon Harbor,2026-01,Writer,60\nMoon Harbor,2026-01,Artist,40\nMoon Harbor,2026-02,Writer,50\nMoon Harbor,2026-02,Artist,50\nPaper Islands,2026-01,Composer,100\n';
  let sales=null, results=null, zh=false, userFile=false;
  function action(name) {
    if (!userFile || location.origin!=='https://easyfunny.fun') return;
    const paths={calculated:'/creator-royalty-split/__m/monthly-calculated',
      exported:'/creator-royalty-split/__m/monthly-exported',
      quarterly:'/creator-royalty-split/__m/quarterly-exported'};
    if (!Object.hasOwn(paths,name)) return;
    try {
      fetch(paths[name],{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        cache:'no-store',keepalive:true}).catch(()=>{});
    } catch (_) {}
  }
  const names=['date','project','currency','amount'];
  const labels={date:['Date','日期'],project:['Project','项目'],currency:['Currency','币种'],amount:['Signed net amount','带符号的净额'],
    id:['Transaction ID','交易 ID'],original:['Original sale ID','原销售 ID']};
  const activeNames=()=>$('linked').checked?[...names,'id','original']:names;
  const t=(en,cn)=>zh?cn:en;
  function invalidate() { results=null; $('results').hidden=true; $('status').textContent=''; }
  function mapping(reset=false) {
    const previous=Object.fromEntries([...names,'id','original'].map(k=>[k,reset?undefined:$('map-'+k)?.value]));
    const box=$('mapping'); box.replaceChildren();
    if (!sales) return;
    const suggested=core.suggestMapping(sales.headers);
    suggested.id=sales.headers.findIndex(h=>h.toLowerCase()==='transaction_id');
    suggested.original=sales.headers.findIndex(h=>h.toLowerCase()==='original_transaction_id');
    for (const k of activeNames()) {
      const label=document.createElement('label'), select=document.createElement('select');
      label.append(t(...labels[k])); select.id='map-'+k;
      const empty=document.createElement('option'); empty.value=''; empty.textContent=t('Choose column','选择列'); select.append(empty);
      sales.headers.forEach((h,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=h;select.append(o);});
      const i=suggested[k];
      select.value=previous[k]!==undefined?previous[k]:i<0?'':String(i);
      select.addEventListener('change',invalidate); label.append(select); box.append(label);
    }
  }
  function load(text, name, fromFile=false) {
    const parsed=core.csv(text); sales=parsed; userFile=fromFile; invalidate(); mapping(true);
    $('source').textContent=name+' · '+sales.rows.length+' '+t('rows loaded. Verify column mapping.','行已载入，请核对列映射。');
  }
  function download(text, name) {
    const url=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=url; a.download=name; document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function drawQuarter(groups) {
    const rows=core.quarterly(groups), target=$('quarter-table');
    target.replaceChildren();
    const table=document.createElement('table'), head=document.createElement('thead'), hr=document.createElement('tr');
    for (const h of t(['Quarter','Project','Currency','Collaborator','Months','Allocation'],
                      ['季度','项目','币种','合作者','月份数','分配额'])) {
      const th=document.createElement('th'); th.scope='col';th.textContent=h;hr.append(th);
    }
    head.append(hr);table.append(head);
    const body=document.createElement('tbody');table.append(body);
    for (const r of rows.slice(0,200)) {
      const tr=document.createElement('tr');
      for (const v of [r.quarter,r.project,r.currency,r.name,r.months.size,core.money(r.amount)]) {
        const td=document.createElement('td');td.textContent=String(v);tr.append(td);
      }
      body.append(tr);
    }
    const wrap=document.createElement('div');wrap.className='table-wrap';wrap.append(table);target.append(wrap);
    if (rows.length>200) {
      const note=document.createElement('p');note.textContent=t('Preview limited to 200 rows.','预览最多 200 行。');target.append(note);
    }
  }
  function draw(groups) {
    drawQuarter(groups);
    const summary=$('summary'), target=$('table'); summary.replaceChildren();target.replaceChildren();
    const table=document.createElement('table'), head=document.createElement('tr');
    const headings=t(['Month','Project','Currency','Net','Rule','Collaborator','Allocation'],['月份','项目','币种','净额','生效月份','合作者','分配额']);
    for (const h of headings) {const th=document.createElement('th'); th.textContent=h; th.scope='col';head.append(th);}
    const thead=document.createElement('thead');thead.append(head);table.append(thead);
    const body=document.createElement('tbody');table.append(body);
    let count=0;
    for (const g of groups) for (const p of g.parts) {
      count++; if (count>200) continue;
      const tr=document.createElement('tr');
      for (const v of [g.period,g.project,g.currency,core.money(g.total),g.effective,p.name,core.money(p.amount)]) {
        const td=document.createElement('td');td.textContent=v;tr.append(td);
      }
      body.append(tr);
    }
    const wrap=document.createElement('div');wrap.className='table-wrap';wrap.append(table);target.append(wrap);
    summary.textContent=t(count+' allocation rows. Preview shows up to 200; export includes all.',count+' 行分账结果。预览最多显示 200 行，导出包含全部。');
    $('results').hidden=false;
  }
  $('sales').addEventListener('change',async e=>{
    const f=e.target.files[0]; if (!f) return;
    try {
      if (f.size>1000000) throw Error('CSV exceeds 1 MB.');
      load(await f.text(),t('Sales CSV','销售 CSV'),true);
    } catch (err) {sales=null;userFile=false;invalidate();mapping();$('source').textContent=err.message;}
    finally {e.target.value='';}
  });
  $('sample').addEventListener('click',()=>{$('linked').checked=false;load(demo,t('Synthetic example','虚构示例'));$('rules').value=agreement;$('from').value='';$('to').value='';});
  $('itch-sample').addEventListener('click',()=>{$('linked').checked=false;load(itchDemo,t('Synthetic itch-style example','虚构 itch 格式示例'));$('rules').value=agreement;$('from').value='';$('to').value='';});
  $('linked-sample').addEventListener('click',()=>{$('linked').checked=true;load(linkedDemo,t('Synthetic linked refund example','虚构原交易退款示例'));$('rules').value=agreement;$('from').value='';$('to').value='';});
  $('linked').addEventListener('change',()=>{invalidate();mapping();});
  for (const id of ['rules','from','to']) $(id).addEventListener('input',invalidate);
  $('template').addEventListener('click',()=>download(agreement,'creator-agreements-example.csv'));
  $('calculate').addEventListener('click',()=>{
    try {
      invalidate(); if (!sales) throw Error('Load a sales CSV first.');
      const map=Object.fromEntries(activeNames().map(k=>{const v=$('map-'+k).value;return [k,v===''?-1:Number(v)];}));
      const calculate=$('linked').checked?core.calculateLinked:core.calculate;
      results=calculate(sales,map,$('rules').value,$('from').value,$('to').value);
      draw(results); $('status').textContent=t('Calculated. Review before exporting.','已计算，请核对后导出。'); action('calculated');
    } catch (err) {$('status').textContent=err.message;}
  });
  $('export').addEventListener('click',()=>{if(results){download(core.exportCSV(results),'monthly-creator-split.csv');action('exported');}});
  $('quarter-export').addEventListener('click',()=>{
    if(results){download(core.exportQuarterCSV(core.quarterly(results)),'quarterly-creator-split.csv');action('quarterly');}
  });
  $('language').addEventListener('click',()=>{
    zh=!zh;document.documentElement.lang=zh?'zh-CN':'en';$('language').textContent=zh?'English':'简体中文';
    for(const n of document.querySelectorAll('[data-en][data-zh]')) n.textContent=zh?n.dataset.zh:n.dataset.en;
    mapping();if(results)draw(results);
  });
})();
