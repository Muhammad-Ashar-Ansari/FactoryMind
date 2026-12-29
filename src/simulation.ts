export const stations = [
  "Conveyor drive",
  "Filling station",
  "Capping station",
];
export const pad = (x: number) => String(x).padStart(2, "0");
export const elapsed = (t: number) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(pad).join(":");
export function sample(t: number, i = 0) {
  const rpm = 1440 - i * 210 + Math.round(14 * Math.sin(t / 7 + i));
  const rate = 24 + Math.round(2 * Math.sin(t / 8) + Math.cos(t / 3));
  const temp = 39 + i * 3 + 6 * (1 - Math.exp(-t / 60)) + Math.sin(t / 6 + i);
  const vibration =
    1.4 + i * 0.16 + 0.19 * Math.sin(t / 4 + i) + 0.08 * Math.cos(t);
  const power = 2 + i * 0.4 + 0.12 * Math.sin(t / 8 + i);
  return { rpm, rate, temp, vibration, power };
}
export function advance(s: { t: number; units: number; kwh: number }) {
  const t = s.t + 1;
  return {
    t,
    units: s.units + sample(t).rate,
    kwh: s.kwh + stations.reduce((p, _, i) => p + sample(t, i).power, 0) / 3600,
  };
}
