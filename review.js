// Public reviewer adapter. One trusted browser, one saved job, no service.
'use strict';
const $=q=>document.querySelector(q);
const html=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,title,style='',extra='')=>'<button data-action="'+action+'" class="'+style+'" '+extra+'>'+title+'</button>';
const fmt=ms=>new Date(ms).toLocaleTimeString();
let saved, unavailable=false;

function focusOn(el){
  el.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
}
function workFileView(w){
  return '<div class="release">'+(w.approval?btn('file','Download editable Word'):btn('permit','Approve download'))+
    '<small>Revision '+w.rev+' only. Download permission never authorizes sending.</small></div>';
}
async function workUICommand(op,p){
  // Keep unrelated local count drafts across an individual owner save.
  // Only a matching item and field version in this same job may inherit one.
  const keep=[];
  if(op==='correctFact'){
    for(const input of capacityEdits()){
      const key=input.closest('.capacityCount')?.dataset.field;
      if(key&&key!==p.field){
        const row=current.workContract.check.capacity.rows.find(r=>r.field===key);
        keep.push({id:current.id,field:key,version:row.version,value:input.value});
      }
    }
  }
  const revision=current.rev;
  const result=await command(op,p);
  if(result.preview){
    const row=$('.capacityCount[data-field="'+p.field+'"]');
    const preview=$('#scenario');
    row.append(preview);
    preview.textContent='Scenario only · '+result.preview.sections[0].body+' '+result.preview.sections[1].body.split('\n').at(-1);
    preview.scrollIntoView({block:'nearest'});
    return;
  }
  await show(op,keep);
  if(op==='correctFact'&&current.rev===revision)$('#message').textContent='Count unchanged. The saved revision still applies.';
}

function sections(w){
  const part=id=>w.artifact.sections.find(s=>s.id===id);
  const decision=part('decision'),comparison=part('comparison'),condition=part('condition');
  return '<article class="decision" tabindex="-1"><h2>'+html(decision.title)+'</h2><p>'+html(decision.body)+'</p></article>'+
    '<article class="comparison"><h2>'+html(comparison.title)+'</h2><div id="items"></div>'+
    '<p class="math">'+html(comparison.body)+'</p></article>'+
    '<div id="scenario" role="status"></div>'+
    '<p class="condition"><strong>'+html(condition.title)+'</strong> · '+html(condition.body)+'</p>'+
    '<div class="noteEditor"><label for="note">Owner note</label>'+
    '<textarea id="note" rows="2" placeholder="Add an instruction"></textarea>'+
    btn('note','Save note','secondary','disabled')+'</div>';
}

// Pair each saved line with the kernel's own version-bound field. The text is
// for display only. Commands still use the field, unit and version from the view.
function arrange(c){
  const lines=$('.math').textContent.split('\n');
  const rows=$('#items');
  if(c.gaps.length||c.conflict||c.total>c.limit?.value)$('.decision').classList.add('attention');
  if(c.rows.length<=24 && lines.length>c.rows.length){
    const editors=new Map([...document.querySelectorAll('.capacityCount')].map(el=>[el.dataset.field,el]));
    for(const row of c.rows){
      const text=lines.shift(),editor=editors.get(row.field);
      if(!editor){
        const line=document.createElement('p');
        line.textContent=text;
        line.className=row.role==='excluded'?'excluded':'issue';
        rows.append(line);
        continue;
      }
      const input=editor.querySelector('input'),label=editor.querySelector('label');
      const name=(row.value===null?'Final count for ':'New count for ')+row.label+' in '+row.unit;
      label.replaceChildren(document.createTextNode(text),input);
      input.setAttribute('aria-label',name);
      input.placeholder=row.value===null?'Final count':'New count';
      if(row.value===null)editor.classList.add('issue');
      for(const button of editor.querySelectorAll('button'))
        button.setAttribute('aria-label',button.textContent+' for '+row.label);
      rows.append(editor);
    }
    $('.math').textContent=lines.join('\n');
    const group=$('.capacityAmend');
    if(group&&!group.querySelector('input'))group.remove();
  }
  const review=$('.capacityReview');
  if(review)$('.comparison').after(review);
  const warning=$('#workspace [role="alert"]');
  if(warning)$('.noteEditor').before(warning);
  if($('.capacitySource[open]'))$('.comparison').after($('.capacitySource'));
  $('#note').value=current.note;
  for(const field of document.querySelectorAll('#workspace textarea,#workspace input')){
    // Native maxlength can silently convert the final count on a long paste.
    field.removeAttribute('maxlength');
    const holder=field.closest('.capacityCount,.capacitySource,.noteEditor,aside');
    const discard=document.createElement('button');
    discard.dataset.action='discard';
    discard.className='secondary discard';
    discard.textContent='Discard edit';
    const fieldName=field.id==='capacitySource'?'source list':field.getAttribute('aria-label')||field.labels[0].textContent.trim();
    discard.setAttribute('aria-label','Discard edit · '+fieldName);
    holder.append(discard);
  }
}

