import type { Summary } from "./fleet";
export const categories = ["Downtime", "Speed loss", "Rejects"] as const;
export function analyze(rows: Summary[], category: number, recovery: number) {
  const details = rows.map((r) => ({
    planned: r.planned,
    good: r.productive,
    partial: r.partialCycle,
    losses: [
      Math.max(0, r.planned - r.runtime),
      Math.max(
        0,
        r.runtime - r.partialCycle - r.idealCycle * (r.accepted + r.rejected),
      ),
      r.idealCycle * r.rejected,
    ],
    ...{ accepted: r.accepted, rejected: r.rejected, energy: r.energy },
  }));
  const sum = (get: (d: (typeof details)[number]) => number) =>
    details.reduce((n, d) => n + get(d), 0);
  const losses = categories.map((_, i) => sum((d) => d.losses[i]));
  const planned = sum((d) => d.planned),
    good = sum((d) => d.good),
    partial = sum((d) => d.partial);
  const top = Math.max(...losses);
  const gain = (losses[category] * Math.min(100, Math.max(0, recovery))) / 100;
  const accepted = sum((d) => d.accepted),
    rejected = sum((d) => d.rejected);
  return {
    details,
    planned,
    good,
    partial,
    losses,
    gain,
    accepted,
    rejected,
    energy: sum((d) => d.energy),
    priority: top > 0.001 ? losses.indexOf(top) : -1,
    points: planned ? (100 * gain) / planned : 0,
    projected: Math.min(planned, good + gain),
  };
}
export function report(
  rows: Summary[],
  at: string,
  category: number,
  recovery: number,
) {
  const a = analyze(rows, category, recovery);
  return [
    [
      "Captured UTC",
      "Line",
      "Accepted",
      "Rejected",
      "Energy kWh",
      "Planned ms",
      "Productive ms",
      "In progress ms",
      "Downtime ms",
      "Speed loss ms",
      "Reject ms",
      "OEE percent",
      "Scenario",
      "Recovery percent",
      "Modeled OEE percent",
    ],
    ...[...a.details, a].map((d, i) => [
      at,
      i === rows.length ? "Factory" : "Line " + String(i + 1).padStart(2, "0"),
      d.accepted,
      d.rejected,
      d.energy.toFixed(5),
      ...[d.planned, d.good, d.partial, ...d.losses].map((n) => n.toFixed(3)),
      d.planned ? ((100 * d.good) / d.planned).toFixed(3) : "",
      categories[category],
      recovery,
      d.planned
        ? ((100 * d.good + recovery * d.losses[category]) / d.planned).toFixed(
            3,
          )
        : "",
    ]),
  ]
    .map((r) => r.join(","))
    .join("\r\n");
}
