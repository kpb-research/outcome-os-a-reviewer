"""Single append-only local work history. Operator roles are a local simulation."""
import json
import re
import hashlib
import sqlite3
import uuid
from pathlib import Path
from copy import deepcopy
from contextlib import closing
from decisions import evaluate, RULES, require, Refused
from handoff import document

def canonical(data):
    return json.dumps(data,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)

def digest(data):
    return hashlib.sha256(data if isinstance(data,bytes) else canonical(data).encode()).hexdigest()

def text(s, n=400):
    require(isinstance(s,str) and 0<len(s.strip())<=n and len(s)<=n and
            all(c.isprintable() or c=='\n' for c in s), f"Use plain text up to {n} characters.")
    return s.strip()

def exact(obj,*fields):
    require(type(obj) is dict and set(obj)==set(fields),"The request has unexpected or missing fields.")

def identity(s):
    require(type(s) is str and re.fullmatch('[a-zA-Z0-9_-]{8,68}',s),"Invalid job or action identifier.")
    return s

def initial(key,p):
    exact(p,"request","mode")
    mode=p["mode"]
    require(type(mode) is str and mode in RULES, "Pick a supported decision.")
    return dict(id=key, request=text(p['request'],560), mode=mode, facts={}, sources={}, confirmed=False,
                note="", revision=1, reviewed=None, approval=None, grant=None, last_change=None,
                decision=evaluate(mode,{},False),seq=1)

def content(job):
    return {k:v for k,v in job.items() if k not in ('reviewed','approval','seq','grant')}

def verify_material(job):
    require(job['decision']['status']!='ASK',"Confirm the missing facts and the scope first.")
    return digest(content(job))

def changed(job, p, actor, scenario=False):
    exact(p,'values','evidence','confirm')
    fields=RULES[job['mode']]['fields']
    change=p['values']
    require(type(p['confirm']) is bool and type(change) is dict and set(change)<=set(fields),
            "Match the selected decision and confirm the basis explicitly.")
    old=job['facts']
    if actor=='contributor':
        grant=job['grant']
        require(grant and grant.get('right')=='edit' and grant['revision']==job['revision']
                and list(change)==[grant['field']] and job['confirmed']==p['confirm'],
                "This assignment does not allow that correction.")
    require(type(p['evidence']) is dict and set(p['evidence'])==set(change),
            "Identify a source for each changed fact.")
    result=deepcopy(job)
    edits={}
    for k,v in change.items():
        source=text(p['evidence'][k],1200)
        if v is None:
            if k in old:
                result['facts'].pop(k)
                result['sources'].pop(k)
                edits[k]=[old[k],'unconfirmed']
            continue
        require(type(v) in (str,int), "Enter a number or leave an open fact.")
        val=str(v).strip()
        if val!=old.get(k):
            result['facts'][k]=val
            result['sources'][k]=dict(origin=source, actor=actor, revision=job['revision']+1)
            if k in old:
                edits[k]=[old[k],val]
    result['confirmed']=p['confirm']
    result['decision']=evaluate(job['mode'],result['facts'],result['confirmed'])
    if edits:
        result['last_change']=edits
    if not scenario:
        require(result!=job,"No change to save.")
    return result

def apply(job,command):
    op,p,actor=command['op'],command['data'],command['actor']
    require(actor in ('owner','contributor'), "Unknown role.")
    if op=='open':
        require(job is None and actor=='owner' and command['expected']==0,"Start a new job with an unused ID.")
        return initial(command['job'],p)
    require(job and command['expected']==job['seq'],"This request is stale. Reopen the current work.")
    require(actor=='owner' or op=='facts',"Only the owner can perform this action.")
    new=deepcopy(job)
    if op=='facts':
        new=changed(job,p,actor)
    elif op=='note':
        exact(p,'note')
        new['note']=text(p['note']) if p['note'] else ''
        require(job['note']!=new['note'],"The note has not changed.")
    elif op=='assign':
        exact(p,'right','field')
        require(p['right'] in ('comment','edit','none'),"Unsupported right.")
        if p['right']=='edit':
            require(type(p['field']) is str and p['field'] in job['facts'],"Assign one confirmed fact.")
        else:
            require(p['field'] is None,"Only a scoped editor receives a field.")
        new['grant']=None if p['right']=='none' else dict(**p,revision=job['revision'])
    elif op=='review':
        exact(p,'basis')
        seal=verify_material(job)
        require(p['basis']==seal,"Review the latest decision before approving.")
        new['reviewed']=seal
    elif op=='approve':
        exact(p,'basis','permission')
        basis=verify_material(job)
        require(p['permission']=='download' and job['reviewed']==basis==p['basis'],
                "The owner must review this exact version for a Word download.")
        new['approval']=dict(id=command['id'], job=job['id'], revision=job['revision'],
                             permission='download', material=basis, sha256=digest(document(job)))
    else:
        raise Refused("Unsupported action. No sending, purchasing or booking here.")
    if op in ('note','facts'):
        new.update(revision=job['revision']+1,approval=None,reviewed=None,grant=None)
    new['seq']=job['seq']+1
    return new