// A source replacement is a new list, even if only its limit was edited.
// Compare the proposed raw list with corrected fields, using the same reader.
function sourceChanges(){
  const c=current.workContract.check.capacity;
  const corrected=c.rows.filter(r=>r.version>1);
  if(!corrected.length)return [];
  const body=$('#capacitySource').value.trim();
  if(!body||body.length>3000)return [];
  const next=capacityTable({id:c.source,v:c.version+1,body});
  return corrected.flatMap(r=>{
    const item=next.items.find(i=>i.label===r.label);
    if(item?.role==='required'&&item.original===r.value&&item.unit===r.unit)return [];
    const proposed=item?.role==='excluded'?'delivered':item?.role==='required'&&item.original!==null?
      item.original+' '+item.unit:'unresolved or missing';
    return [r.label+' · '+r.value+' '+r.unit+' → '+proposed];
  });
}
function sourceWarning(){
  const changes=sourceChanges(),warning=$('#sourceChanges');
  warning.hidden=!changes.length;
  warning.textContent=changes.length?'This list would replace saved corrections.\n'+changes.join('\n'):'';
}

async function show(op,keep=[]){
  const snapshot=localStorage.getItem(storage);
  const state=snapshot===null?null:JSON.parse(snapshot),w=state?.job;
  if(snapshot!==null&&!w)throw Error('This record cannot be opened.');
  if(!w){
    saved=snapshot;
    $('#list').value=sample;
    $('#start').hidden=false;
    return;
  }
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
  task=grant?await assignment():null;
  const contributor=task&&!task.spent?'<aside><h2>Contributor · simulated</h2><label>'+html(task.question)+' · '+html(task.unit)+
    '<input id="correction" inputmode="numeric" autocomplete="off" placeholder="'+html(task.amount??'Count')+'"></label>'+btn('contribute','Confirm correction','', 'disabled')+'</aside>':'';
  if(localStorage.getItem(storage)!==snapshot)fail('The saved job changed. Reload to see the current version.',409);
  saved=snapshot;
  $('#start').hidden=true;
  $('#workspace').hidden=false;
  $('#workspace').innerHTML='<div class="bar"><small>Revision '+w.rev+' · '+status+'</small>'+btn('reset','New job','secondary')+'</div>'+
    '<h1>Capacity handoff</h1>'+capacityWork(current,sections(w))+contributor+
    (state.retired?'<div class="retired">'+btn('old','Check retired approval','secondary')+'<small>Tests the earlier permission without saving a file.</small></div>':'');
  arrange(c);
  const warning=document.createElement('p');
  warning.id='sourceChanges';
  warning.role='status';
  $('#capacitySource').closest('label').after(warning);
  sourceWarning();
  for(const draft of keep){
    if(w.id===draft.id&&c.rows.some(r=>r.field===draft.field&&r.version===draft.version))
      $('.capacityCount[data-field="'+draft.field+'"] input').value=draft.value;
  }
  controls();
  if(op){
    const remaining=$('.capacityCount input:not(:placeholder-shown)');
    if(remaining){focusOn(remaining);return}
    const target={reviewCapacity:'.release button',approve:'.release button',assign:'aside h2',revoke:'.capacityAccess',editBlock:'.noteEditor'};
    const el=$(target[op]||'.decision')||$('.decision');
    if(!el.matches('button'))el.tabIndex=-1;
    focusOn(el);
  }
}

