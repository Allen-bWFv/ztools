(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const words = {
    en: {
      reviewNextTitle:'Optional project review',reviewNextHelp:'For a reviewed report and one recheck, see the pilot scope and sample. Reference price US$29 for one export, up to 2,000 keys and two target languages. Scope and payment terms are agreed separately. The inquiry link passes only format and counts to EasyFunny.',reviewNextLink:'View scope and request a review →',guide:'Workflow guide',home:'Home',toolName:'Localization checker',localBadge:'LOCAL BROWSER TOOL',title:'Game Localization Checker',
      lead:'Compare translation tables before importing them into your game. Find missing keys, placeholder mismatches and broken rich-text tags.',
      pill1:'CSV & flat JSON',pill2:'Multiple locales',pill3:'Files stay on this device',step1:'STEP 01',inputTitle:'Choose your input',
      clear:'Clear all',csvTab:'CSV table',jsonTab:'Two JSON files',csvHelp:'Use a table with a key column and one column per language. Choose the columns after reading the table.',
      chooseCsv:'Choose or drop a CSV file',fileLimit:'UTF-8 text · up to 3 MB per file',pasteCsv:'Or paste CSV text',csvText:'CSV text',readTable:'Read table',
      previousTitle:'Compare with a previous CSV (optional)',previousHelp:'Use the same key and language headers in both releases. Changed source text with an unchanged translation is flagged for review.',
      previousFile:'Choose previous CSV',previousText:'Or paste previous CSV text',previousLoading:'Reading the previous CSV locally…',clearPrevious:'Clear previous CSV',
      examples:'Try a sample',releaseSample:'Release comparison',releaseLoaded:'Both sample releases are ready. Run the check to review changes.',mapping:'Map columns',separator:'Delimiter',auto:'Auto',keyCol:'Key column',sourceCol:'Source language',targets:'Target languages',
      preview:'First rows',jsonHelp:'Compare two flat JSON objects with string values. Nested objects and arrays are not supported.',
      chooseSource:'Choose source JSON',chooseTarget:'Choose target JSON',dropHint:'or drop a file here',sourceText:'Source JSON',targetText:'Target JSON',
      jsonSample:'Load JSON sample',localeName:'Target language label',options:'Check options',unchangedOption:'Flag text identical to the source as a review warning',
      renpyOption:'Ren’Py mode for [name] and simple expressions. Complex expressions and text tags need manual review.',doubleOption:'Treat {{name}} as a placeholder (outside Ren’Py mode)',run:'Check translations',step2:'STEP 02',resultsTitle:'Review findings',export:'Download CSV report',
      errors:'Errors',warnings:'Warnings',findings:'Findings',filter:'Show',all:'All findings',search:'Search key or language',severity:'Severity',
      key:'Key',languageCol:'Language',line:'Line',issue:'Issue',prev:'Previous',next:'Next',howTitle:'What the checker looks for',
      check1:'Table integrity',desc1:'Missing, extra and duplicate keys, empty translations and whitespace around keys.',
      check2:'Placeholders',desc2:'Compares named or numbered braces and common printf types. Positional printf arguments can be reordered using explicit indexes.',
      check3:'Rich text',desc3:'Checks common tag names and nesting. TextMesh Pro sprite and link IDs are flagged for review. Other attributes need manual review.',
      limitExplain:'ICU plural/select and some Smart Format strings are marked for manual review. This check cannot judge translation quality. No file contents are uploaded or saved by this tool.',
      guideLink:'Read the Godot and Unity workflow guide →',feedbackLink:'Share feedback about this checker →',privacy:'Privacy policy',contact:'Contact',
      loaded:'Table ready. Review the column mapping.',readError:'Could not read this file.',tooLarge:'File exceeds the 3 MB limit.',
      noCsv:'Read a CSV table first.',badMapping:'Select a key, a source and at least one target. The key may also be the source.',tooMany:'Select at most 16 target languages.',
      needJson:'Enter both JSON objects first.',parseError:'Format error',checking:'Checking locally…',done:'Check complete.',noFindings:'No findings in this view.',
      truncated:'Only the first 5,000 findings are available in the report. Errors are listed first. Split large tables to review the rest.',
      page:'Page',of:'of',error:'Error',warning:'Warning',source:'Source',fileLoaded:'File loaded locally.',workerError:'The check could not finish.',
      blank_key:'Empty key.',space_key:'Key has leading or trailing whitespace.',duplicate_key:'Duplicate key.',
      missing_key:'Key is missing from the target.',extra_key:'Key is not in the source.',empty_value:'Translation is empty.',
      source_empty:'Source text is empty. Review the reference.',unchanged:'Text matches the source. This may be intentional.',
      placeholders:'Placeholder counts or types differ.',broken_tags:'Unbalanced or incorrectly nested supported tags.',
      rich_tags:'Supported rich-text tags differ.',rich_identity:'TextMesh Pro sprite or link identifiers differ. Check whether this is intentional.',manual_format:'Complex or mixed formatting needs manual review.',manual_renpy_tags:'Ren’Py text tags need manual review.',
      source_changed:'Source changed while the translation stayed the same. Review the translation.',previousSource:'Previous source',currentSource:'Current source',
      missing:'Missing',extra:'Extra',reportName:'localization-check-report.csv'
    },
    zh: {
      reviewNextTitle:'可选项目复核',reviewNextHelp:'如需带说明的报告和一次复检，可查看试点范围与样例。参考价为 29 美元，适用于一份导出表、最多 2,000 个键和两种目标语言。范围及付款方式需另行确认。询价链接仅向 EasyFunny 传递格式和数量。',reviewNextLink:'查看范围并申请复核 →',guide:'工作流程指南',home:'首页',toolName:'本地化检查器',localBadge:'浏览器本地工具',title:'游戏本地化检查器',
      lead:'在导入游戏前比较翻译表，找出缺失键、占位符不一致和损坏的富文本标签。',
      pill1:'CSV 与扁平 JSON',pill2:'多语言',pill3:'文件仅留在本机',step1:'步骤 01',inputTitle:'选择输入',
      clear:'全部清除',csvTab:'CSV 表格',jsonTab:'两个 JSON 文件',csvHelp:'使用包含键列和各语言列的表格，读取后选择对应列。',
      chooseCsv:'选择或拖入 CSV 文件',fileLimit:'UTF-8 文本 · 每个文件最多 3 MB',pasteCsv:'或粘贴 CSV 文本',csvText:'CSV 文本',readTable:'读取表格',
      previousTitle:'对比上一版 CSV（可选）',previousHelp:'两版使用相同的键列和语言列名。源文已修改但译文未变时会提示人工复核。',
      previousFile:'选择上一版 CSV',previousText:'或粘贴上一版 CSV 文本',previousLoading:'正在本地读取上一版 CSV…',clearPrevious:'清除上一版 CSV',
      examples:'试用示例',releaseSample:'版本对比',releaseLoaded:'两版示例已就绪。点击检查以查看变化。',mapping:'映射列',separator:'分隔符',auto:'自动',keyCol:'键列',sourceCol:'源语言',targets:'目标语言',
      preview:'前几行',jsonHelp:'比较两个值为字符串的扁平 JSON 对象。暂不支持嵌套对象和数组。',
      chooseSource:'选择源 JSON',chooseTarget:'选择目标 JSON',dropHint:'或将文件拖到这里',sourceText:'源 JSON',targetText:'目标 JSON',
      jsonSample:'加载 JSON 示例',localeName:'目标语言名称',options:'检查选项',unchangedOption:'将与源文本相同的内容标为待复核',
      renpyOption:'Ren’Py 模式，检查 [name] 等简单表达式。复杂表达式和文本标签需手动复核。',doubleOption:'将 {{name}} 视为占位符（非 Ren’Py 模式）',run:'检查翻译',step2:'步骤 02',resultsTitle:'检查结果',export:'下载 CSV 报告',
      errors:'错误',warnings:'警告',findings:'问题数',filter:'显示',all:'全部问题',search:'搜索键或语言',severity:'级别',
      key:'键',languageCol:'语言',line:'行号',issue:'问题',prev:'上一页',next:'下一页',howTitle:'检查内容',
      check1:'表格完整性',desc1:'缺失、多余、重复的键，空翻译和键两端的空白。',
      check2:'占位符',desc2:'比较具名或编号花括号和常见 printf 类型。显式编号的 printf 参数可以调整顺序。',
      check3:'富文本',desc3:'检查常见标签名称与嵌套。TextMesh Pro 图标和链接标识变化会提示复核，其他属性需人工检查。',
      limitExplain:'ICU 复数、选择和部分 Smart Format 字符串会标为手工复核。此工具无法判断翻译质量，也不会上传或保存文件内容。',
      guideLink:'阅读 Godot 与 Unity 工作流程指南 →',feedbackLink:'反馈此检查器的问题或建议 →',privacy:'隐私政策',contact:'联系',
      loaded:'表格已读取，请检查列映射。',readError:'无法读取此文件。',tooLarge:'文件超过 3 MB 限制。',
      noCsv:'请先读取 CSV 表格。',badMapping:'请选择键列、源语言列和至少一种目标语言。键列也可以作为源语言。',tooMany:'最多选择 16 种目标语言。',
      needJson:'请先填写两个 JSON 对象。',parseError:'格式错误',checking:'正在本地检查…',done:'检查完成。',noFindings:'当前筛选下没有问题。',
      truncated:'报告最多包含前 5,000 项，优先列出错误。请拆分大表以查看其余问题。',
      page:'第',of:'页，共',error:'错误',warning:'警告',source:'源语言',fileLoaded:'文件已在本地读取。',workerError:'检查未能完成。',
      blank_key:'键为空。',space_key:'键的开头或结尾有空白。',duplicate_key:'键重复。',
      missing_key:'目标中缺少此键。',extra_key:'源表中没有此键。',empty_value:'翻译为空。',
      source_empty:'源文本为空，请检查参考文本。',unchanged:'与源文本相同，可能是有意保留。',
      placeholders:'占位符数量或类型不一致。',broken_tags:'支持的标签未闭合或嵌套不正确。',
      rich_tags:'支持的富文本标签不一致。',rich_identity:'TextMesh Pro 图标或链接标识不同，请确认是否有意修改。',manual_format:'复杂或混合格式需要手工复核。',manual_renpy_tags:'Ren’Py 文本标签需要手工复核。',
      source_changed:'源文已修改但译文未变，请复核译文。',previousSource:'上一版源文',currentSource:'当前源文',
      missing:'缺少',extra:'多出',reportName:'localization-check-report.csv'
    }
  };
  const state = { lang:'en',mode:'csv',raw:'',table:null,result:null,page:0,worker:null,loadId:0,previousLoadId:0,previousLoading:false,previousError:'',status:null };
  const t = key => words[state.lang][key] || key;
  let reviewBrief=null;
  const reviewLink=$('prepare-review'), reviewUrl=reviewLink.href;
  reviewLink.addEventListener('click', () => {
    const url=new URL(reviewUrl);
    if(reviewBrief)url.hash='brief='+encodeURIComponent(JSON.stringify({...reviewBrief,lang:state.lang,created:Date.now()}));
    reviewLink.href=url.href;
  });
  function status(key, bad=false, detail='') {
    state.status = key ? {key,bad,detail} : null;
    $('status').classList.toggle('bad',bad);
    $('status').textContent = key ? t(key) + (detail ? ' ' + detail : '') : '';
  }
  function setLanguage(lang) {
    state.lang=lang; document.documentElement.lang=lang==='zh'?'zh-CN':'en';
    document.querySelectorAll('[data-i18n]').forEach(el=>{ el.textContent=t(el.dataset.i18n); });
    $('language').textContent=lang==='zh'?'English':'中文';
    $('language').setAttribute('aria-label',lang==='zh'?'Switch to English':'切换为中文');
    if(state.status) status(state.status.key,state.status.bad,state.status.detail);
    if(state.result) renderResults();
  }
  $('language').addEventListener('click',()=>setLanguage(state.lang==='en'?'zh':'en'));
  function stopWorker() { if(state.worker){state.worker.terminate();state.worker=null;} }
  function invalidate() {
    stopWorker(); state.result=null; reviewBrief=null; state.page=0; $('results').hidden=true;
    $('export').disabled=true;
  }
  function changeMode(mode) {
    state.mode=mode; invalidate(); status('');
    for(const name of ['csv','json']) {
      const active=name===mode; $(name+'-panel').hidden=!active;
      $(name+'-tab').classList.toggle('active',active);
      $(name+'-tab').setAttribute('aria-pressed',String(active));
    }
  }
  $('csv-tab').onclick=()=>changeMode('csv'); $('json-tab').onclick=()=>changeMode('json');
  function clearAll() {
    state.loadId++;resetPrevious();invalidate();state.raw='';state.table=null;
    for(const id of ['csv-file','source-file','target-file','previous-file','csv-text','previous-text','source-text','target-text','search']) if($(id)) $(id).value='';
    $('source-file-name').textContent=t('dropHint'); $('target-file-name').textContent=t('dropHint');
    $('locale-name').value='Target'; $('mapping').hidden=true; $('delimiter').value='auto';
    $('filter').value='all'; $('unchanged').checked=true; $('double').checked=false; status('');
  }
  $('clear').onclick=clearAll;
  function technicalError(error) { status('parseError',true,String(error.message||error)); }
  function columnName(i) {
    const h=state.table.headers, name=h[i];
    return h.filter(x=>x===name).length>1 ? name+' ['+(i+1)+']' : name;
  }
  function makeOption(select,value,label) {
    const o=document.createElement('option');o.value=String(value);o.textContent=label;select.append(o);
  }
  function defaultSource(headers,key) {
    if(/^(?:en(?:[-_][a-z]+)?|english(?:\s*\(en(?:[-_][a-z]+)?\))?)$/i.test(headers[key])) return key;
    let i=headers.findIndex((x,n)=>n!==key && /^(?:en(?:[-_][a-z]+)?|english(?:\s*\(en(?:[-_][a-z]+)?\))?)$/i.test(x));
    if(i<0) i=headers.findIndex((x,n)=>n!==key && !/^(?:id|key id|\?context|\?plural|_.*)$/i.test(x) && !/comment|note/i.test(x));
    return i;
  }
  function renderTargets(preserve) {
    if(!state.table) return;
    const key=Number($('key-col').value), source=Number($('source-col').value), box=$('target-cols');
    box.replaceChildren();
    state.table.headers.forEach((h,i)=>{
      if(i===key||i===source)return;
      const label=document.createElement('label'), check=document.createElement('input');
      check.type='checkbox';check.value=String(i);
      check.checked=preserve ? preserve.has(i) : !/^(?:id|key id|\?context|\?plural|_.*)$/i.test(h)&&!/comment|note|metadata/i.test(h);
      check.addEventListener('change',invalidate);
      label.append(check,document.createTextNode(columnName(i)));box.append(label);
    });
  }
  function preview() {
    const table=$('preview'), head=table.tHead, body=table.tBodies[0];
    head.replaceChildren();body.replaceChildren();
    const row=head.insertRow();
    state.table.headers.slice(0,12).forEach(h=>{const th=document.createElement('th');th.scope='col';th.textContent=h;row.append(th);});
    if(state.table.headers.length>12){const th=document.createElement('th');th.textContent='…';row.append(th);}
    state.table.records.slice(0,3).forEach(r=>{
      const tr=body.insertRow();r.cells.slice(0,12).forEach(v=>{tr.insertCell().textContent=v.length>100?v.slice(0,100)+'…':v;});
      if(r.cells.length>12)tr.insertCell().textContent='…';
    });
  }
  function readCSV(raw) {
    invalidate();state.raw=raw;state.table=null;$('mapping').hidden=true;
    try {
      if(!raw.trim())throw new Error('CSV text is empty');
      const sep=$('delimiter').value;
      state.table=LocCheck.parseCSV(raw,sep==='tab'?'\t':sep);
      const headers=state.table.headers;
      const keySelect=$('key-col'), sourceSelect=$('source-col');
      keySelect.replaceChildren();sourceSelect.replaceChildren();
      headers.forEach((h,i)=>{makeOption(keySelect,i,columnName(i));makeOption(sourceSelect,i,columnName(i));});
      let key=headers.findIndex(h=>/^keys?$/i.test(h));if(key<0)key=0;
      keySelect.value=String(key);sourceSelect.value=String(defaultSource(headers,key));
      renderTargets();preview();$('mapping').hidden=false;status('loaded');
    } catch(error){technicalError(error);}
  }
  $('read-csv').onclick=()=>readCSV($('csv-text').value);
  $('delimiter').onchange=()=>{if(state.raw)readCSV(state.raw);};
  for(const id of ['key-col','source-col']) $(id).onchange=()=>{
    invalidate();const selected=new Set(Array.from($('target-cols').querySelectorAll('input:checked'),x=>Number(x.value)));
    renderTargets(selected);status('loaded');
  };
  const godot='en,?context,zh_CN,fr\nLetter,Alphabet,字母,Lettre\nLetter,Message,信件,Courrier\nYou found {count} coins.,Reward,你找到了金币。,Vous avez trouvé des pièces.\nHP: %d,HUD,生命：%s,PV : %d\n';
  const unity='Key,Id,English (en),French (fr),French (fr) Comments\nmenu.play,1,Play,Jouer,Button\nitem.count,2,Items: {0},Objets : {1},Count\nui.warning,3,"<color=#ff0000>Warning</color>",Attention,Alert\n';
  $('sample-godot').onclick=()=>{resetPrevious();$('delimiter').value='auto';$('csv-text').value=godot;readCSV(godot);};
  $('sample-unity').onclick=()=>{resetPrevious();$('delimiter').value='auto';$('csv-text').value=unity;readCSV(unity);};
  $('sample-release')?.addEventListener('click',()=>{
    const current='key,en,fr\nmenu.shop,Item shop,Boutique\nmenu.play,Play now,Jouer maintenant\nmenu.settings,Settings,Paramètres\n';
    const previous='key,en,fr\nmenu.shop,Shop,Boutique\nmenu.play,Play,Jouer\n';
    resetPrevious();$('delimiter').value='auto';$('csv-text').value=current;readCSV(current);
    $('previous-text').value=previous;$('previous-panel').open=true;status('releaseLoaded');
  });
  $('sample-json').onclick=()=>{
    invalidate();$('source-text').value=JSON.stringify({'menu.play':'Play','quest.coins':'Found {count} coins.','ui.hp':'HP: %d','ui.ready':'<b>Ready</b>'},null,2);
    $('target-text').value=JSON.stringify({'menu.play':'开始','quest.coins':'找到金币。','ui.hp':'生命：%s','ui.ready':'准备','extra.key':'额外'},null,2);
    $('locale-name').value='zh-CN';status('fileLoaded');
  };
  async function loadFile(file,kind) {
    if(!file)return;
    if(file.size>3000000){status('tooLarge',true);return;}
    const id=++state.loadId;
    try {
      const raw=await file.text();if(id!==state.loadId)return;
      if(kind==='csv'){readCSV(raw);}
      else {
        invalidate();$(kind+'-text').value=raw;$(kind+'-file-name').textContent=file.name;status('fileLoaded');
      }
    } catch(_){status('readError',true);}
  }
  for(const kind of ['csv','source','target']) {
    const input=$(kind+'-file'), drop=$(kind+'-drop');
    input.addEventListener('change',()=>{loadFile(input.files[0],kind);input.value='';});
    for(const event of ['dragenter','dragover']) drop.addEventListener(event,e=>{e.preventDefault();drop.classList.add('drag');});
    for(const event of ['dragleave','drop']) drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove('drag');});
    drop.addEventListener('drop',e=>loadFile(e.dataTransfer.files[0],kind));
  }
  for(const id of ['source-text','target-text','locale-name','unchanged','double']) $(id).addEventListener('input',()=>{invalidate();status('');});
  $('csv-text').addEventListener('input',()=>{invalidate();state.raw='';state.table=null;$('mapping').hidden=true;status('');});
  function resetPrevious() {
    state.previousLoadId++;state.previousLoading=false;state.previousError='';
    if($('previous-file')) $('previous-file').value='';
    if($('previous-text')) $('previous-text').value='';
  }
  $('clear-previous')?.addEventListener('click',()=>{resetPrevious();invalidate();status('');});
  $('previous-text')?.addEventListener('input',()=>{
    state.previousLoadId++;state.previousLoading=false;state.previousError='';$('previous-file').value='';invalidate();status('');
  });
  $('previous-file')?.addEventListener('change',async()=>{
    const file=$('previous-file').files[0];if(!file)return;
    const id=++state.previousLoadId;state.previousLoading=false;state.previousError='';$('previous-text').value='';invalidate();
    if(file.size>3000000){state.previousError='tooLarge';status('tooLarge',true);return;}
    state.previousLoading=true;status('previousLoading');
    try {
      const raw=await file.text();if(id!==state.previousLoadId)return;
      $('previous-text').value=raw;state.previousLoading=false;status('fileLoaded');
    } catch(_) {if(id===state.previousLoadId){state.previousLoading=false;state.previousError='readError';status('readError',true);}}
  });
  function csvInput() {
    if(!state.table){status('noCsv',true);return null;}
    if(state.previousLoading){status('previousLoading',true);return null;}
    if(state.previousError){status(state.previousError,true);return null;}
    const key=Number($('key-col').value), source=Number($('source-col').value);
    const selected=Array.from($('target-cols').querySelectorAll('input:checked'),x=>Number(x.value));
    if(!Number.isInteger(key)||key<0||!Number.isInteger(source)||source<0||!selected.length){status('badMapping',true);return null;}
    if(selected.length>16){status('tooMany',true);return null;}
    const rows=col=>LocCheck.csvRows(state.table,key,col);
    const input={source:{name:columnName(source),rows:rows(source)},targets:selected.map(i=>({name:columnName(i),rows:rows(i)}))};
    const old=$('previous-text')?.value||'';
    if(old.trim()) input.previous=LocCheck.previousCSV(state.table,LocCheck.parseCSV(old),key,source,selected);
    return input;
  }
  function jsonInput() {
    const a=$('source-text').value,b=$('target-text').value;
    if(!a.trim()||!b.trim()){status('needJson',true);return null;}
    return {source:{name:t('source'),rows:LocCheck.parseJSON(a)},targets:[{name:$('locale-name').value.trim()||'Target',rows:LocCheck.parseJSON(b)}]};
  }
  $('run').onclick=()=>{
    invalidate();let input;
    try {input=state.mode==='csv'?csvInput():jsonInput();}catch(error){technicalError(error);return;}
    if(!input)return;
    input.options={renpy:$('renpy').checked,unchanged:$('unchanged').checked,doubleBraces:$('double').checked,previous:input.previous};
    delete input.previous;
    status('checking');
    function finish(result) {
      stopWorker();state.result=result;state.page=0;
      reviewBrief={format:state.mode==='json'?'Flat JSON':(state.table.separator==='\t'?'TSV':'CSV'),
        rows:input.source.rows.length,targets:input.targets.length,errors:result.errors,warnings:result.warnings};$('filter').value='all';$('search').value='';
      $('results').hidden=false;$('export').disabled=false;status('done');renderResults();
      $('results').scrollIntoView({block:'start',behavior:'smooth'});
    }
    function fallback() {
      stopWorker();
      setTimeout(()=>{try{finish(LocCheck.analyze(input.source,input.targets,input.options));}catch(_){status('workerError',true);}},0);
    }
    try {
      const worker=new Worker('./worker.js?v=20261230-renpy');state.worker=worker;
      worker.onmessage=e=>{if(e.data.result)finish(e.data.result);else{stopWorker();status('workerError',true,e.data.error);}};
      worker.onerror=e=>{e.preventDefault();fallback();};worker.postMessage(input);
    } catch(_){fallback();}
  };
  function tokenLabel(value) {
    const parts=value.split(':');
    if(parts[0]==='link') return '<link='+value.slice(5)+'>';
    if(parts[0]==='sprite') {
      try {
        const [asset,name,index]=JSON.parse(value.slice(7));
        return '<sprite'+(asset===null?'':'='+JSON.stringify(asset))+
          (name===null?'':' name='+JSON.stringify(name))+(index===null?'':' index='+index)+'>';
      } catch (_) { return value; }
    }
    if(parts[0]==='renpy')return '['+value.slice(6)+']';
    if(parts[0]==='brace')return '{'+parts[1]+'}';
    if(parts[0]==='double')return '{{'+parts[1]+'}}';
    if(parts[0]==='py')return '%('+parts[1]+')'+parts[2];
    if(parts[0]==='arg')return '%'+parts[2]+' ('+(state.lang==='zh'?'参数 ':'argument ')+parts[1]+')';
    if(parts[0]==='angle'||parts[0]==='square') {
      const slash=parts[2]==='close'?'/':'', name=slash+parts[1];
      return parts[0]==='angle'?'<'+name+'>':'['+name+']';
    }
    return value;
  }
  function describe(f) {
    let s=t(f.code);
    if(f.detail && (f.detail.missing||[]).length) s+=' '+t('missing')+': '+f.detail.missing.map(tokenLabel).join(', ')+'.';
    if(f.detail && (f.detail.extra||[]).length) s+=' '+t('extra')+': '+f.detail.extra.map(tokenLabel).join(', ')+'.';
    if(f.code==='source_changed') s+=' '+t('previousSource')+': '+f.detail.previousSource+' · '+t('currentSource')+': '+f.detail.currentSource;
    return s;
  }
  function filtered() {
    if(!state.result)return [];
    const filter=$('filter').value, q=$('search').value.trim().toLocaleLowerCase();
    return state.result.findings.filter(f=>(filter==='all'||f.severity===filter)&&(!q||(f.key+' '+f.locale).toLocaleLowerCase().includes(q)));
  }
  function renderResults() {
    const r=state.result;if(!r)return;
    $('review-next').hidden=r.total===0;
    $('stat-errors').textContent=r.errors.toLocaleString();$('stat-warnings').textContent=r.warnings.toLocaleString();
    $('stat-total').textContent=r.total.toLocaleString();$('limit-note').hidden=!r.truncated;$('limit-note').textContent=t('truncated');
    const list=filtered(), pages=Math.max(1,Math.ceil(list.length/100));state.page=Math.min(state.page,pages-1);
    const body=$('finding-body');body.replaceChildren();
    for(const f of list.slice(state.page*100,state.page*100+100)) {
      const row=body.insertRow(), severity=document.createElement('span');
      severity.className='severity '+f.severity;severity.textContent=t(f.severity);row.insertCell().append(severity);
      const key=row.insertCell();key.className='finding-key';key.textContent=f.key||'—';
      row.insertCell().textContent=f.locale;row.insertCell().textContent=f.line||'—';row.insertCell().textContent=describe(f);
    }
    if(!list.length){const cell=body.insertRow().insertCell();cell.colSpan=5;cell.textContent=t('noFindings');}
    $('page-label').textContent=t('page')+' '+(state.page+1)+' '+t('of')+' '+pages;
    $('prev').disabled=state.page===0;$('next').disabled=state.page>=pages-1;
  }
  $('filter').onchange=()=>{state.page=0;renderResults();};$('search').oninput=()=>{state.page=0;renderResults();};
  $('prev').onclick=()=>{if(state.page>0)state.page--;renderResults();};
  $('next').onclick=()=>{state.page++;renderResults();};
  $('export').onclick=()=>{
    if(!state.result)return;
    const rows=[['severity','code','key','language','line','detail']];
    state.result.findings.forEach(f=>rows.push([f.severity,f.code,f.key,f.locale,f.line,describe(f)]));
    const csv='\uFEFF'+rows.map(r=>r.map(LocCheck.csvCell).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download=t('reportName');document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
  $('export').disabled=true;
  if((navigator.language||'').toLowerCase().startsWith('zh'))setLanguage('zh');
})();