def download(job,approval,actor):
    require(actor=='owner' and job['approval'] is not None and approval==job['approval'],
            "No current approval for this file. Review and approve the new revision.")
    seal=verify_material(job)
    require(approval['permission']=='download' and approval['material']==job['reviewed']==seal
            and approval['job']==job['id'] and approval['revision']==job['revision'],
            "The approval is out of date.")
    raw=document(job)
    require(digest(raw)==approval['sha256'],"File bytes changed. Please review again.")
    return raw

class Store:
    def __init__(self,directory):
        path=Path(directory)
        require(not path.is_symlink(),'Use a dedicated local data folder.')
        path.mkdir(exist_ok=True,mode=0o700,parents=True)
        self.db=path/'records.sqlite3'
        require(not self.db.is_symlink(),"Use a plain data file.")
        with closing(self.connect()) as c, c:
            c.execute('CREATE TABLE IF NOT EXISTS events(job TEXT,seq INTEGER,request TEXT UNIQUE, command TEXT, digest TEXT, PRIMARY KEY(job,seq))')

    def connect(self):
        return sqlite3.connect(self.db, timeout=3)

    @staticmethod
    def replay(c,key):
        job=None
        history=[]
        for seq,ident,body,h in c.execute('SELECT seq,request,command,digest FROM events WHERE job=? ORDER BY seq',(identity(key),)):
            req=json.loads(body)
            require(req['job']==key and req['id']==ident, 'A saved action has the wrong identity.')
            job=apply(job,req)
            require(job['seq']==seq and digest(job)==h,"The saved work does not reproduce. Keep the original folder for review.")
            history.append(dict(seq=seq,revision=job['revision'],actor=req['actor'],action=req['op'],
                                id=ident,sha256=h,status=job['decision']['status']))
        return job,history

    def read(self,key):
        with closing(self.connect()) as c:
            job,history=self.replay(c,key)
            require(job is not None,"Choose an existing job.")
            return self.view(job,history)

    def list(self):
        with closing(self.connect()) as c:
            return [dict(id=key,request=json.loads(body)['data']['request']) for key,body in
                    c.execute('SELECT job,command FROM events WHERE seq=1 ORDER BY rowid DESC LIMIT 50')]

    @staticmethod
    def view(job,history,effect='READ'):
        return dict(work=job,history=history,basis=digest(content(job)),effect=effect)

    def perform(self,cmd):
        exact(cmd,'op','job','id','actor','expected','data')
        key=identity(cmd['job'])
        rid=identity(cmd['id'])
        require(type(cmd['expected']) is int and type(cmd['op']) is str and type(cmd['data']) is dict,
                "Use a numbered revision and an action.")
        body=canonical(cmd)
        require(len(body.encode())<=24576,"This action exceeds the local review limit.")
        with closing(self.connect()) as c, c:
            c.execute('BEGIN IMMEDIATE')
            job,history=self.replay(c,key)
            # Retried requests may acknowledge the prior effect, never resurrect an old state.
            old=c.execute('SELECT command FROM events WHERE request=?',(rid,)).fetchone()
            if old:
                require(old[0]==body,"This request ID already names different work.")
                return self.view(job,history,'NO_CHANGE')
            if cmd['op']=='scenario':
                require(job and cmd['actor']=='owner' and job['seq']==cmd['expected'],"Check the current version as owner first.")
                scenario=changed(job,cmd['data'],'owner',True)
                return dict(effect='PREVIEW_ONLY',basis=digest(content(job)),decision=scenario['decision'])
            new=apply(job,cmd)
            require(new['seq']<=500,"This local example has reached 500 actions. Start another job.")
            h=digest(new)
            c.execute('INSERT INTO events VALUES(?,?,?,?,?)',(key,new['seq'],rid,body,h))
            history.append(dict(seq=new['seq'],revision=new['revision'],actor=cmd['actor'],
                                action=cmd['op'],id=rid,sha256=h,status=new['decision']['status']))
            return self.view(new,history,'SAVED')

    def issue(self,key,approval,actor):
        with closing(self.connect()) as c,c:
            c.execute('BEGIN IMMEDIATE')
            job,_=self.replay(c,key)
            require(job is not None,"Missing work record.")
            raw=download(job,approval,actor)
            return raw,job['revision']

def command(view,op,data,actor='owner'):
    job=view['work'] if view else {}
    return dict(op=op,id=uuid.uuid4().hex,job=job.get('id') or uuid.uuid4().hex,
                expected=job.get('seq',0),actor=actor,data=data)
