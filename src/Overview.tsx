import { ArrowUpRight, CircleCheck, TriangleAlert } from "lucide-react";
import { forecast } from "./forecast";
import { stations, type State } from "./simulation";
import { metrics, type Log } from "./effectiveness";
import { catalog } from "./reliability";
export function Health({
  s,
  alerts,
  choose,
}: {
  s: State;
  alerts: string[];
  choose: (i: number) => void;
}) {
  return (
    <div className="rail">
      <article>
        <div className="row">
          <h2>Machine health</h2>
          <a href="#maintenance" aria-label="View maintenance">
            <ArrowUpRight />
          </a>
        </div>
        {stations.map((name, i) => {
          const f = forecast(s.t, i, s.events);
          const score = Math.round(100 * (1 - f.level));
          const issue = s.failures.some(
            (x) =>
              x.closed === undefined && [i, 4].includes(catalog[x.code][2]),
          );
          return (
            <a
              key={i}
              className="unitLink"
              data-alarm={issue || f.warn}
              href="#twin"
              onClick={() => choose(i)}
            >
              <span>{name}</span>
              <strong
                style={{ color: f.warn || issue ? "#ffbb78" : undefined }}
              >
                {issue ? "Fault" : score + "%"}
              </strong>
              <meter
                aria-label={name + " health"}
                min={0}
                max={100}
                value={score}
              />
            </a>
          );
        })}
      </article>
      <article className="warnings">
        <div className="row">
          <h2>Active alerts</h2>
          <b>{alerts.length}</b>
        </div>
        {alerts.length ? (
          alerts.map((n) => (
            <a
              key={n}
              href={
                n === "PLC interlock"
                  ? "#plc"
                  : stations.includes(n)
                    ? "#maintenance"
                    : n === "Simulation stop"
                      ? "#overview"
                      : "#faults"
              }
            >
              <TriangleAlert />
              {n}
            </a>
          ))
        ) : (
          <p>
            <CircleCheck /> No active warnings
          </p>
        )}
      </article>
    </div>
  );
}
export function Efficiency({ s, log }: { s: State; log: Log }) {
  const m = metrics(s, log);
  const pct = (v: number | null) =>
    v === null ? "—" : (v * 100).toFixed(1) + "%";
  return (
    <article className="efficiency">
      <div className="row">
        <h2>Shift OEE</h2>
        <a href="#analytics" aria-label="View analytics">
          <ArrowUpRight />
        </a>
      </div>
      <div className="oee-mini">
        <div
          className="dial"
          style={{
            background:
              "conic-gradient(#5cddc2 " + (m.oee ?? 0) * 360 + "deg,#25364b 0)",
          }}
        >
          <strong>{pct(m.oee)}</strong>
        </div>
        <div>
          {[
            ["Availability", m.availability],
            ["Performance", m.performance],
            ["Quality", m.quality],
          ].map(([name, v]) => (
            <p className="row" key={name}>
              {name}
              <strong>{pct(v as number | null)}</strong>
            </p>
          ))}
        </div>
      </div>
    </article>
  );
}
