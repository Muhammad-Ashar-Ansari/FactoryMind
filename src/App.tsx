import { useLayoutEffect, useRef } from "react";
import { lines } from "./fleet";
import { ideal } from "./effectiveness";
import FleetPanel, { type Control } from "./FleetPanel";
import { Cpu } from "lucide-react";
import PLCPanel from "./PLCPanel";
import { scan, tick, initialPLC, toggleInput, acknowledge } from "./plc";
import { Health, Efficiency } from "./Overview";
import {
  Radio,
  SlidersHorizontal,
  ChartNoAxesCombined,
  Wrench,
  Maximize,
  ChevronsRight,
} from "lucide-react";
import History from "./History";
import { base, local } from "./connection";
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
import { lazy, Suspense, useCallback } from "react";
import { Search, X } from "lucide-react";
import Line from "./Line";
import { memo, useState, useEffect } from "react";
import {
  Factory,
  PanelLeft,
  LayoutDashboard,
  Box,
  BrainCircuit,
  TriangleAlert,
  Play,
  Pause,
  RotateCcw,
  Zap,
  Package,
  Timer,
  Gauge,
} from "lucide-react";
import { stations, sample, elapsed } from "./simulation";
import "./dashboard.css";
import "./workspace.css";
import "./finish.css";
const Factory3D = lazy(() =>
  import("./Factory").catch(() => ({
    default: () => (
      <article role="alert">
        3D could not load. Select 2D view or reload to retry.
      </article>
    ),
  })),
);
const pages = [
  ["factory", "Factory", Factory],
  ["overview", "Overview", LayoutDashboard],
  ["twin", "Digital twin", Box],
  ["production", "Production", SlidersHorizontal],
  ["analytics", "Analytics", ChartNoAxesCombined],
  ["plc", "Virtual PLC", Cpu],
  ["maintenance", "Maintenance", Wrench],
  ["faults", "Fault simulator", TriangleAlert],
  ["copilot", "AI copilot", BrainCircuit],
  ["connectivity", "Connectivity", Radio],
] as const;
function route() {
  const hash = location.hash.slice(1);
  if (hash === "machines") return "twin";
  if (hash === "alerts") return "maintenance";
  if (hash === "shift-history") return "analytics";
  return pages.find(([key]) => key === hash)?.[0] ?? "overview";
}

