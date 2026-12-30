(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const words = {
    en:{badge:'LOCAL BROWSER TOOL',title:'PO / POT localization checker',intro:'Compare a gettext template with a translated catalog. Files stay in this browser.',
      input:'Choose files',template:'Source template (.pot or .po)',target:'Translated catalog (.po)',limits:'UTF-8, up to 3 MB and 10,000 active entries per file. The source msgid is treated as source text.',
      double:'Also check {{name}} placeholders',unchanged:'Flag unchanged translations for review',run:'Check catalogs',sample:'Load sample',clear:'Clear',results:'Review results',export:'Export CSV',
      truncated:'Only the first 5,000 findings are shown. Split the catalogs to inspect the rest.',severity:'Severity',key:'Context / msgid',line:'Line',finding:'Finding',prev:'Previous',next:'Next',
      review:'See the private review scope',scope:'What is checked',scopeText:'Missing or empty entries, fuzzy flags, context, plural slots, common placeholders and supported rich-text tags. Plural rules are never executed. If source singular and plural formats differ, review them manually. The checker cannot judge translation quality or in-game layout.',
      case:'Read a worked PO case study',error:'Error',warning:'Review',done:'Check complete.',need:'Choose or paste both files first.',read:'Cannot read this UTF-8 file.',large:'File exceeds 3 MB.',none:'No findings.',
      missing_entry:'Missing from the translation.',empty_translation:'Translation or plural slot is empty.',fuzzy_entry:'Fuzzy entry needs review.',plural_shape_mismatch:'Source and target plural definitions differ.',
      manual_plural:'Check plural rules or source formatting manually.',extra_plural:'Unexpected plural slot.',target_only:'Not present in the template.',
      placeholders:'Placeholder names or types differ.',broken_tags:'Supported tags are unbalanced.',rich_tags:'Supported rich-text tags differ.',rich_identity:'Tag identifiers differ.',manual_format:'Complex formatting needs manual review.',unchanged:'Same text as source.',source_empty:'Source text is empty.'},
    zh:{badge:'浏览器本地工具',title:'PO / POT 本地化检查器',intro:'比较 gettext 模板与译文文件。文件保留在当前浏览器中。',input:'选择文件',template:'源模板（.pot 或 .po）',target:'译文文件（.po）',
      limits:'UTF-8，每个文件最多 3 MB、10,000 个有效条目。源 msgid 作为原文。',double:'同时检查 {{name}} 占位符',unchanged:'提示与原文相同的译文',run:'开始检查',sample:'载入示例',clear:'清空',results:'检查结果',export:'导出 CSV',
      truncated:'最多显示前 5,000 项，请拆分文件查看其余结果。',severity:'级别',key:'上下文 / msgid',line:'行号',finding:'问题',prev:'上一页',next:'下一页',review:'查看私密复核服务范围',scope:'检查范围',
      scopeText:'检查缺失或空译文、模糊标记、上下文、复数形式、常见占位符和支持的富文本标签。工具不会执行复数规则。源单复数格式不同时需人工复核。工具无法判断翻译质量或游戏内布局。',
      case:'查看 PO 检查案例',error:'错误',warning:'复核',done:'检查完成。',need:'请先选择或粘贴两个文件。',read:'无法读取 UTF-8 文件。',large:'文件超过 3 MB。',none:'没有发现问题。',
      missing_entry:'译文中缺少此条目。',empty_translation:'译文或复数项为空。',fuzzy_entry:'模糊标记需要复核。',plural_shape_mismatch:'源文与译文的复数定义不同。',
      manual_plural:'请手动核对复数规则或原文格式。',extra_plural:'存在多余的复数项。',target_only:'模板中没有此条目。',placeholders:'占位符名称或类型不同。',broken_tags:'支持的标签未正确闭合。',
      rich_tags:'支持的富文本标签不同。',rich_identity:'标签标识不同。',manual_format:'复杂格式需要人工复核。',unchanged:'与原文相同。',source_empty:'原文为空。'}
  };
  let lang = (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
  let result = null, worker = null, page = 0, generation = 0;
  const loading = {template:false,target:false};
  const t = k => words[lang][k] || k;
  function status(key, bad=false, detail='') { $('status').textContent = key ? t(key) + (detail ? ' ' + detail : '') : ''; $('status').classList.toggle('bad',bad); }
  function invalidate() { generation++; if(worker) {worker.terminate(); worker=null;} result=null;page=0;$('results').hidden=true; }
  function language() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(e => {e.textContent=t(e.dataset.i18n);});
    $('language').textContent=lang==='zh'?'English':'中文';
    $('template-text').placeholder=lang==='zh'?'或粘贴源模板':'Or paste the source template';
    $('target-text').placeholder=lang==='zh'?'或粘贴译文':'Or paste the translation';
    if(result) render();
  }
  $('language').onclick=()=>{lang=lang==='en'?'zh':'en';language();};
  for (const id of ['template','target']) {
    let sequence=0;
    $(id).onchange=async()=>{
      const file=$(id).files[0]; if(!file)return;
      invalidate();const token=++sequence;loading[id]=true;
      if(file.size>3000000){loading[id]=false;$(id+'-text').value='';status('large',true);return;}
      try {
        const raw=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
        if(token!==sequence)return;
        $(id+'-text').value=raw;loading[id]=false;status('');
      } catch(_) {if(token===sequence){loading[id]=false;$(id+'-text').value='';status('read',true);}}
    };
    $(id+'-text').oninput=()=>{sequence++;loading[id]=false;$(id).value='';invalidate();status('');};
  }
  function reset() {
    invalidate();
    for(const id of ['template','target']) {$(id).value='';$(id+'-text').value='';$(id+'-text').dispatchEvent(new Event('input'));}
    $('double').checked=false;$('unchanged').checked=false;status('');
  }
  $('clear').onclick=reset;
  $('sample').onclick=()=>{
    reset();
    $('template-text').value='msgid ""\nmsgstr ""\n\nmsgctxt "menu"\nmsgid "Open"\nmsgstr ""\n\nmsgid "Found {count} coins"\nmsgstr ""\n\nmsgid "Save"\nmsgstr ""\n';
    $('target-text').value='msgid ""\nmsgstr ""\n"Language: zh_CN\\n"\n"Plural-Forms: nplurals=1; plural=0;\\n"\n\nmsgctxt "menu"\nmsgid "Open"\nmsgstr "打开"\n\nmsgid "Found {count} coins"\nmsgstr "找到金币"\n';
    status('');
  };
  for(const id of ['double','unchanged']) $(id).onchange=()=>{invalidate();status('');};
  function render() {
    if(!result)return;
    $('counts').textContent=t('error')+': '+result.errors+' · '+t('warning')+': '+result.warnings;
    $('truncated').hidden=!result.truncated;
    const body=$('rows');body.replaceChildren();
    const size=100, pages=Math.max(1,Math.ceil(result.findings.length/size));page=Math.min(page,pages-1);
    for(const f of result.findings.slice(page*size,(page+1)*size)) {
      const row=body.insertRow();
      for(const value of [t(f.severity),f.key,f.line||'—',t(f.code)]) row.insertCell().textContent=value;
    }
    if(!result.findings.length){const cell=body.insertRow().insertCell();cell.colSpan=4;cell.textContent=t('none');}
    $('page').textContent=(page+1)+' / '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
  }
  $('prev').onclick=()=>{if(page>0){page--;render();}};
  $('next').onclick=()=>{if(result && (page+1)*100<result.findings.length){page++;render();}};
  $('run').onclick=()=>{
    invalidate();
    const template=$('template-text').value,target=$('target-text').value;
    if(loading.template||loading.target||!template.trim()||!target.trim()){status('need',true);return;}
    const input={template,target,options:{doubleBraces:$('double').checked,unchanged:$('unchanged').checked}};
    const id=generation;
    function finish(data){
      if(id!==generation)return;
      if(worker){worker.terminate();worker=null;}
      if(data.error){status('read',true,data.error);return;}
      result=data.result;$('results').hidden=false;status('done');render();$('results').scrollIntoView({block:'start'});
    }
    function fallback(){try{finish({result:PoCheck.compare(template,target,LocCheck,input.options)});}catch(e){finish({error:e.message});}}
    try {
      worker=new Worker('./worker.js');worker.onmessage=e=>finish(e.data);
      worker.onerror=e=>{e.preventDefault();fallback();};worker.postMessage(input);
    } catch(_){fallback();}
  };
  $('export').onclick=()=>{
    if(!result)return;
    const rows=[['severity','code','context_or_msgid','line'],...result.findings.map(f=>[f.severity,f.code,f.key,f.line])];
    const csv='\uFEFF'+rows.map(row=>row.map(LocCheck.csvCell).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='po-review.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  language();
})();
