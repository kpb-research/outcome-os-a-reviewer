// Reviewer adapter
// Outcome OS A · typed comparison only. See SOURCES.json for exact boundaries.
const OFFICE =
// Original workroom/data/office.json L1-6
{
 "docx": {
  "[Content_Types].xml": "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/></Types>",
  "_rels/.rels": "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>",
  "word/document.xml": "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body><w:p><w:pPr><w:spacing w:after=\"150\"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val=\"154435\"/><w:sz w:val=\"56\"/></w:rPr><w:t xml:space=\"preserve\">TITLEMARK</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:after=\"150\"/></w:pPr><w:r><w:rPr><w:color w:val=\"51695C\"/><w:sz w:val=\"24\"/></w:rPr><w:t xml:space=\"preserve\">FORMMARK</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:after=\"150\"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val=\"154435\"/><w:sz w:val=\"31\"/></w:rPr><w:t xml:space=\"preserve\">SECTIONMARK</w:t></w:r></w:p><w:p><w:pPr><w:spacing w:after=\"150\"/></w:pPr><w:r><w:rPr><w:color w:val=\"183E31\"/><w:sz w:val=\"23\"/></w:rPr><w:t xml:space=\"preserve\">BODYMARK</w:t></w:r></w:p><w:sectPr><w:pgSz w:w=\"12240\" w:h=\"15840\"/><w:pgMar w:top=\"1000\" w:right=\"1100\" w:bottom=\"1000\" w:left=\"1100\"/></w:sectPr></w:body></w:document>"
 },
// Reviewer adapter
};
// Original workroom/src/engine.js L15-26
function fail(message,status=422){throw Object.assign(new Error(message),{status});}
function required(v,max=6000,field){if(typeof v!=="string"||!v.trim()||v.length>max||!v.isWellFormed()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/.test(v)){
    if(field){
      const name={label:"Source label",body:"Exact passage",locator:"Original location"}[field];
      const reason=typeof v!=="string"||!v.trim()?"Enter a value.":v.length>max?"Shorten the text to "+max.toLocaleString("en-US")+" characters or fewer.":"Remove invalid or unsupported characters.";
      throw Object.assign(new Error(name+" — "+reason),{status:422,field});
    }
    fail("Enter text within the field limit.");
  }
  return v.trim();
}
function allowed(v,list){if(!list.includes(v))fail("Select an available option.");return v;}
// Original workroom/src/engine.js L33-36
const now=()=>new Date().toISOString();
const uid=()=>crypto.randomUUID();
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(v))))).map(c=>c.toString(16).padStart(2,"0")).join("");
function section(id,title,body,deps=[]){return {id,title,body,deps};}
// Original workroom/src/engine.js L50-56
function addSource(w,label,body,origin="Owner input",locator="selected passage",extra={}){
  let duplicate=w.sources.find(s=>s.label===label&&s.body===body&&s.origin===origin&&s.active);
  if(duplicate&&origin!=="Owner chat")return duplicate;
  const s={id:uid(),v:1,label,body,origin,locator,active:true,history:[],...extra};
  w.sources.push(s);return s;
}
function event(w,role,what){w.events.push({when:now(),role,what,revision:w.rev});}
// Original workroom/src/engine.js L555-558
function invalidate(w){
  if(w.studio&&w.approvalBinding)w.studio.retiredRevision=w.rev;
  w.rev++;delete w.approvalBinding;delete w.staged;w.trace=[];w.accepted=null;w.checked=null;w.verification=null;w.review=null;w.board=null;w.artifact=null;w.paused=false;w.candidates.forEach(p=>{if(p.status==="Proposed"||p.status==="Cleared")p.status="Superseded";});}
