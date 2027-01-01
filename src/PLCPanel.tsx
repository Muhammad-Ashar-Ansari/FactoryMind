import { Cpu, LockKeyhole } from "lucide-react";
import { contacts, type PLC, type scan } from "./plc";
import { period, type State } from "./simulation";
import "./plc.css";
type Props = {
  line: string;
  s: State;
  p: PLC;
  io: ReturnType<typeof scan>;
  ended: boolean;
  toggle: (i: number) => void;
  ack: () => void;
  mode: (single: boolean) => void;
};
export default function PLCPanel({
  line,
  s,
  p,
  io,
  ended,
  toggle,
  ack,
  mode,
}: Props) {
  const { ms, active: a } = s;
  const dwell = Math.max(a.cap, a.fill + 450);
  const labels = [
    ...contacts,
    "E-stop released",
    "No equipment trip",
    "Shift open",
  ];
  const missing = labels.filter((_, i) => !io.inputs[i]);
  return (
    <div className="plc">
      <article>
        <div className="row">
          <h2>
            <Cpu /> PLC {line} · Bottling sequence
          </h2>
          <b>{io.step}</b>
        </div>
        <div className="plcModes group">
          {["Auto", "Single cycle"].map((n, i) => (
            <button
              key={n}
              aria-pressed={p.single === !!i}
              disabled={io.running || ended}
              onClick={() => mode(!!i)}
            >
              {n}
            </button>
          ))}
          <strong>
            {s.cycles} complete {s.cycles === 1 ? "cycle" : "cycles"}
          </strong>
        </div>
        <p>
          {p.single
            ? "Run cycle advances to the next cycle boundary and holds."
            : "Auto repeats until paused, stopped or inhibited."}{" "}
          Change mode while idle.
        </p>
        <div className="plcSteps">
          {["Approach", "Fill", "Return", "Wait for cap", "Index"].map(
            (x, i) => (
              <span key={x} data-lit={io.step === x}>
                {i + 1} · {x}
              </span>
            ),
          )}
        </div>
        <small>
          Filling and capping run in parallel. Indexing requires both to finish.
        </small>
      </article>
      <div className="ioGrid">
        <article>
          <h2>Digital inputs</h2>
          {labels.map((n, i) => (
            <div className="bit" key={n}>
              <code>I0.{i}</code>
              <span>{n}</span>
              {i < 3 ? (
                <button
                  aria-label={n}
                  aria-pressed={io.inputs[i]}
                  disabled={ended}
                  onClick={() => toggle(i)}
                >
                  {io.inputs[i] ? "ON" : "OFF"}
                </button>
              ) : (
                <strong data-lit={io.inputs[i]}>
                  {io.inputs[i] ? "ON" : "OFF"}
                </strong>
              )}
            </div>
          ))}
          <small>
            Toggle I0.0–I0.2 to simulate a lost permissive. The remaining inputs
            follow the line.
          </small>
        </article>
        <article>
          <h2>Digital outputs</h2>
          {["Conveyor advance", "Fill valve", "Cap cycle", "Run command"].map(
            (n, i) => (
              <div className="bit" key={n}>
                <code>Q0.{i}</code>
                <span>{n}</span>
                <strong data-lit={io.outputs[i]}>
                  {io.outputs[i] ? "ON" : "OFF"}
                </strong>
              </div>
            ),
          )}
          <div className="permit">
            <h2>
              <LockKeyhole />{" "}
              {io.permit ? "Start permitted" : "Start inhibited"}
            </h2>
            <p role="status">
              {ended
                ? "Shift closed"
                : missing.length
                  ? "Required · " + missing.join(", ")
                  : p.latched
                    ? "Inputs restored. Acknowledge, then start manually."
                    : io.running
                      ? "Sequence running"
                      : "Waiting for a start command"}
            </p>
            <button disabled={!p.latched || missing.length > 0} onClick={ack}>
              Acknowledge
            </button>
          </div>
        </article>
      </div>
      <article>
        <h2>Sequence timers</h2>
        {(
          [
            ["T0 · Filler", ms, a.fill + 450],
            ["T1 · Capper", ms, a.cap],
            ["T2 · Index", Math.max(0, ms - dwell), period(a) - dwell],
          ] as const
        ).map(([n, v, max]) => (
          <div className="plcTimer" key={n}>
            <span>{n}</span>
            <progress aria-label={n} max={max} value={Math.min(v, max)} />
            <code>
              {Math.min(v, max).toFixed(0)} / {max.toFixed(0)} ms
            </code>
          </div>
        ))}
        <small>
          Browser simulation · Nominal 33 ms update while running · No physical
          controller or safety function
        </small>
      </article>
    </div>
  );
}
