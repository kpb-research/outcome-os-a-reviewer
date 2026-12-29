"""Exact, explicitly limited job economics. None means that a fact is still open."""
from decimal import Decimal, localcontext, ROUND_HALF_UP
from fractions import Fraction as Q
import re

class Refused(ValueError):
    pass

def require(flag, why):
    if not flag:
        raise Refused(why)

RULES = {
    "production": {
        "title":"Production quote", "subject":"Time and margin",
        "question":"How many units, at what hourly output, with how much setup and available time? What are the total fee, unit cost, setup charge and dispatch cost?",
        "basis":"All stock is ready. One setup, continuous production at the stated throughput and no other incremental costs. Both time and cost must fit.",
        "fields":{
            "quantity":("Units requested","units","whole"), "output":("Good units per hour","units/h","positive"),
            "setup":("Setup duration","min","number"), "available":("Time before cutoff","h","number"),
            "fee":("Job fee","USD","money"), "unit_cost":("Cost per unit","USD/unit","number"),
            "setup_cost":("One setup charge","USD","money"), "dispatch":("Dispatch","USD","money")}},
    "rate": {
        "title":"Service quote", "subject":"Minimum take-home rate",
        "question":"What is the fee, how much time goes into the work, finishing and travel, what are the two direct expenses, and what hourly minimum should I protect?",
        "basis":"Time is available. Count the entire booking. Only the two itemized direct costs apply. Meeting the minimum exactly qualifies.",
        "fields":{
            "fee":("Booking fee","USD","money"), "on_site":("On site","h","number"),
            "finishing":("Finishing or editing","h","number"), "travel":("Total travel","h","number"),
            "support":("Crew or subcontractor","USD","money"), "transport":("Transport","USD","money"),
            "minimum":("Minimum take-home per hour","USD/h","money")}},
    "stock": {
        "title":"Batch and stock plan", "subject":"Protected stock",
        "question":"How many packs, how many units per pack, and how many per whole batch? How much material does each batch use, how much is on hand and how much is reserved?",
        "basis":"Whole batches only. Stock on hand includes the reserve. No new delivery. Other materials, price and time are covered.",
        "fields":{
            "packs":("Packs requested","packs","whole"), "per_pack":("Units per pack","units","whole"),
            "yield":("Yield per batch","units","whole"), "per_batch":("Material per batch","kg","positive"),
            "on_hand":("Stock including reserve","kg","number"), "reserved":("Protected reserve","kg","number")}}
}

def number(value, kind):
    require(type(value) in (str,int), "Use a decimal string or a whole number.")
    value=str(value).strip()
    require(re.fullmatch(r"(0|[1-9][0-9]{0,8})(?:\.[0-9]{1,6})?",value),
            "Use a non-negative number up to 9 whole and 6 fractional digits.")
    x=Q(value)
    require(kind!="whole" or x.denominator==1, "Whole units required.")
    require(kind not in ("whole","positive") or x>0, "This value must be positive.")
    require(kind!="money" or (x*100).denominator==1, "Money here is in whole cents.")
    return x

def fixed(value, places=2, trim=False):
    with localcontext() as ctx:
        ctx.prec=48
        rounded=(Decimal(value.numerator)/value.denominator).quantize(Decimal(1).scaleb(-places),rounding=ROUND_HALF_UP)
    txt=format(rounded,'f')
    if trim and '.' in txt:
        txt=txt.rstrip('0').rstrip('.')
    return txt

