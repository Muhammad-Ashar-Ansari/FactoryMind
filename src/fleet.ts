export const lines = [
  {
    id: "01",
    name: "Standard",
    settings: { speed: 100, fill: 800, cap: 1000 },
  },
  { id: "02", name: "Fast", settings: { speed: 125, fill: 550, cap: 1000 } },
  { id: "03", name: "Slow", settings: { speed: 60, fill: 1200, cap: 1000 } },
];
export type Summary = {
  step: string;
  status: string;
  accepted: number;
  rejected: number;
  energy: number;
  rate: number;
  planned: number;
  runtime: number; partialCycle: number; idealCycle: number;
  productive: number;
  alerts: string[];
  running: boolean;
  canStart: boolean;
  single: boolean;
  ended: boolean;
};
export const percent = (value: number, total: number) =>
  total ? ((100 * value) / total).toFixed(1) + "%" : "—";
export function combine(rows: Summary[]) {
  const sum = (
    k: "accepted" | "rejected" | "rate" | "energy" | "productive" | "planned",
  ) => rows.reduce((n, r) => n + r[k], 0);
  return {
    accepted: sum("accepted"),
    rejected: sum("rejected"),
    rate: sum("rate"),
    energy: sum("energy"),
    oee: percent(sum("productive"), sum("planned")),
    running: rows.filter((r) => r.running).length,
  };
}
