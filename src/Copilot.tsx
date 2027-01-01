import { useState } from "react";
import { BrainCircuit, Download } from "lucide-react";
import { analyze, classify, topics, type Topic } from "./advisor";
import type { State } from "./simulation";
import type { Log } from "./effectiveness";
import "./copilot.css";
export default function Copilot({
  line,
  visible,
  s,
  log,
  status,
}: {
  line: string;
  visible: boolean;
  s: State;
  log: Log;
  status: string;
}) {
  const [q, ask] = useState("");
  const [topic, select] = useState<Topic | null>("Shift summary");
  if (!visible) return null;
  const report = analyze(s, log, status);
  function save() {
    const text = [
      "FactoryMind | Line " + line + " | Simulation",
      new Date().toISOString(),
      ...topics.map((k) => k + "\n" + report.detail[k]),
      "Equivalent lost time",
      ...report.losses.map(([n, v]) => n + " " + (v / 1000).toFixed(2) + " s"),
      "Current shift only. Forecast scores are uncalibrated. No physical equipment connected.",
    ].join("\n\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "FactoryMind-" + line + "-shift-" + Date.now() + ".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  return (
    <article id="copilot">
      <div className="row">
        <h2>
          <BrainCircuit size={20} /> Engineering copilot
        </h2>
        <button onClick={save}>
          <Download size={16} /> Shift brief
        </button>
      </div>
      <small>Local AI · Read only · Current simulated shift · {status}</small>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          select(classify(q));
        }}
      >
        <input
          aria-label="Ask about this shift"
          placeholder="Why is OEE low?"
          maxLength={180}
          value={q}
          onChange={(e) => ask(e.target.value)}
        />
        <button disabled={!q.trim()}>Ask</button>
      </form>
      <div className="group">
        {topics.map((k) => (
          <button
            key={k}
            aria-pressed={topic === k}
            onClick={() => {
              ask("");
              select(k);
            }}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="insight">
        <strong>{topic ?? "Choose a shift topic"}</strong>
        <p>
          {topic
            ? report.detail[topic]
            : "I can explain the eight topics above. I cannot operate equipment or answer general questions."}
        </p>
        {report.planned > 0 &&
          (topic === "Shift summary" || topic === "OEE losses") && (
            <>
              {report.losses.map(([n, v]) => (
                <div className="loss" key={n}>
                  <span>{n}</span>
                  <div>
                    <div style={{ width: (100 * v) / report.planned + "%" }} />
                  </div>
                  <span>{(v / 1000).toFixed(1)} s</span>
                </div>
              ))}
              <small>
                Equivalent lost time as a share of planned time. Rejects use the
                ideal cycle. Remaining time is accepted output at ideal speed.
              </small>
            </>
          )}
      </div>
    </article>
  );
}
