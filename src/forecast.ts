import { sample, type Incident } from "./simulation";
import model from "./health.json";
function excess(t: number, i: number, events: Incident[]) {
  const actual = sample(t, i, events),
    normal = sample(t, i);
  return [
    Math.max(0, (actual.temp - normal.temp) / 16),
    Math.max(0, (actual.vibration - normal.vibration) / 2.4),
  ];
}
export function forecast(t: number, i: number, events: Incident[]) {
  const [bias, w, d] = model.weights;
  const values = excess(t, i, events),
    old = excess(Math.max(0, t - 4), i, events);
  const level = Math.max(...values),
    limit = level >= 0.99999;
  const risk = Math.max(
    ...values.map(
      (x, j) => 1 / (1 + Math.exp(-(bias + w * x + d * (x - old[j])))),
    ),
  );
  const warn = risk >= 0.5;
  return { level, limit, values, risk, warn };
}
