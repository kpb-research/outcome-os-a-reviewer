// New offline exercise. The browser and this runner use the same saved-job commands.
'use strict';
const k=require('./kernel.js');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const job=()=>k.read().job;
const inputs=()=>k.capacityInputs(job());
const issue=k.sample.replace('53','53 or 59');
const note='Keep the proof sheet with the drying rack.';
async function send(op,p){
  k.select(job());
  return k.command(op,p);
}
async function denied(label,status,fn){
  const saved=k.read();
  await assert.rejects(fn,{status});
  assert.deepEqual(k.read(),saved);
  console.log('  Blocked',status,label,'· saved state unchanged');
}
const review=()=>send('reviewCapacity',{basis:job().studio.workContract.basis});
function report(){
  const w=job();
  console.log('r'+w.rev,w.studio.workContract.status,w.artifact.sections[1].body.split('\n').at(-1));
}
async function run(count){
  await k.openList(k.sample);
  assert.equal(inputs().total,148);
  assert.equal(inputs().gaps.length,0);
  console.log('Complete list · 148 of 140 prints · delivered work excluded');
  k.restore(null);
  // An unsupported single field needs a source amendment, not a guessed suffix.
  const malformed=k.sample.replace('53','approx 53');
  await k.openList(malformed);
  const held=inputs();
  assert.equal(held.total,95);
  assert.equal(held.gaps.length,1);
  assert.ok(!job().staged);
  await denied('unsupported field review',409,review);
  await denied('unsupported field approval',409,()=>send('approve'));
  const replace=body=>send('replaceCapacity',{basis:job().studio.workContract.basis,
    sourceId:held.source.id,version:held.source.v,body});
  await denied('drop affected row',409,()=>replace(k.sample.split('\n').filter(x=>!x.startsWith('Lagoon')).join('\n')));
  await replace(malformed.replace('approx 53','53'));
  assert.equal(inputs().source.v,2);
  assert.equal(inputs().total,148);
  assert.deepEqual(inputs().rows.map(r=>r.label),held.rows.map(r=>r.label));
  await review();
  console.log('Repaired the unsupported Lagoon field in list v2 · all names retained');
  k.restore(null);
  console.log(issue);
  await k.openList(issue);
  const initial=inputs(),gap=initial.gaps[0];
  assert.equal(initial.gaps.length,1);
  assert.equal(initial.total,95);
  assert.ok(!job().staged);
  report();
  console.log(gap.question);
  await denied('unresolved review',409,review);
  await denied('unresolved approval',409,()=>send('approve'));
  const stable=initial.rows.filter(r=>r.field!==gap.field);
  await send('correctFact',{field:gap.field,unit:'prints',type:'count',version:gap.version,body:'53'});
  assert.deepEqual(inputs().rows.filter(r=>r.field!==gap.field),stable);
  assert.equal(inputs().total,148);
  assert.equal(inputs().gaps.length,0);
  console.log('Lagoon repaired · all other rows unchanged');
  await review();
  const part=k.revisionPart(job().studio.workContract.proposal,'note');
  await send('editBlock',{blockId:'note',expectedBlockHash:await k.digest(part),body:note});
  const row=inputs().rows.find(r=>r.label==='Marigold');
  await send('assign',{field:row.field,unit:row.unit,type:'count',version:row.version,to:'lead',minutes:15,mode:'confirm'});
  await send('approve');
  report();
  const old=k.ticket(job()),w=job(),task=await k.assignment();
  assert.equal(task.question,'Marigold');
  assert.equal(task.amount,64);
  assert.ok(!task.sources&&!task.sections);
  const payload={op:'confirmFact',requestId:k.uid(),field:task.field,type:task.type,
    version:task.version,unit:task.unit,snapshot:task.snapshot,body:String(count)};
  await denied('wrong item',403,()=>k.assignment({...payload,field:gap.field}));
  await denied('stale snapshot',409,()=>k.assignment({...payload,snapshot:'outdated'}));
  assert.equal((await k.assignment(payload)).receipt.status,'applied');
  assert.equal(job().id,w.id);
  assert.equal(job().rev,w.rev+1);
  assert.ok(!job().staged&&!job().accepted&&!job().approvalBinding&&!inputs().reviewed);
  assert.equal(inputs().total,count+84);
  assert.equal(job().artifact.sections[3].body,note);
  report();
  const spent=await k.assignment();
  await denied('spent grant',403,()=>k.assignment({...payload,version:spent.version,snapshot:spent.snapshot,requestId:k.uid()}));
  await denied('retired approval',409,()=>k.release(old));
  await denied('premature reapproval',409,()=>send('approve'));
  await send('revoke',{grant:k.currentAssignment(job()).id});
  await denied('revoked task',403,()=>k.assignment());
  await review();
  await send('approve');
  const final=job();
  report();
  assert.equal(final.artifact.sections[3].body,note);
  assert.equal(final.artifact.sections[0].body.startsWith('The confirmed work fits'),count+84<=140);
  assert.equal(final.approvalBinding.comparisonBasis,final.studio.workContract.basis);
  assert.notEqual(k.ticket(final).approval,old.approval);
  await denied('old permission on new revision',409,()=>k.release({...k.ticket(final),approval:old.approval}));
  const dir=fs.mkdtempSync('capacity-');
  fs.writeFileSync(dir+'/state.json',JSON.stringify(k.read(),null,2),{flag:'wx',mode:0o600});
  const restart=require('node:child_process').spawnSync(process.execPath,[__filename,'--resume'],
    {cwd:dir,stdio:['ignore','inherit','inherit']});
  assert.equal(restart.status,0);
  assert.equal(await k.orderBytes(fs.readFileSync(dir+'/handoff.docx')),final.staged.files.Word);
  console.log('First file after restart ·',dir+'/handoff.docx');
}
async function resume(){
  k.restore(fs.readFileSync('state.json','utf8'));
  const w=job();
  await k.capacityValidate(w);
  k.select(w);
  const bytes=new Uint8Array(await (await k.release(k.ticket(w))).arrayBuffer());
  const sha=await k.orderBytes(bytes);
  assert.equal(sha,w.approvalBinding.files.Word);
  fs.writeFileSync('handoff.docx',bytes,{flag:'wx',mode:0o600});
  console.log('Retained note ·',w.artifact.sections[3].body,'\nDOCX SHA-256',sha);
}
const arg=process.argv[2]??'49';
if(arg==='--resume')resume().catch(e=>{console.error(e);process.exitCode=1});
else{
  assert.ok(/^[1-9]\d?$/.test(arg)&&arg!=='64','Choose a changed count from 1 to 99.');
  run(Number(arg)).catch(e=>{console.error(e);process.exitCode=1});
}
