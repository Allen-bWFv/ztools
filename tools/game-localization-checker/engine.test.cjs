const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const L = require('./engine.cjs');
const rows = values => values.map(([key,value],i)=>({key,value,line:i+1}));
function compare(a,b,options) {
  return L.analyze({name:'en',rows:rows(a)},[{name:'target',rows:rows(b)}],options);
}
const codes = result => result.findings.map(x=>x.code);
test('Godot contexts distinguish identical source keys and still catch true duplicates',()=>{
  const table=L.parseCSV('en,?context,fr\nLetter,Alphabet,Lettre\nLetter,Message,Courrier\n');
  const check=t=>L.analyze({name:'en',rows:L.csvRows(t,0,0)},[{name:'fr',rows:L.csvRows(t,0,2)}],{unchanged:false});
  assert.equal(check(table).errors,0);
  assert.notEqual(L.csvRows(table,0,0)[0].key,L.csvRows(table,0,0)[1].key);
  const duplicate=L.parseCSV('en,?context,fr\nLetter,Alphabet,Lettre\nLetter,Alphabet,Autre\n');
  assert.ok(codes(check(duplicate)).includes('duplicate_key'));
  const spaces=L.parseCSV('en,?context,fr\n Letter,Alphabet,Lettre\n,Message,Courrier\n');
  assert.ok(codes(check(spaces)).includes('space_key'));
  assert.ok(codes(check(spaces)).includes('blank_key'));
  const placeholders=L.parseCSV('en,?context,fr\nHP: %d,HUD,PV : %s\n');
  assert.ok(codes(check(placeholders)).includes('placeholders'));
});
test('CSV mappings reject unsupported plural rows and invalid context columns',()=>{
  const plural=L.parseCSV('en,?plural,fr\nOne,Many,Un\n');
  assert.throws(()=>L.csvRows(plural,0,2),/\?plural/);
  const context=L.parseCSV('en,?context,fr\nLetter,Alphabet,Lettre\n');
  assert.throws(()=>L.csvRows(context,1,2),/\?context/);
  assert.throws(()=>L.csvRows(context,0,1),/\?context/);
  const duplicate=L.parseCSV('en,?context,?context,fr\nLetter,A,B,Lettre\n');
  assert.throws(()=>L.csvRows(duplicate,0,3),/\?context/);
  const plain=L.parseCSV('key,en,fr\nx,Hello,Bonjour\n');
  assert.deepEqual(L.csvRows(plain,0,2),[{key:'x',value:'Bonjour',line:2}]);
});
test('release comparison flags only unchanged translations for edited source keys',()=>{
  const current=L.parseCSV('key,en,fr\nshop,Item shop,Boutique\nplay,Play now,Jouer maintenant\nnew,New,Nouveau\nempty,New text,\n');
  const old=L.parseCSV('fr,key,en\nBoutique,shop,Shop\nJouer,play,Play\nAncien,removed,Old\n,empty,Old text\n');
  const columns=t=>({source:{name:'en',rows:L.csvRows(t,0,1)},targets:[{name:'fr',rows:L.csvRows(t,0,2)}]});
  const data=columns(current), previous=L.previousCSV(current,old,0,1,[2]);
  const result=L.analyze(data.source,data.targets,{previous,unchanged:false});
  const changes=result.findings.filter(f=>f.code==='source_changed');
  assert.deepEqual(changes.map(f=>f.key),['shop']);
  assert.deepEqual(changes[0].detail,{previousSource:'Shop',currentSource:'Item shop'});
  const duplicate=L.parseCSV('key,en,fr\nshop,Shop,Boutique\nshop,Store,Boutique\n');
  assert.throws(()=>L.analyze(data.source,data.targets,{previous:L.previousCSV(current,duplicate,0,1,[2])}),/duplicate keys/);
  assert.throws(()=>L.previousCSV(current,L.parseCSV('key,en,de\nx,A,B\n'),0,1,[2]),/headers/);
  const context=L.parseCSV('key,?context,en,fr\nx,A,New,Nouveau\nx,B,New,Autre\n');
  assert.throws(()=>L.previousCSV(context,L.parseCSV('key,en,fr\nx,Old,Nouveau\n'),0,2,[3]),/context/);
});
test('CSV handles BOM, CRLF, quoted delimiters and multiline values',()=>{
  const x=L.parseCSV('\uFEFFkeys,en,fr\r\nhello,"Hello, ""friend""\r\nagain","Salut"\r\nnext,A,B\r\n');
  assert.deepEqual(x.headers,['keys','en','fr']);
  assert.equal(x.records[0].cells[1],'Hello, "friend"\nagain');
  assert.equal(x.records[1].line,4);
});
test('CSV detects tab and semicolon and supports an empty Godot corner',()=>{
  assert.equal(L.parseCSV('key\ten\tfr\nx\tA\tB').separator,'\t');
  assert.equal(L.parseCSV('keys;en;fr\nx;A;B').separator,';');
  assert.equal(L.parseCSV(',en,fr\nx,A,B').headers[0],'Key (column 1)');
});
test('malformed CSV and JSON are rejected',()=>{
  assert.throws(()=>L.parseCSV('key,en,fr\nx,"unterminated,hi'));
  assert.throws(()=>L.parseCSV('key,en,fr\nx,A'));
  assert.throws(()=>L.parseCSV('key,en,fr\nx,A"Q,B'));
  assert.throws(()=>L.parseJSON('{"a":{"nested":"value"}}'));
  assert.throws(()=>L.parseJSON('{"a":"value",}'));
  assert.throws(()=>L.parseJSON('{"a":123}'));
  assert.throws(()=>L.parseJSON('{"a":"value"} trailing'));
});
test('JSON preserves duplicate keys and escaped strings',()=>{
  const x=L.parseJSON('{\n"a":"One",\n"a":"Two",\n"quote":"A \\"word\\""\n}');
  assert.equal(x.length,3);assert.equal(x[1].line,3);assert.equal(x[2].value,'A "word"');
});
test('finds structural errors, keeps duplicates out of comparisons',()=>{
  const r=compare([['a','A'],['b','B'],['c','C'],['dup','D'],['dup','E'],[' ','Z']],
    [['a',''],['c','C'],['dup','X'],['extra','Z']]);
  for(const code of ['blank_key','duplicate_key','empty_value','missing_key','extra_key','unchanged'])assert.ok(codes(r).includes(code),code);
  assert.equal(r.findings.filter(x=>x.code==='duplicate_key').length,2);
});
test('compares named, numbered and printf placeholders',()=>{
  assert.equal(compare([['a','{name}: {0}']], [['a','{0}: {name}']]).errors,0);
  assert.equal(compare([['a','%s has %d']], [['a','%2$d belongs to %1$s']]).errors,0);
  assert.ok(codes(compare([['a','%s has %d']], [['a','%d has %s']])).includes('placeholders'));
  assert.ok(codes(compare([['a','{count}']], [['a','{counts}']])).includes('placeholders'));
  assert.equal(compare([['a','100%%']], [['a','100%%']]).errors,0);
  assert.equal(compare([['a','%(name)s']], [['a','%(name)s']]).errors,0);
});
test('plural and mixed printf require manual review',()=>{
  assert.ok(codes(compare([['a','{n, plural, one {# item} other {# items}}']], [['a','{n}']])).includes('manual_format'));
  assert.ok(codes(compare([['a','%1$s %d']], [['a','%1$s %d']])).includes('manual_format'));
});
test('double braces are opt-in',()=>{
  assert.equal(compare([['a','{{name}}']], [['a','{{user}}']]).errors,0);
  assert.ok(codes(compare([['a','{{name}}']], [['a','{{user}}']],{doubleBraces:true})).includes('placeholders'));
});
test('checks supported rich text and nesting without interpreting markup',()=>{
  assert.ok(codes(compare([['a','<b>Hi</b>']], [['a','Salut']])).includes('rich_tags'));
  assert.ok(codes(compare([['a','<b><i>Hi</i></b>']], [['a','<b><i>Hi</b></i>']])).includes('broken_tags'));
  assert.equal(compare([['a','[b]Hi[/b]']], [['a','[b]Salut[/b]']]).errors,0);
  assert.equal(compare([['a','<sprite name="x">']], [['a','<sprite name="x">']]).errors,0);
});
test('BBCode links with a trailing slash still require a closing tag', () => {
  const source = '[url=https://example.com/guide/][b]Guide[/b][/url]';
  const target = '[url=https://example.com/guide/][b]Guide du jeu[/b][/url]';
  assert.equal(compare([['guide', source]], [['guide', target]]).errors, 0);
  const unclosed = target.replace('[/url]', '');
  assert.ok(codes(compare([['guide', source]], [['guide', unclosed]])).includes('broken_tags'));
});
test('escaped square brackets do not become unclosed tags',()=>{
  const r=compare([['a','Hold [accent][[B][] and drag']], [['a','按住 [accent][[B][] 拖动']]);
  assert.equal(r.errors,0);
  assert.equal(L.tags('[[b]').broken,false);
  assert.equal(L.tags('[[[b]text[/b]').broken,false);
  assert.ok(L.tags('[b]text').broken);
});