const metrics = {
  rate: ["Capacity", "bottles/min", 0, 40],
  temp: ["Temperature", "°C", 35, 70],
  vibration: ["Vibration", "mm/s", 0, 5],
} as const;
type Metric = keyof typeof metrics;
function Trend({
  line,
  t,
  id,
  history,
  events,
}: {
  line: string;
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
        {metric === "rate" ? "Line " + line : stations[id]} · {label} · 60 s
        window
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
function Jump() {
  const modal = useRef<HTMLDialogElement>(null);
  const [query, search] = useState("");
  const [cursor, move] = useState(0);
  const hints = [
    "All lines · loss analysis and reports",
    "Live status and trends",
    "3D camera and machines",
    "Speed, targets and quality",
    "OEE, downtime and history",
    "Inputs and interlocks",
    "Health and forecasts",
    "Inject and repair faults",
    "Ask about this shift",
    "Telemetry and MQTT",
  ];
  const matches = pages
    .map(([key, label, Icon], i) => ({ key, label, Icon, hint: hints[i] }))
    .filter((x) =>
      (x.label + " " + x.hint)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  function show() {
    search("");
    move(0);
    modal.current?.showModal();
    modal.current?.querySelector("input")?.focus();
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <>
      <button
        className="jump"
        aria-label="Find workspace"
        title="Find workspace (Ctrl K)"
        onClick={show}
      >
        <Search />
        <span>Find workspace</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        className="jumpBox"
        aria-label="Find workspace"
        ref={modal}
        onClick={(e) => {
          if (e.target === modal.current) modal.current.close();
        }}
      >
        <div className="row">
          <input
            aria-label="Search workspaces"
            placeholder="Search pages, OEE, MQTT…"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              move(0);
            }}
            onKeyDown={(e) => {
              if (!matches.length) return;
              if (e.key === "Enter") {
                e.preventDefault();
                location.hash = matches[cursor].key;
                modal.current?.close();
              }
              if (["ArrowDown", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                const n =
                  (cursor + (e.key === "ArrowDown" ? 1 : -1) + matches.length) %
                  matches.length;
                move(n);
                modal.current
                  ?.querySelectorAll("a")
                  .item(n)
                  ?.scrollIntoView({ block: "nearest" });
              }
            }}
          />
          <button
            aria-label="Close search"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
        </div>
        {matches.length === 0 && (
          <p>No matching pages. Try “quality” or “fault”.</p>
        )}
        {matches.map(({ key, label, Icon, hint }, i) => (
          <a
            href={"#" + key}
            key={key}
            data-selected={i === cursor}
            onClick={() => modal.current?.close()}
          >
            <Icon />
            <span>
              {label}
              <small>{hint}</small>
            </span>
          </a>
        ))}
      </dialog>
    </>
  );
}
export default function App() {
  const [compact, toggle] = useState(
    () => matchMedia("(min-width:761px) and (max-height:720px)").matches,
  );
  const [page, setPage] = useState(route);

  useEffect(() => {
    function navigate() {
      setPage(route());
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const [clock, time] = useState(() => new Date());
  useEffect(() => {
    const h = setInterval(() => time(new Date()), 1000);
    return () => clearInterval(h);
  }, []);

  const [selected, chooseLine] = useState(0);
  const latest = useRef<Control[]>([]);
  const register = useCallback((index: number, control: Control) => {
    latest.current[index] = control;
  }, []);
  const [units, publish] = useState<Control[]>([]);
  useEffect(() => {
    const refresh = () => publish(latest.current.slice());
    refresh();
    const h = setInterval(refresh, 300);
    return () => clearInterval(h);
  }, []);
  function open(i: number, overview = true) {
    chooseLine(i);
    if (overview) location.hash = "overview";
    window.scrollTo(0, 0);
  }
  return (
    <div className={compact ? "shell compact" : "shell"}>
      <aside>
        <h2>
          <Factory />
          <span>FactoryMind</span>
        </h2>
        <nav aria-label="Workspace">
          {pages.map(([key, label, Icon], i) => (
            <div key={key}>
              {(i === 0 || i === 5) && (
                <small>{i ? "Engineering" : "Operations"}</small>
              )}
              <a
                href={"#" + key}
                aria-label={label}
                aria-current={page === key ? "page" : undefined}
                title={label}
              >
                <Icon />
                <span>{label}</span>
              </a>
            </div>
          ))}
        </nav>
        <div className="brandNote">
          <Radio />
          <span>{local ? "Local simulation" : "Standalone demo"}</span>
        </div>
      </aside>
      <main data-page={page}>
        <header className="row">
          <div className="group">
            <button
              aria-label="Toggle sidebar"
              className="toggleSide"
              onClick={() => toggle(!compact)}
            >
              <PanelLeft />
            </button>
            <select
              className="mobileNav"
              aria-label="Workspace"
              value={page}
              onChange={(e) => (location.hash = e.target.value)}
            >
              {pages.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select
              className="linePick"
              aria-label="Select line"
              value={page === "factory" ? "all" : String(selected)}
              onChange={(e) => {
                if (e.target.value === "all") location.hash = "factory";
                else open(Number(e.target.value), page === "factory");
              }}
            >
              <option value="all">All lines</option>
              {lines.map((l, i) => (
                <option key={l.id} value={i}>
                  Line {l.id}
                </option>
              ))}
            </select>
            <a
              data-alert={units.some((u) => u.summary.alerts.length > 0)}
              className="plantLink"
              href="#factory"
              title="Factory status"
            >
              {units.filter((u) => u.summary.running).length}/3 running ·{" "}
              {units.reduce((n, u) => n + u.summary.alerts.length, 0)} alerts
            </a>
          </div>
          <div className="group">
            <Jump />
            <b>SIMULATION</b>
            <button
              aria-label="Fullscreen"
              onClick={() =>
                document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen()
              }
            >
              <Maximize />
            </button>
            <time>{clock.toLocaleTimeString()}</time>
          </div>
        </header>
        <div className="body">
          {page === "factory" && units.length === lines.length && (
            <FleetPanel units={units} open={open} />
          )}
          {lines.map((l, i) => (
            <StableEngine
              key={l.id}
              index={i}
              page={page}
              active={page !== "factory" && i === selected}
              controllers={register}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
const StableEngine = memo(Engine);
function Engine({
  index,
  page,
  active,
  controllers,
}: {
  index: number;
  page: string;
  active: boolean;
  controllers: (index: number, control: Control) => void;
}) {
  const line = lines[index].id;
  const home = page === "overview",
    visual = active && (home || page === "twin");
  const [three, switchView] = useState(true);
  const resetDialog = useRef<HTMLDialogElement>(null);
  const [shift, newShift] = useState(0);
  const [stop, latch] = useState(false);
  const [enabled, run] = useState(false);
  const [s, update] = useState(() => fresh(lines[index].settings));
  const [log, setLog] = useState(emptyLog);
  const [ended, end] = useState(false);
  const [released, release] = useState(false);
  const runtime = s.t * 1000 + s.partial;
  const blocked = !!trip(s.failures, runtime);
  const [plc, configure] = useState(initialPLC);
  const io = scan(s, plc, enabled, stop, ended);
  const running = io.running;
  const finished = plc.single && enabled && s.cycles >= plc.target;
  if (finished) run(false);
  const activeFaults = s.failures.filter((f) => f.closed === undefined);
  const planned =
    runtime + Object.values(log.totals).reduce((a, b) => a + b, 0);
  if (blocked && enabled) {
    run(false);
    release(true);
  }
  const reason = stop
    ? "E-stop"
    : blocked
      ? "Equipment fault"
      : plc.latched
        ? "PLC interlock"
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
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const h = setInterval(() => {
      const now = performance.now();
      const delta = Math.min(100, now - last);
      last = now;
      update((old) =>
        tick(
          old,
          plc,
          delta,
          Object.values(log.totals).reduce((a, b) => a + b, 0),
          enabled,
          stop,
          ended,
        ),
      );
    }, 33);
    return () => clearInterval(h);
  }, [running, log.totals, plc, enabled, stop, ended]);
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
  if (plc.latched) alerts.push("PLC interlock");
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

  const live = useRef<Control | null>(null);
  useLayoutEffect(() => {
    const canStart = io.permit && !running;
    live.current = {
      summary: {
        status: ended
          ? status
          : stop
            ? "E-stop"
            : blocked
              ? "Fault stop"
              : plc.latched
                ? "Inhibited"
                : status,
        step: io.step,
        accepted: s.cycles - s.rejected,
        rejected: s.rejected,
        energy: s.kwh,
        rate: running ? rate(s.active) : 0,
        planned,
        runtime,
        partialCycle: s.ms,
        idealCycle: ideal,
        productive: ideal * (s.cycles - s.rejected),
        alerts,
        running,
        canStart,
        single: plc.single,
        ended,
      },
      start(group = false) {
        if (!canStart || (group && plc.single)) return;
        setLog((l) => ({ ...l, open: false }));
        release(false);
        if (plc.single) configure({ ...plc, target: s.cycles + 1 });
        run(true);
      },
      pause() {
        if (running) run(false);
      },
      halt() {
        if (!ended) {
          run(false);
          release(false);
          latch(true);
        }
      },
    };
    controllers(index, {
      summary: live.current.summary,
      start: (group = false) => live.current?.start(group),
      pause: () => live.current?.pause(),
      halt: () => live.current?.halt(),
    });
  });
  return (
    <div hidden={!active}>
      {active && (
        <>
          {" "}
          <div className="row heading">
            <div>
              <h1>
                {home
                  ? "Line overview"
                  : pages.find(([key]) => key === page)?.[1]}
              </h1>
              <p>
                Line {line} ·{" "}
                <strong
                  role="status"
                  className={
                    running
                      ? "live"
                      : stop || blocked || plc.latched
                        ? "inhibited"
                        : ""
                  }
                >
                  {ended || stop
                    ? status
                    : blocked
                      ? "Fault stop"
                      : plc.latched
                        ? "Inhibited"
                        : status}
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
              {visual && (
                <button onClick={() => switchView(!three)}>
                  <Box />
                  {three ? "2D view" : "3D view"}
                </button>
              )}
              <button onClick={() => resetDialog.current?.showModal()}>
                <RotateCcw /> Reset
              </button>
              <dialog ref={resetDialog} aria-labelledby={"reset" + line}>
                <h2 id={"reset" + line}>Reset Line {line}?</h2>
                <p>
                  This clears this line’s counters, fault history and current
                  shift. Saved telemetry and other lines stay unchanged.
                </p>
                <div className="group">
                  <button onClick={() => resetDialog.current?.close()}>
                    Cancel
                  </button>
                  <button
                    className="estop"
                    onClick={() => {
                      resetDialog.current?.close();
                      run(false);
                      setLog(emptyLog());
                      configure((p) => ({ ...p, single: false, target: 0 }));
                      newShift((n) => n + 1);
                      end(false);
                      release(false);
                      update((old) => fresh(old.request));
                    }}
                  >
                    Reset shift
                  </button>
                </div>
              </dialog>
              <button
                disabled={!io.permit}
                className="primary"
                onClick={() => {
                  setLog((l) => ({ ...l, open: false }));
                  release(false);
                  if (!running && plc.single)
                    configure({ ...plc, target: s.cycles + 1 });
                  run(!running);
                }}
              >
                {!ended && (running ? <Pause /> : <Play />)}
                {ended
                  ? "Closed"
                  : running
                    ? "Pause"
                    : plc.single
                      ? "Run cycle"
                      : s.t || s.partial
                        ? "Resume"
                        : "Start line"}
              </button>
            </div>
          </div>
        </>
      )}
      <div hidden={page !== "faults"}>
        <FaultLab
          line={line}
          visible={active && page === "faults"}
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
                i === index ? { ...f, closed: planned, closedRun: runtime } : f,
              ),
            }));
          }}
        />
      </div>
      <div hidden={page !== "copilot"}>
        <Copilot
          line={line}
          visible={active && page === "copilot"}
          key={shift}
          s={s}
          log={log}
          status={status}
        />
      </div>
      <div hidden={page !== "connectivity"}>
        <Telemetry
          line={line}
          visible={active && page === "connectivity"}
          plc={io}
          shift={shift}
          s={s}
          log={log}
          status={status}
        />
      </div>
      {active && (
        <>
          {plc.latched && !ended && page !== "plc" && (
            <a href="#plc" className="tripLink">
              <Cpu /> PLC interlock · Review inputs and acknowledge
            </a>
          )}
          {page === "plc" && (
            <PLCPanel
              line={line}
              s={s}
              io={io}
              p={plc}
              ended={ended}
              mode={(single) => {
                run(false);
                configure({ ...plc, single, target: s.cycles });
              }}
              toggle={(i) => {
                run(false);
                release(true);
                configure(toggleInput(plc, i));
              }}
              ack={() => configure(acknowledge(plc))}
            />
          )}
          {blocked && page !== "faults" && !ended && (
            <a className="tripLink" href="#faults">
              <TriangleAlert /> Fault stop · Review and repair <ChevronsRight />
            </a>
          )}
          {(home || page === "production") && (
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
          )}
          <div hidden={page !== "production"}>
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
          </div>
          <div hidden={page !== "maintenance"}>
            <Maintenance
              t={s.t}
              events={s.events}
              running={running}
              ended={ended}
              change={(events) => update((old) => ({ ...old, events }))}
            />
            <article className="allAlerts">
              <h2>Active alerts · {alerts.length}</h2>
              {alerts.length ? (
                alerts.map((n) => (
                  <p key={n}>
                    {n === "Simulation stop"
                      ? "Stop latched. Release, then start manually."
                      : n === "PLC interlock"
                        ? "PLC interlock · Check virtual inputs"
                        : stations.includes(n)
                          ? n + " outside demo limits"
                          : n + " · Injected fault"}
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
          <div hidden={page !== "analytics"}>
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
            {local && (
              <article className="archive">
                <History line={line} base={base} />
              </article>
            )}
          </div>
          <div hidden={!visual}>
            <div className="middle stage">
              {!visual ? null : three ? (
                <Suspense
                  fallback={
                    <article role="status">
                      Loading the 3D bottling bay…
                    </article>
                  }
                >
                  <Factory3D
                    visible={visual}
                    alarms={activeFaults.reduce(
                      (mask, f) =>
                        mask |
                        (catalog[f.code][2] === 4
                          ? 15
                          : 1 << catalog[f.code][2]),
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
                </Suspense>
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
              {home ? (
                <Health s={s} alerts={alerts} choose={choose} />
              ) : (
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
              )}
            </div>
          </div>
          {visual && (
            <div className={home ? "middle lower" : "lower"}>
              <Chart
                line={line}
                events={s.events}
                history={s.history}
                t={s.t}
                id={id}
              />
              {home && <Efficiency s={s} log={log} />}{" "}
            </div>
          )}
          <footer>
            {page !== "analytics" && (
              <a href="#analytics">Shift report &amp; end shift</a>
            )}
            Simulated sensor data · No physical equipment connected
          </footer>
        </>
      )}
    </div>
  );
}