function drafts(edits=capacityEdits()){
  edits=edits.slice();
  if($('#note').value!==current.note)edits.push($('#note'));
  if($('#correction')?.value)edits.push($('#correction'));
  return edits;
}
function controls(){
  if(!$('#note'))return;
  const edits=capacityEdits(),pending=drafts(edits),count=pending.length,only=count===1?pending[0]:null;
  capacityControls(pending.includes($('#note'))||pending.includes($('#correction')),edits);
  const countsOnly=count>1&&pending.every(el=>el.closest('.capacityCount'));
  if(countsOnly){
    for(const el of pending)
      el.closest('.capacityCount').querySelector('[data-action="capacityCorrect"]').disabled=!el.value.trim();
  }
  for(const b of document.querySelectorAll('.discard')){
    b.hidden=!pending.includes(b.parentElement.querySelector('textarea,input'));
    b.disabled=false;
  }
  for(const b of document.querySelectorAll('.release button,.retired button,[data-action="workRevoke"]'))b.disabled=!!count;
  $('[data-action="note"]').disabled=only!==$('#note')||!only.value.trim();
  if($('#correction'))$('[data-action="contribute"]').disabled=only!==$('#correction')||!only.value.trim();
  const notice=$('#classDraftNotice');
  notice.hidden=!count;
  notice.textContent=countsOnly?'Save one count at a time. Other entries stay as drafts.':count>1?'Keep one edit at a time. Discard an extra edit to continue.':'Unsaved edit. Save or discard it before continuing.';
  if(count)pending.at(-1).closest('.capacityCount,.capacitySource,.noteEditor,aside').append(notice);
  $('.capacitySource').classList.toggle('pending',pending.includes($('#capacitySource')));
}

function checkField(el,limit,unit){
  const value=el.value.trim();
  if(el.value.length>limit)fail('This entry has '+el.value.length.toLocaleString('en-US')+' characters. Shorten it to '+limit.toLocaleString('en-US')+' or fewer. Nothing was saved.');
  if(unit){
    const match=/^(0|[1-9]\d{0,8})(?: (\p{L}+))?$/u.exec(value);
    if(!match||match[2]&&match[2]!==unit)fail('Enter one whole count in '+unit+' (0–999999999). Omit leading zeros, ranges and calculations.');
  }
}
function inputFor(b){
  return b.closest('.capacityCount,.capacitySource,.noteEditor,aside,#start')?.querySelector('input,textarea');
}
async function action(b){
  const a=b.dataset.action,field=inputFor(b);
  if(localStorage.getItem(storage)!==saved)fail('This job changed in another tab. Reload to see the saved version.',409);
  if(a==='reset'){
    if(confirm('Remove this saved job, drafts and permissions from this browser?')){
      if(localStorage.getItem(storage)!==saved)fail('The saved job changed. Reload before clearing it.',409);
      localStorage.removeItem(storage); location.reload();
    }
    return;
  }
  if(a==='plain'||a==='issue'){
    $('#list').value=a==='plain'?sample:sample.replace('53','53 or 59');
    return;
  }
  if(a==='discard'){
    field.value=field.id==='note'?current.note:field.id==='capacitySource'?current.source:'';
    if(field.id==='capacitySource')sourceWarning();
    controls();focusOn(field);return;
  }
  // Recheck at the action boundary, even if a control missed an input event.
  const pending=$('#note')?drafts():[];
  if(pending.length){
    const oneEdit=pending.length===1&&pending[0]===field;
    const separateCounts=a==='capacityCorrect'&&pending.includes(field)&&pending.every(el=>el.closest('.capacityCount'));
    if(!oneEdit&&!separateCounts)fail('Save or discard your pending edits first.',409);
  }
  if(field){
    const row=field.closest('.capacityCount');
    const unit=row?current.workContract.check.capacity.rows.find(r=>r.field===row.dataset.field).unit:field.id==='correction'?task.unit:null;
    checkField(field,unit?140:field.id==='note'?1200:3000,unit);
  }
  if(a==='create'){await openList($('#list').value);return show('create')}
  if(a==='capacityReplace'){
    const changes=sourceChanges();
    if(changes.length&&!confirm('Replace these saved corrections with the new list?\n\n'+changes.join('\n')))return;
  }
  if(await capacityAction(a,b))return;
  if(a==='note')return workUICommand('editBlock',{blockId:'note',expectedBlockHash:current.noteHash,body:$('#note').value});
  if(a==='permit')return workUICommand('approve');
  if(a==='workRevoke')return workUICommand('revoke',{grant:current.sharing.grant.id});
  if(a==='contribute'){
    const {field,unit,version,snapshot,type}=task;
    const result=await assignment({op:'confirmFact',field,unit,version,snapshot,type,requestId:uid(),body:$('#correction').value});
    await show('contribute');
    if(result.receipt.status==='unchanged')$('#message').textContent='Count unchanged. The assignment is still open.';
    return;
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
    link.download='Capacity-'+current.id.slice(0,8)+'-r'+current.rev+'.docx';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    $('#message').textContent='Word file requested · r'+current.rev;
  }
}

