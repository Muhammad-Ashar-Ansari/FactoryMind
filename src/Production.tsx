import { period, rate, type State, type Settings } from "./simulation";
const presets = [
  ["Slow", 60, 1200],
  ["Standard", 100, 800],
  ["Fast", 125, 550],
] as const;
export default function Production({
  state: s,
  count,
  target,
  setTarget,
  change,
}: {
  state: State;
  count: number;
  target: number;
  setTarget: (v: number) => void;
  change: (p: Settings) => void;
}) {
  const p = s.request;
  const pending =
    p.speed !== s.active.speed ||
    p.fill !== s.active.fill ||
    p.cap !== s.active.cap;
  const diff = 450 + p.fill - p.cap;
  const name =
    diff === 0
      ? "Balanced"
      : diff > 0
        ? "Filler limits dwell"
        : "Capper limits dwell";
  const index = 125000 / p.speed;
  const sec = (ms: number) => (ms / 1000).toFixed(2) + " s";
  const next =
    diff > 0
      ? { ...p, fill: Math.max(400, p.fill - 200) }
      : { ...p, cap: Math.max(500, p.cap - 200) };

  return (
    <details className="production" open>
      <summary>
        Production controls{" "}
        <span>
          {count} / {target} accepted {count >= target ? " · Goal reached" : ""}
        </span>
      </summary>
      <div className="tuning">
        <label>
          Conveyor speed <strong>{p.speed}%</strong>
          <input
            aria-label="Conveyor speed"
            type="range"
            min="50"
            max="150"
            step="5"
            value={p.speed}
            onChange={(e) => change({ ...p, speed: +e.target.value })}
          />
          <small>50–150% of nominal</small>
        </label>
        <label>
          Fill time <strong>{(p.fill / 1000).toFixed(2)} s</strong>
          <input
            aria-label="Fill time"
            type="range"
            min="400"
            max="2000"
            step="50"
            value={p.fill}
            onChange={(e) => change({ ...p, fill: +e.target.value })}
          />
          <small>0.40–2.00 s per bottle</small>
        </label>
        <label>
          Cap cycle <strong>{sec(p.cap)}</strong>
          <input
            type="range"
            aria-label="Cap cycle"
            min="500"
            max="2500"
            step="50"
            value={p.cap}
            onChange={(e) => change({ ...p, cap: +e.target.value })}
          />
          <small>Full press and return</small>
        </label>
        <label>
          Accepted goal <strong>{target} pcs</strong>
          <input
            aria-label="Output goal"
            type="range"
            min="10"
            max="500"
            step="10"
            value={target}
            onChange={(e) => setTarget(+e.target.value)}
          />
          <progress
            aria-label="Goal progress"
            value={Math.min(count, target)}
            max={target}
          />
          <small>
            {((100 * count) / target).toFixed(0)}% · Line continues at goal
          </small>
        </label>
        <div>
          <div className="recipes">
            {presets.map(([name, speed, fill]) => (
              <button
                key={name}
                aria-pressed={speed === p.speed && fill === p.fill}
                onClick={() => change({ speed, fill, cap: 1000 })}
              >
                {name}
              </button>
            ))}
          </div>
          <p>
            {(period(p) / 1000).toFixed(2)} s/cycle ·{" "}
            <strong>{rate(p).toFixed(1)} bottles/min</strong>
          </p>
          <small role="status">
            {pending ? "Queued for next cycle" : "Active settings"}
          </small>
        </div>
      </div>
      <details className="limits">
        <summary>
          {pending ? "Next cycle" : "Cycle analysis"} · <strong>{name}</strong>{" "}
          ·{" "}
          {diff === 0
            ? "No station wait"
            : (diff > 0 ? "Capper" : "Filler") +
              " waits " +
              sec(Math.abs(diff))}
        </summary>
        <p>
          Filling and capping run together. The belt advances once both finish.
        </p>
        {[
          ["Filler", p.fill + 450],
          ["Capper", p.cap],
          ["Index", index],
        ].map(([label, v]) => (
          <div className="bar" key={label}>
            <span>{label}</span>
            <div>
              <i
                style={{
                  width: (100 * Number(v)) / period(p) + "%",
                  marginLeft:
                    label === "Index"
                      ? (100 * Math.max(p.fill + 450, p.cap)) / period(p) + "%"
                      : 0,
                }}
              />
            </div>
            <span>{sec(Number(v))}</span>
          </div>
        ))}
        <p>
          Filler includes 0.45 s for approach and return.{" "}
          {diff === 0
            ? "Shorten both station cycles to reduce dwell."
            : period(next) === period(p)
              ? "Filler is at its minimum setting. Try a faster index."
              : "Shortening the " +
                (diff > 0 ? "fill" : "cap") +
                " setting by " +
                sec(Math.abs(p.fill - next.fill) + Math.abs(p.cap - next.cap)) +
                " raises capacity to " +
                rate(next).toFixed(1) +
                " bottles/min."}
        </p>
        <button onClick={() => change({ speed: 100, fill: 800, cap: 1750 })}>
          Try slow capper
        </button>
      </details>
    </details>
  );
}
