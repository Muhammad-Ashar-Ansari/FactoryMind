import { totals, type Fault, type State } from "./simulation";
export default function Quality({
  state: s,
  inject,
}: {
  state: State;
  inject: (fault: Fault) => void;
}) {
  const { good, rejected, inspected, history } = totals(s);
  return (
    <article className="quality">
      <div className="row">
        <h2>Quality inspection</h2>
        <span>
          Accepted <strong>{good}</strong> · Rejected <b>{rejected}</b> · Yield{" "}
          <strong>
            {inspected ? ((100 * good) / inspected).toFixed(1) + "%" : "—"}
          </strong>
        </span>
      </div>
      <div className="group">
        <button
          disabled={s.faults.length >= 5}
          onClick={() => inject("Underfill")}
        >
          Queue underfill
        </button>
        <button
          disabled={s.faults.length >= 5}
          onClick={() => inject("Missing cap")}
        >
          Queue missing cap
        </button>
        <small>
          Queued {s.faults.length}/5 · {s.faults[0] ?? "Normal feed"}
        </small>
      </div>
      <p>
        Station QC · #{s.cycles + 1} · {s.current === "Underfill" ? 420 : 500}{" "}
        mL · {s.current === "Missing cap" ? "No cap" : "Cap present"} ·{" "}
        <strong>{s.current}</strong>
      </p>
      <small>
        Simulated check · Requires ≥490 mL and a cap. Queued faults arrive next
        cycle.
      </small>
      <div className="group">
        {history.map((r, i) => (
          <span className={r === "Pass" ? "ok" : "fail"} key={inspected - i}>
            #{inspected - i} {r}
          </span>
        ))}
      </div>
    </article>
  );
}
