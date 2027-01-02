#!/usr/bin/env node
'use strict';
const fs=require('node:fs'), path=require('node:path');
const core=require('./payout-core.cjs');

function run(args) {
  const keys=['--input','--currency','--received','--out-dir'], opts=Object.create(null);
  for(let i=0;i<args.length;i+=2){
    const k=args[i],v=args[i+1];
    if(!keys.includes(k)||!v||v.startsWith('--')||opts[k]) throw Error('Use --input FILE --currency CODE --received AMOUNT --out-dir NEW_DIRECTORY.');
    opts[k]=v;
  }
  if(keys.some(k=>!opts[k]))throw Error('Use --input FILE --currency CODE --received AMOUNT --out-dir NEW_DIRECTORY.');
  const st=fs.statSync(opts['--input']);
  if(!st.isFile()||st.size>1000000)throw Error('Input must be a regular CSV file of at most 1 MB.');
  const bytes=fs.readFileSync(opts['--input']);
  if(bytes.length!==st.size)throw Error('Input changed while reading.');
  const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const result=core.calculate(text,opts['--currency'],opts['--received']);
  const dir=path.resolve(opts['--out-dir']);
  fs.mkdirSync(dir); // Refuse an existing output directory.
  fs.writeFileSync(path.join(dir,'audit.csv'),core.exportCSV(result),{encoding:'utf8',flag:'wx'});
  fs.writeFileSync(path.join(dir,'monthly-input.csv'),core.exportCSV(result,true),{encoding:'utf8',flag:'wx'});
  return {rows:result.parts.length,currency:result.currency};
}
if(require.main===module){
  try{const r=run(process.argv.slice(2));process.stdout.write(`Wrote ${r.rows} ${r.currency} rows to a new output directory.\n`);}
  catch(e){process.stderr.write(e.message+'\n');process.exitCode=1;}
}
module.exports={run};