function clearFeedback(){
  $('#message').textContent='';
  const preview=$('#scenario');
  if(preview)preview.textContent='';
  const invalid=$('[aria-invalid="true"]');
  if(invalid){invalid.removeAttribute('aria-invalid');invalid.removeAttribute('aria-errormessage')}
  $('#error')?.remove();
}
function report(e,field){
  const messages={
    'Catatan masih memuat nilai atau keputusan lama. Periksa kembali.':'The note still mentions a previous result. Update it before reviewing.',
    'Periksa paragraf terbaru sebelum menyimpan.':'The saved note is unchanged. Revise it or discard your edit.',
    'Masa kerja berakhir. Tinjau sumber dan buka periode baru.':'This job has expired. Start a new job to continue.',
    'Akses tidak tersedia untuk akun ini.':'Access is unavailable. Reload to check the current assignment.'
  };
  const text=e.name==='QuotaExceededError'?'Local storage is full. Nothing was saved. Keep this tab open and free space before retrying.':
    (e.status?e.status+' · ':'')+(messages[e.message]||e.message);
  if(!field){$('#message').textContent=text;return}
  const error=document.createElement('p');
  error.id='error';error.role='alert';error.textContent=text;
  field.setAttribute('aria-invalid','true');field.setAttribute('aria-errormessage',error.id);
  field.closest('label')?.after(error);
  if(!error.isConnected)field.after(error);
  focusOn(field);error.scrollIntoView({block:'nearest'});
}

function edit(e){
  clearFeedback();
  controls();
  if(e.target.id==='capacitySource')sourceWarning();
}
document.addEventListener('input',edit);
document.addEventListener('change',e=>{if(e.target.matches('select'))edit(e)});
document.addEventListener('paste',e=>{
  if(e.target.matches('input')&&/[\r\n]/.test(e.clipboardData.getData('text'))){
    e.preventDefault();clearFeedback();
    report(Error('Paste one count on a single line.'),e.target);
  }
});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-action]');
  if(!b||b.disabled||unavailable||busy)return;
  busy=true;clearFeedback();
  const fields=document.querySelectorAll('input,textarea');
  for(const el of fields)el.readOnly=true;
  try{
    await action(b);
  }catch(err){report(err,inputFor(b))}
  finally{
    for(const el of fields)el.readOnly=false;
    busy=false;
  }
});

async function start(){
  try{
    saved=localStorage.getItem(storage);
    if(!crypto.subtle)throw Error('Web Crypto is unavailable.');
    await show();
  }catch(e){
    $('#start').hidden=true;
    $('#workspace').hidden=false;
    unavailable=e.name==='SecurityError'||!crypto.subtle;
    const reason=!crypto.subtle?'This page requires Web Crypto.':unavailable?'Local storage is unavailable. Allow storage for this local page and reload.':
      e.message.startsWith('Masa kerja berakhir')?'The one-day review period has ended.':'The saved job could not be verified. No file can be released.';
    $('#workspace').innerHTML='<h1>Review unavailable</h1><p role="alert">'+reason+'</p>'+
      (!unavailable&&saved!==null?btn('reset','Clear this local example','secondary'):'');
  }
}
start();
