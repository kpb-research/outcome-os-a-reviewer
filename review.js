// New reviewer adapter. One trusted browser and one synthetic job.
'use strict';
const $=q=>document.querySelector(q);
const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,title,style='',extra='')=>'<button data-action="'+action+'" class="'+style+'" '+extra+'>'+title+'</button>';
const fmt=ms=>new Date(ms).toLocaleTimeString();
async function workUICommand(op,p){
  const result=await command(op,p);
  if(result.preview){
    $('#scenario').textContent='Scenario only · '+result.preview.sections[0].body+' '+result.preview.sections[1].body.split('\n').at(-1);
    return;
  }
  await show();
}
function workFileView(w){
  return '<div class="release">'+(w.approval?btn('file','Download editable Word'):btn('permit','Approve download'))+
    '<small>For this revision only. This does not authorize sending.</small></div>';
}
function sections(w){
  return w.artifact.sections.map(s=>'<article><h2>'+html(s.title)+'</h2><p class="'+(s.id==='comparison'?'math':'')+'">'+html(s.body)+'</p></article>').join('');
}
async function show(){
  const state=read(),w=state?.job;
  $('#workspace').hidden=!w;
  $('#start').hidden=!!w;
  if(!w){$('#list').value=sample;return}
  const g=w.studio.workContract;
  await capacityValidate(w);
  const grant=currentAssignment(w),c=capacityView(w).capacity;
  current={id:w.id,seq:w.seq,rev:w.rev,hash:w.artifact.hash,source:w.goal,retiredRevision:w.studio.retiredRevision,
    options:w.studio.options,staged:w.staged?.files,approval:ticket(w),
    workContract:{basis:g.basis,check:{capacity:c},revision:{owned:g.ownerBlocks||[]}},
    sharing:{grant,last:w.sharing.grants.at(-1)}};
  const note=revisionPart(g.proposal,'note');
  current.noteHash=await digest(note);
  current.note=note.body==='—'?'':note.body;
  const status=c.gaps.length||c.conflict?'Hold':!c.reviewed?'Review needed':current.approval?'Download approved':'Reviewed';
  const draft='<div class="box">'+sections(w)+'</div><div id="scenario" role="status"></div>'+
    '<label>Owner note<textarea id="note" maxlength="1200" rows="2" placeholder="Add an instruction">'+html(current.note)+'</textarea></label>'+btn('note','Save note','secondary','disabled');
  task=grant?await assignment():null;
  const contributor=task&&!task.spent?'<aside><h2>Contributor · simulated</h2><label>'+html(task.question)+' · '+html(task.unit)+
    '<input id="correction" inputmode="numeric" placeholder="'+html(task.amount??'Count')+'"></label>'+btn('contribute','Confirm correction')+'</aside>':'';
  $('#workspace').innerHTML='<div class="bar"><small>REVISION '+w.rev+' &nbsp; / &nbsp; '+status+'</small>'+btn('reset','New job','secondary')+'</div>'+
    '<h1>Capacity handoff</h1>'+capacityWork(current,draft)+contributor+
    (state.retired?'<div class="box">'+btn('old','Check retired approval','secondary')+'<small>Check the earlier permission without saving a file.</small></div>':'');
  controls();
}
function controls(){
  if(!$('#note'))return;
  const dirty=$('#note').value!==current.note,edits=capacityEdits();
  capacityControls(dirty,edits);
  for(const b of document.querySelectorAll('button[data-action]')){
    if(['contribute','permit','file','old','workRevoke'].includes(b.dataset.action))b.disabled=dirty||!!edits.length;
  }
  $('[data-action="note"]').disabled=!dirty||!!edits.length||!$('#note').value.trim();
  $('#classDraftNotice').hidden=!dirty&&!edits.length;
}
async function action(b){
  const a=b.dataset.action;
  if(a==='plain'||a==='issue'){$('#list').value=a==='plain'?sample:sample.replace('53','53 or 59');return}
  if(a==='create'){await openList($('#list').value);return show()}
  if(a==='reset'){
    if(confirm('Remove this local example and its permissions?')){localStorage.removeItem(storage);location.reload()}
    return;
  }
  if(await capacityAction(a,b))return;
  if(a==='note')return workUICommand('editBlock',{blockId:'note',expectedBlockHash:current.noteHash,body:$('#note').value});
  if(a==='permit')return workUICommand('approve');
  if(a==='workRevoke')return workUICommand('revoke',{grant:current.sharing.grant.id});
  if(a==='contribute'){
    const {field,unit,version,snapshot,type}=task;
    await assignment({op:'confirmFact',field,unit,version,snapshot,type,requestId:uid(),body:$('#correction').value});
    return show();
  }
  if(a==='old'){
    try{await release(read().retired)}
    catch(e){if(e.status!==409)throw e;$('#message').textContent='409 · Retired approval rejected. No file saved.';return}
    throw Error('Unexpected acceptance of an old permission.');
  }
  if(a==='file'){
    const response=await release(current.approval);
    const file=await response.blob(),link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download='Capacity-r'+current.rev+'.docx';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    $('#message').textContent='Word file requested · r'+current.rev;
  }
}
function report(e){
  $('#message').textContent=(e.status?e.status+' · ':'')+e.message;
}
document.addEventListener('input',controls);
document.addEventListener('change',controls);
document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-action]');
  if(!b||busy)return;
  busy=true;$('#message').textContent='';
  try{await action(b)}catch(err){report(err)}finally{busy=false}
});
show().catch(e=>{
  $('#workspace').innerHTML=btn('reset','Clear this local example','secondary');
  report(e);
});
