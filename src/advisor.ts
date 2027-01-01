import { reliability } from "./reliability";
import { metrics, ideal, type Log } from "./effectiveness";
import { stations, sample, rate, type State } from "./simulation";
import { forecast } from "./forecast";

// Small multinomial Naive Bayes router. Its only job is to pick an analysis.
const examples = {
  Reliability:
    "diagnostics reliability mtbf mttr jam overload causes cause failures failure malfunction power pneumatic pressure robot communication injection",
  "Shift summary":
    "summary report summarize shift overview status production output briefing handover produced bottles",
  "OEE losses":
    "oee efficiency effectiveness low losses biggest loss improve priority performance overall improving",
  Downtime:
    "downtime availability stops stopped stop pauses pause restart emergency idle interruptions delay",
  Quality:
    "quality yield rejects rejected defects defective inspection sample reliable reject underfill missing caps",
  Bottleneck:
    "bottleneck speed faster throughput cycle capacity capper filler dwell limiting slower slow optimize",
  "Machine health":
    "machine machines health maintenance risk warnings warning heat heating overheating vibration temperature fault faults sensors conveyor station bearing bearings repair alerts motor",
  Energy: "energy electricity consumption kwh power usage used cost",
};
export type Topic = keyof typeof examples;
export const topics = Object.keys(examples) as Topic[];
const tokens = (s: string) => s.toLowerCase().match(/[a-z]+/g) ?? [];
const docs = topics.map((k) => tokens(examples[k]));
const vocab = new Set(docs.flat());
export function classify(q: string) {
  if (
    /\b(start|reset|pause|resume|stop|repair|change|set|turn|run)\b/i.test(q) &&
    !/^\s*(why|what|how|which|when|where|show|explain)\b/i.test(q)
  )
    return null;
  const words = tokens(q).filter((w) => vocab.has(w));
  if (!words.length) return null;
  const scores = docs.map((doc) =>
    words.reduce(
      (n, w) =>
        n +
        Math.log(
          (1 + doc.filter((x) => x === w).length) / (vocab.size + doc.length),
        ),
      0,
    ),
  );
  return topics[scores.indexOf(Math.max(...scores))];
}
const pct = (v: number | null) =>
  v === null ? "—" : (100 * v).toFixed(1) + "%";
const sec = (ms: number) => (ms / 1000).toFixed(2) + " s";
export function analyze(s: State, log: Log, status: string) {
  const m = metrics(s, log);
  const losses: [string, number][] = [
    ["Downtime", m.lost],
    ["Speed and unfinished cycle", Math.max(0, m.run - ideal * s.cycles)],
    ["Rejects", ideal * s.rejected],
  ];
  losses.sort((a, b) => b[1] - a[1]);
  const stops = Object.entries(log.totals)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const timing = 450 + s.active.fill - s.active.cap;
  const headline =
    status +
    " · " +
    sec(m.run) +
    " running · " +
    s.cycles +
    " completed · " +
    m.good +
    " accepted · " +
    s.rejected +
    " rejected";
  const rel = reliability(s.failures, m.run, m.planned);
  const detail: Record<Topic, string> = {
    Reliability:
      rel.summary +
      "\n" +
      rel.outages.length +
      " trips · MTBF " +
      (rel.mtbf === null ? "—" : sec(rel.mtbf)) +
      " · MTTR " +
      (rel.mttr === null ? "—" : sec(rel.mttr)) +
      (rel.ranked.length
        ? " · Longest fault downtime — " + rel.ranked[0].name
        : ""),
    "Shift summary":
      headline +
      " · OEE " +
      pct(m.oee) +
      ". " +
      (m.planned
        ? "Largest modeled time loss so far — " +
          losses[0][0] +
          " (" +
          sec(losses[0][1]) +
          ")."
        : "Start the line to collect observations."),
    "OEE losses":
      "OEE " +
      pct(m.oee) +
      " · Availability " +
      pct(m.availability) +
      " × Performance " +
      pct(m.performance) +
      " × Quality " +
      pct(m.quality) +
      ". " +
      (s.cycles
        ? "Largest modeled loss — " +
          losses[0][0] +
          ". " +
          (losses[0][0] === "Downtime"
            ? "Review the longest stop category."
            : losses[0][0] === "Rejects"
              ? "Review inspection failures."
              : "Check the bottleneck and compare equal runs with completed cycles.")
        : "Wait for a completed cycle before interpreting OEE."),
    Downtime:
      sec(m.lost) +
      " stopped out of " +
      sec(m.planned) +
      " planned. " +
      (stops.length
        ? "Ranked by time — " +
          stops
            .map(
              ([name, v]) => name + " " + sec(v) + " (" + pct(v / m.lost) + ")",
            )
            .join(" · ") +
          ". Review " +
          stops[0][0] +
          " first."
        : "No recorded stops."),
    Quality: s.cycles
      ? pct(m.quality) +
        " quality · " +
        s.rejected +
        " rejects in " +
        s.cycles +
        " completed cycles. Changing one result would move yield by " +
        (100 / s.cycles).toFixed(2) +
        " percentage points. " +
        (s.cycles < 100
          ? "Short run. Compare longer shifts with the same settings."
          : "Compare equal-sized runs.") +
        " Queued defects are simulated."
      : "No completed cycles yet. Inspection may lead by one bottle.",
    Bottleneck:
      (timing === 0
        ? "Balanced dwell. Shortening only one station cannot reduce dwell."
        : (timing > 0 ? "Filler" : "Capper") +
          " limits dwell by " +
          sec(Math.abs(timing)) +
          ". Test a shorter limiting cycle in the simulator.") +
      " Index " +
      sec(125000 / s.active.speed) +
      " · Active capacity " +
      rate(s.active).toFixed(1) +
      " bottles/min.",
    "Machine health": stations
      .map((name, i) => {
        const r = sample(s.t, i, s.events),
          f = forecast(s.t, i, s.events);
        return (
          name +
          " · " +
          r.temp.toFixed(1) +
          " °C · " +
          r.vibration.toFixed(2) +
          " mm/s · " +
          (f.limit
            ? "Limit reached"
            : s.t < 4
              ? "Sampling"
              : "5 s risk " + Math.round(f.risk * 100) + "/100") +
          (f.level > 0.001
            ? f.values[0] > f.values[1]
              ? " · Review cooling and load"
              : " · Review alignment and bearings"
            : " · Baseline") +
          (r.temp >= 50 || r.vibration >= 2.5 ? " · Absolute alert" : "")
        );
      })
      .join("\n"),
    Energy:
      s.kwh.toFixed(3) +
      " kWh consumed. " +
      (m.good
        ? ((1000 * s.kwh) / m.good).toFixed(2) +
          " Wh per accepted bottle. Compare at equal output."
        : "Waiting for accepted output.") +
      " No tariff configured.",
  };
  if (rel.active.length) {
    detail["Machine health"] += "\nAuxiliary channels · " + rel.summary;
    detail["Shift summary"] += "\n" + rel.summary;
  }
  return { headline, detail, losses, planned: m.planned };
}
