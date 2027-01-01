import { useState } from "react";
import { analyze, categories, report } from "./insights";
import { lines, percent, type Summary } from "./fleet";
const seconds = (ms: number) => (ms / 1000).toFixed(1) + " s";
const tips = [
  "Check the longest stops in the line’s OEE report.",
  "Review the limiting station in Production → Cycle analysis.",
  "Review underfills and missing caps in Quality inspection.",
];
export default function Insights({ rows }: { rows: Summary[] }) {
  const [category, choose] = useState(0),
    [recovery, setRecovery] = useState(25);
  const [snapshot, freeze] = useState<{ rows: Summary[]; at: string } | null>(
    null,
  );
  const data = snapshot?.rows ?? rows;
  const a = analyze(data, category, recovery);
  const worst =
    a.priority < 0
      ? -1
      : a.details.findIndex(
          (d) =>
            d.losses[a.priority] ===
            Math.max(...a.details.map((x) => x.losses[a.priority])),
        );
  function download() {
    const at = snapshot?.at ?? new Date().toISOString();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([report(data, at, category, recovery)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    link.download = "FactoryMind-" + at.replace(/[:.]/g, "-") + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }
  return (
    <details className="insights">
      <summary>
        Loss analysis & shift report ·{" "}
        {snapshot
          ? "Frozen"
          : a.priority < 0
            ? "Collecting data"
            : categories[a.priority] + " leads"}
      </summary>
      <div className="row">
        <p>
          {snapshot
            ? "Captured " + snapshot.at
            : "Live · Current or last closed shifts"}
        </p>
        <div className="group">
          <button
            disabled={!a.planned}
            onClick={() =>
              freeze(snapshot ? null : { rows, at: new Date().toISOString() })
            }
          >
            {snapshot ? "Return to live" : "Freeze report"}
          </button>
          <button disabled={!a.planned} onClick={download}>
            Download report CSV
          </button>
        </div>
      </div>
      {!a.planned ? (
        <p>Start a line to collect production time.</p>
      ) : (
        <>
          <p>
            {worst >= 0
              ? "Largest factory loss is " +
                categories[a.priority].toLowerCase() +
                ". Line " +
                lines[worst].id +
                " contributes the most. " +
                tips[a.priority]
              : "No measured losses yet."}
          </p>
          <div className="lossLegend">
            {["Good output", ...categories, "In progress"].map((k, i) => (
              <span key={k}>
                <i />
                {k} · {seconds([a.good, ...a.losses, a.partial][i])}
              </span>
            ))}
          </div>
          {a.details.map((d, i) => (
            <div key={i} className="lossLine">
              <span>Line {lines[i].id}</span>
              <div className="lossBar" aria-hidden="true">
                {[d.good, ...d.losses, d.partial].map((v, j) => (
                  <i
                    key={j}
                    style={{
                      width: (d.planned ? (100 * v) / d.planned : 0) + "%",
                    }}
                  />
                ))}
              </div>
              <strong>{percent(d.good, d.planned)}</strong>
              <small>
                {d.planned
                  ? categories
                      .map((k, j) => k + " " + seconds(d.losses[j]))
                      .join(" · ") +
                    " · " +
                    d.accepted +
                    " accepted / " +
                    (d.accepted + d.rejected) +
                    " completed"
                  : "No shift data"}
              </small>
            </div>
          ))}
          <p>
            {a.accepted + a.rejected} completed · {a.rejected} rejected · Yield{" "}
            {percent(a.accepted, a.accepted + a.rejected)} ·{" "}
            {a.accepted
              ? ((1000 * a.energy) / a.accepted).toFixed(2) +
                " Wh per accepted bottle"
              : "No accepted bottles"}
          </p>
          {a.accepted + a.rejected < 100 && (
            <small>
              Short sample. Compare longer shifts before judging quality.
            </small>
          )}
          <div className="whatIf">
            <h2>What if we recovered lost time?</h2>
            <div className="group">
              <select
                aria-label="Loss category"
                value={category}
                onChange={(e) => choose(+e.target.value)}
              >
                {categories.map((k, i) => (
                  <option key={k} value={i}>
                    {k}
                  </option>
                ))}
              </select>
              <label>
                Recover {recovery}%{" "}
                <input
                  aria-label="Recovery percent"
                  type="range"
                  step="5"
                  value={recovery}
                  onChange={(e) => setRecovery(+e.target.value)}
                />
              </label>
              <strong>
                OEE {percent(a.good, a.planned)} →{" "}
                {percent(a.projected, a.planned)} (+{a.points.toFixed(1)} pp)
              </strong>
            </div>
            <small>
              Upper bound assuming {seconds(a.gain)} become productive time. No
              settings change. Incomplete cycles stay separate.
            </small>
          </div>
        </>
      )}
    </details>
  );
}
