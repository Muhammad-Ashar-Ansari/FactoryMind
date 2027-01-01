// Dedicated simulated diagnostic channels, independent of the Phase 7 baseline.
export const catalog = [
  [
    "Belt jam",
    "Drive",
    0,
    "Belt slip",
    "%",
    "Obstructed transfer · Inspect the virtual infeed",
  ],
  [
    "Motor overload",
    "Drive",
    0,
    "Rated current",
    "%",
    "Excess torque demand · Compare drive load with speed",
  ],
  [
    "Bearing wear",
    "Capper",
    2,
    "Bearing vibration",
    "mm/s",
    "Bearing degradation · Review the simulated vibration trend",
  ],
  [
    "Sensor bias",
    "Filler",
    1,
    "Level error",
    "mL",
    "Calibration drift · Compare against the reference fill",
  ],
  [
    "Communication loss",
    "Filler",
    1,
    "Sensor packet loss",
    "%",
    "Intermittent sensor link · Check the virtual sensor channel",
  ],
  [
    "Power failure",
    "Line",
    4,
    "Supply",
    "V",
    "Voltage collapse · Review supply event history",
  ],
  [
    "Pressure drop",
    "Filler",
    1,
    "Air pressure",
    "bar",
    "Air leak · Compare simulated regulator and inlet pressures",
  ],
  [
    "Robot malfunction",
    "Transfer",
    3,
    "Position error",
    "mm",
    "Transfer misalignment · Review the virtual pick position",
  ],
] as const;
export type Failure = {
  code: number;
  start: number;
  run: number;
  severity: number;
  ramp: boolean;
  random: boolean;
  tripped?: number;
  closed?: number;
  closedRun?: number;
};
export function strength(f: Failure, run: number) {
  return (
    (f.severity / 100) *
    (f.ramp ? Math.min(1, Math.max(0, run - f.run) / 8000) : 1)
  );
}
export function reading(f: Failure, run: number) {
  const x = strength(f, run),
    c = catalog[f.code];
  return (
    c[3] +
    " " +
    [
      100 * x,
      75 + 85 * x,
      1 + 5 * x,
      40 * x,
      100 * x,
      230 * (1 - x),
      6 * (1 - x),
      30 * x,
    ][f.code].toFixed(1) +
    " " +
    c[4]
  );
}
export function tripAt(f: Failure) {
  return f.severity === 100 ? f.run + (f.ramp ? 8000 : 0) : Infinity;
}
export function trip(list: Failure[], run: number) {
  return list.find((f) => f.closed === undefined && run >= tripAt(f));
}
export function add(list: Failure[], f: Failure) {
  return list.some((x) => x.code === f.code && x.closed === undefined)
    ? list
    : [...list, f];
}
export function reliability(list: Failure[], run: number, planned: number) {
  const active = list.filter((f) => f.closed === undefined);
  const outages = list.filter((f) => tripAt(f) <= (f.closedRun ?? run));
  const repaired = outages.filter((f) => f.closed !== undefined);
  const duration = (f: Failure) =>
    Math.max(0,(f.closed ?? planned)-(f.tripped??f.start+tripAt(f)-f.run));
  const mttr = repaired.length
    ? repaired.reduce((n, f) => n + duration(f), 0) / repaired.length
    : null;
  const mtbf = outages.length ? run / outages.length : null;
  const ranked = catalog
    .map(([name], code) => ({
      name,
      ms: outages
        .filter((f) => f.code === code)
        .reduce((a, f) => a + duration(f), 0),
    }))
    .filter((x) => x.ms > 0)
    .sort((a, b) => b.ms - a.ms);
  const summary =
    active
      .map(
        (f) =>
          catalog[f.code][0] +
          " · " +
          reading(f, run) +
          " · Possible cause — " +
          catalog[f.code][5],
      )
      .join("\n") || "No active injected equipment faults.";
  return { active, mtbf, mttr, ranked, summary, outages };
}
