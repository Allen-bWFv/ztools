(function(root,factory){
  if(typeof module==='object' && module.exports) module.exports=factory(require('./monthly-core.js'));
  else root.CreatorRecoup=factory(root.MonthlySplit);
})(typeof globalThis==='object'?globalThis:this,function(core){
  'use strict';
  const currencies=['USD','EUR','GBP','CAD','AUD','CNY','SGD','HKD','NZD'];
  function name(value){
    const s=String(value).trim();
    if(!s || s.length>100 || /[\x00-\x1f\x7f]/.test(s)) throw Error('Enter a valid recipient name.');
    return s;
  }
  function table(text,required){
    const parsed=core.csv(text);
    if(parsed.headers.length!==required.length || required.some(h=>!parsed.headers.includes(h)))
      throw Error('Required columns: '+required.join(',')+'.');
    return parsed.rows.map(row=>required.map(h=>row[parsed.headers.indexOf(h)]));
  }
  function calculate(input){
    const currency=String(input.currency).toUpperCase();
    if(!currencies.includes(currency)) throw Error('Choose a supported currency.');
    const recipient=name(input.recipient), advance=core.cents(input.advance), rate=core.cents(input.rate);
    if(advance<=0n) throw Error('The initial advance must be greater than zero.');
    if(rate<=0n || rate>10000n) throw Error('Recovery percent must be greater than 0 and at most 100.');
    const seen=new Set();
    const months=table(input.months,['month','net']).map(([m,n])=>{
      const month=core.month(m),net=core.cents(n);
      if(seen.has(month)) throw Error('Duplicate month: '+month+'.');
      if(net<0n) throw Error('Negative net in '+month+'. Review refunds and loss carryover manually.');
      seen.add(month);return {month,net};
    }).sort((a,b)=>a.month.localeCompare(b.month));
    if(months.length>120) throw Error('Use at most 120 months.');
    const people=[];const names=new Set();
    for(const [n,p] of table(input.shares,['collaborator','percent'])){
      const person=name(n),percent=core.cents(p),key=person.toLowerCase();
      if(names.has(key)) throw Error('Duplicate collaborator: '+person+'.');
      if(percent<=0n || percent>10000n) throw Error('Each share must be greater than 0 and at most 100.');
      names.add(key);people.push({name:person,percent});
    }
    if(people.length>20 || people.reduce((sum,p)=>sum+p.percent,0n)!==10000n)
      throw Error('Up to 20 collaborator shares must total 100%.');
    let balance=advance;
    return months.map(({month,net})=>{
      const opening=balance,limit=net*rate/10000n,recovery=limit<balance?limit:balance;
      balance-=recovery;
      const distributable=net-recovery;
      return {month,currency,net,opening,recovery,balance,recipient,distributable,
        parts:core.allocate(distributable,people)};
    });
  }
  function exportCSV(rows){
    const data=[['month','currency','type','recipient','net','opening_advance','recovery','closing_advance','allocation']];
    for(const r of rows){
      data.push([r.month,r.currency,'recovery',r.recipient,core.money(r.net),core.money(r.opening),
        core.money(r.recovery),core.money(r.balance),'']);
      for(const p of r.parts) data.push([r.month,r.currency,'allocation',p.name,'','','','',core.money(p.amount)]);
    }
    return data.map((row,i)=>row.map((v,j)=>{
      let s=String(v);
      if((i===0 || j===3) && /^[\s]*[=+\-@\t\r]/.test(s)) s="'"+s;
      return '"'+s.replace(/"/g,'""')+'"';
    }).join(',')).join('\r\n')+'\r\n';
  }
  return {calculate,exportCSV,currencies};
});
