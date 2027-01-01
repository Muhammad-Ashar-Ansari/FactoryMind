import FaultLab from "./FaultLab";
import { trip, add, catalog } from "./reliability";
import Copilot from "./Copilot";
import Maintenance from "./Maintenance";
import Telemetry from "./Telemetry";
import Oee from "./Oee";
import { emptyLog, downtime } from "./effectiveness";
import Quality from "./Quality";
import { totals } from "./simulation";
import Production from "./Production";
import { request, position, rate, fresh } from "./simulation";
import Factory3D from "./Factory";
import Line from "./Line";
import { memo, useState, useEffect } from "react";
import {
  Factory,
  PanelLeft,
  LayoutDashboard,
  Box,
  Activity,
  BrainCircuit,
  TriangleAlert,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Package,
  Timer,
  Gauge,
  ChevronRight,
} from "lucide-react";
import { stations, sample, advance, elapsed } from "./simulation";
import "./dashboard.css";

const metrics = {
  rate: ["Line speed", "bottles/min", 0, 40],
  temp: ["Temperature", "°C", 35, 70],
  vibration: ["Vibration", "mm/s", 0, 5],
} as const;
type Metric = keyof typeof metrics;
function Trend({
  t,
  id,
  history,
  events,
}: {
  t: number;
  id: number;
  history: number[];
  events: ReturnType<typeof fresh>["events"];
}) {
  const [metric, set] = useState<Metric>("rate");
  const [cursor, point] = useState<number | null>(null);
  const [label, unit, min, max] = metrics[metric];
  const start = Math.max(0, t - 60);
  const values = Array.from({ length: t - start + 1 }, (_, j) =>
    metric === "rate" ? history[j] : sample(start + j, id, events)[metric],
  );
  const x = (j: number) => j * 10;
  const y = (v: number) => 165 - (150 * (v - min)) / (max - min);
  const path = values
    .map((v, j) => (j ? "L" : "M") + x(j) + " " + y(v))
    .join(" ");
  const j = Math.min(cursor ?? 60, values.length - 1);
  return (
    <article className="trend">
      <div className="row">
        <h2>Process trends</h2>
        <select
          aria-label="Trend metric"
          value={metric}
          onChange={(e) => set(e.target.value as Metric)}
        >
          {(Object.keys(metrics) as Metric[]).map((m) => (
            <option key={m} value={m}>
              {metrics[m][0]}
            </option>
          ))}
        </select>
      </div>
      <p>
        {metric === "rate" ? "Line 01" : stations[id]} · {label} · 60 s window
      </p>
      <div className="reading">
        {values[j].toFixed(metric === "rate" ? 1 : 2)}{" "}
        <small>
          {unit} · {elapsed(start + j)}
        </small>
      </div>
      <svg
        className="plot"
        viewBox="0 0 600 180"
        preserveAspectRatio="none"
        role="img"
        aria-label={label + " over time"}
        onPointerLeave={() => point(null)}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          point(Math.max(0, Math.round(((e.clientX - b.left) * 60) / b.width)));
        }}
      >
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="#27dbc2" stopOpacity=".35" />
            <stop offset="100%" stopColor="#27dbc2" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[15, 65, 115, 165].map((n) => (
          <path
            key={n}
            d={"M0 " + n + "h600"}
            stroke="#314157"
            strokeDasharray="4 5"
          />
        ))}
        <path
          fill="url(#fill)"
          d={path + " L" + x(values.length - 1) + " 165 L0 165Z"}
        />
        <path d={path} stroke="#48e3c6" strokeWidth="3" fill="none" />
        <path d={"M" + x(j) + " 0V165"} stroke="#8298ae" />
        <circle cx={x(j)} cy={y(values[j])} r="5" fill="#66ffe2" />
      </svg>
      <div className="row">
        {[0, 15, 30, 45, 60].map((n) => (
          <small key={n}>{elapsed(start + n).slice(3)}</small>
        ))}
      </div>
    </article>
  );
}
const Chart = memo(Trend);
export default function App() {
  const [compact, toggle] = useState(
    () => matchMedia("(min-width:761px) and (max-height:720px)").matches,
  );
  const [three, switchView] = useState(false);
  const [shift, newShift] = useState(0);
  const [stop, latch] = useState(false);
  const [enabled, run] = useState(false);
  const [s, update] = useState(() => fresh());
  const [log, setLog] = useState(emptyLog);
  const [ended, end] = useState(false);
  const [released, release] = useState(false);
  const runtime = s.t * 1000 + s.partial;
  const blocked = !!trip(s.failures, runtime);
  const running = enabled && !blocked;
  const activeFaults = s.failures.filter((f) => f.closed === undefined);
  const planned =
    runtime + Object.values(log.totals).reduce((a, b) => a + b, 0);
  useEffect(() => {
    if (blocked) {
      run(false);
      release(true);
    }
  }, [blocked]);
  const reason = stop
    ? "E-stop"
    : blocked
      ? "Equipment fault"
      : released
        ? "Awaiting restart"
        : "Operator pause";

  useEffect(() => {
    if (running || ended || !runtime) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now(),
        dt = Math.min(100, now - last);
      last = now;
      setLog((l) => downtime(l, reason, dt, runtime));
    }, 50);
    return () => clearInterval(timer);
  }, [running, ended, runtime, reason]);
  const [target, setTarget] = useState(100);
  const [id, choose] = useState(0);
  const [clock, time] = useState(() => new Date());
  useEffect(() => {
    const h = setInterval(() => time(new Date()), 1000);
    return () => clearInterval(h);
  }, []);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const h = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(100, now - last);
      last = now;
      update((old) => advance(old, delta,Object.values(log.totals).reduce((a,b)=>a+b,0)));
    }, 33);
    return () => clearInterval(h);
  }, [running,log.totals]);
  const phase = position(s);
  const capProgress = matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : Math.min(1, s.ms / s.active.cap);
  const count = totals(s).good;
  const status = ended
    ? "Shift closed"
    : stop
      ? "E-stop latched"
      : running
        ? "Running"
        : s.t || s.partial
          ? "Paused"
          : "Ready";
  const m = sample(s.t, id, s.events);
  if (id === 0) {
    m.rpm = Math.round((m.rpm * s.active.speed) / 100);
    m.power *= s.active.speed / 100;
  }
  const alerts = stations.filter(
    (_, i) =>
      sample(s.t, i, s.events).temp >= 50 ||
      sample(s.t, i, s.events).vibration >= 2.5,
  );
  alerts.push(...activeFaults.map((f) => catalog[f.code][0]));
  if (stop) alerts.unshift("Simulation stop");
  const cards = [
    {
      name: "Bottles inspected",
      value: Math.floor(phase + 0.25),
      unit: "pcs",
      Icon: Package,
    },
    {
      name: "Line speed",
      value: running ? rate(s.active).toFixed(1) : 0,
      unit: "bottles/min",
      Icon: Gauge,
    },
    { name: "Energy used", value: s.kwh.toFixed(3), unit: "kWh", Icon: Zap },
    { name: "Run time", value: elapsed(s.t), unit: "", Icon: Timer },
  ];
  return (
    <div className={compact ? "shell compact" : "shell"}>
      <aside>
        <h2>
          <Factory /> <span>FactoryMind</span>
        </h2>
        <nav>
          <a href="#overview">
            <LayoutDashboard />
            <span>Overview</span>
          </a>
          <a href="#machines">
            <Activity />
            <span>Machines</span>
          </a>
          <a href="#alerts">
            <TriangleAlert />
            <span>Alerts</span>
          </a>
          <a href="#faults" aria-label="Fault injection">
            <TriangleAlert />
            <span>Fault injection</span>
          </a>
          <a href="#copilot" aria-label="AI copilot">
            <BrainCircuit />
            <span>AI copilot</span>
          </a>
        </nav>
      </aside>
      <main id="overview">
        <header className="row">
          <div className="group">
            <button
              aria-label="Toggle sidebar"
              onClick={() => toggle(!compact)}
            >
              <PanelLeft />
            </button>{" "}
            Line 01 <ChevronRight /> Bottling
          </div>
          <div className="group">
            <b>SIMULATION</b>
            <button
              aria-label="Fullscreen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              ⛶
            </button>
            <time>{clock.toLocaleTimeString()}</time>
          </div>
        </header>
        <div className="body">
          <div className="row heading">
            <div>
              <h1>Line overview</h1>
              <p>
                Filling &amp; packaging ·{" "}
                <strong className={running ? "live" : ""}>
                  {blocked && !stop && !ended ? "Fault stop" : status}
                </strong>
              </p>
            </div>
            <div className="group">
              <button
                className="estop"
                disabled={ended && !stop}
                onClick={() => {
                  run(false);
                  release(stop);
                  latch(!stop);
                }}
              >
                {stop ? "Release stop" : "E-stop"}
              </button>
              <button onClick={() => switchView(!three)}>
                <Box />
                {three ? "2D view" : "3D view"}
              </button>
              <button
                onClick={() => {
                  run(false);
                  setLog(emptyLog());
                  newShift((n) => n + 1);
                  end(false);
                  release(false);
                  update((old) => fresh(old.request));
                }}
              >
                <RotateCcw /> Reset
              </button>
              <button
                disabled={stop || ended || blocked}
                className="primary"
                onClick={() => {
                  setLog((l) => ({ ...l, open: false }));
                  release(false);
                  run(!running);
                }}
              >
                {running ? <Pause /> : <Play />}
                {running ? "Pause" : s.t || s.partial ? "Resume" : "Start line"}
              </button>
            </div>
          </div>
          <div className="cards">
            {cards.map(({ name, value, unit, Icon }) => (
              <article key={name}>
                <div className="row">
                  {name}
                  <Icon />
                </div>
                <div className="reading">
                  {value} <small>{unit}</small>
                </div>
              </article>
            ))}
          </div>
          <fieldset disabled={ended} className="sessionInputs">
            <Production
              state={s}
              count={count}
              target={target}
              setTarget={setTarget}
              change={(p) => update((old) => request(old, p))}
            />
            <Quality
              state={s}
              inject={(fault) =>
                update((old) =>
                  old.faults.length >= 5
                    ? old
                    : { ...old, faults: [...old.faults, fault] },
                )
              }
            />
          </fieldset>
          <FaultLab
            key={"lab" + shift}
            list={s.failures}
            run={runtime}
            planned={planned}
            running={running}
            ended={ended}
            inject={(code, severity, ramp, random) => {
              if (!running || !runtime) return;
              update((old) => {
                const at = old.t * 1000 + old.partial;
                return {
                  ...old,
                  failures: add(old.failures, {
                    code,
                    severity,
                    ramp,
                    random,
                    run: at,
                    start: planned - runtime + at,
                  }),
                };
              });
            }}
            repair={(index) => {
              if (ended) return;
              if (blocked) {
                run(false);
                release(true);
              }
              update((old) => ({
                ...old,
                failures: old.failures.map((f, i) =>
                  i === index
                    ? { ...f, closed: planned, closedRun: runtime }
                    : f,
                ),
              }));
            }}
          />
          <Copilot key={shift} s={s} log={log} status={status} />
          <Maintenance
            t={s.t}
            events={s.events}
            running={running}
            ended={ended}
            change={(events) => update((old) => ({ ...old, events }))}
          />
          <Telemetry shift={shift} s={s} log={log} status={status} />
          <Oee
            s={s}
            log={log}
            ended={ended}
            reason={running ? "Running" : reason}
            finish={() => {
              run(false);
              end(true);
            }}
          />
          <div className="middle">
            {three ? (
              <Factory3D
                alarms={activeFaults.reduce(
                  (mask, f) =>
                    mask |
                    (catalog[f.code][2] === 4 ? 15 : 1 << catalog[f.code][2]),
                  0,
                )}
                previous={s.previous}
                running={running}
                qc={s.current}
                upcoming={s.faults[0] ?? "Pass"}
                capProgress={capProgress}
                phase={
                  matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? Math.floor(phase)
                    : phase
                }
                id={id}
                choose={choose}
              />
            ) : (
              <Line
                qc={s.current}
                upcoming={s.faults[0] ?? "Pass"}
                capProgress={capProgress}
                phase={
                  matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? Math.floor(phase)
                    : phase
                }
                id={id}
                choose={choose}
              />
            )}
            <article>
              <h2>Machine snapshot</h2>
              <p>
                {stations[id]} · {s.t ? "Last sample" : "Initial sample"}
              </p>
              {["Temperature", "Vibration RMS", "Motor speed", "Power"].map(
                (name, i) => (
                  <div className="sensor row" key={name}>
                    {name}
                    <i
                      style={{
                        width:
                          Math.min(
                            100,
                            100 *
                              [
                                m.temp / 50,
                                m.vibration / 2.5,
                                m.rpm / 1800,
                                m.power / 4,
                              ][i],
                          ) + "%",
                      }}
                    />
                    <strong>
                      {
                        [
                          m.temp.toFixed(1) + " °C",
                          m.vibration.toFixed(2) + " mm/s",
                          m.rpm + " rpm",
                          m.power.toFixed(2) + " kW",
                        ][i]
                      }
                    </strong>
                  </div>
                ),
              )}
              <div className="detail">
                <small>
                  STATION M-0{id + 1} / {status}
                </small>
                <p>
                  {
                    [
                      "Indexes the conveyor one pitch per cycle.",
                      "Dispenses while the conveyor is stationary.",
                      "Presses the cap before the next index.",
                    ][id]
                  }
                </p>
                <p>
                  {stop
                    ? "Simulation halted. Release does not restart the line."
                    : running
                      ? "Cycle · " +
                        (s.ms >= Math.max(s.active.fill + 450, s.active.cap)
                          ? "Belt advance"
                          : s.ms >= s.active.cap
                            ? "Waiting for filler"
                            : s.ms >= s.active.fill + 450
                              ? "Waiting for capper"
                              : "Filling and capping")
                      : "Readings held at last sample."}
                </p>
              </div>
            </article>
          </div>
          <div className="middle">
            <Chart events={s.events} history={s.history} t={s.t} id={id} />
            <article id="alerts">
              <h2>Active alerts · {alerts.length}</h2>
              {alerts.length ? (
                alerts.map((n) => (
                  <p key={n}>
                    {n === "Simulation stop"
                      ? "Stop latched. Release, then start manually."
                      : n + " outside demo limits"}
                  </p>
                ))
              ) : (
                <p>No active warnings</p>
              )}
              <p>
                Demo thresholds
                <br />
                Temperature ≥ 50 °C
                <br />
                Vibration ≥ 2.5 mm/s
              </p>
            </article>
          </div>
          <footer>
            Generated sensor data · Normal operation scenario · No physical
            equipment connected
          </footer>
        </div>
      </main>
    </div>
  );
}
