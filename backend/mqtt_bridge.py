"""Best-effort local MQTT mirror. SQLite remains authoritative."""
import asyncio
from contextlib import asynccontextmanager, suppress
import json
from threading import Lock
import time
from uuid import uuid4
import paho.mqtt.client as mqtt


class Bridge:
    def __init__(self):
        self.source = uuid4().hex
        self.lock = Lock()
        self.connected = False
        self.ready = False
        self.sent = self.echoes = self.skipped = 0
        self.topics = {}
        self.last_beat = None
        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2,
                                  client_id="fm-"+self.source[:12])
        self.client.on_connect = self.connect
        self.client.on_disconnect = self.disconnect
        self.client.on_subscribe = self.subscribed
        self.client.on_message = self.receive
        self.client.reconnect_delay_set(1, 8)

    def connect(self, client, userdata, flags, code, properties):
        if code.is_failure:
            return
        with self.lock:
            self.connected = True
        client.subscribe("factorymind/#")

    def subscribed(self, client, userdata, mid, codes, properties):
        with self.lock:
            self.ready = all(not code.is_failure for code in codes)

    def disconnect(self, client, userdata, flags, code, properties):
        with self.lock:
            self.connected = self.ready = False
            self.last_beat = None

    def receive(self, client, userdata, message):
        if len(message.payload)>8192:
            return
        try:
            data = json.loads(message.payload)
        except (ValueError, RecursionError):
            return
        if not isinstance(data,dict) or data.get("bridge") != self.source:
            return
        with self.lock:
            self.echoes += 1
            self.topics[message.topic] = self.topics.get(message.topic,0)+1
            if message.topic == "factorymind/system/heartbeat":
                self.last_beat = time.monotonic()

    def send(self, topic, data):
        with self.lock:
            ready = self.ready
        ok = False
        if ready:
            try:
                result = self.client.publish("factorymind/"+topic,
                    json.dumps(dict(data,bridge=self.source,source="simulation")),qos=0)
                ok = result.rc == mqtt.MQTT_ERR_SUCCESS
            except (ValueError, RuntimeError, OSError):
                pass
        with self.lock:
            self.sent += int(ok)
            self.skipped += int(not ok)

    def mirror(self, p):
        def publish(topic,data):
            self.send(f"lines/{p.line}/{topic}",data)
            if p.line=="01":
                self.send(topic,data)  # Preserve the original Line 01 subscriptions.
        meta = dict(line=p.line,session=str(p.session), seq=p.seq, utc_ms=p.utc_ms, state=p.state)
        warnings = list(p.equipment)
        if p.plc is not None:
            publish("line/plc", dict(meta, **p.plc.model_dump()))
            if p.plc.latched:
                warnings.append("PLC interlock")
        for i,r in enumerate(p.readings,1):
            publish(f"m0{i}/telemetry",dict(meta,**r.model_dump()))
            if r.temp_c>=50 or r.vibration_mm_s>=2.5:
                warnings.append(f"M-0{i} outside demo limits")
        if p.state=="E-stop latched":
            warnings.append("Simulation stop")
        publish("line/status",meta)
        publish("line/production",dict(meta,accepted=p.accepted,rejected=p.rejected,
                  inspected=p.inspected,energy_kwh=p.energy_kwh))
        publish("line/oee",dict(meta,oee_pct=p.oee_pct,run_s=p.run_s,downtime_s=p.downtime_s))
        publish("alerts",dict(meta,active=warnings))

    def status(self):
        with self.lock:
            age = None if self.last_beat is None else round(time.monotonic()-self.last_beat,1)
            state = ("Disconnected" if not self.connected else "Subscribing" if not self.ready
                     else "Waiting for heartbeat" if age is None else "Stale" if age>7 else "Online")
            return dict(state=state,sent=self.sent,received=self.echoes,skipped=self.skipped,
                        heartbeat_s=age,topics=self.topics.copy())

    async def heartbeat(self):
        while True:
            if self.ready:
                self.send("system/heartbeat",dict(utc_ms=int(time.time()*1000)))
            await asyncio.sleep(2)


bridge = Bridge()


@asynccontextmanager
async def lifespan(app):
    bridge.client.connect_async("127.0.0.1",1883,keepalive=10)
    bridge.client.loop_start()
    task=asyncio.create_task(bridge.heartbeat())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task
        bridge.client.disconnect()
        bridge.client.loop_stop()
