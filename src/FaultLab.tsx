import { useState, useEffect } from "react";
import {
  catalog,
  reliability,
  reading,
  strength,
  tripAt,
  type Failure,
} from "./reliability";
import "./faults.css";
const seconds = (t: number | null) =>
  t === null ? "—" : (t / 1000).toFixed(2) + " s";
export default function FaultLab({
  line,
  visible,
  list,
  run,
  planned,
  running,
  ended,
  inject,
  repair,
}: {
  line: string;
  visible: boolean;
  list: Failure[];
  run: number;
  planned: number;
  running: boolean;
  ended: boolean;
  inject: (
    code: number,
    severity: number,
    ramp: boolean,
    random: boolean,
  ) => void;
  repair: (index: number) => void;
}) {
  const [code, pick] = useState(0),
    [severity, set] = useState(100),
    [ramp, mode] = useState(false),
    [due, schedule] = useState<number | null>(null);
  const r = reliability(list, run, planned);
  const available = catalog
    .map((_, i) => i)
    .filter((i) => !r.active.some((f) => f.code === i));
  useEffect(() => {
    if (!running || due === null || run < due) return;
    const timer = window.setTimeout(() => {
      if (available.length)
        inject(
          available[Math.floor(Math.random() * available.length)],
          severity,
          ramp,
          true,
        );
      schedule(run + 15000);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [running, run, due, available, inject, severity, ramp]);
  if (!visible) return null;
  const total = r.ranked.reduce((n, x) => n + x.ms, 0);
  const history = list
    .flatMap((f, i) => {
      const items = [
        {
          t: f.start,
          text:
            (f.random ? "Random" : "Manual") +
            " · " +
            catalog[f.code][0] +
            " · " +
            f.severity +
            "% · " +
            (f.ramp ? "Gradual" : "Sudden"),
        },
      ];
      if (r.outages.includes(f))
        items.push({
          t: f.tripped ?? f.start + tripAt(f) - f.run,
          text: "Trip · " + catalog[f.code][0],
        });
      if (f.closed !== undefined)
        items.push({ t: f.closed, text: "Repaired · " + catalog[f.code][0] });
      return items.map((x) => ({ ...x, id: i + 1 }));
    })
    .reverse()
    .sort((a, b) => b.t - a.t);
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(history, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "line-" + line + "-fault-events-ms.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <article id="faults">
      <div className="row">
        <h2>Fault injection & reliability</h2>
        <strong>
          {r.active.length} active · {r.outages.length} trips
        </strong>
      </div>
      <p>
        Simulated equipment channels · Start the line to inject. Only 100% trips
        the line. Gradual faults build over 8 running seconds.
      </p>
      <div className="group">
        <select
          aria-label="Fault type"
          value={code}
          onChange={(e) => pick(+e.target.value)}
        >
          {catalog.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Severity"
          value={severity}
          onChange={(e) => set(+e.target.value)}
        >
          {[25, 50, 75, 100].map((n) => (
            <option key={n} value={n}>
              {n}% {n === 100 ? "Critical" : "Advisory"}
            </option>
          ))}
        </select>
        <select
          aria-label="Onset"
          value={Number(ramp)}
          onChange={(e) => mode(!!+e.target.value)}
        >
          <option value={0}>Sudden</option>
          <option value={1}>Gradual</option>
        </select>
        <button
          className="estop"
          disabled={!running || !run || !available.includes(code)}
          onClick={() => inject(code, severity, ramp, false)}
        >
          Inject fault
        </button>
        <label>
          <input
            type="checkbox"
            disabled={ended}
            checked={due !== null}
            onChange={(e) => schedule(e.target.checked ? run + 15000 : null)}
          />{" "}
          Random type every 15 running seconds
        </label>
      </div>
      {r.active.map((f) => (
        <div key={f.code} className="incident">
          <div className="row">
            <strong>
              {catalog[f.code][0]} · {catalog[f.code][1]} ·{" "}
              {Math.round(100 * strength(f, run))}% · {reading(f, run)}
            </strong>
            <button disabled={ended} onClick={() => repair(list.indexOf(f))}>
              Repair {catalog[f.code][0]}
            </button>
          </div>
          <small>Possible cause · {catalog[f.code][5]}</small>
        </div>
      ))}
      {r.active.some((f) => tripAt(f) <= run) && !ended && (
        <p role="alert">
          Fault stop · Repair all tripped faults, then resume manually.
        </p>
      )}
      <div className="row">
        <h2>
          MTBF {seconds(r.mtbf)} · MTTR {seconds(r.mttr)}
        </h2>
        <button disabled={!history.length} onClick={download}>
          Export events
        </button>
      </div>
      <small>
        Running time per trip · Mean trip-to-repair time for closed trips ·
        Current shift only
      </small>
      {total > 0 && (
        <>
          <h3>Fault downtime Pareto</h3>
          {r.ranked.map((x, i) => (
            <div className="loss" key={x.name}>
              <span>
                {x.name} ·{" "}
                {Math.round(
                  (100 *
                    r.ranked.slice(0, i + 1).reduce((a, y) => a + y.ms, 0)) /
                    total,
                )}
                % cumulative
              </span>
              <div>
                <div style={{ width: (100 * x.ms) / total + "%" }} />
              </div>
              <span>{seconds(x.ms)}</span>
            </div>
          ))}
          <small>
            Includes time under E-stop during a trip. Overlapping incidents
            count separately.
          </small>
        </>
      )}
      <details>
        <summary>Event timeline · {history.length}</summary>
        {history.map((x, i) => (
          <p key={i}>
            #{x.id} · {seconds(x.t)} · {x.text}
          </p>
        ))}
      </details>
    </article>
  );
}
