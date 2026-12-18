(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const words = {
    en: {
      checker:'Localization checker',eyebrow:'GAME LOCALIZATION · FONT QA',title:'Game Font Coverage Checker',
      intro:'Find characters your shipped fonts cannot map, and see which ones depend on a fallback. Check a translation table or paste text entirely on your device.',
      private:'Local processing',chain:'Ordered font chain',exportable:'CSV report',fonts:'Choose your fonts',sample:'Load working example',
      fontHelp:'Select the primary font first, then any fallback fonts in the order your game tries them. TTF and OTF files up to 64 MB each are supported.',
      primary:'Primary font',fallback1:'Fallback 1',fallback2:'Fallback 2',fallback3:'Fallback 3',required:'Required',optional:'Optional',
      sampleNote:'Example fonts are tiny synthetic test fixtures. They demonstrate mapping only and are unsuitable for game art.',
      text:'Add translation text',inputMode:'Input mode',csv:'CSV table',plain:'Plain text',csvFile:'Choose a UTF-8 CSV or TSV file',
      csvPaste:'Or paste a table with a header row',keyColumn:'Key column',textColumn:'Text column',
      csvHelp:'The first row must contain unique column names. All columns excludes the key and columns beginning with ?. Comma, tab and semicolon separators are detected automatically.',
      plainPaste:'Paste text to check',run:'Check coverage',clear:'Clear inputs',results:'Coverage report',export:'Download full CSV',
      unique:'Unique characters',missing:'Missing from chain',usedFallback:'Using a fallback',filter:'Show',
      issues:'Missing and fallback',missingOnly:'Missing only',all:'All characters',search:'Search character, code point or key',
      character:'Character',language:'Language',provider:'First font',count:'Count',locations:'Sample keys and lines',
      prev:'Previous',next:'Next',interpret:'How to use the result',
      missingHelp:'No selected font maps this character to a nonzero glyph. Add a suitable font or review the text before shipping.',
      fallbackHelp:'A later font contains the character. Check that your game actually configures that fallback and that its appearance fits.',
      limits:'What this cannot prove',limitsHelp:'Character maps do not verify shaping, variation sequences, ligatures, visual quality, layout, or runtime font selection. Control, spacing and variation-selector characters are skipped. Test representative screens in your engine.',
      exampleTitle:'Reproduce one finding',exampleHelp:'Load the working example and filter to missing characters. The Japanese menu text contains ぶ (U+3076), which neither example font maps. The character 遊 (U+904A) is supplied by the fallback. Use the key and line to locate the string, then check the same screen with the fonts configured in your game.',
      godotGuide:'Godot documentation on font fallbacks →',
      guide:'Read the localization workflow guide →',review:'Ask about a project-specific structural review →',
      privacy:'Files remain in this browser session. The tool does not upload or save them. The example is downloaded only when you choose it.',
      policy:'Privacy policy',allColumns:'All non-key text columns',noRows:'No matching characters.',missingLabel:'Missing',
      primaryLabel:'Primary',fallbackLabel:'Fallback',plainLabel:'Text',ready:'Example loaded and checked.',
      summary:'{n} character occurrences checked. {i} whitespace or control/variation characters skipped. Each row shows up to 4 sample locations.',
      page:'Page {a} of {b} · {n} rows',needFont:'Choose a primary font first. Fallbacks must follow in order without gaps.',
      fontSize:'Font size must be between 12 bytes and 64 MB.',fontFormat:'Use a single TTF or OTF font. Collections and WOFF files are not supported.',
      invalidFont:'The font has an invalid or unsupported table structure.',noUnicodeMap:'No supported Unicode character map was found.',
      cmapFormat:'This font uses an unsupported character map format. Formats 4, 12 and 13 are supported.',
      textSize:'Text must be at most 2 MB.',csvColumns:'CSV column counts differ or exceed the limit of 60.',
      csvRows:'CSV exceeds 30,000 data rows.',csvQuote:'CSV has invalid quoting.',csvHeader:'CSV needs unique, nonempty headers and at least one data row.',
      invalidUnicode:'Text contains an unpaired Unicode surrogate.',tooMany:'More than 50,000 character and language pairs. Split the table and try again.',
      noText:'Add text before checking.',fontRequired:'Choose a primary font.',loadError:'The example could not be loaded. Select local files instead.',
      fileError:'Could not read this file. Use UTF-8 for text files.',changed:'Inputs changed during the check. Run it again.',invalid:'Check the inputs and try again.'
    },
    zh: {
      checker:'本地化检查器',eyebrow:'游戏本地化 · 字体检查',title:'游戏字体覆盖检查器',
      intro:'检查游戏字体缺少的字符，找出需要备用字体的文字。翻译表和粘贴的文本都在你的设备上处理。',
      private:'本地处理',chain:'按顺序检查字体',exportable:'CSV 报告',fonts:'选择字体',sample:'加载可运行示例',
      fontHelp:'先选择主字体，再按游戏使用顺序选择备用字体。支持 TTF 和 OTF，每个文件最大 64 MB。',
      primary:'主字体',fallback1:'备用字体 1',fallback2:'备用字体 2',fallback3:'备用字体 3',required:'必选',optional:'选填',
      sampleNote:'示例字体是微型合成测试文件，仅用于演示字符映射，不适合游戏美术。',
      text:'添加翻译文本',inputMode:'输入方式',csv:'CSV 表格',plain:'纯文本',csvFile:'选择 UTF-8 CSV 或 TSV 文件',
      csvPaste:'或粘贴带表头的表格',keyColumn:'键列',textColumn:'文本列',
      csvHelp:'第一行应为唯一列名。检查所有列时会跳过键列和以 ? 开头的列。自动识别逗号、制表符和分号。',
      plainPaste:'粘贴要检查的文本',run:'检查覆盖情况',clear:'清空输入',results:'字体覆盖报告',export:'下载完整 CSV',
      unique:'不同字符数',missing:'所有字体均缺少',usedFallback:'使用备用字体',filter:'显示',
      issues:'缺字和备用字体',missingOnly:'仅缺字',all:'全部字符',search:'搜索字符、码位或键',
      character:'字符',language:'语言',provider:'首次匹配字体',count:'次数',locations:'示例键与行号',
      prev:'上一页',next:'下一页',interpret:'如何使用报告',
      missingHelp:'所选字体都没有为该字符提供非零字形映射。上线前请补充字体或检查文本。',
      fallbackHelp:'后续字体包含该字符。请核对游戏的备用字体配置和实际显示效果。',
      limits:'检查范围',limitsHelp:'字符映射无法验证文字塑形、变体序列、连字、视觉效果、排版或运行时字体选择。检查时会跳过控制、空白及变体选择字符，请在引擎中验证代表性画面。',
      exampleTitle:'复现一条检查结果',exampleHelp:'加载示例后筛选缺失字符。日文菜单中的 ぶ（U+3076）在示例字体中均无映射，遊（U+904A）由备用字体提供。通过键和行号找到文本，再用游戏中配置的字体检查同一画面。',
      godotGuide:'Godot 字体回退官方文档 →',
      guide:'阅读本地化工作流程 →',review:'咨询项目结构检查服务 →',
      privacy:'文件只保留在当前浏览器会话。工具不会上传或保存文件。仅在选择示例时下载示例文件。',
      policy:'隐私政策',allColumns:'所有非键文本列',noRows:'没有匹配的字符。',missingLabel:'缺失',
      primaryLabel:'主字体',fallbackLabel:'备用字体',plainLabel:'文本',ready:'示例已加载并完成检查。',
      summary:'已检查 {n} 次字符。跳过 {i} 个空白、控制或变体选择字符。每行最多列出 4 个位置。',
      page:'第 {a} / {b} 页，共 {n} 行',needFont:'请先选择主字体。备用字体须按顺序选择，中间不能留空。',
      fontSize:'字体文件须为 12 字节至 64 MB。',fontFormat:'请使用单个 TTF 或 OTF 文件，暂不支持字体集合和 WOFF。',
      invalidFont:'字体表结构无效或不受支持。',noUnicodeMap:'未找到支持的 Unicode 字符映射。',
      cmapFormat:'该字体的字符映射格式不受支持。支持格式 4、12 和 13。',
      textSize:'文本最大为 2 MB。',csvColumns:'CSV 列数不一致或超过 60 列。',
      csvRows:'CSV 超过 30,000 行。',csvQuote:'CSV 引号格式无效。',csvHeader:'CSV 需要唯一且非空的表头和至少一行数据。',
      invalidUnicode:'文本包含未配对的 Unicode 代理项。',tooMany:'字符和语言组合超过 50,000 个，请拆分表格。',
      noText:'请先添加文本。',fontRequired:'请选择主字体。',loadError:'示例加载失败，请选择本地文件。',
      fileError:'无法读取文件，文本文件请使用 UTF-8。',changed:'检查期间输入已变化，请重新检查。',invalid:'请检查输入后重试。'
    }
  };
  let lang = 'en', example = null, report = null, names = [], page = 0, timer, revision = 0;
  const pageSize = 100;
  const t = key => words[lang][key] || words.en[key] || words[lang].invalid;
  const format = (key, values) => t(key).replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? ''));
  const number = n => n.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US');
  const status = (message = '', error = false) => {
    $('status').textContent = message; $('status').classList.toggle('error', error);
  };
  function localize() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $('language').textContent = lang === 'en' ? '中文' : 'English';
    $('language').lang = lang === 'en' ? 'zh-CN' : 'en';
    updateNames();
    if (lang && $('csv-text').value) updateColumns();
    if (report) render();
  }
  function invalidate() {
    revision++; report = null; $('results').hidden = true; status();
  }
  function updateNames() {
    for (let i = 0; i < 4; i++) {
      const file = $('font' + i).files[0];
      $('font-name' + i).textContent = example && example[i] ? example[i].name :
        file ? file.name : t(i === 0 ? 'required' : 'optional');
    }
    $('sample-note').hidden = !example;
  }
  function mode() { return document.querySelector('input[name=mode]:checked').value; }
  function switchMode() {
    $('csv-panel').hidden = mode() !== 'csv'; $('plain-panel').hidden = mode() !== 'text'; invalidate();
  }
  function updateColumns() {
    const key = $('key-column'), col = $('text-column'), oldKey = key.value, oldCol = col.value;
    key.replaceChildren(); col.replaceChildren(); key.disabled = col.disabled = true;
    try {
      const table = FontCoverage.parseCSV($('csv-text').value);
      table.headers.forEach((h, i) => key.add(new Option(h, String(i))));
      key.value = oldKey && Number(oldKey) < table.headers.length ? oldKey : '0';
      col.add(new Option(t('allColumns'), '-1'));
      table.headers.forEach((h, i) => { if (String(i) !== key.value && !h.startsWith('?')) col.add(new Option(h, String(i))); });
      if ([...col.options].some(o => o.value === oldCol)) col.value = oldCol;
      key.disabled = col.disabled = false;
    } catch (_) { key.add(new Option('—', '')); col.add(new Option('—', '')); }
  }
  function* entries() {
    if (mode() === 'text') {
      const text = $('plain-text').value;
      if (!text.trim()) throw new Error('noText');
      let line = 0;
      for (const s of text.split(/\r\n|\r|\n/)) yield {text:s, key:t('plainLabel'), line:++line, locale:'—'};
      return;
    }
    const table = FontCoverage.parseCSV($('csv-text').value);
    const key = Number($('key-column').value || '0'), selected = Number($('text-column').value || '-1');
    if (!Number.isInteger(key) || key < 0 || key >= table.headers.length || selected === key) throw new Error('csvHeader');
    const cols = selected < 0 ? table.headers.flatMap((h,i) => i !== key && !h.startsWith('?') ? [i] : []) : [selected];
    if (!cols.length || cols.some(i => i < 0 || i >= table.headers.length || i === key)) throw new Error('csvHeader');
    for (const row of table.rows) for (const i of cols) yield {
      text:row.cells[i], key:row.cells[key] || '—', line:row.line, locale:table.headers[i]
    };
  }
  async function readFonts() {
    const selected = [];
    let gap = false;
    for (let i = 0; i < 4; i++) {
      const file = $('font' + i).files[0], fixture = example && example[i];
      if (!file && !fixture) { gap = true; continue; }
      if (gap) throw new Error('needFont');
      const size = fixture ? fixture.bytes.byteLength : file.size;
      if (size > FontCoverage.MAX_FONT) throw new Error('fontSize');
      if (file && !/\.(ttf|otf)$/i.test(file.name)) throw new Error('fontFormat');
      const bytes = fixture ? fixture.bytes : await file.arrayBuffer();
      selected.push({name:fixture ? fixture.name : file.name, font:FontCoverage.parseFont(bytes)});
    }
    if (!selected.length) throw new Error('needFont');
    return selected;
  }
  async function run(ready = false) {
    $('run').disabled = true; $('sample').disabled = true;
    const started = revision;
    try {
      if (mode() === 'csv') updateColumns();
      const data = entries(), selected = await readFonts();
      if (started !== revision) throw new Error('changed');
      names = selected.map(x => x.name);
      report = FontCoverage.scan(data, selected.map(x => x.font));
      if (!report.occurrences) throw new Error('noText');
      page = 0; $('filter').value = 'issues'; $('search').value = '';
      $('results').hidden = false; render(); status(ready ? t('ready') : '');
    } catch (e) {
      report = null; $('results').hidden = true;
      status(words[lang][e.message] || t('invalid'), true);
    } finally { $('run').disabled = false; $('sample').disabled = false; }
  }
  function providerName(i) {
    return i < 0 ? t('missingLabel') : (i === 0 ? t('primaryLabel') : t('fallbackLabel') + ' ' + i) + ' · ' + names[i];
  }
  function render() {
    if (!report) return;
    $('unique').textContent = number(report.unique);
    $('missing').textContent = number(report.missing);
    $('fallback').textContent = number(report.fallback);
    $('summary').textContent = format('summary', {n:number(report.occurrences),i:number(report.ignored)});
    const filter = $('filter').value, query = $('search').value.trim().toLowerCase();
    const rows = report.rows.filter(r => {
      if (filter === 'issues' && r.provider === 0 || filter === 'missing' && r.provider >= 0) return false;
      return !query || [r.char, FontCoverage.codepoint(r.cp), r.locale, ...r.locations].join(' ').toLowerCase().includes(query);
    });
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    page = Math.min(page, pages - 1);
    const body = $('rows'); body.replaceChildren();
    for (const r of rows.slice(page * pageSize, (page + 1) * pageSize)) {
      const tr = document.createElement('tr');
      const values = [r.char, FontCoverage.codepoint(r.cp), r.locale, providerName(r.provider), number(r.count), r.locations.join(' · ')];
      values.forEach((v, i) => {
        const td = document.createElement('td'); td.textContent = v;
        if (i === 0) td.className = 'glyph';
        if (i === 3) td.className = r.provider < 0 ? 'missing' : r.provider > 0 ? 'fallback' : '';
        tr.append(td);
      });
      body.append(tr);
    }
    if (!rows.length) {
      const td = document.createElement('td'), tr = document.createElement('tr');
      td.colSpan = 6; td.textContent = t('noRows'); tr.append(td); body.append(tr);
    }
    $('page').textContent = format('page',{a:page + 1,b:pages,n:number(rows.length)});
    $('prev').disabled = page === 0; $('next').disabled = page + 1 >= pages;
  }
  $('language').addEventListener('click', () => { lang = lang === 'en' ? 'zh' : 'en'; localize(); });
  for (let i = 0; i < 4; i++) $('font' + i).addEventListener('change', () => { example = null; updateNames(); invalidate(); });
  document.querySelectorAll('input[name=mode]').forEach(el => el.addEventListener('change', switchMode));
  $('csv-text').addEventListener('input', () => {
    invalidate(); clearTimeout(timer); timer = setTimeout(updateColumns, 250);
  });
  $('plain-text').addEventListener('input', invalidate);
  $('key-column').addEventListener('change', () => { updateColumns(); invalidate(); });
  $('text-column').addEventListener('change', invalidate);
  $('csv-file').addEventListener('change', async () => {
    const file = $('csv-file').files[0]; if (!file) return;
    invalidate(); const started = revision;
    try {
      if (file.size > FontCoverage.MAX_TEXT) throw new Error('textSize');
      const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if (started !== revision) return;
      $('csv-text').value = text; updateColumns();
    } catch (e) { status(t(e.message === 'textSize' ? 'textSize' : 'fileError'), true); }
  });
  $('sample').addEventListener('click', async () => {
    $('sample').disabled = true; const started = revision;
    try {
      const files = ['ExampleLatin.ttf','ExampleFallback.ttf'];
      const loaded = await Promise.all(files.map(async name => {
        const response = await fetch('./' + name, {cache:'no-store'});
        if (!response.ok) throw new Error('loadError');
        return {name, bytes:await response.arrayBuffer()};
      }));
      if (started !== revision) throw new Error('changed');
      for (let i = 0; i < 4; i++) $('font' + i).value = '';
      example = loaded; updateNames(); $('csv-file').value = '';
      $('csv-text').value = 'key,en,fr,ja\nmenu.play,Play,Jouer,遊ぶ\nmenu.settings,Settings,Paramètres,設定\nreward,Bonus,Bonus ñ,🚀';
      document.querySelector('input[name=mode][value=csv]').checked = true;
      switchMode(); updateColumns(); await run(true);
    } catch (e) { status(t(e.message === 'changed' ? 'changed' : 'loadError'), true); }
    finally { $('sample').disabled = false; }
  });
  $('clear').addEventListener('click', () => {
    example = null; for (let i = 0; i < 4; i++) $('font' + i).value = '';
    $('csv-file').value = $('csv-text').value = $('plain-text').value = '';
    updateNames(); updateColumns(); invalidate();
  });
  $('run').addEventListener('click', () => run());
  $('filter').addEventListener('change', () => { page = 0; render(); });
  $('search').addEventListener('input', () => { page = 0; render(); });
  $('prev').addEventListener('click', () => { if (page) page--; render(); });
  $('next').addEventListener('click', () => { page++; render(); });
  $('export').addEventListener('click', () => {
    if (!report) return;
    const blob = new Blob(['\uFEFF',FontCoverage.reportCSV(report,names)],{type:'text/csv;charset=utf-8'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'game-font-coverage.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  localize(); updateColumns();
})();