def billable(x):
    """Smallest whole-cent fee covering the exact requirement."""
    return Q(-(-x*100//1),100)

def measure(x,unit):
    if unit in ("USD","USD/h"):
        sign="−" if x<0 else ""
        suffix="/h" if unit=="USD/h" else ""
        if x and abs(x)<Q(1,100):
            return ("Loss under $0.01" if x<0 else "Under $0.01")+suffix
        return sign+"$"+fixed(abs(x))+suffix
    return ("<0.000001" if 0<x<Q(1,1000000) else fixed(x,6,True))+" "+unit

def evaluate(mode, facts, confirmed):
    rule=RULES[mode]
    unknown=[k for k in rule["fields"] if k not in facts]
    v={k:number(s,rule['fields'][k][2]) for k,s in facts.items()}
    if mode=='stock' and 'reserved' in v and 'on_hand' in v:
        require(v['on_hand']>=v['reserved'], "Reserved stock exceeds total stock. Check both amounts.")
    if mode=='rate' and {'on_site','finishing','travel'}<=v.keys():
        require(v['on_site']+v['finishing']+v['travel']>0, "Give the time for the full job. An hourly rate needs positive hours.")
    if unknown or not confirmed:
        question=rule['question'] if not facts else ('Please confirm '+', '.join(rule['fields'][k][0].lower() for k in unknown)+'.' if unknown else "Do the assumptions below cover this job?")
        return dict(status="ASK", title="One check before deciding", reason=question,missing=unknown, rows=[])
    rows=[]
    def row(code,label,x,unit):
        rows.append(dict(code=code,label=label,exact=str(x),unit=unit,display=measure(x,unit)))
    if mode=='production':
        run=v['quantity']/v['output']
        time=run+v['setup']/60
        spare=v['available']-time
        materials=v['quantity']*v['unit_cost']
        cost=materials+v['setup_cost']+v['dispatch']
        margin=v['fee']-cost
        fits=spare>=0 and margin>=0
        row("run","Production time",run,"h")
        row("needed","Time including setup",time,"h")
        row("available","Time available",v['available'],"h")
        row("difference","Minutes spare" if spare>=0 else "Minutes short",abs(spare)*60,"min")
        row("materials","Variable cost",materials,"USD")
        row("cost","Total incremental cost",cost,"USD")
        row("margin","Contribution after costs",margin,"USD")
        why=("The job fits the available time." if spare>=0 else "Find "+measure(-spare*60,'min')+" more before committing.")
        why+=(" The fee covers incremental costs." if margin>=0 else " Raise the fee by at least "+measure(billable(-margin),"USD")+".")
    elif mode=='rate':
        time=v['on_site']+v['finishing']+v['travel']
        cost=v['support']+v['transport']
        net=v['fee']-cost
        rate=net/time
        floor=v['minimum']*time+cost
        fits=rate>=v['minimum']
        row("hours","Total working time",time,"h")
        row("cost","Direct costs",cost,"USD")
        row("take_home","After direct costs",net,"USD")
        row("rate","Effective hourly rate",rate,"USD/h")
        if rate!=v['minimum'] and fixed(rate)==fixed(v['minimum']):
            rows[-1]['display']+=" (rounded, "+("above" if fits else "below")+" minimum)"
        row("minimum","Minimum hourly rate",v["minimum"],"USD/h")
        row("threshold","Lowest fee at this workload",billable(floor),"USD")
        row("headroom","Fee above minimum" if fits else "Fee shortfall",abs(v['fee']-billable(floor)),"USD")
        why="The whole booking meets the minimum." if fits else "Hold the quote. At this workload request at least "+rows[5]['display']+" to meet the minimum."
    else:
        units=v['packs']*v['per_pack']; batches=-(-units//v['yield'])
        required=batches*v['per_batch']
        available=v['on_hand']-v['reserved']
        spare=available-required
        fits=spare>=0
        row("units","Required units",units,"units")
        row("batches","Whole batches",batches,"batches")
        row("made","Units produced",batches*v['yield'],"units")
        row("excess","Extra units",batches*v['yield']-units,"units")
        row("required","Material required",required,"kg")
        row("reserved","Protected stock",v["reserved"],"kg")
        row("usable","Usable stock",available,"kg")
        row("spare","Usable stock left" if fits else "Additional stock needed",abs(spare),"kg")
        why="The reserve stays intact." if fits else "Keep the reserve untouched. Secure "+measure(-spare,'kg')+" more before committing."
    return dict(status="FITS" if fits else "HOLD",title="Fits the stated terms" if fits else "Hold the commitment",reason=why,rows=rows,missing=[])
