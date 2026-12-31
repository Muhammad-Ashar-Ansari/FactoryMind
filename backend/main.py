"""Local FactoryMind telemetry historian. One atomic record per three-station snapshot."""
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
app = FastAPI(title="FactoryMind local telemetry", version="6.1")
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


class Packet(BaseModel):
    model_config = ConfigDict(extra="forbid",allow_inf_nan=False)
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
    readings: tuple[Reading,Reading,Reading]


@app.get("/health")
def health():
    with database() as db:
        db.execute("SELECT 1 FROM snapshots LIMIT 1")
    return {"service":"FactoryMind","storage":"SQLite","status":"online"}


@app.post("/telemetry")
def record(p:Packet):
    if p.inspected != p.accepted+p.rejected:
        raise HTTPException(422,"Inconsistent inspection counts")
    with database() as db:
        db.execute("INSERT OR IGNORE INTO snapshots VALUES (?,?,?)",
                   (str(p.session),p.seq,p.model_dump_json()))
    return {"saved":p.seq}


@app.get("/history")
def history():
    with database() as db:
        return [dict(session=s,snapshots=n,last_utc_ms=t) for s,n,t in db.execute(
            """SELECT session,count(*),max(json_extract(payload,'$.utc_ms')) AS t
               FROM snapshots GROUP BY session ORDER BY t DESC LIMIT 50""")]


@app.get("/export.csv")
def export(session:UUID|None=None):
    def rows():
        out=io.StringIO()
        writer=csv.writer(out)
        writer.writerow([k for k in Packet.model_fields if k!="readings"]+
                        ["source","machine",*Reading.model_fields])
        yield out.getvalue()
        with database() as db:
            sql="SELECT payload FROM snapshots"
            if session:
                sql+=" WHERE session=?"
            for (data,) in db.execute(sql+" ORDER BY session,seq",(str(session),) if session else ()):
                packet=json.loads(data)
                readings=packet.pop("readings")
                out.seek(0)
                out.truncate()
                for i,r in enumerate(readings,1):
                    writer.writerow([*packet.values(),"simulation",f"M-0{i}",*r.values()])
                yield out.getvalue()
    return StreamingResponse(rows(),media_type="text/csv",
          headers={"Content-Disposition":"attachment; filename=factorymind.csv"})
