import { ideal, metrics, type Log } from "./effectiveness";
import { elapsed, type State } from "./simulation";
const sec = (ms: number) => (ms / 1000).toFixed(1) + " s";
const pct = (x: number | null) =>
  x === null ? "—" : (100 * x).toFixed(1) + "%";
export default function Oee({
  s,
  log,
  ended,
  finish,
  reason,
}: {
  s: State;
  log: Log;
  ended: boolean;
  finish: () => void;
  reason: string;
}) {
  const m = metrics(s, log);
  return (
    <article className="oee">
      <div className="row">
        <h2>Overall equipment effectiveness</h2>
        <small>
          {ended
            ? "Shift closed · Reset for a new shift"
            : !m.planned
              ? "Starts with the line"
              : reason}
        </small>
        <button disabled={ended || !m.planned} onClick={finish}>
          End shift
        </button>
      </div>
      <div className="oeegrid">
        {Object.entries({
          OEE: m.oee,
          Availability: m.availability,
          Performance: m.performance,
          Quality: m.quality,
        }).map(([name, n]) => (
          <div key={name}>
            {name}
            <strong>{pct(n)}</strong>
            <progress aria-label={name} max={1} value={n ?? 0} />
          </div>
        ))}
      </div>
      <details>
        <summary>
          Downtime {sec(m.lost)} · {log.count}{" "}
          {log.count === 1 ? "interval" : "intervals"} · {s.cycles} complete{" "}
          {s.cycles === 1 ? "cycle" : "cycles"}
        </summary>
        <p>
          Planned {sec(m.planned)} · Running {sec(m.run)} · Accepted {m.good} of{" "}
          {s.cycles}
        </p>
        <p>
          Pause and E-stop count as downtime. End shift freezes this report.
          Reset clears it.
        </p>
        {Object.entries(log.totals).map(([name, d]) => (
          <div className="row" key={name}>
            {name}
            <strong>{sec(d)}</strong>
          </div>
        ))}
        {log.count > 0 && <h3>Recent stop intervals</h3>}
        {log.events.map((e, i) => (
          <div className="row" key={e.start}>
            <small>
              {elapsed(Math.floor(e.start / 1000))} · {e.reason}
              {!i && log.open && !ended ? " · active" : ""}
            </small>
            {sec(e.duration)}
          </div>
        ))}
        <p>
          Ideal cycle {(ideal / 1000).toFixed(3)} s at maximum modeled speed.
          OEE credits completed cycles only. Inspection can lead by one bottle
          until indexing ends.
        </p>
      </details>
    </article>
  );
}
