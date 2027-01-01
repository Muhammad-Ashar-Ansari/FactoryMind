import Insights from "./Insights";
import { ArrowUpRight, Factory } from "lucide-react";
import { lines, combine, percent, type Summary } from "./fleet";
import "./fleet.css";
export type Control = {
  summary: Summary;
  start: (group?: boolean) => void;
  pause: () => void;
  halt: () => void;
};
export default function FleetPanel({
  units,
  open,
}: {
  units: Control[];
  open: (index: number) => void;
}) {
  const rows = units.map((u) => u.summary),
    f = combine(rows);
  return (
    <div className="fleet">
      <div className="heading row">
        <div>
          <h1>Factory overview</h1>
          <p>
            {f.running} of {lines.length} lines running · Current shifts
          </p>
        </div>
        <div className="group">
          <button
            className="estop"
            onClick={() => units.forEach((u) => u.halt())}
          >
            E-stop all
          </button>
          <button
            disabled={!f.running}
            onClick={() => units.forEach((u) => u.pause())}
          >
            Pause all
          </button>
          <button
            disabled={!rows.some((r) => r.canStart && !r.single)}
            className="primary"
            onClick={() =>
              units.forEach((u) => {
                if (!u.summary.single) u.start(true);
              })
            }
          >
            Start ready auto lines
          </button>
        </div>
      </div>
      <div className="cards">
        {[
          ["Accepted", f.accepted],
          ["Output rate", f.rate.toFixed(1) + " / min"],
          ["Energy", f.energy.toFixed(3) + " kWh"],
          ["Weighted OEE", f.oee],
        ].map(([k, v]) => (
          <article key={k}>
            <p>{k}</p>
            <div className="reading">{v}</div>
          </article>
        ))}
      </div>
      <Insights rows={rows} />
      <div className="fleetGrid">
        {rows.map((r, i) => (
          <article key={i}>
            <div className="row">
              <h2>
                <Factory /> Line {lines[i].id}
              </h2>
              <b data-hold={r.alerts.length > 0}>{r.status}</b>
            </div>
            <p>
              {lines[i].name} setup · {r.single ? "Single cycle" : "Auto"}
            </p>
            <div className="reading">
              {r.rate.toFixed(1)} <small>bottles/min</small>
            </div>
            <meter
              aria-label={"Line " + lines[i].id + " rate"}
              min="0"
              max="36"
              value={r.rate}
            />
            {[
              ["Accepted", r.accepted],
              ["Rejected", r.rejected],
              ["Energy", r.energy.toFixed(3) + " kWh"],
              ["OEE", percent(r.productive, r.planned)],
            ].map(([k, v]) => (
              <p key={k} className="row">
                {k}
                <strong>{v}</strong>
              </p>
            ))}
            <p className="fleetNote">
              {r.alerts.join(" · ") || "No active alerts"}
            </p>
            <div className="group">
              <button onClick={() => open(i)}>
                Open line <ArrowUpRight />
              </button>
              <button
                disabled={!r.running && !r.canStart}
                onClick={r.running ? units[i].pause : () => units[i].start()}
              >
                {r.running ? "Pause" : r.single ? "Run cycle" : "Start"}
              </button>
            </div>
          </article>
        ))}
      </div>
      <p>
        Totals use completed cycles from each line’s current or last closed
        shift. Reset replaces that line’s contribution. OEE is ideal accepted
        time divided by total planned line time.
      </p>
      <small>
        Group start skips inhibited, closed and single-cycle lines. Release each
        simulated E-stop on its own line. Starting setups can be changed in
        Production.
      </small>
    </div>
  );
}