function needArtifact(w){if(!w.artifact||w.artifact.revision!==w.rev)fail("Prepare the current revision first.",409);}
// Original workroom/src/operations.js L4-8
function exactFields(value,names){
  if(!value||typeof value!=="object"||Array.isArray(value)||
     Object.keys(value).length!==names.length||names.some(k=>!Object.hasOwn(value,k)))
    fail("Unexpected operation fields.",400);
}
// Original workroom/src/worker.js L1-1
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
// Original workroom/src/order.js L346-348
async function orderBytes(bytes){
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),b=>b.toString(16).padStart(2,"0")).join("");
}
// Original workroom/src/corrections.js L1027-1036
function evidenceIds(w,ids){
  const seen=new Set();
  function add(id){
    if(seen.has(id))return;
    seen.add(id);
    const s=w.sources.find(x=>x.id===id);
    for(const parent of [s?.from,...(s?.basis||[])])if(parent)add(parent);
  }
  ids.forEach(add);return [...seen];
}
// Original workroom/src/adaptive-host.js L2-13
function studioDeadline(w){
  const {started,expires,options}=w.studio;
  const end=Date.parse(expires);
  if(!Number.isFinite(end)||end!==Date.parse(started)+options.term*86400000)
    fail("Periode kerja tidak sah. Periksa rekaman.",409);
  return end;
}
function studioExpiry(w){
  if(Date.now()>=studioDeadline(w))fail("Masa kerja berakhir. Tinjau sumber dan buka periode baru.",409);
  if(w.studio.options.method!=="none"&&!w.sources.some(s=>s.active&&s.origin==="Expert method"&&Date.parse(s.expiresAt)>Date.now()))
    fail("Hak metode sudah berakhir.",409);
}
// Original workroom/src/adaptive-host.js L15-19
function studioSource(w){
  const sources=w.sources.filter(s=>s.origin==="Selected by owner"&&s.active);
  if(sources.length>1)fail("Lebih dari satu sumber aktif. Pastikan sumber yang berlaku.",409);
  return sources[0];
}
// Original workroom/src/adaptive-host.js L74-77
function requireResolved(w){
  if(w.studio.workContract&&w.studio.workContract.status!=="ready")fail("Pekerjaan masih memerlukan bukti atau pembaruan.",409);
  if(w.studio.guide)fail("Review the pending message first. Downloads are paused.",409);
}
// Original workroom/src/work-local.js L105-105
function workCitation(s){return {id:s.id,version:s.v,start:0,end:s.body.length,quote:s.body}}
// Reviewer adapter
function safeParagraphs(s){
// Original workroom/src/work-scope.js L29-30
  return typeof s==="string"&&s.isWellFormed()&&!/[\p{C}\u2028\u2029]/u.test(s.replace(/\r?\n/g,""));
}
// Reviewer adapter
function capacityTable(source){
// Original workroom/src/work-scope.js L35-220
  const {id,v:version,body}=source;
  const lines=[];
  for(const m of body.matchAll(/[^\r\n]+/g)){
    // Tabs delimit fields, including a blank outer field. Do not strip them.
    const quote=m[0].replace(/^ +| +$/g,"");
    if(!quote.trim())continue;
    const start=m.index+m[0].indexOf(quote);
    lines.push({id,version,start,end:start+quote.length,quote});
  }
  const key=text=>text.normalize("NFKC").toLowerCase().replace(/[\s._'’-]+/g," ").trim();
  // A status embedded in the name or the capacity line is not a second
  // operand. Insist on a single, unqualified status cell instead.
  const statusWord=/\b(?:confirmed|committed|required|booked|delivered)\b/i;
  const statusCell=new RegExp("^"+statusWord.source+"$","i");
  // The header fixes the three positions and the delimiter for every row.
  // Pipe frames must be paired. Fields are never re-tokenized by a different
  // separator to obtain an admissible count.
  const separator=s=>s.includes("\t")?"\t":s.includes("|")?"|":
    s.includes(",")?",":s.includes("  ")?"  ":" ";
  function unframe(text,framed){
    if(framed)return text.startsWith("|")&&text.endsWith("|")?text.slice(1,-1).trim():null;
    return text.startsWith("|")||text.endsWith("|")?null:text;
  }
  const column=s=>/^(?:status|state)$/i.test(s)?"status":
    /^(?:qty\.?|quantity|count|amount|units?)$/i.test(s)?"count":"label";
  function header(text){
    const sep=separator(text),framed=sep==="|"&&text.startsWith("|");
    const line=unframe(text,framed);
    if(!line)return null;
    const cols=line.split(sep==="  "?/ {2,}/:sep).map(c=>c.trim());
    if(cols.length!==3||cols.some(c=>!/^['’\p{L}\p{M} ._-]+$/u.test(c)||!/\p{L}/u.test(c)))return null;
    const order=cols.map(column);
    return new Set(order).size===3?{order,sep,framed}:null;
  }
  const heads=lines.filter(l=>header(l.quote));
  const amount=/^(0|[1-9]\d{0,8})(?: (\p{L}{1,40}))?$/u;
  const missingCount=/^(?:pending|unknown|tbd|n\/a|\?|—|-)?$/i;
  const bound=/^(?:[\p{L}][\p{L} '-]{0,50} )?(?:capacity|limit|available)\s*(?:is|of|[:=])?\s*(0|[1-9]\d{0,8})\s+(\p{L}{1,40})\.?$/iu;
  const limits=lines.filter(l=>bound.test(l.quote));
  const h=heads[0],limit=limits[0],match=limit?.quote.match(bound);
  const problems=[],items=[],intro=[];
  const issue=(ref,why)=>problems.push({id:id+"@"+version+"/line/"+ref.start,ref,why});
  if(!h||!limit){
    const text=!h&&!limit?"Paste the existing item list with statuses, quantities and available capacity.":
      !h?"Paste the item list with names, statuses and quantities.":"What is the available capacity for this run, including its unit?";
    issue(h||limit||lines[0],text);
  }
  if(heads.length>1)issue(heads[1],"Which single list applies to this comparison?");
  if(limits.length>1)issue(limits[1],"Which capacity applies to this run?");
  if(limit&&(statusWord.test(limit.quote)||/\b(?:previous|old|prior|former|last|was|historical|estimated|possible|tentative|minimum|extra|additional|if|not|plus|minus|less|excluding|including)\b/i.test(limit.quote)))
    issue(limit,"Which current capacity is available for the work listed?");
  const unit=match?.[2]||null;
  const {order=[],sep,framed}=h?header(h.quote):{};
  const at=order.indexOf("count"),statusAt=order.indexOf("status");
  const rowOf=parts=>Object.fromEntries(order.map((key,i)=>[key,parts[i].replace(/^ +| +$/g,"")]));
  const labelToken=/^\p{L}[\p{L}\p{M}]*(?:['’._-][\p{L}\p{M}]+)*\d*$/u;
  const validLabel=label=>label.split(/ +/).every((word,i,words)=>
    i===words.length-1?labelToken.test(word)||i>0&&/^\d+$/.test(word):labelToken.test(word)&&!/\d/.test(word));
  const severalNumbers=s=>/\p{N}[^\p{N}]+\p{N}/u.test(s);
  // Only a single identifier can border a quantity in single-space text.
  // A status between them is itself a boundary. Never try shorter matches
  // until some suffix/prefix happens to look like a number.
  function loose(line){
    const parts=line.split(" ");
    if(statusAt===1){
      const k=parts.findIndex(p=>statusCell.test(p));
      if(k<0)return null;
      return rowOf([parts.slice(0,k).join(" "),parts[k],parts.slice(k+1).join(" ")]);
    }
    const status=statusAt===0?parts.shift():parts.pop();
    if(!statusCell.test(status)||!parts.length)return null;
    const countFirst=at<order.indexOf("label");
    const marker=parts.at(countFirst?0:-1);
    if(marker&&missingCount.test(marker)){
      const name=countFirst?parts.slice(1):parts.slice(0,-1);
      return {label:name.join(" "),status,count:marker};
    }
    const label=countFirst?parts.pop():parts.shift();
    if(!label||!labelToken.test(label))return null;
    const count=parts.join(" ");
    const n=amount.exec(count);
    if(!count||(n&&(!n[2]||n[2]===unit)))return {label,status,count};
    // A multi-number span is diagnostic only. A loose numbered name
    // or detached text adjacent to it needs explicit source boundaries.
    const end=count.replace(/[.)\]]+$/,"");
    if(severalNumbers(count)&&/^[([]?\p{N}/u.test(count)&&
      (/\p{N}$/u.test(end)||unit&&end.endsWith(" "+unit)))return {label,status,count};
    return null;
  }
  function split(text){
    const line=unframe(text,framed);
    if(!line)return null;
    if(sep===" "){
      const row=loose(line);
      // Punctuation inside alternatives is evidence to display, never
      // an alternative column separator for a numeric admission.
      if(row&&!severalNumbers(row.count)&&/[\t,|]|  /.test(line))return null;
      return row;
    }
    const delimiter=sep==="  "?/ {2,}/g:sep==="\t"?/\t/g:sep==="|"?/\|/g:/,/g;
    const cuts=Array.from(line.matchAll(delimiter));
    const columns=(a,b)=>rowOf([line.slice(0,a.index),
      line.slice(a.index+a[0].length,b.index),line.slice(b.index+b[0].length)]);
    if(cuts.length===2){
      const row=columns(...cuts);
      if(statusCell.test(row.status)||!statusWord.test(text))return row;
    }
    // A blank outer count may have lost its leading/trailing whitespace.
    if(cuts.length===1&&(at===0||at===2)){
      const [cut]=cuts,parts=[line.slice(0,cut.index),line.slice(cut.index+cut[0].length)];
      parts.splice(at,0,"");
      const row=rowOf(parts);
      if(statusCell.test(row.status))return row;
    }
    // Recover the full raw alternative for display only. Extra delimiters
    // can never contribute a numeric value, even if one cell looks valid.
    if(cuts.length>2){
      const [a,b]=[...cuts.slice(0,at),...cuts.slice(cuts.length-2+at)];
      const row=columns(a,b);
      if(statusCell.test(row.status)&&severalNumbers(row.count))return row;
    }
    const hint=sep==="  "?loose(line):null;
    return hint&&severalNumbers(hint.count)?hint:null;
  }
  function goalOnly(text){
    // Match entire request clauses. A document noun somewhere in free text
    // does not make the rest of that text safe to discard.
    if(/[\d+×=;:]|\b(?:extra|also|except|unless|excluding|including|reserve|set aside|add|deduct|another|remaining|each|per|plus|minus|spare|overlap|already|outside|separate|require[ds]?|mandatory|ignore|omit|only count|before|after|if|beyond|with|without)\b/i.test(text))return false;
    return text.split(/(?<=[?!.])\s+|\s+and\s+/i).every(part=>{
      const s=part.replace(/^please\s+/i,"");
      return /^(?:can|could|will|would|does|do|is|are|how|what)\b[^?!.,]{0,90}\b(?:promise|fit|handle|commit|capacity|accommodate|enough|room)\b[^?!.,]{0,55}\?$/i.test(s)||
        /^(?:check|compare|assess|review|confirm|verify|calculate|plan)\b[^?!.]{0,50}\b(?:capacity|fit|work|load|list|run|orders?)(?: for (?:this|the) (?:job|run|order|list))?[.!]?$/i.test(s)||
        /^(?:(?:i |we )?(?:need|want|prepare|make|create|provide|write|draft|give|produce)\s+(?:(?:the|our|my)\s+[\p{L} '-]{1,24} (?:an? )?|(?:me |us )?(?:an? )?)|(?:an? )?)(?:(?:editable|internal|word|short|brief|team|private) )*(?:handoff|hand[ -]?over|document|note|memo|report|draft|word file)(?: for (?:the |my |our )?[\p{L} '-]{1,24})?[.!]?$/iu.test(s)||
        /^(?:internal(?: use| handoff)? only|do not send|don['’]t send|no sending)[.!]?$/i.test(s);
    });
  }
  for(const ref of lines){
    if(heads.includes(ref)||limits.includes(ref))continue;
    if(!h||ref.start<h.start){
      if(goalOnly(ref.quote)||!h&&!limit)intro.push(ref);
      else issue(ref,"Does this line change the required work? Include any obligation in the list: "+ref.quote.slice(0,100));
      continue;
    }
    // A broken cell does not establish an item identity. Preserve the
    // complete line so a source amendment can fix the boundary itself.
    const candidate=split(ref.quote);
    const parsed=candidate&&candidate.label.length<=80&&validLabel(candidate.label)?candidate:null;
    const label=parsed?.label||ref.quote,status=parsed?.status||"",raw=parsed?.count||"";
    const several=severalNumbers(raw);
    const n=raw.match(amount);
    const missing=missingCount.test(raw);
    const original=n&&(!n[2]||n[2]===unit)?Number(n[1]):null;
    const rowUnit=n?.[2]||unit;
    const name=key(label),identity=id+"@"+version+"/item/"+name;
    const item={id:identity,ref,label,status,unit:rowUnit,original,role:"open",reason:""};
    if(!parsed)
      item.reason="Check this row. Match the header separators and give one whole count. In a single-space list, use a one-word name next to the count or separate the columns with tabs. Row: "+ref.quote.slice(0,100);
    else if(statusWord.test(label)||/\b(?:total|subtotal|includes?|including|overlap|subset|part of|except|combined|less|per|each|minus|plus|already|remaining)\b/i.test(label))
      item.reason="Clarify possible overlap or qualification for "+label+".";
    else if(!statusCell.test(status))
      item.reason="Is "+label+" committed to this run or already delivered?";
    else if(several&&!statusWord.test(raw)){
      item.unresolvedQuantity=raw;
      if(/^delivered$/i.test(status))item.reason="Clarify the delivered quantity for "+label+" in the source list.";
      else Object.assign(item,{role:"required",reason:"Multiple numbers. What is the single final count for "+label+"?"});
    }else if(!n&&!missing)
      item.reason="What is the single final count for "+label+"? A mixed calculation cannot be verified.";
    else if(rowUnit&&unit&&rowUnit!==unit)
      item.reason="What is the count for "+label+" in "+unit+"? No conversion has been assumed.";
    else if(/^delivered$/i.test(status))Object.assign(item,{role:"excluded",reason:"Already delivered"});
    else Object.assign(item,{role:"required",reason:"Current commitment"});
    items.push(item);
  }
  const names=new Map();
  for(const item of items)names.set(item.id,(names.get(item.id)||0)+1);
  for(const item of items){
    if(names.get(item.id)>1){
      item.id+="/at/"+item.ref.start;
      item.role="open";item.reason="Which distinct commitment does each occurrence of "+item.label.slice(0,80)+" represent?";
    }
  }
  if(h&&!items.length)issue(h,"Which items are committed to this run?");
  if(items.length>24)issue(h,"This comparison supports up to 24 rows. Review the full list outside this check.");
  return {schema:"outcome.capacity-source/1",id,version,operation:"sum",operator:"<=",intro,
    header:h||null,limit:limit?{ref:limit,value:Number(match[1]),unit}:null,items,problems};
}
// Reviewer adapter
function capacityIntake(text){
// Original workroom/src/work-scope.js L223-229
  const table=/\b(?:status|state)\b[^\r\n]*\b(?:qty|quantity|count|amount|units?)\b|\b(?:qty|quantity|count|amount|units?)\b[^\r\n]*\b(?:status|state)\b/i.test(text);
  const request=/\b(?:can|could|will|would)\b[^.?!\r\n]{0,45}\b(?:promise|fit)\b[^.?!\r\n]*\?/i.test(text)&&
    /\b(?:handoff|capacity|workload|commitments?)\b/i.test(text);
  return request||table&&/[\r\n]/.test(text)||/\bcapacity\b/i.test(text)&&
    (/\b(?:can|could|will|fit|promise|available|compare|check|handle|handoff)\b/i.test(text)||
      /[\r\n]/.test(text)&&/\b(?:confirmed|delivered|committed|required|booked)\b/i.test(text));
}
// Original workroom/src/work-capacity.js L1-249
// This is a typed check in the existing WorkRecord. There is no client
// operation for supplying a comparison, choosing rows or declaring completeness.
const capacitySchema="outcome.capacity-check/1";
const hasCapacity=w=>w.studio?.capacitySource!==undefined;
const capacityOwner=w=>w.sharing?.owner||actorRef(w,"Owner");
const capacityFail=()=>fail("The comparison no longer matches the saved list. Reopen the source.",409);
const capacityFields=w=>workSources(w).filter(s=>s.capacityItem);
const capacityTerm=s=>({item:s.capacityItem,field:s.id,version:s.v,value:s.fact.value,unit:s.fact.unit});
const capacityExclusion=i=>({item:i.id,status:i.status,reason:i.reason,source:i.ref});

// Compile the actual operands from the typed fields. They must subsequently
// reconcile with the independently read source inventory, including omissions.
function capacityComparisonRecord(w,inventory){
  return {schema:"outcome.capacity-comparison/1",source:inventory.id,version:inventory.version,
    operation:"sum",operator:"<=",limit:inventory.limit,
    terms:capacityFields(w).filter(s=>s.fact.value!==null).map(capacityTerm),
    exclusions:inventory.items.filter(i=>i.role==="excluded").map(capacityExclusion)};
}
function capacityFieldCheck(w,item,s,unit){
  if(!s||!Array.isArray(s.history)||s.label!==item.label||s.v!==s.history.length+1)capacityFail();
  const versions=[...s.history,s];
  for(const [index,v] of versions.entries()){
    const f=v.fact,p=v.provenance;
    if(v.v!==index+1||!f||!p||f.label!==item.label||f.type!=="count"||f.unit!==unit||v.body!==factDisplay(f))capacityFail();
    if(!index){
      if(f.value!==item.original||!revisionSame(p.source,item.ref)||!revisionSame(p.by,capacityOwner(w)))capacityFail();
    }else{
      if(f.value!==readFactValue("count",unit,p.statement)||f.value===versions[index-1].fact.value)capacityFail();
      if(p.grant){
        const grant=w.sharing?.grants.find(g=>g.id===p.grant);
        const applied=Date.parse(p.when);
        if(!grant||grant.work!==w.id||grant.mode!=="confirm"||!samePrincipal(grant.owner,capacityOwner(w))||
          !samePrincipal(grant.to,p.by)||!p.operation||!revisionSame(grant.rights,["confirmFact"])||
          !(Date.parse(grant.issued)<=applied&&applied<grant.until)||grant.revoked&&!(applied<=Date.parse(grant.revoked))||
          !revisionSame(grant.scope,capacityScope(s,item,index)))capacityFail();
      }else if(!revisionSame(p.by,capacityOwner(w)))capacityFail();
    }
  }
}
function capacityInputs(w){
  const source=studioSource(w),g=w.studio.workContract,c=g.check;
  if(!source||source.id!==w.studio.capacitySource||w.goal!==source.body||!hasCheck(w)||c?.schema!==capacitySchema)capacityFail();
  const inventory=capacityTable(source),actual=c.comparison,fields=capacityFields(w);
  if(!revisionSame(c.inventory,inventory)||workSources(w).length!==fields.length+1)capacityFail();
  const required=[],excluded=[],gaps=inventory.problems.map(p=>({id:p.id,version:source.v,question:p.why}));
  const byItem=new Map(fields.map(s=>[s.capacityItem,s]));
  if(byItem.size!==fields.length||new Set(fields.map(s=>s.id)).size!==fields.length)capacityFail();
  const rows=inventory.items.map(item=>{
    const row={...item,value:item.original};
    if(item.role==="excluded")excluded.push(capacityExclusion(item));
    else if(item.role==="open")gaps.push({id:item.id,version:source.v,question:item.reason});
    else if(inventory.limit&&inventory.items.length<=24){
      const s=byItem.get(item.id);
      capacityFieldCheck(w,item,s,inventory.limit.unit);
      byItem.delete(item.id);
      Object.assign(row,capacityTerm(s),{by:s.provenance.by,originalSource:item.ref});
      if(s.fact.value===null)gaps.push({id:item.id,version:s.v,field:s.id,question:item.unresolvedQuantity?item.reason:"How many "+s.fact.unit+" are committed for "+s.label+"?"});
      else{
        if(item.unresolvedQuantity){
          delete row.unresolvedQuantity; // Original alternatives stay in the exact source citation.
          row.reason="Current commitment with a clarified count";
        }
        required.push(capacityTerm(s));
      }
    }
    return row;
  });
  if(byItem.size||actual?.schema!=="outcome.capacity-comparison/1"||actual.source!==source.id||actual.version!==source.v||
     actual.operation!==inventory.operation||actual.operator!==inventory.operator||!revisionSame(actual.limit,inventory.limit)||
     !revisionSame(actual.terms,required)||!revisionSame(actual.exclusions,excluded))capacityFail();
  const [first,...items]=actual.terms;
  const total=first?scaledComparisonTotal(first,{factor:1,operands:{kind:"sum",items}})/1000:0;
  if(!Number.isSafeInteger(total))capacityFail();
  const reviewed=!!c.review&&revisionSame(c.review.subject,actual)&&revisionSame(c.review.by,capacityOwner(w));
  if(c.review&&(!reviewed||gaps.length))capacityFail();
  return {source,rows,gaps,total,limit:actual.limit,terms:actual.terms,reviewed};
}
function capacityResult({gaps,limit,total}){
  if(gaps.length)return "Keep the commitment open. "+gaps[0].question;
  const spare=limit.value-total,unit=limit.unit;
  if(!total)return "No listed work needs capacity. Check the schedule before promising delivery.";
  if(spare<0)return "Hold the promise. Ask for room for "+(-spare)+" more "+(spare===-1?"unit":unit)+" or revise the committed count.";
  return "The confirmed work fits the stated capacity. "+(spare?"Spare capacity ("+unit+"): "+spare+".":"No capacity remains.")+
    " Check the schedule before promising delivery.";
}
function capacityPlan(w){
  const g=w.studio.workContract,{source,rows,gaps,total,limit,terms,reviewed}=capacityInputs(w);
  const decision=capacityResult({gaps,limit,total}),fields=capacityFields(w);
  const factRows=rows.length>24?["The full list is in the saved source. No partial sum was used."]:rows.map(row=>row.label+" · "+(row.status||"Unclear status")+" · "+
    (row.value===null?(row.unresolvedQuantity?"unresolved quantity: "+row.unresolvedQuantity:"quantity open"):row.value+" "+(row.unit||""))+
    (row.role==="excluded"?" · excluded, already delivered":row.role==="open"?" · unresolved":""));
  const sum=terms.map(t=>t.value).join(" + ");
  const arithmetic=limit&&(terms.length||!gaps.length)?[
    (terms.length?(gaps.length?"Known subtotal only · ":"Confirmed work · ")+sum:"No listed commitments")+" = "+total+" "+limit.unit,
    "Capacity: "+total+"/"+limit.value+" "+limit.unit+(gaps.length?" · incomplete":
      total>limit.value?" · over by "+(total-limit.value):" · spare "+(limit.value-total))
  ].join("\n"):"No complete capacity comparison yet.";
  const title="Capacity handoff",condition="Internal use only. This checks quantities against the stated capacity. Timing, staffing and delivery are unverified.";
  const node=(id,title,body,sources,dependsOn=[],claim="authored")=>({id,title,kind:"draft",dependsOn,
    sources:sources.map(workCitation),acceptance:[title],sections:[{id,title,body,claim}]});
  const nodes=[
    node("decision","Next action",decision,[],["comparison"],"recommendation"),
    node("comparison","Work and capacity",[...factRows,arithmetic].join("\n"),[source,...fields]),
    node("condition","Before committing",condition,[source]),
    node("note","Owner instructions",checkNote(g),[source])
  ];
  const findings=[];
  if(g.check.overlap?.length)findings.push({severity:"blocking",message:"Your instruction still refers to the previous result. Review and edit it before approval.",nodes:["note"]});
  if(gaps.length||!reviewed)findings.push({severity:"blocking",message:gaps[0]?.question||"Review the listed commitments and capacity before preparing the file.",nodes:["decision","comparison"]});
  return {schema:workProposalVersion,objective:w.goal.slice(0,1600),title,audience:"Internal team",
    terms:{deliverable:"Internal handoff",use:"Compare current commitments with available capacity",limits:[condition]},
    success:["Account for every listed item and retain the owner's instructions."],assumptions:[],nodes,questions:[],
    review:{status:findings.length?"needs_input":"ready",findings}};
}
function capacityView(w){
  const {source,rows,gaps,total,limit,reviewed}=capacityInputs(w);
  const c=w.studio.workContract.check;
  return {capacity:{source:source.id,version:source.v,rows,gaps,limit,total,reviewed,conflict:!!c.overlap?.length,change:c.change||null}};
}
function capacityInstall(w){
  const source=studioSource(w),g=w.studio.workContract,inventory=capacityTable(source);
  w.studio.capacitySource=source.id;
  g.measure=factMeasure;
  for(const item of inventory.items){
    if(item.role!=="required"||!inventory.limit||inventory.items.length>24)continue;
    const fact={type:"count",unit:inventory.limit.unit,label:item.label,value:item.original};
    addSource(w,item.label,factDisplay(fact),"List quantity",source.id+"@"+source.v,{
      visibility:"private",capacityItem:item.id,fact,
      provenance:{source:item.ref,by:capacityOwner(w),when:new Date().toISOString()}});
  }
  g.check={schema:capacitySchema,inventory,comparison:capacityComparisonRecord(w,inventory)};
}
async function capacityOpen(w){
  capacityInstall(w);
  await workAdmit(w,checkPlan(w),await workBasis(w),capacitySchema);
}
async function capacityValidate(w){
  const g=w.studio.workContract;
  if(g.origin!==capacitySchema||!hasCheck(w)||g.status==="stale"||!g.proposal||!w.artifact)capacityFail();
  if(g.status==="ready"){
    await workVerify(w);
    const output=selectedOutput(w);
    if(output!=="Chat"&&!w.staged?.files?.[output])capacityFail();
    if(w.accepted||w.approvalBinding){
      if(!acceptedCurrent(w))capacityFail();
      await checkApprovalBinding(w);
    }
  }else if(!revisionSame(await workCompose(w),w.artifact)||w.staged||w.accepted||w.approvalBinding)capacityFail();
}

// Authority is for a particular version of a single required count. After
// that correction the grant can still be revoked and an exact retry read,
// but cannot authorize another write on the new version.
function capacityScope(s,row,version){
  return {field:s.id,type:"count",label:s.label,unit:s.fact.unit,item:row.id,
    version,source:row.ref.id,sourceVersion:row.ref.version,operation:"confirmFact"};
}
function capacityGrantScope(w,field,grant){
  const row=capacityInputs(w).rows.find(r=>r.field===field&&r.role==="required");
  const s=field&&checkSource(w,field);
  if(!row||!s?.capacityItem||row.unresolvedQuantity&&row.value===null)return null;
  const applied=grant&&s.provenance.grant===grant.id;
  return capacityScope(s,row,applied?s.v-1:s.v);
}
function capacityConflict(g,before,after){
  const old=before.limit,note=checkNote(g);
  const terms=new Set(g.check.overlap||[]);
  for(const row of before.rows){
    if(row.role!=="required"||row.value===null)continue;
    const now=after.rows.find(r=>r.label===row.label&&r.role==="required");
    if(row.value!==now?.value)terms.add(String(row.value));
    if(!now)terms.add(row.label);
  }
  if(old&&old.value!==after.limit?.value)terms.add(String(old.value));
  if(before.total!==after.total)terms.add(String(before.total));
  if(old&&(before.total!==after.total||old.value!==after.limit?.value))terms.add(String(Math.abs(old.value-before.total)));
  if(capacityResult(before)!==capacityResult(after)){
    for(const sentence of capacityResult(before).split(/(?<=[.?!]) /))
      if(!capacityResult(after).includes(sentence))terms.add(sentence);
  }
  const overlap=[...terms].filter(t=>noteMentions(note,t));
  if(overlap.length)g.check.overlap=overlap;
}
async function capacityRefresh(w,before,reason){
  const g=w.studio.workContract,c=g.check;
  if(c.review){
    (c.previousReviews??=[]).push(c.review);
    delete c.review;
  }
  c.comparison=capacityComparisonRecord(w,c.inventory);
  capacityConflict(g,before,capacityInputs(w));
  await workInvalidate(w,[c.inventory.id],reason);
  await workAdmit(w,checkPlan(w),g.basis,capacitySchema);
}
async function capacityCorrect(w,entry,actor,grant){
  await capacityValidate(w);
  const before=capacityInputs(w),c=w.studio.workContract.check;
  const s=capacityFields(w).find(f=>f.id===entry.field);
  if(!s||entry.version!==s.v||entry.unit!==s.fact.unit||entry.type!=="count")
    fail("Select the current item and its original unit.",409);
  const value=readFactValue("count",entry.unit,entry.body);
  if(s.fact.value===value)return false;
  s.history.push({v:s.v,body:s.body,fact:s.fact,provenance:s.provenance});
  s.fact={...s.fact,value};s.v++;s.body=factDisplay(s.fact);
  s.provenance={by:actor,when:new Date().toISOString(),grant,statement:entry.body,operation:entry.requestId||null};
  c.change={field:s.id,label:s.label,from:s.history.at(-1).body,to:s.body,by:actor,version:s.v};
  await capacityRefresh(w,before,s.label+" · "+c.change.from+" → "+c.change.to);
  return true;
}

async function capacityCommand(w,p,env,key,obj){
  const replace=p.op==="replaceCapacity";
  exactFields(p,["op","seq","rev","hash","basis",...(replace?["sourceId","version","body"]:[])]);
  const g=w.studio.workContract,c=g.check,{source,gaps,reviewed}=capacityInputs(w);
  if(p.seq!==w.seq||p.rev!==w.rev||p.hash!==w.artifact.hash||p.basis!==g.basis||w.seq>=160)
    fail("Reopen the current revision before reviewing it.",409);
  const by=w.sharing?workPrincipal(env):capacityOwner(w);
  if(!replace){
    if(gaps.length||reviewed||c.overlap?.length)fail("Resolve the specific open items before review.",409);
    c.review={subject:c.comparison,by,when:new Date().toISOString(),revision:w.rev,basis:g.basis};
    await workInvalidate(w,[source.id],"Reviewed the list and capacity.");
    await workAdmit(w,checkPlan(w),g.basis,capacitySchema);
    return workSave(w,env,key,obj.etag,"Reviewed this comparison. No download permission granted.");
  }
  const body=required(p.body,3000);
  if(p.sourceId!==source.id||p.version!==source.v||body===source.body)fail("Check the list version.",409);
  revisionFormat(body);
  const before=capacityInputs(w),next=capacityTable({...source,v:source.v+1,body});
  // A new list may change the status of an item. Silently dropping a
  // commitment or substituting another label cannot settle an open count.
  for(const prior of before.rows){
    // An unparsed free-text line has no reliable name. A named row with
    // unsupported units, arithmetic or status must still be accounted for.
    if(prior.role==="excluded"||prior.role==="open"&&!prior.status)continue;
    const current=next.items.find(i=>i.label===prior.label);
    if(!current||prior.role==="required"&&prior.value===null&&current.role!=="required")
      fail("Keep the unresolved or committed item in the list: "+prior.label,409);
  }
  source.history.push({v:source.v,body:source.body,check:c,by,when:new Date().toISOString()});
  for(const field of capacityFields(w))field.active=false;
  source.v++;source.body=body;w.goal=body;
  capacityInstall(w);
  if(c.overlap)g.check.overlap=c.overlap;
  g.check.change={source:source.id,version:source.v,by};
  await capacityRefresh(w,before,"Replaced the source list. Review the new scope.");
  const grant=w.sharing?.grants.at(-1);
  if(grant&&!grant.revoked){grant.revoked=new Date().toISOString();permissionsChanged(w)}
  return workSave(w,env,key,obj.etag,"Recorded a new list version and retired earlier authority.");
}
// Original workroom/src/work-capacity-ui.js L1-83
// The browser displays the host's interpretation. It never sends a list of
// selected operands, an exclusion, a result or a completeness assertion.
function capacityAccess(w,c){
 const s=w.sharing;
 if(!s||!workAccount||w.expired)return "";
 if(s.grant){
   const g=s.grant,r=c.rows.find(row=>row.field===g.scope.field);
   return '<section class="shareField capacityAccess"><p>'+html(g.to.name)+' · '+html(r.label)+' v'+g.scope.version+
     (r.version!==g.scope.version?' · correction used':' · may correct this count')+' · until '+fmt(g.until)+'</p>'+
     btn("workRevoke","Revoke access","secondary")+'</section>';
 }
 const rows=c.rows.filter(r=>r.field&&!(r.unresolvedQuantity&&r.value===null));
 if(!workContacts.length||!rows.length)return "";
 return '<section class="shareField capacityAccess">'+
   (s.last?.revoked?'<p>Access revoked.</p>':'')+
   '<label>Share one count <select id="capacityField"><option value="">Select an item</option>'+
   rows.map(r=>'<option value="'+html(r.field)+'">'+html(r.label)+' · '+html(r.value??"?")+' '+html(r.unit)+' · v'+r.version+'</option>').join("")+'</select></label>'+
   workContacts.map(person=>btn("capacityAssign","Allow "+html(person.name)+" to correct it","secondary",'disabled data-to="'+html(person.sub)+'"')).join("")+
   '<small>One direct correction within 15 minutes. Only the selected count is shared. Changing access ends download permission.</small></section>';
}
function capacityCount(r,missing=false){
 return '<div class="capacityCount" data-field="'+html(r.field)+'"><label>'+
   html(missing&&r.unresolvedQuantity?r.label+" · Enter one final count in "+r.unit:missing?"How many "+r.unit+" for "+r.label+"?":r.label+" · "+r.unit)+
   '<input maxlength="140" inputmode="numeric" placeholder="'+html(r.value??"Count")+'" autocomplete="off"></label>'+
   (missing?"":btn("capacityPreview","Try scenario","workTextButton","disabled"))+
   btn("capacityCorrect",missing?"Save count":"Correct count","secondary","disabled")+'</div>';
}
function capacityWork(w,draft){
 const c=w.workContract.check.capacity,{change,gaps,reviewed,conflict}=c;
 const author=html(change?.by?.name||"Owner");
 const changed=change&&!reviewed?'<div class="quoteOrigin" role="status">'+author+' · '+
   (change.field?html(change.label)+' · '+html(change.from)+' → '+html(change.to)+' · v'+change.version:
    'New list · v'+change.version)+(w.workContract.revision?.owned.includes("note")?' · Your note is retained.':'')+
   (w.retiredRevision?' Download permission for r'+w.retiredRevision+' ended.':'')+'</div>':"";
 if(w.expired)return draft;
 const open=gaps.filter(g=>g.field).map(g=>capacityCount(c.rows.find(r=>r.field===g.field),true)).join("");
 const issues=gaps.filter(g=>!g.field);
 const review=reviewed||gaps.length||conflict?"":
   '<div class="capacityReview"><span>List v'+c.version+' · '+c.rows.filter(r=>r.role==="required").length+
   ' committed · '+c.rows.filter(r=>r.role==="excluded").length+' delivered outside this run</span>'+
   btn("capacityReview",change?"Review updated comparison":"Use this comparison","primary")+'</div>';
 const amend=c.rows.filter(r=>r.field&&r.value!==null).map(r=>capacityCount(r)).join("");
 const source='<details class="capacitySource"'+(issues.length?' open':'')+'><summary>'+
   (issues.length?'Update the source':'View or revise the source')+' · v'+c.version+'</summary>'+
   (issues.length>1?'<ul>'+issues.slice(1).map(g=>'<li>'+html(g.question)+'</li>').join("")+'</ul>':'')+
   '<label>Brief and list<textarea id="capacitySource" maxlength="3000" rows="7" spellcheck="false">'+html(w.source)+'</textarea></label>'+
   '<p>Outer spaces are trimmed and browser line breaks normalized. A replacement supersedes earlier counts, corrections and permissions. Keep all applicable work in the list.</p>'+
   btn("capacityReplace","Save new list version","secondary","disabled")+'</details>';
 return changed+draft+
   (conflict?'<p role="alert">Your instruction refers to a changed count or conclusion. Edit the note before reviewing the comparison.</p>':'')+
   open+review+
   '<p id="classDraftNotice" role="status" hidden>Save or discard your changes before continuing.</p>'+
   (w.staged?.[w.options.output]||w.options.output==="Chat"?workFileView(w):"")+
   (issues.length?source:"")+capacityAccess(w,c)+
   (amend?'<details class="capacityAmend"><summary>Correct a count or try a scenario</summary>'+amend+'</details>':'')+(issues.length?'':source);
}
function capacityEdits(){
 if(!current?.workContract?.check?.capacity)return [];
 const edits=Array.from(document.querySelectorAll(".capacityCount input")).filter(el=>el.value!=="");
 const list=$("#capacitySource");
 if(list&&list.value!==current.source.replace(/\r\n?/g,"\n"))edits.push(list);
 return edits;
}
function capacityControls(dirty,edits){
 for(const b of document.querySelectorAll(".capacityCount button,.capacitySource button"))
   b.disabled=dirty||edits.length!==1||!b.parentElement.contains(edits[0])||!edits[0].value.trim();
 for(const b of document.querySelectorAll('[data-action="capacityReview"],.capacityAccess button'))
   b.disabled=dirty||!!edits.length||b.dataset.action==="capacityAssign"&&!$("#capacityField").value;
}
async function capacityAction(key,button){
 const g=current?.workContract,c=g?.check?.capacity;
 if(!c)return false;
 if(key==="capacityReview")await workUICommand("reviewCapacity",{basis:g.basis});
 else if(key==="capacityReplace")await workUICommand("replaceCapacity",{sourceId:c.source,version:c.version,basis:g.basis,body:$("#capacitySource").value});
 else if(["capacityAssign","capacityPreview","capacityCorrect"].includes(key)){
   const row=button.closest(".capacityCount"),field=row?row.dataset.field:$("#capacityField").value;
   const {unit,version}=c.rows.find(r=>r.field===field);
   const scope={field,type:"count",unit,version};
   if(key==="capacityAssign")await workUICommand("assign",{...scope,to:button.dataset.to,mode:"confirm",minutes:15});
   else await workUICommand(key==="capacityPreview"?"previewFact":"correctFact",{...scope,body:row.querySelector("input").value});
 }else return false;
 return true;
}
// Original workroom/src/work-facts.js L3-5
const factMeasure="fact-check";
const hasCheck=w=>w.studio.workContract.measure===factMeasure;
const checkSource=(w,id)=>workSources(w).find(s=>s.id===id);
// Original workroom/src/work-facts.js L7-20
const factDisplay=f=>f.value===null?"?":String(f.value)+(f.unit?" "+f.unit:"");
const factLine=(v,max)=>{
  const s=required(v,max);
  if(/[\r\n\u2028\u2029]/u.test(s))fail("Gunakan satu baris per nilai.");
  return s;
};
function readFactValue(type,unit,raw){
  const text=factLine(raw,140);
  if(type==="text")return text;
  const m=/^(\d{1,9}(?:[.,]\d{1,3})?)(?:\s+(.+))?$/.exec(text);
  if(!m||m[2]&&m[2]!==unit||
    type==="count"&&/[.,]/.test(m[1]))fail("Masukkan satu nilai nonnegatif dengan satuan yang sama. Jumlah harus bulat.");
  return Number(m[1].replace(",","."));
}
// Original workroom/src/work-facts.js L84-86
function factBinding(w){
  const c=w.studio.workContract.check;
  if(hasCapacity(w))return {source:w.studio.capacitySource,check:c,fields:capacityFields(w).map(s=>[s.id,s.capacityItem,s.v,s.fact,s.history,s.provenance])};
// Reviewer adapter
  capacityFail();
}
// Original workroom/src/work-facts.js L146-150
function scaledComparisonTotal(a,rule){
  const base=Math.round(a.value*1000)*rule.factor+(rule.extra?.value??0)*1000;
  return rule.operands?.kind==="sum"
    ?[...rule.operands.items,...(rule.additions||[])].reduce((n,f)=>n+Number(f.value)*1000,base):base;
}
// Original workroom/src/work-facts.js L171-177
function noteMentions(note,term){
  const words=s=>s.toLowerCase().replace(/(\d),(?=\d)/g,"$1.").replace(/[^\p{L}\p{N}.]+/gu," ").replace(/\.(?!\d)/g," ").trim();
  return !!words(term)&&(" "+words(note)+" ").includes(" "+words(term)+" ");
}
function checkNote(g){
  return g.editLog?.filter(e=>e.id==="note").at(-1)?.body||"—";
}
// Original workroom/src/work-facts.js L261-262
function checkPlan(w){
  if(hasCapacity(w))return capacityPlan(w);
// Reviewer adapter
  capacityFail();
}
// Original workroom/src/work-facts.js L345-346
async function changeFact(w,entry,actor,grant=null){
  if(hasCapacity(w))return capacityCorrect(w,entry,actor,grant);
// Reviewer adapter
  capacityFail();
}
// Original workroom/src/work-facts.js L383-384
async function ownerFactCommand(w,p,env,key,obj){
  const actor=w.sharing?workPrincipal(env):actorRef(w,"Owner");
// Original workroom/src/work-facts.js L393-403
  const preview=p.op==="previewFact",target=preview?structuredClone(w):w;
  const changed=await changeFact(target,p,actor);
  if(preview){
    const sections=target.studio.workContract.proposal.nodes.flatMap(n=>n.sections);
    const view=await workView(w,env);
    if((await env.BUCKET.get(key))?.etag!==obj.etag)fail("Buka revisi terbaru.",409);
    return json({...view,preview:{simulation:true,title:w.title,sections}});
  }
  if(!changed)return json(await workView(w,env));
  return workSave(w,env,key,obj.etag,"Corrected one typed fact");
}
// Original workroom/src/work-revision.js L173-177
function revisionFormat(body){
  const unsupported=/\b(?:pptx?|xlsx?|powerpoint|slides?|pdf|excel)\b/i.exec(body);
  if(unsupported&&(/(?:buat(?:kan)?|siapkan|dalam|sebagai|format|ekspor|berkas|file|create|make|export|need|want|as a|kirim|hasilkan|jadikan|minta|perlu|butuh|provide|deliver|send|susun|tolong)[^.!?\n]{0,65}$/i.test(body.slice(0,unsupported.index))||body.trim().toLowerCase()===unsupported[0].toLowerCase()))
    fail(unsupported[0]+" belum didukung. Pilih Word, Markdown, atau hasil di layar. Belum ada perubahan.",422);
}
// Original workroom/src/work-revision.js L3-11
const revisionParts=p=>p.nodes.flatMap(n=>n.sections);
const revisionPart=(p,id)=>revisionParts(p).find(s=>s.id===id);
const revisionSame=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function revisionContract(p,format){
  return {objective:p.objective,audience:p.audience,deliverable:p.terms?.deliverable||p.title,
    use:p.terms?.use||p.objective,format,acceptance:p.success,
    limits:p.terms?.limits||[],assumptions:p.assumptions,
    tasks:p.nodes.map(n=>({id:n.id,title:n.title,dependsOn:n.dependsOn,acceptance:n.acceptance,blocks:n.sections.map(s=>s.id)}))};
}
// Original workroom/src/work-revision.js L41-42
function revisionEditable(g,plan,id){
  if(g.measure===factMeasure&&id==="suggestion")return !!plan&&!!revisionPart(plan,id);
// Reviewer adapter
  return g.measure===factMeasure && id==="note";
}
// Original workroom/src/work-revision.js L58-59
async function revisionEdit(w,p){
  const g=w.studio.workContract,prior=g.previous||g.proposal;
// Reviewer adapter
  const course=false;
// Original workroom/src/work-revision.js L61-63
  if(!revisionEditable(g,prior,p.blockId))fail("Ubah angka melalui koreksi sumber.",409);
  if(!prior||g.transaction||g.pendingImpact||(g.boundPlan&&!course)||g.lastRun?.status==="failed")fail("Bagian ini belum dapat disunting.",409);
  const s=revisionPart(prior,p.blockId),body=required(p.body,10000);
// Original workroom/src/work-revision.js L68-82
  if(!s||await digest(s)!==p.expectedBlockHash||s.body===body)fail("Periksa paragraf terbaru sebelum menyimpan.",409);
  const running=g.lastRun?.status==="running",old=structuredClone(s);
  (g.editLog??=[]).push({id:s.id,seq:w.seq+1,actor:actorRef(w,"Owner"),revision:w.rev,previous:old,body,at:new Date().toISOString()});
  g.ownerBlocks=[...new Set([...(g.ownerBlocks||[]),s.id])];
  // A quote edited by its owner is now authored content, not an exact citation.
  s.body=body;s.claim="authored";
  if(hasCheck(w)){
    if(p.blockId==="suggestion"&&!safeParagraphs(body))fail("Check the review text.");
    if(p.blockId==="note"&&g.check.overlap?.some(term=>noteMentions(body,term)))fail("Catatan masih memuat nilai atau keputusan lama. Periksa kembali.",409);
    if(p.blockId==="note")delete g.check.overlap;
    prior.review=checkPlan(w).review;
  }
  invalidate(w);g.basis=await workBasis(w);
  if(g.previous){g.proposal=g.previous;w.studio.hold="Suntingan disimpan. Perbarui draf berdasarkan sumber terbaru.";}
  else{
// Original workroom/src/work-revision.js L84-90
    g.planRevision++;g.status=prior.review.status;
    w.studio.hold=g.status==="ready"?null:prior.questions[0]?.text||prior.review.findings.find(f=>f.severity==="blocking")?.message||"Tinjau draf.";
    g.changes={changed:prior.nodes.filter(n=>n.sections.includes(s)).map(n=>n.id),kept:prior.nodes.filter(n=>!n.sections.includes(s)).map(n=>n.id),removed:[],added:[],reason:"Suntingan pemilik tersimpan."};
    await workStage(w);
  }
  if(running){g.status="running";w.studio.hold="Suntingan tersimpan. Penyusunan masih berlangsung.";}
}
// Original workroom/src/work-impact.js L65-71
async function checkEvidenceDelta(g,p,env) {
  const pending=g.pendingImpact;
  if(!pending){
    if(g.boundPlan && !g.previous && !g.stale.length && JSON.stringify(g.proposal)!==JSON.stringify(p))
      fail("Ubah sumber lebih dulu agar hasil dapat ditinjau ulang.",409);
    return;
  }
// Reviewer adapter
  fail("Only local comparisons are supported.",409);
}
// Original workroom/src/work-contract.js L1-117
// General work is an explicit contract, not another profession classifier.
// Model output remains untrusted; this module never calls a model or grants rights.
const workContractVersion="outcome.work/1";
const workProposalVersion="outcome.work-plan/1";
function workArray(value,max=40){if(!Array.isArray(value)||value.length>max)fail("Daftar pekerjaan tidak sah.");return value;}
function workId(value){if(typeof value!=="string"||!(/^[a-z][a-z0-9_-]{0,63}$/).test(value))fail("Identitas bagian tidak sah.");return value;}
function workStrings(value,max=20){return workArray(value,max).map(v=>required(v,1200));}
function workSources(w){return w.sources.filter(s=>s.active&&s.origin!=="Expert method");}
async function workBasis(w){
  const teaching=w.studio.workContract.director?.lessonHash||w.studio.workContract.practice?.lessonHash;
  const pin=w.studio.workContract.proposalPin;
  return digest({...(pin?{pin}:{}),...(hasCheck(w)?{typed:factBinding(w)}:{}),...(w.studio.workContract.estimate?{estimate:w.studio.workContract.estimate}:{}),...(teaching?{teaching}:{}),schema:workContractVersion,id:w.id,revision:w.rev,format:w.choices.format,...(w.sharing?{attribution:workAttribution(w)}:{}),
    sources:workSources(w).map(s=>({id:s.id,version:s.v,label:s.label,body:s.body,locator:s.locator}))});
}
function workSourceReference(ref,sources){
  exactFields(ref,["id","version","start","end","quote"]);
  const s=sources.find(s=>s.id===ref.id);
  if(!s||s.v!==ref.version||!Number.isInteger(ref.start)||!Number.isInteger(ref.end)||
     ref.start<0||ref.end<=ref.start||ref.end>s.body.length||
     required(ref.quote,6000)!==s.body.slice(ref.start,ref.end))
    fail("Kutipan sumber tidak cocok dengan versi aktif.",409);
}
function workValidate(proposal,sources){
  if(!proposal||typeof proposal!=="object"||Array.isArray(proposal))fail("Usulan pekerjaan tidak sah.");
  exactFields(proposal,["schema","objective","audience","title","success","assumptions","questions","nodes","review",...(Object.hasOwn(proposal,"terms")?["terms"]:[])]);
  if(Object.hasOwn(proposal,"terms")){
    const t=proposal.terms;
    exactFields(t,["deliverable","use","limits"]);
    required(t.deliverable,240);required(t.use,800);
    if(!workStrings(t.limits).length)fail("Nyatakan batas penggunaan sebelum melanjutkan.");
  }
  if(proposal.schema!==workProposalVersion)fail("Versi kontrak pekerjaan tidak didukung.");
  for(const key of ["objective","audience","title"])required(proposal[key],key==="objective"?1600:240);
  if(!workStrings(proposal.success,12).length)fail("Kriteria hasil diperlukan.");
  const ids=new Set(),sectionIds=new Set(),referenced=new Set();
  const nodes=workArray(proposal.nodes,18);
  if(!nodes.length)fail("Usulkan pekerjaan yang dapat dilakukan.");
  for(const n of nodes){
    exactFields(n,["id","title","kind","dependsOn","sources","acceptance","sections"]);
    workId(n.id);if(ids.has(n.id))fail("Identitas tugas berulang.");ids.add(n.id);
    required(n.title,240);allowed(n.kind,["draft","review"]);
    workArray(n.dependsOn,18).forEach(workId);
    if(new Set(n.dependsOn).size!==n.dependsOn.length)fail("Dependensi tugas berulang.");
    if(!workStrings(n.acceptance,12).length)fail("Kriteria hasil tugas diperlukan.");
    workArray(n.sources,30).forEach(ref=>{workSourceReference(ref,sources);referenced.add(ref.id)});
    if(!n.sources.length&&!n.dependsOn.length)fail("Tugas harus bertumpu pada sumber atau hasil tugas lain.");
    const parts=workArray(n.sections,16);
    if(n.kind==="draft"&&!parts.length)fail("Tugas penulisan memerlukan draf nyata.");
    for(const s of parts){
      exactFields(s,["id","title","body","claim"]);workId(s.id);
      if(s.id==="work-assumptions"||sectionIds.has(s.id))fail("Identitas bagian dokumen berulang atau dicadangkan.");sectionIds.add(s.id);
      required(s.title,240);required(s.body,10000);allowed(s.claim,["source","authored","recommendation","suggestion"]);
      if(s.claim==="suggestion"&&(!safeParagraphs(s.body)||proposal.review?.status!=="needs_input"))
        fail("Usulan yang belum diverifikasi hanya untuk ditinjau.",409);
      if(s.claim==="source"&&!n.sources.some(r=>r.quote===s.body))
        fail("Bagian fakta harus merupakan kutipan tepat dari sumber.",409);
    }
  }
  if(sectionIds.size>48)fail("Terlalu banyak bagian dokumen.");
  if(sources.some(s=>!referenced.has(s.id)))fail("Ada bukti aktif yang belum dipertimbangkan dalam rencana.",409);
  const visiting=new Set(),done=new Set(),byId=new Map(nodes.map(n=>[n.id,n]));
  function visit(id){
    if(!byId.has(id))fail("Dependensi tugas tidak ditemukan.");
    if(visiting.has(id))fail("Rencana tugas membentuk siklus.");
    if(done.has(id))return;
    visiting.add(id);for(const dep of byId.get(id).dependsOn)visit(dep);visiting.delete(id);done.add(id);
  }
  for(const n of nodes)visit(n.id);
  const assumptionIds=new Set();
  for(const a of workArray(proposal.assumptions,20)){
    exactFields(a,["id","text","consequence"]);workId(a.id);
    if(assumptionIds.has(a.id))fail("Asumsi berulang.");assumptionIds.add(a.id);
    required(a.text,1200);required(a.consequence,1200);
  }
  const questionIds=new Set();
  for(const q of workArray(proposal.questions,12)){
    exactFields(q,["id","text","why","blocks"]);workId(q.id);
    if(questionIds.has(q.id))fail("Pertanyaan berulang.");questionIds.add(q.id);
    required(q.text,700);required(q.why,700);
    if(!workArray(q.blocks,18).length||q.blocks.some(id=>!ids.has(id)))fail("Pertanyaan harus menunjuk pekerjaan yang terhambat.");
  }
  exactFields(proposal.review,["status","findings"]);allowed(proposal.review.status,["ready","needs_input"]);
  for(const f of workArray(proposal.review.findings,20)){
    exactFields(f,["severity","message","nodes"]);allowed(f.severity,["blocking","advisory"]);required(f.message,1600);
    if(!workArray(f.nodes,18).length||f.nodes.some(id=>!ids.has(id)))fail("Temuan tinjauan harus menunjuk tugas yang sah.");
  }
  const held=proposal.questions.length>0||proposal.review.findings.some(f=>f.severity==="blocking");
  if((proposal.review.status==="needs_input")!==held)fail("Status tinjauan tidak sesuai pertanyaan atau temuan.");
  if(new TextEncoder().encode(JSON.stringify(proposal)).length>55000)fail("Usulan pekerjaan terlalu besar.",413);
  return structuredClone(proposal);
}
function workImpact(plan,sourceIds,all=false){
  if(!plan)return [];
  const changed=new Set(plan.nodes.filter(n=>all||n.sources.some(r=>sourceIds.includes(r.id))).map(n=>n.id));
  let more=true;while(more){more=false;for(const n of plan.nodes)if(!changed.has(n.id)&&n.dependsOn.some(id=>changed.has(id))){changed.add(n.id);more=true}}
  return plan.nodes.filter(n=>changed.has(n.id)).map(n=>n.id);
}
function workRetain(previous,next,stale=[]){
  if(!previous)return;
  const candidates=new Map(next.nodes.map(n=>[n.id,n]));
  for(const n of previous.nodes){
    if(stale.includes(n.id))continue;
    const replacement=candidates.get(n.id);
    // A source correction is not authority to rewrite unrelated content or dependencies.
    if(!replacement||JSON.stringify(replacement)!==JSON.stringify(n))
      fail("Usulan mengubah bagian yang tidak terdampak. Pertahankan bagian itu atau nyatakan perubahan tujuan.",409);
  }
}
function workNodeSources(plan,id,seen=new Set()){
  if(seen.has(id))return [];seen.add(id);
  const node=plan.nodes.find(n=>n.id===id);
  return [...new Set([...node.sources.map(s=>s.id),...node.dependsOn.flatMap(dep=>workNodeSources(plan,dep,seen))])];
}
async function workCompose(w){
  studioExpiry(w);
  const g=w.studio.workContract,p=g.proposal;
  if(!p||g.stale?.length||g.basis!==await workBasis(w))fail("Perbarui bagian yang terdampak sebelum menyiapkan berkas.",409);
// Reviewer adapter
  if(!hasCheck(w)||g.director||g.practice||g.transaction||g.pendingImpact) fail("Outside reviewer scope.",409);
// Original workroom/src/work-contract.js L119-119
  workValidate(p,workSources(w));
// Original workroom/src/work-contract.js L126-128
  if(g.proposalPin&&g.status==="ready"&&(!hasCheck(w)||!g.check?.rule||g.proposalPin!==await digest(w.goal)))
    fail("Periksa usulan dan sumber sebelum menyetujui.",409);
  if(hasCheck(w)&&(p.review.status!==g.status||!revisionSame(p,checkPlan(w))))fail("Periksa fakta dan hasil terbaru.",409);
// Original workroom/src/work-contract.js L130-136
  const parts=p.nodes.flatMap(n=>n.sections.map(s=>({...section(s.id,s.title,s.body,workNodeSources(p,n.id)),claim:s.claim,nodeId:n.id})));
  if(p.assumptions.length)parts.push({...section("work-assumptions","Asumsi dan batas penggunaan",p.assumptions.map(a=>a.text+" — "+a.consequence).join("\n"),[]),claim:"recommendation"});
  for(const s of parts)s.hash=await digest(s);
  const a={kind:"Professional work",title:p.title,composition:"Outcome first",sections:parts,
    studioContract:workContractVersion,options:w.studio.options,decision:{language:"id",effect:"draft only"},
    basis:g.basis,planRevision:g.planRevision,expires:w.studio.expires,revision:w.rev};
  if(g.documentLayout==="outline-v1"&&p.terms&&w.choices.format==="Word")a.documentLayout=g.documentLayout;
// Original workroom/src/work-contract.js L138-138
    a.documentLabel=p.terms.deliverable+" · r"+w.rev;
// Original workroom/src/work-contract.js L141-196
  if(p.terms||g.editLog||g.reviewLog)a.authoring=await digest({contract:revisionContract(p,w.choices.format),
    plan:p,edits:g.editLog||[],owners:g.ownerBlocks||[],reviews:g.reviewLog||[]});
  a.hash=await digest(a);return a;
}
async function workVerify(w){
  const g=w.studio.workContract;
  if(g.transaction||g.status!=="ready"||g.lastRun?.status==="running"||w.studio.hold)fail("Pekerjaan ini masih menunggu bukti atau tinjauan.",409);
  const expected=await workCompose(w);
  if(JSON.stringify(expected)!==JSON.stringify(w.artifact)||w.choices.format!==w.studio.options.output)
    fail("Draf atau sumber tidak sesuai revisi yang ditinjau.",409);
}
async function workAdmit(w,proposal,basis,origin,env={}){
  const g=w.studio.workContract;
  if(basis!==await workBasis(w))fail("Usulan berasal dari revisi atau sumber yang sudah berubah.",409);
  let p;
  try{
    p=workValidate(proposal,workSources(w));
    workRetain(g.previous||g.proposal,p,g.stale||[]);
    await checkEvidenceDelta(g,p,env);
  }catch(e){
    if(e.status===400||e.status===409)fail(e.message,422);
    throw e;
  }
  if(w.artifact&&!g.stale?.length&&JSON.stringify(p)===JSON.stringify(g.proposal)){
    g.status=p.review.status==="ready"?"ready":"needs_input";
    w.studio.hold=g.status==="ready"?null:(p.questions[0]?.text||p.review.findings.find(f=>f.severity==="blocking")?.message);
    return;
  }
  const old=g.previous||g.proposal;
  // Regenerating unchanged work cannot replace an approved file at the same revision.
  if(w.artifact&&JSON.stringify(p)!==JSON.stringify(g.proposal))invalidate(w);
  const oldIds=new Set((old?.nodes||[]).map(n=>n.id)),newIds=new Set(p.nodes.map(n=>n.id));
  const priorChanged=g.stale||[];
  g.changes={changed:priorChanged.filter(id=>newIds.has(id)),kept:p.nodes.filter(n=>oldIds.has(n.id)&&!priorChanged.includes(n.id)).map(n=>n.id),
    added:p.nodes.filter(n=>!oldIds.has(n.id)).map(n=>n.id),removed:[...oldIds].filter(id=>!newIds.has(id)),reason:g.changeReason||"Draf pertama dari sumber aktif"};
  g.proposal=p;g.previous=null;g.stale=[];g.planRevision++;g.basis=await workBasis(w);g.origin=origin;
  g.status=p.review.status==="ready"?"ready":"needs_input";
  w.title=p.title;w.studio.hold=g.status==="ready"?null:(p.questions[0]?.text||p.review.findings.find(f=>f.severity==="blocking")?.message);
  await workStage(w);
}
async function workStage(w){
  const g=w.studio.workContract,p=g.proposal,origin=g.origin;
  w.artifact=await workCompose(w);w.checked=g.status==="ready"?w.artifact.hash:null;
  w.verification=g.status==="ready"?{contract:evidenceContract,hash:w.artifact.hash}:null;
  w.staged=g.status==="ready"&&w.choices.format!=="Chat"?{files:await prepareFiles(w)}:undefined;
  w.trace=[{operation:"validate-work-contract",provider:"local",result:"Source passages, dependencies and revision checked; semantic quality requires review"},
    {operation:"admit-worker-content",provider:origin,result:p.nodes.length+" persisted task results"}];
}
async function workInvalidate(w,sourceIds,reason,all=false){
  const g=w.studio.workContract,prior=g.previous||g.proposal;
  const stale=[...new Set([...(g.stale||[]),...workImpact(prior,sourceIds,all)])];
  g.previous=prior;g.stale=stale;g.changeReason=reason;
  g.changes={changed:stale,kept:(prior?.nodes||[]).filter(n=>!stale.includes(n.id)).map(n=>n.id),added:[],removed:[],reason};
  invalidate(w);g.basis=await workBasis(w);g.status="stale";
  w.studio.hold="Sumber berubah. Perbarui bagian yang terdampak sebelum menyetujui unduhan.";
}
// Original workroom/src/work-sharing.js L1-12
// Application identities are verified by the local host. A roster entry,
// mentioned name, browser label, URL or operation body never proves identity.
const sharingDenied=()=>fail("Akses tidak tersedia untuk akun ini.",403);
const samePrincipal=(x,y)=>!!x&&!!y&&x.sub===y.sub&&x.issuer===y.issuer;
function workPrincipal(env){
  const a=env.WORK_ACCESS;
  if(!a?.actor||!(a.until>Date.now()))sharingDenied();
  return a.actor;
}
function workAttribution(w){
  return {owner:w.sharing.owner,sources:workSources(w).filter(s=>s.provenance).map(s=>[s.id,s.v,s.provenance])};
}
// Original workroom/src/work-sharing.js L14-15
function sharedRate(w){
  if(hasCapacity(w))return capacityFields(w).find(s=>s.id===w.sharing.grants.at(-1)?.scope?.field);
// Reviewer adapter
  capacityFail();
}
// Original workroom/src/work-sharing.js L21-22
function factScope(w,field,grant){
  if(hasCapacity(w))return capacityGrantScope(w,field,grant);
// Reviewer adapter
  capacityFail();
}
// Original workroom/src/work-sharing.js L28-32
function currentAssignment(w){
  const g=w.sharing?.grants.at(-1);
  return g&&!g.revoked&&g.work===w.id&&g.generation===permissionGeneration(w)&&
    samePrincipal(g.owner,w.sharing.owner)&&g.until>Date.now()&&g.until<=studioDeadline(w)&&
    (hasCheck(w)?g.mode==="confirm"&&revisionSame(g.rights,["confirmFact"])&&g.scope&&revisionSame(g.scope,factScope(w,g.scope.field,g)):
// Reviewer adapter
      false)?g:null;
// Original workroom/src/work-sharing.js L34-39
}
function assertAssignment(w,env){
  const g=currentAssignment(w);
  if(!g||!samePrincipal(workPrincipal(env),g.to))sharingDenied();
  return g;
}
// Original workroom/src/work-sharing.js L41-54
async function assignmentStamp(w,g){
  const s=sharedRate(w);
  return digest([w.id,g.id,g.generation,g.mode,g.until,w.rev,s?.v||0,w.studio.workContract.basis,
    ...(g.scope?[g.scope,g.to]:[])]);
}
async function assignmentView(w,env){
  const g=assertAssignment(w,env),s=sharedRate(w);
  const own=w.sharing.receipts.filter(r=>r.grant===g.id).at(-1);
  if(hasCheck(w)){
    const {label,type,unit,field}=g.scope;
    return {id:w.id,label:"Fact · "+w.id.slice(0,8),field,type,unit,mode:g.mode,until:g.until,question:label,
      amount:s.fact.value,version:s.v,...(hasCapacity(w)?{spent:s.v!==g.scope.version}:{}),last:own?{id:own.requestId,statement:own.body,status:own.receipt.status}:null,
      snapshot:await assignmentStamp(w,g)};
  }
// Reviewer adapter
  sharingDenied();
}
// Original workroom/src/work-sharing.js L98-99
async function manageAssignment(w,p,env,key,obj){
  const s=w.sharing,a=workPrincipal(env);
// Reviewer adapter
  if(!hasCapacity(w)||!samePrincipal(s.owner,a)) sharingDenied();
// Original workroom/src/work-sharing.js L101-109
  const create=p.op==="assign",revoke=p.op==="revoke";
  const typed=hasCheck(w);
  if(typed&&!create&&!revoke)sharingDenied();
  exactFields(p,["op","seq","rev","hash",...(create?["field","unit","to","minutes","mode",...(typed?["type","version"]:[])]:revoke?["grant"]:["proposal"])]);
  if(w.seq>=160||p.seq!==w.seq||p.rev!==w.rev||p.hash!==w.artifact?.hash)fail("Perbarui pekerjaan sebelum melanjutkan.",409);
  studioExpiry(w);
  const old=currentAssignment(w);
  if(create||revoke){
    const to=env.WORK_ACCESS.contacts.find(c=>c.sub===p.to);
// Original workroom/src/work-sharing.js L112-113
    const scope=typed&&create?factScope(w,p.field):null;
    if(typed&&create&&(!scope||p.field!==scope.field||p.unit!==scope.unit||p.type!==scope.type||
// Reviewer adapter
       p.version!==scope.version||p.mode!=="confirm"))sharingDenied();
    if(create&&(!to||samePrincipal(to,a)||
// Original workroom/src/work-sharing.js L116-124
       !["suggest","confirm"].includes(p.mode)||![15,60,240].includes(p.minutes)))sharingDenied();
    if(revoke&&(!old||p.grant!==old.id))fail("Akses sudah berubah.",409);
    if(old)old.revoked=new Date().toISOString();
    permissionsChanged(w);
    if(typed){
      if(create)s.grants.push({id:uid(),owner:a,to,work:w.id,generation:w.generation,mode:"confirm",
        scope,rights:["confirmFact"],issued:new Date().toISOString(),until:Math.min(studioDeadline(w),Date.now()+p.minutes*60000)});
      return workSave(w,env,key,obj.etag,create?"Granted correction of one fact":"Revoked fact access");
    }
// Reviewer adapter
  }
  sharingDenied();
}
// Original workroom/src/work-sharing.js L141-142
async function assignmentRoute(request,env,path,p){
  const actor=workPrincipal(env);
// Original workroom/src/work-sharing.js L154-160
  const match=path.match(/^\/api\/studio\/assignment\/([0-9a-f-]{36})$/);
  if(!match)sharingDenied();
  const key="work/"+match[1],obj=await env.BUCKET.get(key),w=await obj?.json();
  if(!w?.sharing||w.id!==match[1])sharingDenied();
  if(hasCapacity(w))await capacityValidate(w);
  const g=assertAssignment(w,env);
  if(request.method==="GET")return json(await assignmentView(w,env));
// Reviewer adapter
  if(!hasCapacity(w))sharingDenied();
// Original workroom/src/work-sharing.js L161-163
  const typed=hasCheck(w);
  const fields=["op","requestId","field","unit","body","snapshot",...(typed?["type","version"]:[])];
  if(request.method!=="POST"||!g.rights.includes(p.op)||!fields.every(k=>Object.hasOwn(p,k))||Object.keys(p).length!==fields.length||
// Reviewer adapter
     p.field!==g.scope.field||p.type!==g.scope.type||p.unit!==g.scope.unit) sharingDenied();
// Original workroom/src/work-sharing.js L165-175
  checkReference(p.requestId);
  const checksum=await digest(fields.map(k=>p[k])),s=w.sharing;
  const prior=s.receipts.find(x=>x.requestId===p.requestId&&samePrincipal(x.actor,actor));
  if(prior){
    if(prior.grant!==g.id)sharingDenied();
    if(prior.checksum!==checksum)fail("Permintaan sama memiliki isi berbeda.",409);
    return json({receipt:prior.receipt,view:await assignmentView(w,env)});
  }
  if(hasCapacity(w)&&p.version!==g.scope.version)sharingDenied();
  if(w.seq>=160||p.snapshot!==await assignmentStamp(w,g))fail("Fakta atau revisi berubah. Muat ulang sebelum menyimpan.",409);
  const proposal=p.op==="suggest";
// Original workroom/src/work-sharing.js L177-178
  let changed=false;
  if(typed)changed=await changeFact(w,p,actor,g.id);
// Original workroom/src/work-sharing.js L184-188
  const receipt={grant:g.id,requestId:p.requestId,actor,version:sharedRate(w)?.v||0,
    status:proposal?"proposed":changed?"applied":"unchanged"};
  s.receipts.push({grant:g.id,requestId:p.requestId,checksum,receipt,actor,body:p.body});
  return workSave(w,env,key,obj.etag,(typed?"Fakta · ":"Harga · ")+receipt.status,receipt,g.until);
}
// Original workroom/src/work-host.js L104-113
async function workSave(w,env,key,etag,label,contribution=null,until){
  event(w,contribution?"Contributor":"Owner",label);w.seq++;
  if(w.sharing)w.events.at(-1).actor=workPrincipal(env);
  if(contribution)assertAssignment(w,env);
  if(w.sharing)until=Math.min(until??Infinity,env.WORK_ACCESS.until,studioDeadline(w));
  if(hasCapacity(w))await capacityValidate(w);
  if(!await env.BUCKET.put(key,JSON.stringify(w),{onlyIf:{etagMatches:etag},until}))fail("Pekerjaan berubah. Buka revisi tersimpan sebelum mencoba lagi.",409);
  if(contribution)return json({receipt:contribution,view:await assignmentView(w,env)});
  return json(await workView(w,env));
}
// Original workroom/src/work-host.js L172-172
async function workCommand(w,p,env,key,obj){
// Reviewer adapter
  if(!hasCapacity(w)||!samePrincipal(workPrincipal(env),w.sharing.owner))sharingDenied();
// Original workroom/src/work-host.js L173-178
  if(hasCapacity(w)){
    await capacityValidate(w);
    if(p.op==="reviewCapacity"||p.op==="replaceCapacity")return capacityCommand(w,p,env,key,obj);
    if(!["editBlock","approve","assign","revoke","correctFact","previewFact"].includes(p.op))
      fail("Use the itemized source to update this work.",409);
  }
// Original workroom/src/work-host.js L183-184
  if(w.sharing&&["assign","revoke","acceptProposal","declineProposal"].includes(p.op))return manageAssignment(w,p,env,key,obj);
  const factFields=["field","type","unit","version","body"];
// Reviewer adapter
  const extras={previewFact:factFields,correctFact:factFields,editBlock:["blockId","expectedBlockHash","body"],approve:[]};
// Original workroom/src/work-host.js L186-190
  if(typeof p.op!=="string"||!Object.hasOwn(extras,p.op))fail("Tindakan tidak tersedia untuk pekerjaan ini.");
  exactFields(p,["op","seq","rev","hash",...extras[p.op]]);
  if(p.seq!==w.seq||p.rev!==w.rev||p.hash!==(w.artifact?.hash||null))fail("Revisi berubah. Buka pekerjaan terkini.",409);
  if(w.seq>=160)fail("Batas riwayat tercapai. Pertahankan pekerjaan ini.",409);
  studioExpiry(w);const g=w.studio.workContract;
// Original workroom/src/work-host.js L193-193
  if(!g.transaction&&(p.op==="assessEvidence"||p.op==="defineCheck"||p.op==="previewFact"||p.op==="correctFact"))return ownerFactCommand(w,p,env,key,obj);
// Original workroom/src/work-host.js L207-210
  if(p.op==="editBlock"){
    await revisionEdit(w,p);
    return workSave(w,env,key,obj.etag,"Edited a saved paragraph as owner. Review this revision before downloading.");
  }
// Reviewer adapter
  if(p.op!=="approve")capacityFail();
  await approve(w,env);
  return workSave(w,env,key,obj.etag,"Approved download");
}
// Original workroom/src/authority.js L296-304
function sharedSource(w, source) {
  if (!source?.active) return false;
  for(const id of [source.from,...(source.basis||[])]){
    if(id&&!sharedSource(w,w.sources.find(s=>s.id===id)))return false;
  }
  if(source.from&&source.visibility!=="private")return true;
  return source.sharedVersion === source.v || source.visibility !== "private" &&
    source.origin !== "Owner chat" && source.origin !== "Selected by owner";
}
// Original workroom/src/record.js L4-22
const permissionGeneration=w=>w.generation??1;
const workDestination=w=>"workroom:"+w.id;

function permissionsChanged(w,role){
  w.generation=permissionGeneration(w)+1;
  w.accepted=null;
  w.review=null;
  delete w.approvalBinding;
  for(const proposal of w.candidates){
    if(proposal.status==="Cleared"||proposal.status==="Proposed"){
      proposal.status="Superseded";
    }
  }
  if(role) (w.roleVersions??={})[role]=(w.roleVersions[role]??0)+1;
}
function actorRef(w,role){
  return role+"/"+(role==="Owner"?1:w.roleVersions?.[role]??1);
}
function selectedOutput(w){
// Reviewer adapter
  return w.choices.format==="Word" ? "Word" : null;
// Original workroom/src/record.js L24-26
}
function scopeOf(w){
  if(w.studio)return {requested:[w.choices.format],retained:[w.studio.options.scope],forbidden:["send","purchase","production"]};
// Reviewer adapter
  fail("Studio only.",409);
}
// Original workroom/src/record.js L57-62
function approvalDestination(w){
  return {work:w.id,uri:workDestination(w),scope:w.workspace,effect:"release for download"};
}
// File generation is pure and private. Staging confers no download rights.
async function prepareFiles(w){
  const fmt=selectedOutput(w);
// Original workroom/src/record.js L64-71
  if(!fmt)return {};
  const bytes=await renderFile(w,fmt).arrayBuffer();
  return {[fmt]:await orderBytes(bytes)};
}
// A free-form document permits the existing on-demand downloads. Bind the
// available renderings at approval, without staging an unsolicited pack.
async function approvalFiles(w){
  if(w.artifact.order||selectedOutput(w))return prepareFiles(w);
// Reviewer adapter
  fail("A selected output is required.",409);
}
// Original workroom/src/record.js L77-93
async function approvalSpec(w){
  const a=w.artifact;
  const basis=await Promise.all(w.sources.filter(s=>s.active).map(async s=>[
    s.id,s.v,await digest([s.origin,s.locator,s.label,s.body]),sharedSource(w,s),s.expiresAt||null
  ]));
  return {schema:"workroom.approval/1",workId:w.id,revision:w.rev,hash:a.hash,
    actor:actorRef(w,"Owner"),generation:permissionGeneration(w),destination:approvalDestination(w),
    ...(w.sharing?{principal:w.sharing.owner,attribution:await digest(workAttribution(w))}:{}),
    ...(w.studio?.capacitySource?{comparisonBasis:w.studio.workContract.basis}:{}),
    sources:basis,obligations:scopeOf(w),files:await approvalFiles(w),
    reviewer:w.workspace==="Team"?actorRef(w,"Reviewer"):null};
}
async function bindApproval(w,p){
  await verifyArtifact(w);
  const spec=await approvalSpec(w);
  if(w.staged&&(w.artifact.order||selectedOutput(w))&&JSON.stringify(spec.files)!==JSON.stringify(w.staged.files))
    fail("The staged files changed. Prepare a new revision.",409);
// Original workroom/src/record.js L95-96
  const binding=await digest(spec);
  w.approvalBinding={...spec,digest:binding};
// Original workroom/src/record.js L99-121
}
async function checkApprovalBinding(w){
  const b=w.approvalBinding;
  if(!b||b.digest!==await digest(await approvalSpec(w))||
     b.digest!==await digest(Object.fromEntries(Object.entries(b).filter(([k])=>k!=="digest"))))
    fail("This approval no longer matches the reviewed work.",409);
}
async function verifiedDownload(w,format,role){
  guardOwnerUpdates(w,role);needArtifact(w);
  if(!acceptedCurrent(w))fail("Accept this verified revision before exporting.",409);
  const b=w.approvalBinding;
  if(b){
    await checkApprovalBinding(w);
    if(!Object.hasOwn(b.files,format))fail("This file was not requested.");
    await verifyArtifact(w);
  }else if(w.recordVersion)fail("Recheck the approval for this work.",409);
  const result=await outputFile(w,format,role);
  // orderDownload already hashed the exact response against a.files.
  // approvalSpec above binds those same hashes to this request.
  if(b?.files[format]&&!w.artifact.order&&b.files[format]!==await orderBytes(await result.clone().arrayBuffer()))
    fail("The file differs from the reviewed edition.",409);
  return result;
}
// Original workroom/src/record.js L133-135
function checkReference(id){
  if(typeof id!=="string"||!/^[a-zA-Z0-9_.:-]{8,96}$/.test(id))fail("Supply a stable request reference.",400);
}
// Original workroom/src/record.js L193-196
function memoSourceVersions(w,a){
  return evidenceIds(w,a.sections.flatMap(s=>s.deps)).map(id=>w.sources.find(s=>s.id===id))
    .filter(s=>s?.active).map(s=>s.id+"@"+s.v);
}
// Original workroom/src/authority.js L168-169
function acceptedCurrent(w) {
  return w.artifact && w.accepted?.rev===w.rev && verifiedCurrent(w) && w.accepted?.hash === w.artifact.hash &&
// Reviewer adapter
    w.workspace==="Personal";
}
// Original workroom/src/authority.js L173-175
const evidenceContract = "authority/2";
function verifiedCurrent(w) {
  const contract=w.verification?.contract;
// Reviewer adapter
  return contract===evidenceContract && w.artifact?.revision===w.rev &&
    w.checked===w.artifact.hash && w.verification.hash===w.checked && !w.studio.hold;
}
function guardOwnerUpdates(w,role){
  if(role!=="Owner"||w.workspace!=="Personal"||!hasCheck(w)||w.choices.format!=="Word") sharingDenied();
  requireResolved(w);
}
async function verifyArtifact(w){ guardOwnerUpdates(w,"Owner"); await workVerify(w); }
function workView(w){ return {revision:w.rev,status:w.studio.workContract.status}; }
// Original workroom/src/files.js L2-18
const enc=new TextEncoder();
function zip(parts){
  const chunks=[],dirs=[];let offset=0,size=0,count=0;
  const buf=(n)=>new Uint8Array(n),u16=(b,o,v)=>new DataView(b.buffer).setUint16(o,v,true),u32=(b,o,v)=>new DataView(b.buffer).setUint32(o,v>>>0,true);
  for(const [name,value] of Object.entries(parts)){
    const n=enc.encode(name),b=enc.encode(value);let crc=-1;
    for(const byte of b){crc^=byte;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^-1)>>>0;
    const h=buf(30);u32(h,0,0x04034b50);u16(h,4,20);u32(h,14,crc);u32(h,18,b.length);u32(h,22,b.length);u16(h,26,n.length);chunks.push(h,n,b);
    const d=buf(46);u32(d,0,0x02014b50);u16(d,4,20);u16(d,6,20);u32(d,16,crc);u32(d,20,b.length);u32(d,24,b.length);u16(d,28,n.length);u32(d,42,offset);dirs.push(d,n);size+=d.length+n.length;offset+=30+n.length+b.length;count++;
  }
  const e=buf(22);u32(e,0,0x06054b50);u16(e,8,count);u16(e,10,count);u32(e,12,size);u32(e,16,offset);
  const out=buf(offset+size+22);let i=0;for(const a of [...chunks,...dirs,e]){out.set(a,i);i+=a.length;}return out;
}
const xml=t=>String(t).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function outputFile(w,format,role){
  guardOwnerUpdates(w,role);needArtifact(w);const a=w.artifact;
  if(!acceptedCurrent(w))fail("Accept this verified revision before exporting.",409);
// Original workroom/src/files.js L20-23
  return renderFile(w,format);
}
function renderFile(w,format){
  const a=w.artifact;
// Reviewer adapter
  if(format!=="Word"||selectedOutput(w)!==format) fail("Word only.");
// Original workroom/src/files.js L25-28
  const base=a.title.replace(/[^\p{L}\p{N} -]/gu,"").slice(0,48)||"Work";
  const suffix={Markdown:"md",Text:"txt",Word:"docx",PowerPoint:"pptx",Excel:"xlsx"}[format];
  const mime={xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",md:"text/markdown",txt:"text/plain",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation"}[suffix];
  let data;
// Reviewer adapter
  if(w.delivery) fail("Unsupported.");
// Original workroom/src/files.js L40-48
  else if(suffix==="docx"){const p={...OFFICE.docx},doc=p["word/document.xml"],paras=doc.match(/<w:p>.*?<\/w:p>/g);
    // Opt in on new WorkRecords only. Earlier approvals must render identically.
    if(a.documentLayout==="outline-v1"){
      p["word/styles.xml"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:keepLines/><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>';
      p["word/_rels/document.xml.rels"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="wordStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
      p["[Content_Types].xml"]=p["[Content_Types].xml"].replace("</Types>",'<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>');
    }
    const heading=a.documentLayout==="outline-v1"?paras[2].replace("<w:pPr>",'<w:pPr><w:pStyle w:val="Heading1"/><w:keepNext/>'):paras[2];
    const sub=(tpl,m,t)=>tpl.replace(m,()=>xml(t));const body=[sub(paras[0],"TITLEMARK",a.title),...(a.kind==="Client message"?[]:[sub(paras[1],"FORMMARK",a.documentLabel||a.kind)]),...a.sections.flatMap(s=>[...(a.kind==="Client message"?[]:[sub(heading,"SECTIONMARK",s.title)]),...s.body.split("\n").filter(line=>line.trim()).map(line=>sub(paras[3],"BODYMARK",line))])].join("");
// Reviewer adapter
    p["word/document.xml"]=doc.replace(paras.join(""),()=>body);
// Original workroom/src/files.js L73-79
    if(a.capacityDecision||a.studioContract){
      // This is identity metadata, not a second composition or approval engine.
      // Approval is bound externally to these bytes; embedding its digest would
      // make the staged file depend circularly on its own approval/file digest.
      addFileIdentity(w,a,p);
    }
    data=zip(p);}
// Original workroom/src/files.js L104-105
  return new Response(data,{headers:{"Content-Type":mime,"Content-Disposition":"attachment; filename=work-r"+w.rev+"."+suffix+"; filename*=UTF-8''"+encodeURIComponent(base+" r"+w.rev+"."+suffix),"Cache-Control":"no-store"}});
}
// Original workroom/src/files.js L257-269
function addFileIdentity(w,a,p){
      const refs=memoSourceVersions(w,a);
      const values={WorkId:w.id,Revision:String(a.revision),ArtifactHash:a.hash,
        DecisionContract:a.studioContract||a.capacityDecision.contract,SourceVersions:refs.join(";"),
        ApprovalScope:"release for download"};
      p["docProps/custom.xml"]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+
        '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">'+
        Object.entries(values).map(([name,value],i)=>'<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="'+(i+2)+'" name="'+name+'"><vt:lpwstr>'+xml(value)+'</vt:lpwstr></property>').join("")+'</Properties>';
      p["[Content_Types].xml"]=p["[Content_Types].xml"].replace('</Types>',
        '<Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>');
      p["_rels/.rels"]=p["_rels/.rels"].replace('</Relationships>',
        '<Relationship Id="capacityMemoProperties" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties" Target="docProps/custom.xml"/></Relationships>');
}
// Reviewer adapter
async function approve(w,env){
  if(!samePrincipal(workPrincipal(env),w.sharing.owner)) sharingDenied();
  const p={op:"approve"};
  let label;
// Original workroom/src/adaptive-host.js L408-413
  if(p.op==="approve"){
    if(w.choices.format==="Chat"||!w.artifact||w.accepted||w.studio.hold)fail("Tidak ada berkas baru yang siap disetujui.",409);
    await bindApproval(w,p);
    w.accepted={rev:w.rev,hash:w.artifact.hash,scope:w.workspace};
    label="Pemilik menyetujui unduhan "+w.choices.format;
  }
// Reviewer adapter
}
async function download(env,key,url){
  const obj=await env.BUCKET.get(key),w=await obj.json();
  if(!samePrincipal(workPrincipal(env),w.sharing.owner)) sharingDenied();
// Original workroom/src/adaptive-host.js L347-356
      requireResolved(w);
      studioExpiry(w);
      const q=url.searchParams;
      if(!w.approvalBinding||q.get("approval")!==w.approvalBinding.digest||q.get("hash")!==w.artifact?.hash||
         q.get("rev")!==String(w.rev)||q.get("format")!==selectedOutput(w))fail("Izin unduh tidak berlaku.",409);
      const response=await verifiedDownload(w,q.get("format"),"Owner");
      // A correction may have won the race while the file was being rendered.
      const latest=await env.BUCKET.get(key);
      if(!latest||latest.etag!==obj.etag)fail("This order changed during download. Reopen it.",409);
      studioExpiry(w);return response;
// Reviewer adapter
}
// Reviewer adapter
const workAccount={name:'Planner',issuer:'fiction',sub:'owner'};
const helper={name:'Press lead',issuer:'fiction',sub:'lead'},workContacts=[helper];
const storage='capacity-review-v1';
const sample='Capacity: 140 prints\nItem | Status | Count\nMarigold | booked | 64\nLagoon | required | 53\nOrchid | confirmed | 31\nIris | delivered | 28';
let memory;
const store=typeof document==='undefined'?{
  getItem:()=>memory, setItem:(_,data)=>{memory=data;}
}:localStorage;
const read=()=>JSON.parse(store.getItem(storage)||'null');
let current,task,busy=false;
function ticket(w){
  if(w?.approvalBinding)return {hash:w.artifact.hash,rev:w.rev,approval:w.approvalBinding.digest,format:'Word'};
}
const BUCKET={
  async get(key){
    const w=read()?.job;
    if(w&&key==='work/'+w.id)return {etag:w.seq,json:async()=>structuredClone(w)};
  },
  async put(key,data,{onlyIf,until}){
    const state=read(),previous=state?.job,next=JSON.parse(data);
    if(key!=='work/'+previous?.id||next.id!==previous.id||previous.seq!==onlyIf.etagMatches||Date.now()>=until)return false;
    const retired=previous.approvalBinding&&!next.approvalBinding?ticket(previous):state.retired;
    store.setItem(storage,JSON.stringify({job:next,retired}));
    return true;
  }
};
function env(actor=workAccount){return {BUCKET,WORK_ACCESS:{actor,contacts:workContacts,until:Date.now()+900000}}}
async function openList(input){
  if(read())fail('A job already exists. Reload to open it.');
  const source=required(input,3000);
  if(!capacityIntake(source))fail('Use a capacity line and the three-column list shown in the example.');
  revisionFormat(source);
  const start=Date.now();
  const w={id:uid(),seq:0,rev:1,generation:1,workspace:'Personal',recordVersion:1,
    goal:source,sources:[],candidates:[],events:[],choices:{format:'Word'},
    sharing:{owner:workAccount,grants:[],receipts:[]},
    studio:{started:now(),options:{term:1,scope:'Personal',method:'none',output:'Word'},
      workContract:{status:'needs_plan',planRevision:0,stale:[],documentLayout:'outline-v1'}}};
  w.studio.started=new Date(start).toISOString();
  w.studio.expires=new Date(start+86400000).toISOString();
  addSource(w,'Production list',source,'Selected by owner','Brief',{visibility:'private'});
  await capacityOpen(w);
  await capacityValidate(w);
  store.setItem(storage,JSON.stringify({job:w}));
  return w;
}
async function command(op,extra={}){
  const key='work/'+current.id,obj=await BUCKET.get(key);
  if(!obj)fail('Reopen the saved job.',409);
  const w=await obj.json();
  const response=await workCommand(w,{op,rev:current.rev,seq:current.seq,hash:current.hash,...extra},env(),key,obj);
  return response.json();
}
async function assignment(payload){
  const r=await assignmentRoute({method:payload?'POST':'GET'},env(helper),'/api/studio/assignment/'+current.id,payload);
  return r.json();
}
async function release(t){
  return download(env(),'work/'+current.id,{searchParams:new URLSearchParams(t)});
}

// The CLI and browser exercise the same kernel and synthetic store.
if(typeof module!=='undefined')module.exports={
  sample,read,openList,ticket,assignment,release,uid,command,capacityInputs,capacityValidate,
  revisionPart,digest,orderBytes,currentAssignment,
  restore(data){memory=data},
  select(w){current={id:w.id,seq:w.seq,rev:w.rev,hash:w.artifact.hash}}
};

