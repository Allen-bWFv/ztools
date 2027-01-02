(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.FolderMerge=api;
})(globalThis,function(){
  'use strict';
  const enc=new TextEncoder(), dec=new TextDecoder('utf-8',{fatal:true});
  const MAX={files:20,file:10*1024*1024,total:20*1024*1024,zip:64*1024*1024,
    entry:24*1024*1024,entries:500,sheets:20,rows:30000,cols:128,cells:300000,chars:20000000};
  const fail=message=>{throw Error(message);};
  const norm=s=>String(s).trim().toLocaleLowerCase('en-US');
  const table=Uint32Array.from({length:256},(_,n)=>{
    let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;
  });
  function crc32(bytes){
    let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;
  }
  function decodeText(bytes){
    const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
    if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le',{fatal:true}).decode(b);
    if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be',{fatal:true}).decode(b);
    return dec.decode(b);
  }
  function parseCsv(text,delimiter=',',limit=Infinity){
    if(![',',';','\t'].includes(delimiter))fail('Unsupported text delimiter.');
    const rows=[];let row=[],field='',quoted=false,after=false,started=false;
    const pushField=()=>{row.push(field);field='';after=false;if(row.length>MAX.cols)fail('Too many columns.');};
    const pushRow=()=>{pushField();rows.push(row);row=[];started=false;if(rows.length>MAX.rows+1)fail('Too many rows.');};
    for(let i=0;i<text.length;i++){
      const c=text[i];started=true;
      if(quoted){
        if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;after=true;}}
        else field+=c;
      }else if(c===delimiter){pushField();}
      else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();if(rows.length>=limit)return rows;}
      else if(c==='"'&&!field&&!after){quoted=true;}
      else if(after||c==='"')fail('Malformed CSV quoting.');
      else field+=c;
    }
    if(quoted)fail('Unclosed CSV quote.');
    if(started||row.length||field)pushRow();
    return rows;
  }
  function detectDelimiter(text){
    const possible=[];
    for(const delimiter of [',',';','\t']){
      try{
        const rows=parseCsv(text,delimiter,1).filter(row=>row.some(value=>value!==''));
        if(rows.length&&rows[0].length>1)possible.push(delimiter);
      }catch(_){ /* A different delimiter may make the quoting valid. */ }
    }
    if(possible.length>1)fail('Ambiguous text delimiter. Choose comma, semicolon or tab in the settings.');
    return possible[0]??',';
  }
  function zipIndex(input){
    const b=input instanceof Uint8Array?input:new Uint8Array(input),v=new DataView(b.buffer,b.byteOffset,b.byteLength);
    const u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
    let end=-1;
    for(let p=b.length-22;p>=Math.max(0,b.length-65557);p--)
      if(u32(p)===0x06054b50&&p+22+u16(p+20)===b.length){end=p;break;}
    if(end<0)fail('Invalid XLSX ZIP directory.');
    if(u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))fail('Multi-volume ZIP is unsupported.');
    const count=u16(end+10),size=u32(end+12),offset=u32(end+16);
    if(count>MAX.entries||count===65535||offset+size!==end)fail('Unsupported or excessive ZIP directory.');
    const entries=new Map();let p=offset,total=0;
    for(let i=0;i<count;i++){
      if(p+46>end||u32(p)!==0x02014b50)fail('Invalid ZIP entry.');
      const flags=u16(p+8),method=u16(p+10),crc=u32(p+16),packed=u32(p+20),length=u32(p+24),
        nl=u16(p+28),el=u16(p+30),cl=u16(p+32),local=u32(p+42);
      if(p+46+nl+el+cl>end||flags&1||![0,8].includes(method)||length>MAX.entry||
          packed>b.length||local+30>b.length)fail('Unsupported or excessive ZIP entry.');
      const name=dec.decode(b.slice(p+46,p+46+nl));
      if(!name||name.includes('\\')||name.startsWith('/')||name.split('/').includes('..')||entries.has(name))
        fail('Unsafe or duplicate ZIP entry.');
      total+=length;if(total>MAX.zip)fail('Expanded workbook exceeds the size limit.');
      entries.set(name,{flags,method,crc,packed,length,local});p+=46+nl+el+cl;
    }
    if(p!==end)fail('Invalid ZIP directory size.');
    async function read(name){
      const e=entries.get(name);if(!e)fail('Workbook part missing: '+name);
      const l=e.local;
      if(u32(l)!==0x04034b50||u16(l+8)!==e.method)fail('Invalid ZIP local header.');
      const start=l+30+u16(l+26)+u16(l+28);
      if(start+e.packed>offset)fail('Invalid compressed data bounds.');
      const data=b.slice(start,start+e.packed);
      let result;
      if(e.method===0)result=data;
      else{
        if(typeof DecompressionStream==='undefined')fail('This browser lacks native ZIP decompression.');
        let stream;
        try{stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}
        catch(_){fail('This browser lacks native ZIP decompression.');}
        const reader=stream.getReader(),parts=[];let n=0;
        try{for(;;){const {done,value}=await reader.read();if(done)break;
          n+=value.length;if(n>e.length||n>MAX.entry){await reader.cancel();fail('Expanded ZIP entry exceeds its declared size.');}
          parts.push(value);
        }}catch(err){fail('Cannot decompress workbook: '+err.message);}
        result=new Uint8Array(n);let pos=0;for(const part of parts){result.set(part,pos);pos+=part.length;}
      }
      if(result.length!==e.length||crc32(result)!==e.crc)fail('Workbook ZIP integrity check failed.');
      return result;
    }
    return {entries,read};
  }
  function xml(bytes){
    const text=dec.decode(bytes);
    if(/<!DOCTYPE|<!ENTITY/i.test(text))fail('XML declarations with entities are unsupported.');
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.getElementsByTagName('parsererror').length)fail('Invalid workbook XML.');
    return doc;
  }
  const all=(n,name)=>Array.from(n.getElementsByTagNameNS('*',name));
  const child=(n,name)=>Array.from(n.children||[]).find(x=>x.localName===name);
  function targetPath(target){
    const raw=target.startsWith('/')?target.slice(1):'xl/'+target;
    const parts=[];
    for(const s of raw.split('/')){if(s==='..'){if(!parts.length)fail('Unsafe workbook relationship.');parts.pop();}
      else if(s&&s!=='.')parts.push(s);}
    const result=parts.join('/');if(!result.startsWith('xl/'))fail('Unsafe workbook relationship.');
    return result;
  }
  function columnNumber(ref){
    const m=/^([A-Z]+)[1-9]\d*$/.exec(ref||'');if(!m)fail('Invalid cell reference.');
    let n=0;for(const c of m[1]){n=n*26+c.charCodeAt(0)-64;if(n>MAX.cols)fail('Too many workbook columns.');}
    return n-1;
  }
  async function readXlsx(bytes){
    const zip=zipIndex(bytes);
    const book=xml(await zip.read('xl/workbook.xml'));
    const rel=xml(await zip.read('xl/_rels/workbook.xml.rels'));
    const rels=new Map(all(rel,'Relationship').filter(r=>r.getAttribute('TargetMode')!=='External')
      .map(r=>[r.getAttribute('Id'),targetPath(r.getAttribute('Target')||'')]));
    let shared=[];
    if(zip.entries.has('xl/sharedStrings.xml')){
      const ss=xml(await zip.read('xl/sharedStrings.xml'));
      shared=all(ss,'si').map(si=>all(si,'t').filter(t=>t.parentElement?.localName!=='rPh').map(t=>t.textContent).join(''));
    }
    const sheets=[],sheetNodes=all(book,'sheet');let cells=0,chars=0,rowCount=0;
    if(sheetNodes.length>MAX.sheets)fail('Too many workbook sheets.');
    for(const s of sheetNodes){
      const name=s.getAttribute('name')||'Sheet';
      if(s.getAttribute('state')&&s.getAttribute('state')!=='visible'){sheets.push({name,rows:null});continue;}
      const rid=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id');
      const path=rels.get(rid);if(!path)fail('Missing worksheet relationship.');
      const sheet=xml(await zip.read(path)),rows=[];
      for(const r of all(sheet,'row')){
        if(++rowCount>MAX.rows+MAX.sheets)fail('Too many workbook rows.');
        const number=Number(r.getAttribute('r'))||rows.length+1,values=[];
        if(!Number.isSafeInteger(number)||number<1||number>1048576)fail('Invalid worksheet row.');
        for(const c of Array.from(r.children).filter(x=>x.localName==='c')){
          if(++cells>MAX.cells)fail('Too many workbook cells.');
          const col=columnNumber(c.getAttribute('r')),type=c.getAttribute('t'),f=child(c,'f'),v=child(c,'v');
          let value='';
          if(f){if(!f.textContent)fail('Shared formulas without a formula definition are unsupported.');value='='+f.textContent;}
          else if(type==='s'){const i=Number(v?.textContent);if(!Number.isInteger(i)||i<0||i>=shared.length)fail('Invalid shared string.');value=shared[i];}
          else if(type==='inlineStr')value=all(c,'t').map(t=>t.textContent).join('');
          else if(type==='b')value=v?.textContent==='1'?'true':'false';
          else value=v?.textContent||'';
          chars+=value.length;
          if(value.length>32767||chars>MAX.chars)fail('Workbook text exceeds the size limit.');
          if(values[col]!==undefined)fail('Duplicate worksheet cell.');
          values[col]=value;
        }
        rows.push({number,values});if(rows.length>MAX.rows+1)fail('Too many workbook rows.');
      }
      sheets.push({name,rows});
    }
    return sheets;
  }
  function mappingObject(raw){
    if(raw===null||typeof raw!=='object'||Array.isArray(raw))fail('Mapping must be a JSON object.');
    const map=new Map(),canonical=new Set(),reserved=new Set(['_source_file','_source_sheet','_source_row']);
    for(const [a,b] of Object.entries(raw)){
      if(typeof b!=='string'||!norm(a)||!norm(b)||reserved.has(norm(a))||reserved.has(norm(b)))fail('Invalid mapping name.');
      const k=norm(a),v=b.trim();if(map.has(k)&&map.get(k)!==v)fail('Conflicting mapping aliases.');
      map.set(k,v);canonical.add(norm(v));
    }
    for(const v of Array.from(map.values())){
      if(map.has(norm(v))&&norm(map.get(norm(v)))!==norm(v))fail('Mapping chains are unsupported.');
      if(!map.has(norm(v)))map.set(norm(v),v);
    }
    return {map,canonical,reserved};
  }
  async function mergeFiles(files,rawMapping={},dedupe=true,textDelimiter='auto'){
    if(!files.length||files.length>MAX.files)fail('Choose 1–20 CSV or XLSX files.');
    if(files.some(f=>f.size>MAX.file)||files.reduce((a,f)=>a+f.size,0)>MAX.total)fail('Input size limit exceeded.');
    const {map,canonical,reserved}=mappingObject(rawMapping);
    const columns=[],index=new Map(),seen=new Map(),output=[];
    const report={files:[],warnings:[],duplicates:[],inputRows:0,outputRows:0,deduplication:dedupe};
    let cellCount=0,charCount=0;
    const sorted=Array.from(files).sort((a,b)=>norm(a.name).localeCompare(norm(b.name),'en')||a.name.localeCompare(b.name,'en'));
    for(const file of sorted){
      const ext=file.name.split('.').pop().toLowerCase(),bytes=new Uint8Array(await file.arrayBuffer());
      let sheets;
      if(ext==='csv'||ext==='tsv'){
        const text=decodeText(bytes),delimiter=ext==='tsv'?'\t':textDelimiter==='auto'?detectDelimiter(text):textDelimiter;
        sheets=[{name:'',rows:parseCsv(text,delimiter).map((values,i)=>({number:i+1,values}))}];
      }
      else if(ext==='xlsx')sheets=await readXlsx(bytes);
      else fail(file.name+': only CSV, TSV and XLSX are supported.');
      for(const sheet of sheets){
        if(!sheet.rows){report.warnings.push(file.name+': skipped hidden sheet '+sheet.name);continue;}
        if(!sheet.rows.length){report.warnings.push(file.name+': empty sheet '+sheet.name);continue;}
        const header=Array.from(sheet.rows[0].values,v=>v??'');
        while(header.length&&header.at(-1)==='')header.pop();
        if(!header.length||header.length>MAX.cols||header.some(v=>!norm(v)))fail(file.name+': blank or excessive header.');
        const names=header.map(v=>map.get(norm(v))??String(v).trim()),keys=names.map(norm);
        if(new Set(keys).size!==keys.length||keys.some(k=>reserved.has(k)))fail(file.name+': duplicate or reserved header.');
        const ids=names.map((name,i)=>{
          const k=keys[i];
          if(!index.has(k)){if(columns.length>=MAX.cols)fail('Combined columns exceed limit.');index.set(k,columns.length);columns.push(name);}
          if(map.size&&!canonical.has(k))report.warnings.push(file.name+': unmapped column '+name);
          return index.get(k);
        });
        let localRows=0;
        for(const {number,values} of sheet.rows.slice(1)){
          if(values.slice(header.length).some(v=>v!==''&&v!=null))fail(file.name+': data beyond header at row '+number);
          const data=ids.map((id,i)=>[id,String(values[i]??'')]);
          charCount+=data.reduce((n,[,v])=>n+v.length,0);
          if(charCount>MAX.chars||data.some(([,v])=>v.length>32767))fail('Combined text exceeds Excel or tool limits.');
          if(!data.some(([,v])=>v!==''))continue;
          cellCount+=data.length;if(cellCount>MAX.cells)fail('Combined cell limit exceeded.');
          if(++report.inputRows>MAX.rows)fail('Combined row limit exceeded.');
          localRows++;
          const signature=JSON.stringify(data.filter(([,v])=>v!=='').sort((a,b)=>a[0]-b[0]));
          const origin=[file.name,sheet.name,number];
          if(dedupe&&seen.has(signature)){report.duplicates.push({source:origin,first:seen.get(signature)});continue;}
          if(dedupe)seen.set(signature,origin);
          output.push({data,origin});
        }
        report.files.push({file:file.name,sheet:sheet.name,rows:localRows});
      }
    }
    if(!columns.length)fail('No visible data headers found.');
    report.columns=[...columns,'_source_file','_source_sheet','_source_row'];
    report.outputRows=output.length;
    return {columns,output,report};
  }
  function xmlText(s){
    s=String(s);
    if(s.length>32767||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(s)||
       /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s))fail('A cell contains invalid Excel text.');
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/\r/g,'&#13;');
  }
  function makeZip(parts){
    const chunks=[],central=[];let offset=0,centralSize=0;
    const block=n=>new Uint8Array(n);
    for(const [name,content] of Object.entries(parts)){
      const filename=enc.encode(name),data=typeof content==='string'?enc.encode(content):content,crc=crc32(data);
      const local=block(30+filename.length),lv=new DataView(local.buffer);
      lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);
      lv.setUint16(12,33,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);
      lv.setUint32(22,data.length,true);lv.setUint16(26,filename.length,true);local.set(filename,30);
      const c=block(46+filename.length),cv=new DataView(c.buffer);
      cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);
      cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);
      cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,filename.length,true);
      cv.setUint32(42,offset,true);c.set(filename,46);
      chunks.push(local,data);central.push(c);offset+=local.length+data.length;centralSize+=c.length;
    }
    const end=block(22),v=new DataView(end.buffer);
    v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);
    v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
    return new Blob([...chunks,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  }
  function colName(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;}
  function writeXlsx(result){
    const lines=[];
    const add=values=>{
      const row=lines.length+1;
      lines.push('<row r="'+row+'">'+values.map((v,i)=>'<c r="'+colName(i)+row+'" t="inlineStr"><is><t xml:space="preserve">'+
        xmlText(v)+'</t></is></c>').join('')+'</row>');
    };
    add(result.report.columns);
    for(const {data,origin} of result.output){
      const row=Array(result.columns.length).fill('');for(const [i,v] of data)row[i]=v;
      add([...row,...origin]);
    }
    const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    return makeZip({
      '[Content_Types].xml':'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':'<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="'+ns+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Merged" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml':'<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="'+ns+'"><sheetData>'+lines.join('')+'</sheetData></worksheet>'
    });
  }
  return {MAX,crc32,decodeText,parseCsv,detectDelimiter,zipIndex,readXlsx,mergeFiles,writeXlsx,makeZip};
});
