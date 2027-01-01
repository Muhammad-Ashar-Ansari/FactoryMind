import type { scan } from "./plc";
import { reading, catalog, tripAt } from "./reliability";
import { base, local } from "./connection";
import { useEffect, useRef, useState } from "react";
import { sample, stations, totals, type State } from "./simulation";
import { metrics, type Log } from "./effectiveness";

type Input = {
  line: string;
  visible: boolean;
  plc: ReturnType<typeof scan>;
  s: State;
  log: Log;
  status: string;
  shift: number;
};
function snapshot(
  { s, log, status, plc, line }: Input,
  session: string,
  seq: number,
) {
  const q = totals(s),
    m = metrics(s, log);
  return {
    session,
    line,
    plc,
    seq,
    utc_ms: Date.now(),
    state: status,
    run_s: m.run / 1000,
    downtime_s: m.lost / 1000,
    inspected: q.inspected,
    accepted: q.good,
    rejected: q.rejected,
    completed_cycles: s.cycles,
    oee_pct: m.oee === null ? null : 100 * m.oee,
    energy_kwh: s.kwh,
    speed_pct: s.active.speed,
    fill_ms: s.active.fill,
    cap_ms: s.active.cap,
    equipment: s.failures
      .filter((f) => f.closed === undefined)
      .map(
        (f) =>
          (tripAt(f) <= m.run ? "Trip" : "Advisory") +
          " · " +
          catalog[f.code][0] +
          " · " +
          reading(f, m.run),
      ),
    readings: stations.map((_, i) => {
      const r = sample(s.t, i, s.events),
        factor = i === 0 ? s.active.speed / 100 : 1;
      return {
        temp_c: r.temp,
        vibration_mm_s: r.vibration,
        rpm: Math.round(r.rpm * factor),
        power_kw: r.power * factor,
      };
    }),
  };
}
export default function Telemetry(input: Input) {
  const latest = useRef(input);
  useEffect(() => {
    latest.current = input;
  });
  const [info, set] = useState({
    status: local ? "Connecting" : "Standalone",
    saved: 0,
    pending: 0,
    dropped: 0,
    invalid: 0,
    session: "",
  });
  useEffect(() => {
    if (!local) return;
    let session = crypto.randomUUID(),
      shift = latest.current.shift,
      seq = 0,
      saved = 0,
      dropped = 0,
      invalid = 0,
      busy = false,
      alive = true,
      stamp = "";
    const queue: ReturnType<typeof snapshot>[] = [];
    const report = (status: string) => {
      if (alive)
        set({
          status,
          saved,
          pending: queue.length,
          dropped,
          invalid,
          session,
        });
    };
    const flush = async () => {
      if (busy) return;
      busy = true;
      try {
        if (!queue.length) {
          const h = await fetch(base + "/health", {
            signal: AbortSignal.timeout(2500),
          });
          if (!h.ok || (await h.json()).service !== "FactoryMind")
            throw Error();
        }
        while (queue.length && alive) {
          const packet = queue[0];
          const response = await fetch(base + "/telemetry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(packet),
            signal: AbortSignal.timeout(2500),
          });
          if (response.status === 422 || response.status === 409) {
            invalid++;
            queue.shift();
            continue;
          }
          if (!response.ok || (await response.json()).saved !== packet.seq)
            throw Error();
          if (packet.session === session) saved++;
          if (queue[0] === packet) queue.shift();
        }
        report("Online");
      } catch {
        report("Offline · retrying");
      } finally {
        busy = false;
      }
    };
    const capture = () => {
      const state = latest.current;
      if (shift !== state.shift) {
        shift = state.shift;
        session = crypto.randomUUID();
        seq = saved = 0;
        stamp = "";
      }
      const key =
        state.status +
        ":" +
        state.plc.inputs.join("") +
        state.plc.mode +
        state.plc.latched +
        ":" +
        state.s.failures
          .map((f) => (f.closed === undefined ? f.code : "x"))
          .join(",") +
        ":" +
        Math.floor(state.s.t + metrics(state.s, state.log).lost / 1000);
      if (state.status !== "Ready" && stamp !== key) {
        stamp = key;
        if (queue.length >= 120) {
          queue.splice(busy ? 1 : 0, 1);
          dropped++;
        }
        queue.push(snapshot(state, session, ++seq));
      }
      if (queue.length || state.visible) void flush();
    };
    capture();
    const timer = setInterval(capture, 1000);
    const event = setInterval(() => {
      if (
        shift !== latest.current.shift ||
        (!stamp.startsWith(latest.current.status + ":") &&
          latest.current.status !== "Ready")
      )
        capture();
    }, 100);
    return () => {
      alive = false;
      clearInterval(timer);
      clearInterval(event);
    };
  }, []);
  if (!input.visible) return null;
  return (
    <article className="quality">
      <div className="row">
        <h2>Local telemetry · Line {input.line}</h2>
        <strong>{info.status}</strong>
      </div>
      {local && <BrokerPanel />}
      {local ? (
        <>
          <p>
            {info.saved} snapshots saved this shift · {info.saved * 3} station
            rows · {info.pending} queued · {info.dropped} dropped ·{" "}
            {info.invalid} refused
          </p>
          <div className="group">
            {info.saved > 0 && (
              <a href={base + "/export.csv?session=" + info.session}>
                Shift CSV
              </a>
            )}
            <a href={base + "/export.csv"}>Factory CSV</a>
            <a href={base + "/export.csv?line=" + input.line}>Line CSV</a>
            <a href="#analytics">Shift history</a>
          </div>
          <small>
            Simulated readings · M-01 drive / M-02 filler / M-03 capper ·
            Stopped states hold the last sensor sample.
          </small>
        </>
      ) : (
        <p>Open the local Vite dashboard to record readings.</p>
      )}
    </article>
  );
}

