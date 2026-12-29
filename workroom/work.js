'use strict';
const $ = id => document.getElementById(id);
const examples={
 production:['Can we print the museum flyers by tomorrow and cover our costs?', {quantity:720,output:120,setup:30,available:7,fee:680,unit_cost:'0.52',setup_cost:45,dispatch:35}, 'Try reducing the available time to 6 hours.'],
 rate:['Can I take this photography booking and protect my hourly rate?', {fee:950,on_site:3,finishing:4,travel:2,support:90,transport:35,minimum:85}, 'Try raising the finishing time to 5 hours.'],
 stock:['Can we box this order without using the flour set aside for the morning?', {packs:19,per_pack:6,yield:24,per_batch:'1.4',on_hand:10,reserved:'2.8'}, 'Try raising the protected reserve to 3.2 kg.']
};
let rules, current, active=false;
const make=(tag,text)=>{const el=document.createElement(tag); el.textContent=text;return el};
function notify(text='',bad=false){
  $('notice').textContent=text; $('notice').className=bad?'error':'';
  if(bad)$('notice').scrollIntoView({block:'nearest'});
}
async function fetchData(route,body,raw=false){
 const r=await fetch(route,body?{method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{});
 if(!r.ok)throw Error((await r.json()).error||'Unable to complete the action.');
 return raw?r.blob():r.json();
}
async function run(fn){
 if(active)return;
 active=true;
 try{notify();await fn()}catch(e){notify(e.message,true)}finally{active=false}
}
function action(op,data,actor='owner'){
 return fetchData('/action',{op,data,actor,id:crypto.randomUUID(),job:current?.work.id||crypto.randomUUID(),expected:current?.work.seq||0});
}
async function catalog(){
 const c=await fetchData('/catalog');rules=c.rules;
 $('prior').replaceChildren(new Option('Reopen saved work',''));
 for(const job of c.jobs)$('prior').add(new Option(job.request.slice(0,48)+' · '+job.id.slice(0,6),job.id));
 if(!$('mode').children.length)for(const [id,rule] of Object.entries(rules))$('mode').add(new Option(rule.subject,id));
}
function summary(box,d){
 const title=make('h3',d.title);title.dataset.status=d.status;
 const rows=make('dl','');
 for(const r of d.rows){
   const pair=make('div','');
   pair.append(make('dt',r.label),make('dd',r.display));rows.append(pair);
 }
 box.replaceChildren(title,make('p',d.reason),rows);
}
function render(view){
 current=view;
 const w=view.work, rule=rules[w.mode];
 $('desk').hidden=false;$('compose').hidden=true;
 $('version').textContent='Job '+w.id.slice(0,10)+' · Revision '+w.revision+' · Saved locally';
 $('title').textContent=rule.title;
 $('prompt').textContent=w.request;
 $('fields').replaceChildren();
 $('right').replaceChildren(new Option('Comments only','comment'),new Option('Revoke access','none'));
 for(const [key,[label,unit]] of Object.entries(rule.fields)){
   const input=make('input','');input.id='field-'+key; input.dataset.field=key;
   input.inputMode='decimal';input.value=w.facts[key]??'';input.placeholder='Unknown';
   const group=make('label',label);group.htmlFor=input.id;group.append(make('small',unit),input);$('fields').append(group);
   if(Object.hasOwn(w.facts,key))$('right').add(new Option('Edit only '+label.toLowerCase(),key));
 }
 $('right').value=w.grant?.field||w.grant?.right||'none';
 $('scope').textContent=w.grant?'Current access · '+(w.grant.field?rule.fields[w.grant.field][0]+' only':'Comments only'):'No edit authority assigned.';
 $('note').value=w.note;
 $('confirm').checked=w.confirmed;
 $('terms').textContent='I confirm these terms. '+rule.basis;
 $('ask').textContent=w.decision.status==='ASK'?'Enter what you know. Leave unconfirmed amounts blank.':'Change a fact to check a new decision. Clearing it makes the result provisional.';
 $('example').hidden=w.seq>1||w.request!==examples[w.mode][0];
 $('save').textContent=Object.keys(w.facts).length?'Save correction':'Save facts';
 $('preview').hidden=true;
 summary($('decision'),w.decision);
 let diff=w.last_change?Object.entries(w.last_change).map(([k,[before,after]])=>rule.fields[k][0]+' changed from '+before+' to '+after+' '+rule.fields[k][1]+'.').join(' '):'';
 $('why').textContent=diff;
 $('trace').replaceChildren();
 for(const [k,src] of Object.entries(w.sources)){
   $('trace').append(make('p',rule.fields[k][0]+' · '+w.facts[k]+' '+rule.fields[k][1]+' · '+src.actor+' r'+src.revision+' · '+src.origin));
 }
 for(const h of view.history)$('trace').append(make('p','r'+h.revision+' · '+h.actor+' · '+h.action+' · '+h.status));
 if(w.approval)$('trace').append(make('p','Approved Word SHA-256 '+w.approval.sha256));
 $('prior').value=w.id;
 history.replaceState(null,'','#'+w.id);
 guardDraft();
}
function collect(){
 const values={}, evidence={},w=current.work;
 for(const el of $('fields').querySelectorAll('input')){
   const key=el.dataset.field;
   if((w.facts[key]??'')!==el.value.trim()){
     values[key]=el.value.trim()||null;
     evidence[key]='Local form · '+rules[w.mode].fields[key][0]+' · '+(values[key]??'unknown');
   }
 }
 return {values,evidence,confirm:$('confirm').checked};
}
function dirty(){
 if(!current)return false;
 const info=collect();
 return Object.keys(info.values).length>0||info.confirm!==current.work.confirmed||$('note').value!==current.work.note;
}
function guardDraft(){
 const w=current.work, d=dirty(),f=collect(),note=$('note').value!==w.note;
 const facts=Object.keys(f.values).length>0||f.confirm!==w.confirmed;
 $('preview').hidden=true;
 $('word').hidden=!w.approval;
 $('review').hidden=!!w.reviewed;$('approve').hidden=!w.reviewed||!!w.approval;
 for(const id of ['review','approve','word','json','grant'])$(id).disabled=d||(id==='review'&&w.decision.status==='ASK');
 $('save').disabled=!facts;
 $('scenario').disabled=!facts;
 $('saveNote').disabled=!note;
 $('contribute').disabled=!facts;
 $('reset').disabled=!d;
 $('permission').textContent=d?'Unsaved details. Save or discard them before review or download.':
   w.approval?'Approved for download only. A saved change retires this approval.':
   w.decision.status==='ASK'?'Check the missing evidence before approving a handoff.':
   w.reviewed?'Reviewed. Permission covers this editable Word file only.':'Review this decision before approving a file.';
}
function download(blob,name){
 const a=make('a',''); a.href=URL.createObjectURL(blob); a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
async function update(op,data,actor='owner'){
 const keepNote=$('note').value, keepFacts=collect();
 const response=await action(op,data,actor);
 if(op==='scenario'){
   summary($('preview'),response.decision);
   $('preview').prepend(make('b','Preview · nothing saved'));
   $('preview').hidden=false;return;
 }
 const retire=!!current?.work.approval&&!response.work.approval;
 if(op==='open')await catalog();
 render(response);
 if(op==='note'){
   for(const [key,value] of Object.entries(keepFacts.values))$('field-'+key).value=value??'';
   $('confirm').checked=keepFacts.confirm;
 }else if(op==='facts')$('note').value=keepNote;
 guardDraft();
 notify(retire?'Saved. The earlier download permission has ended.':op==='approve'?'Approved for Word download only.':'Saved locally.');
}
function canSwitch(){return !dirty()||confirm('Discard the unsaved details in this tab?')}
function compose(){
 current=null;history.replaceState(null,'',location.pathname);
 $('prior').value='';$('compose').hidden=false;$('desk').hidden=true;
 $('request').value=examples[$('mode').value][0];notify();
}
$('mode').onchange=()=>{if(Object.values(examples).some(([s])=>s===$('request').value))$('request').value=examples[$('mode').value][0]};
$('replace').onclick=()=>{$('request').value=examples[$('mode').value][0]};
$('open').onclick=()=>run(async()=>{
 const view=await action('open',{mode:$('mode').value,request:$('request').value});
 await catalog();render(view);
});
$('new').onclick=()=>{if(canSwitch())compose()};
$('prior').onchange=()=>run(async()=>{
 const key=$('prior').value;
 if(canSwitch()){if(key)render(await fetchData('/job/'+key));else compose()}
 else $('prior').value=current.work.id;
});
$('example').onclick=()=>{
 const [,values,tip]=examples[current.work.mode];
 for(const [name,x] of Object.entries(values))$('field-'+name).value=x;
 $('confirm').checked=true;guardDraft();$('ask').textContent='Check the example before saving. '+tip;
};
$('fields').oninput=guardDraft;$('note').oninput=guardDraft;$('confirm').onchange=guardDraft;
$('save').onclick=()=>run(()=>update('facts',collect()));
$('scenario').onclick=()=>run(()=>update('scenario',collect()));
$('saveNote').onclick=()=>run(()=>update('note',{note:$('note').value}));
$('contribute').onclick=()=>run(()=>update('facts',collect(),'contributor'));
$('grant').onclick=()=>run(()=>{const choice=$('right').value;
 const scoped=!['comment','none'].includes(choice);
 return update('assign',{right:scoped?'edit':choice,field:scoped?choice:null});
});
$('review').onclick=()=>run(()=>update('review',{basis:current.basis}));
$('approve').onclick=()=>run(()=>update('approve',{basis:current.basis,permission:'download'}));
$('reset').onclick=()=>{notify();render(current)};
$('word').onclick=()=>run(async()=>{
 const w=current.work;
 const blob=await fetchData('/word',{job:w.id,actor:'owner',approval:w.approval},true);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join('');
 if(hash!==w.approval.sha256)throw Error('The file differs from the approved version.');
 download(blob,'work-'+w.id.slice(0,10)+'-r'+w.revision+'.docx');
});
$('json').onclick=()=>run(async()=>{
 const check=await fetchData('/job/'+current.work.id);
 if(check.history.at(-1).sha256!==current.history.at(-1).sha256)throw Error('Reopen the latest saved record before exporting.');
 download(new Blob([JSON.stringify(check,null,2)],{type:'application/json'}),'record-'+current.work.id.slice(0,10)+'.json');
});
run(async()=>{await catalog();const key=location.hash.slice(1);
 if(/^[a-zA-Z0-9_-]{8,68}$/.test(key))render(await fetchData('/job/'+key));else compose()});
