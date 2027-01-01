import { useEffect, useState } from "react";
import { stations } from "./simulation";
import "./history.css";
type Shift = { session: string; last_utc_ms: number; snapshots: number };
type Point = {
  seconds: number;
  state: string;
  oee: number | null;
  readings: Record<string, number>[];
};
type Report = {
  valid: number;
  feature_rows: number;
  checks: Record<string, number>;
  series: Point[];
  summary: {
    session: string;
    state: string;
    accepted: number;
    rejected: number;
    run_s: number;
    downtime_s: number;
    energy_kwh: number;
    oee_pct: number | null;
  };
};
const names: Record<string, string> = {
  temp_c: "Temperature °C",
  vibration_mm_s: "Vibration mm/s",
  rpm: "Motor rpm",
  power_kw: "Power kW",
  oee: "Line OEE %",
};
async function get(url: string, signal: AbortSignal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw Error();
  return r.json();
}
function Comparison({
  reports,
  machine,
  metric,
}: {
  reports: Report[];
  machine: number;
  metric: string;
}) {
  const [x, hover] = useState<number | null>(null);
  const traces = reports.map(
    (r) =>
      r.series
        .map((p) => ({
          t: p.seconds,
          v: metric === "oee" ? p.oee : p.readings[machine][metric],
          state: p.state,
        }))
        .filter((p) => p.v !== null) as {
        t: number;
        v: number;
        state: string;
      }[],
  );
  const all = traces.flat();
  if (!all.length) return <p>No samples yet for this metric.</p>;
  const min = Math.min(...all.map((p) => p.v)),
    max = Math.max(...all.map((p) => p.v));
  const end = Math.max(1, ...all.map((p) => p.t)),
    at = (x ?? 1) * end;
  const y = (v: number) =>
    max === min ? 65 : 120 - (110 * (v - min)) / (max - min);
  return (
    <>
      <div className="row">
        <small>
          Range {min.toFixed(2)} – {max.toFixed(2)}
        </small>
        <small>Elapsed shift time · 0–{end.toFixed(1)} s</small>
      </div>
      <svg
        className="plot"
        aria-label="Historical trends"
        viewBox="0 0 600 130"
        preserveAspectRatio="none"
        onPointerLeave={() => hover(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          hover((e.clientX - b.left) / b.width);
        }}
      >
        {[10, 65, 120].map((a) => (
          <path
            key={a}
            d={"M0 " + a + "h600"}
            stroke="#314563"
            strokeDasharray="4 5"
          />
        ))}
        {traces.map((t, i) => (
          <polyline
            key={i}
            fill="none"
            stroke={i ? "#ffbc64" : "#52dfc8"}
            strokeWidth="2.5"
            points={t.map((p) => (600 * p.t) / end + "," + y(p.v)).join(" ")}
          />
        ))}
        <path d={"M" + (600 * at) / end + " 0v130"} stroke="#a4bcd1" />
      </svg>
      <div className="group">
        {traces.map((t, i) => {
          if (!t.length) return null;
          const nearest = t.reduce((a, b) =>
            Math.abs(a.t - at) < Math.abs(b.t - at) ? a : b,
          );
          return (
            <span key={i} style={{ color: i ? "#ffbc64" : "#52dfc8" }}>
              {i ? "B" : "A"} · {nearest.v.toFixed(2)} at {nearest.t.toFixed(1)}{" "}
              s · {nearest.state}
            </span>
          );
        })}
      </div>
    </>
  );
}
export default function History({
  base,
  line,
}: {
  base: string;
  line: string;
}) {
  const [list, options] = useState<Shift[]>([]),
    [a, first] = useState(""),
    [b, second] = useState(""),
    [machine, pick] = useState(0),
    [metric, set] = useState("temp_c"),
    [refresh, reload] = useState(0),
    [reports, show] = useState<Report[]>([]),
    [error, fail] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const l: Shift[] = await get(
          base + "/history?line=" + line,
          controller.signal,
        );
        const selected = a || l[0]?.session;
        const data = await Promise.all(
          [selected, b]
            .filter(Boolean)
            .map((id) => get(base + "/analysis/" + id, controller.signal)),
        );
        if (!controller.signal.aborted) {
          options(l);
          show(data);
          fail("");
          if (!a && selected) first(selected);
        }
      } catch {
        if (!controller.signal.aborted)
          fail("History unavailable. Check the backend and refresh.");
      }
    };
    void fetchData();
    return () => controller.abort();
  }, [a, b, refresh, base, line]);
  const choices = list.map((s) => (
    <option key={s.session} value={s.session}>
      {new Date(s.last_utc_ms).toLocaleString()} · {s.session.slice(0, 6)}
    </option>
  ));
  return (
    <section id="shift-history" className="review">
      <div className="row">
        <h2>Shift history · Line {line}</h2>
        <button onClick={() => reload((n) => n + 1)}>Refresh history</button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !list.length ? (
        <p>Start a line, then refresh to load saved data.</p>
      ) : (
        <>
          <div className="selectors">
            <label>
              Shift A
              <select
                value={a}
                onChange={(e) => {
                  first(e.target.value);
                  if (b === e.target.value) second("");
                }}
              >
                {choices}
              </select>
            </label>
            <label>
              Compare with
              <select value={b} onChange={(e) => second(e.target.value)}>
                <option value="">No comparison</option>
                {choices.filter((o) => o.key !== a)}
              </select>
            </label>
            <label>
              Machine
              <select
                value={machine}
                disabled={metric === "oee"}
                onChange={(e) => pick(+e.target.value)}
              >
                {stations.map((n, i) => (
                  <option key={n} value={i}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Metric
              <select value={metric} onChange={(e) => set(e.target.value)}>
                {Object.entries(names).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Comparison reports={reports} machine={machine} metric={metric} />
          {reports.map((r, i) => {
            const m = r.summary,
              c = r.checks;
            return (
              <div className="audit" key={m.session}>
                <h2>
                  {i ? "B" : "A"} · {m.state} · {r.valid} valid snapshots
                </h2>
                <p>
                  {m.accepted} accepted · {m.rejected} rejected ·{" "}
                  {m.run_s.toFixed(1)} s running · {m.downtime_s.toFixed(1)} s
                  stopped · {m.energy_kwh.toFixed(3)} kWh · OEE{" "}
                  {m.oee_pct === null ? "—" : m.oee_pct.toFixed(1) + "%"}
                </p>
                <p>
                  {c.missing} missing sequence numbers · {c.invalid} invalid ·{" "}
                  {c.long_gaps} gaps over 3 s · {c.held} stopped · {c.repeated}{" "}
                  repeated running seconds
                </p>
                <div className="group">
                  <a href={base + "/export.csv?session=" + m.session}>
                    Raw CSV
                  </a>
                  {r.feature_rows > 0 ? (
                    <a href={base + "/features/" + m.session + ".csv"}>
                      ML features · {r.feature_rows} rows
                    </a>
                  ) : (
                    <small>Requires five consecutive running samples.</small>
                  )}
                </div>
              </div>
            );
          })}
          <small>
            Latest 50 shifts · Refresh for new samples. Chart includes held
            readings and may be downsampled. Features use running samples only,
            with no fault labels.
          </small>
        </>
      )}
    </section>
  );
}
