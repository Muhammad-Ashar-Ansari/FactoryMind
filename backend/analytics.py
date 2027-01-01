"""Shift audits and causal rolling features for simulated machines."""
import csv
import io
from collections import deque
from statistics import fmean, pstdev

FIELDS = ("temp_c", "vibration_mm_s", "rpm", "power_kw")


def invalid(p):
    if p.inspected != p.accepted+p.rejected or p.inspected-p.completed_cycles not in (0,1):
        return "Inspection totals disagree"
    if min(p.energy_kwh,p.run_s,p.downtime_s,p.accepted,p.rejected,p.completed_cycles)<0:
        return "Negative cumulative value"
    if p.oee_pct is not None and not 0<=p.oee_pct<=100.0001:
        return "OEE outside range"
    if not (50<=p.speed_pct<=150 and 400<=p.fill_ms<=2000 and 500<=p.cap_ms<=2500):
        return "Setting outside simulation limits"
    for r in p.readings:
        if not (-50<=r.temp_c<=250 and 0<=r.vibration_mm_s<=100 and 0<=r.rpm<=10000 and 0<=r.power_kw<=100):
            return "Sensor outside simulation limits"


def backwards(a,b):
    return any(getattr(b,k)<getattr(a,k) for k in (
        "utc_ms","run_s","downtime_s","accepted","rejected","completed_cycles","energy_kwh"))


def audit(rows, model):
    counts=dict(missing=0,invalid=0,long_gaps=0,held=0,repeated=0)
    valid=[]
    prev=None
    last=0
    for seq,payload in rows:
        counts["missing"]+=seq-last-1
        last=seq
        try:
            p=model.model_validate_json(payload)
            if invalid(p) or p.seq!=seq or (prev and backwards(prev,p)):
                raise ValueError()
        except ValueError:
            counts["invalid"]+=1
            continue
        if prev and p.utc_ms-prev.utc_ms>3000:
            counts["long_gaps"]+=1
        if p.state!="Running":
            counts["held"]+=1
        elif prev and prev.state=="Running" and int(prev.run_s)==int(p.run_s):
            counts["repeated"]+=1
        valid.append(p)
        prev=p
    return valid,counts


def features(packets):
    windows=[deque(maxlen=5) for _ in range(3)]
    prev=None
    for p in packets:
        if p.state!="Running":
            prev=None
            continue
        if (not prev or prev.seq+1!=p.seq or p.utc_ms-prev.utc_ms>3000
                or int(p.run_s)-int(prev.run_s)>1):
            for w in windows:
                w.clear()
        elif int(p.run_s)==int(prev.run_s):
            prev=p
            continue
        prev=p
        for i,r in enumerate(p.readings):
            w=windows[i]
            w.append(r)
            if len(w)<5:
                continue
            row=[p.line,str(p.session),p.seq,p.utc_ms,p.run_s,f"M-0{i+1}","simulation",p.speed_pct,p.fill_ms,p.cap_ms]
            for k in FIELDS:
                values=[getattr(obj,k) for obj in w]
                row.extend([values[-1],fmean(values),pstdev(values),values[-1]-values[0]])
            yield row


def export_features(packets):
    buf=io.StringIO()
    writer=csv.writer(buf)
    writer.writerow(["line","session","seq","utc_ms","run_s","machine","source","speed_pct","fill_ms","cap_ms"]+
                    [k+s for k in FIELDS for s in ("","_mean5","_std5","_delta5")])
    yield buf.getvalue()
    for row in features(packets):
        buf.seek(0)
        buf.truncate()
        writer.writerow(row)
        yield buf.getvalue()
