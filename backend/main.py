"""Local FactoryMind telemetry historian. One atomic record per three-station snapshot."""
from .analytics import audit, invalid, backwards, features, export_features
from .mqtt_bridge import bridge, lifespan
from contextlib import contextmanager
import csv
import io
import json
from pathlib import Path
import sqlite3
from typing import Literal
from uuid import UUID

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.middleware.trustedhost import TrustedHostMiddleware

DB = Path(__file__).with_name("factorymind.db")
app = FastAPI(title="FactoryMind local telemetry", version="11.0",lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origin_regex=r"http://(localhost|127\.0\.0\.1):51[0-9]{2}",
                   allow_methods=["POST","GET"], allow_headers=["Content-Type"])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost","127.0.0.1"])


@contextmanager
def database():
    db = sqlite3.connect(DB, timeout=4)
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS snapshots (
                session TEXT, seq INTEGER, payload TEXT NOT NULL,
                PRIMARY KEY(session,seq))""")
            yield db
    finally:
        db.close()


class Reading(BaseModel):
    model_config = ConfigDict(extra="forbid",allow_inf_nan=False)
    temp_c: float
    vibration_mm_s: float
    rpm: int
    power_kw: float


class PLCImage(BaseModel):
    model_config = ConfigDict(extra="forbid")
    mode: Literal["Auto", "Single"]
    step: Literal["Approach","Fill","Return","Wait for cap","Index","Inhibited","Idle","E-stop","Fault stop","Closed"]
    inputs: tuple[bool,bool,bool,bool,bool,bool]
    outputs: tuple[bool,bool,bool,bool]
    permit: bool
    latched: bool
    running: bool


LineID = Literal["01","02","03"]

class Packet(BaseModel):
    model_config = ConfigDict(extra="forbid",allow_inf_nan=False)
    line: LineID = "01"
    session: UUID
    seq: int = Field(ge=1,le=2**31)
    utc_ms: int = Field(ge=0)
    state: Literal["Running","Paused","E-stop latched","Shift closed","Ready"]
    run_s: float
    downtime_s: float
    inspected: int
    accepted: int
    rejected: int
    completed_cycles: int
    oee_pct: float | None
    energy_kwh: float
    speed_pct: float
    fill_ms: int
    cap_ms: int
    plc: PLCImage | None = None
    equipment: list[str] = Field(default_factory=list, max_length=8)
    readings: tuple[Reading,Reading,Reading]


@app.get("/health")
def health():
    with database() as db:
        db.execute("SELECT 1 FROM snapshots LIMIT 1")
    return {"service":"FactoryMind","storage":"SQLite","status":"online"}


@app.post("/telemetry")
def record(p:Packet):
    error=invalid(p)
    if error:
        raise HTTPException(422,error)
    with database() as db:
        db.execute("BEGIN IMMEDIATE")
        last=db.execute("SELECT seq,payload FROM snapshots WHERE session=? ORDER BY seq DESC LIMIT 1",(str(p.session),)).fetchone()
        if last and Packet.model_validate_json(last[1]).line != p.line:
            raise HTTPException(409,"Session belongs to another line")
        if last and p.seq<=last[0]:
            old=db.execute("SELECT payload FROM snapshots WHERE session=? AND seq=?",(str(p.session),p.seq)).fetchone()
            if old and Packet.model_validate_json(old[0])==p:
                return {"saved":p.seq}
            raise HTTPException(409,"Conflicting or out-of-order sequence")
        if last and backwards(Packet.model_validate_json(last[1]),p):
            raise HTTPException(422,"Timestamp or counters moved backwards")
        inserted=db.execute("INSERT OR IGNORE INTO snapshots VALUES (?,?,?)",
                   (str(p.session),p.seq,p.model_dump_json()))
    if inserted.rowcount:
        bridge.mirror(p)
    return {"saved":p.seq}


@app.get("/history")
def history(line:LineID|None=None):
    with database() as db:
        rows=db.execute("""SELECT session, count(*), max(json_extract(payload,'$.utc_ms')) AS t,
            coalesce(json_extract(payload,'$.line'),'01') AS machine_line FROM snapshots
            WHERE (? IS NULL OR coalesce(json_extract(payload,'$.line'),'01')=?)
            GROUP BY session,machine_line ORDER BY t DESC LIMIT 50""",(line,line))
        return [dict(session=s,snapshots=n,last_utc_ms=t,line=key) for s,n,t,key in rows]


@app.get("/export.csv")
def export(session:UUID|None=None,line:LineID|None=None):
    def rows():
        out=io.StringIO()
        writer=csv.writer(out)
        writer.writerow([k for k in Packet.model_fields if k!="readings"]+
                        ["source","machine",*Reading.model_fields])
        yield out.getvalue()
        with database() as db:
            sql="""SELECT payload FROM snapshots WHERE (? IS NULL OR session=?)
                   AND (? IS NULL OR coalesce(json_extract(payload,'$.line'),'01')=?)
                   ORDER BY session,seq"""
            for (data,) in db.execute(sql,(str(session) if session else None,str(session),line,line)):
                packet=Packet.model_validate_json(data).model_dump()
                readings=packet.pop("readings")
                out.seek(0)
                out.truncate()
                for i,r in enumerate(readings,1):
                    writer.writerow([*packet.values(),"simulation",f"M-0{i}",*r.values()])
                yield out.getvalue()
    return StreamingResponse(rows(),media_type="text/csv",
          headers={"Content-Disposition":"attachment; filename=factorymind.csv"})

@app.get("/mqtt/status")
def mqtt_status():
    return bridge.status()


def load_shift(session):
    with database() as db:
        packets,counts=audit(db.execute("SELECT seq,payload FROM snapshots WHERE session=? ORDER BY seq",
                                      (str(session),)),Packet)
    if not packets:
        raise HTTPException(404,"No usable snapshots")
    return packets,counts


@app.get("/analysis/{session}")
def analysis(session:UUID):
    packets,counts=load_shift(session)
    last=packets[-1]
    stride=max(1,(len(packets)+598)//599)
    series=packets[:-1:stride]+[last]
    return dict(summary=last,checks=counts,valid=len(packets),
                feature_rows=sum(1 for _ in features(packets)),
                series=[dict(seq=p.seq,seconds=p.run_s+p.downtime_s,state=p.state,
                             readings=p.readings,oee=p.oee_pct) for p in series])


@app.get("/features/{session}.csv")
def dataset(session:UUID):
    packets,_=load_shift(session)
    return StreamingResponse(export_features(packets),media_type="text/csv",
        headers={"Content-Disposition":f"attachment; filename=features-{session}.csv"})
