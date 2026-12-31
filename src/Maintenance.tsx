import { sample, stations, type Incident } from "./simulation";
import model from "./health.json";
import "./maintenance.css";

function excess(t: number, i: number, events: Incident[]) {
  const actual = sample(t, i, events),
    normal = sample(t, i);
  return [
    Math.max(0, (actual.temp - normal.temp) / 16),
    Math.max(0, (actual.vibration - normal.vibration) / 2.4),
  ];
}
export default function Maintenance({
  t,
  events,
  running,
  ended,
  change,
}: {
  t: number;
  events: Incident[];
  running: boolean;
  ended: boolean;
  change: (events: Incident[]) => void;
}) {
  const [bias, w, d] = model.weights;
  const active = events.find((e) => e.end === undefined);
  const edit = (next?: Incident) =>
    change([
      ...events
        .filter((e) => e.end === undefined || e.end >= t - 60)
        .map((e) => (e.end === undefined ? { ...e, end: t } : e)),
      ...(next ? [next] : []),
    ]);
  return (
    <article className="predict">
      <div className="row">
        <h2>Predictive maintenance</h2>
        <small>
          {ended
            ? "Shift closed"
            : running
              ? "Live forecast"
              : "Simulation held"}{" "}
          · Local model
        </small>
      </div>
      <p>
        Inject one fault at a time. It reaches the simulated limit in 20 running
        seconds. Repair takes effect on the next running sample.
      </p>
      <div className="healthgrid">
        {stations.map((name, i) => {
          const values = excess(t, i, events),
            old = excess(Math.max(0, t - 4), i, events);
          const level = Math.max(...values),
            limit = level >= 0.99999;
          const risk = Math.max(
            ...values.map(
              (x, j) => 1 / (1 + Math.exp(-(bias + w * x + d * (x - old[j])))),
            ),
          );
          const warn = risk >= 0.5;
          const color = limit ? "#ff948e" : warn ? "#ffd07a" : "#58deca";
          const current = active?.station === i;
          return (
            <div key={name} className="healthitem">
              <div className="row">
                <strong>{name}</strong>
                <b style={{ color }}>
                  {limit
                    ? "Limit reached"
                    : t < 4
                      ? "Sampling"
                      : warn
                        ? "Warning"
                        : level > 0.001
                          ? "Drift"
                          : "Normal"}
                </b>
              </div>
              <p>
                Health{" "}
                <b style={{ color }}>{Math.round(100 * (1 - level))}/100</b>
              </p>
              <div className="healthbar">
                <div
                  style={{ background: color, width: (1 - level) * 100 + "%" }}
                />
              </div>
              <p>
                5 s risk score ·{" "}
                {limit
                  ? "At limit"
                  : t < 4
                    ? "Warming up"
                    : Math.round(risk * 100) + "/100"}
              </p>
              <small>
                {level < 0.001
                  ? "No excess over the simulated baseline."
                  : values[0] > values[1]
                    ? "Heat rise · Review cooling and load."
                    : "Vibration rise · Review alignment and bearings."}
              </small>
              <div className="group">
                {current ? (
                  <button disabled={ended} onClick={() => edit()}>
                    Repair {active.kind.toLowerCase()}
                  </button>
                ) : (
                  (["Heat", "Vibration"] as const).map((kind) => (
                    <button
                      key={kind}
                      disabled={!!active || ended}
                      onClick={() => edit({ station: i, start: t, kind })}
                    >
                      {kind}
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      <details>
        <summary>How the forecast works</summary>
        <p>
          Health measures remaining margin to +16 °C or +2.4 mm/s above the
          simulated baseline. The logistic model scores a limit crossing in the
          next five running seconds from current excess and its four-second
          change. Scores are uncalibrated. These limits are separate from
          absolute sensor alerts.
        </p>
        <p>
          {model.training} synthetic training windows · {model.validation}{" "}
          held-out windows · {model.tp} detected · {model.fn} missed ·{" "}
          {model.fp} false alarms. Simulation only. No physical failure
          prediction or automatic stop.
        </p>
      </details>
    </article>
  );
}