type Broker = {
  state: string;
  sent: number;
  received: number;
  skipped: number;
  heartbeat_s: number | null;
  topics: Record<string, number>;
};
function BrokerPanel() {
  const [result, setResult] = useState<Broker | null>(null);
  const [message, setMessage] = useState("Checking");
  useEffect(() => {
    let live = true;
    let timer: number;
    async function poll() {
      try {
        const res = await fetch(base + "/mqtt/status", {
          signal: AbortSignal.timeout(2500),
        });
        if (!res.ok) throw Error();
        const data: Broker = await res.json();
        if (live) setResult(data);
      } catch {
        if (live) {
          setResult(null);
          setMessage("API unavailable");
        }
      } finally {
        if (live) timer = window.setTimeout(poll, 1500);
      }
    }
    void poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);
  return (
    <>
      <p role="status">
        {!result
          ? message
          : result.state === "Online"
            ? "MQTT heartbeat healthy"
            : "MQTT · " +
              result.state +
              " · Check Mosquitto. Local recording is independent."}
      </p>
      <details style={{ marginTop: 12 }}>
        <summary style={{ cursor: "pointer" }}>
          MQTT ·{" "}
          <strong
            style={{
              color: result?.state === "Online" ? "#50dfbe" : "#ffbf70",
            }}
          >
            {result?.state ?? message}
          </strong>{" "}
          {result && " · " + result.received + " received"}
        </summary>
        {result && (
          <>
            <p>
              {result.sent} submitted · {result.skipped} skipped · Heartbeat{" "}
              {result.heartbeat_s === null
                ? "pending"
                : result.heartbeat_s + " s ago"}
            </p>
            <small>
              Local broker · Counts since backend start, including heartbeats
            </small>
            {Object.entries(result.topics)
              .sort()
              .map(([name, n]) => (
                <div className="row" key={name}>
                  <code style={{ overflowWrap: "anywhere" }}>{name}</code>
                  <strong>{n}</strong>
                </div>
              ))}
          </>
        )}
      </details>
    </>
  );
}