test('reviews TextMesh Pro sprite and link identifiers without comparing styling',()=>{
  const review=(a,b)=>compare([['x',a]],[['x',b]]);
  assert.ok(codes(review('<sprite name="coin">','<sprite name="heart">')).includes('rich_identity'));
  assert.ok(codes(review('<link="quest_1">Go</link>','<link=quest_2>去</link>')).includes('rich_identity'));
  assert.equal(review('<link="quest_1">Go</link>','<link=quest_1>去</link>').warnings,0);
  assert.equal(review('<sprite=01>','<sprite index=1 tint=1>').warnings,0);
  assert.equal(review('<sprite="ui" name="coin">','<sprite="ui" name="coin" color=#fff>').warnings,0);
  assert.ok(codes(review('<sprite="ui" index=1>','<sprite="other" index=1>')).includes('rich_identity'));
  assert.equal(review('<b>Hi</b>','<b>你好</b>').warnings,0);
  assert.ok(codes(review('<sprite name="coin">','')).includes('empty_value'));
});
test('identical text can be suppressed and exports neutralize formulas',()=>{
  assert.equal(compare([['a','Brand']], [['a','Brand']],{unchanged:false}).warnings,0);
  assert.equal(L.csvCell('=1+1'),'"\'=1+1"');
  assert.equal(L.csvCell('  @SUM(A1)'),'"\'  @SUM(A1)"');
  assert.equal(L.csvCell('a,"b"'),'"a,""b"""');
});
test('downloadable examples produce the documented findings',()=>{
  const godot=L.parseCSV(fs.readFileSync(path.join(__dirname,'examples/godot.csv'),'utf8'));
  const mk=i=>rows(godot.records.map(r=>[r.cells[0],r.cells[i]]));
  const r=L.analyze({name:'en',rows:mk(1)},[{name:'zh',rows:mk(2)},{name:'fr',rows:mk(3)}]);
  assert.equal(r.errors,2);
  const source=L.parseJSON(fs.readFileSync(path.join(__dirname,'examples/source.json'),'utf8'));
  const target=L.parseJSON(fs.readFileSync(path.join(__dirname,'examples/zh-CN.json'),'utf8'));
  assert.equal(L.analyze({name:'en',rows:source},[{name:'zh',rows:target}]).errors,3);
});
test('large reports count all findings and retain errors first',()=>{
  const a=Array.from({length:6000},(_,i)=>['k'+i,'Same']);
  const b=a.slice(0,-1);
  const r=compare(a,b);
  assert.equal(r.errors,1);assert.equal(r.warnings,5999);
  assert.equal(r.findings.length,5000);assert.equal(r.findings[0].code,'missing_key');assert.ok(r.truncated);
});
