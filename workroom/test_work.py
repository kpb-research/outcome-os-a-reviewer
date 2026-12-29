"""New controls, including exact money, draft isolation, permission and restart."""
from copy import deepcopy
from tempfile import TemporaryDirectory
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
import unittest
import sqlite3
from xml.etree import ElementTree
from decisions import RULES, Refused, evaluate
from record import Store, command, digest

def patch(**values):
    return dict(values=values,evidence={k:'Reported '+k for k in values},confirm=True)

class Checks(unittest.TestCase):
    def setUp(self):
        self.folder=TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.store=Store(self.folder.name)
        self.view=self.store.perform(command(None,'open',{'mode':'production','request':'Can I finish the job?'}))
        self.initial=self.view
        self.terms=dict(quantity=300,output=100,setup=30,available='3.5',fee=170,unit_cost='0.4',setup_cost=40,dispatch=10)
    def do(self,op,data,actor='owner'):
        self.view=self.store.perform(command(self.view,op,data,actor))
        return self.view['work']
    def approve(self):
        self.do('review',{'basis':self.view['basis']})
        return self.do('approve',dict(basis=self.view['basis'],permission='download'))['approval']
    def unchanged(self,task):
        before=self.store.read(self.view['work']['id'])
        with self.assertRaises(Refused): task()
        self.assertEqual(before,self.store.read(before['work']['id']))
    def test_boundary_and_restart(self):
        self.assertEqual(self.view['work']['decision']['status'],'ASK')
        self.unchanged(self.approve)
        w=self.do('facts',patch(**self.terms))
        key=w['id']
        self.assertEqual('FITS',w['decision']['status'])
        note='Cover art & print <proof>'
        self.do('note',{'note':note})
        self.do('assign',dict(right='comment',field=None))
        a=self.approve()
        self.unchanged(lambda:self.do('facts',patch(available='3.1'),'contributor'))
        self.unchanged(lambda:self.store.issue(key,a,'contributor'))
        self.unchanged(lambda:self.do('send',{}))
        preview=self.store.perform(command(self.view,'scenario',patch(available='3.1')))
        self.assertEqual(preview['decision']['status'],'HOLD')
        self.assertEqual(self.store.read(key)['work'],self.view['work'])
        req=command(self.view,'facts',patch(available='3.1'))
        self.view=self.store.perform(req)
        self.assertEqual('NO_CHANGE',self.store.perform(req)['effect'])
        self.unchanged(lambda:self.store.perform(req|dict(data=patch(available='3'))))
        self.unchanged(lambda:self.store.issue(key,a,'owner'))
        self.unchanged(lambda:self.do('approve',dict(basis=self.view['basis'],permission='download')))
        self.assertIsNone(self.view['work']['grant'])
        b=self.approve()
        self.unchanged(lambda:self.store.issue(key,a,'owner'))
        self.store=Store(self.folder.name)
        j=self.store.read(key)['work']
        self.assertEqual(j['note'],note)
        self.assertEqual(j['decision']['status'],'HOLD')
        self.assertEqual(j['revision'],4)
        self.assertEqual(j['facts'],w['facts']|{'available':'3.1'})
        raw,r=self.store.issue(key,b,'owner')
        self.assertEqual(digest(raw),b['sha256'])
        with ZipFile(BytesIO(raw)) as z:
            self.assertIsNone(z.testzip())
            txt=' '.join(ElementTree.fromstring(z.read('word/document.xml')).itertext())
        for token in (note,'24 min','Hold the commitment','3.1 h'):
            self.assertIn(token,txt)
        self.do('note',dict(note='One new note'))
        self.unchanged(lambda:self.store.issue(key,b,'owner'))
    def test_field_grant_once(self):
        self.do('facts',patch(**self.terms))
        self.do('assign',dict(right='edit',field='quantity'))
        signed=self.approve()
        self.unchanged(lambda:self.do('facts',patch(fee=1),'contributor'))
        self.unchanged(lambda:self.do('facts',patch(fee=1,quantity=50),'contributor'))
        self.unchanged(lambda:self.do('note',dict(note='hijack'),'contributor'))
        w=self.do('facts',patch(quantity=301),'contributor')
        self.assertEqual(w['decision']['status'],'HOLD')
        self.assertEqual(w['sources']['quantity']['actor'],'contributor')
        self.unchanged(lambda:self.store.issue(w['id'],signed,'owner'))
        self.unchanged(lambda:self.do('facts',patch(quantity=302),'contributor'))
    def test_input_validation(self):
        for x in (True,'-2','3 units','4 or 5','0','1.5','1e32',[]):
            self.unchanged(lambda:self.do('facts',patch(quantity=x)))
        self.unchanged(lambda:self.do('facts',patch(unknown=14)))
        self.unchanged(lambda:self.do('facts',patch(fee='1.222')))
        w=self.do('facts',patch(**(self.terms|dict(dispatch=None))))
        self.assertEqual(['dispatch'],w['decision']['missing'])
        self.assertEqual('FITS',self.do('facts',patch(dispatch=0))['decision']['status'])
        self.assertEqual('ASK',self.do('facts',patch(dispatch=None))['decision']['status'])
    def test_margin_can_fail_alone(self):
        w=self.do('facts',patch(**(self.terms|dict(fee='169.99'))))
        self.assertEqual(w['decision']['status'],'HOLD')
        self.assertIn('$0.01',w['decision']['reason'])
    def test_rate_total_time_and_rounding(self):
        terms=dict(fee=120,minimum=50,on_site=1,finishing='0.75',travel='0.25',support=20,transport=0)
        self.assertEqual(evaluate('rate',terms,True)['status'],'FITS')
        self.assertEqual(evaluate('rate',terms|{'finishing':'0.75001'},True)['status'],'HOLD')
        terms.update(on_site=0,finishing=0,travel=0)
        with self.assertRaises(Refused): evaluate('rate',terms,True)
    def test_fractional_cent_and_time(self):
        v=self.terms|dict(quantity=1,fee=1,unit_cost='1.003',setup_cost=0,dispatch=0)
        a=evaluate('production',v,True)
        self.assertIn('at least $0.01',a['reason'])
        self.assertEqual(a['rows'][-1]['exact'],'-3/1000')
        self.assertIn('Loss under',a['rows'][-1]['display'])
        b=evaluate('production',v|dict(available=0,setup=0,output=999999999),True)
        self.assertIn('<0.000001 min',b['reason'])
        t=dict(fee=120,minimum=50,on_site=1,finishing='0.75001',travel='0.25',support=20,transport=0)
        r=evaluate('rate',t,True)
        self.assertIn('below minimum',r['rows'][3]['display'])
        self.assertEqual(r['rows'][-1]['display'],'$0.01')
        self.assertEqual(r['rows'][-2]['display'],'$120.01')
    def test_protected_stock(self):
        terms={'packs':8,'per_pack':7,'yield':13,'per_batch':'0.8','on_hand':5,'reserved':1}
        self.assertEqual(evaluate('stock',terms,True)['status'],'FITS')
        self.assertEqual(evaluate('stock',terms|dict(reserved='1.01'),True)['status'],'HOLD')
        with self.assertRaises(Refused):evaluate('stock',terms|dict(reserved=6),True)
    def test_stale_binding_and_corruption(self):
        old=command(self.view,'facts',patch(quantity=42))
        w=self.do('facts',patch(**self.terms))
        self.unchanged(lambda:self.store.perform(old))
        a=self.approve()
        self.unchanged(lambda:self.store.issue(w['id'],a|{'sha256':'a'*64},'owner'))
        with sqlite3.connect(self.store.db) as db:db.execute('UPDATE events SET digest=? WHERE seq=2',('a'*64,))
        with self.assertRaises(Refused):Store(self.folder.name).issue(w['id'],a,'owner')

if __name__=='__main__': unittest.main()
