import { tripAt, type Failure } from "./reliability.ts";
export const stations = [
  "Conveyor drive",
  "Filling station",
  "Capping station",
];
export const pad = (x: number) => String(x).padStart(2, "0");
export const elapsed = (t: number) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(pad).join(":");
export type Incident = {
  station: number;
  kind: "Heat" | "Vibration";
  start: number;
  end?: number;
};
export function sample(t: number, i = 0, events: Incident[] = []) {
  const rpm = 1440 - i * 210 + Math.round(14 * Math.sin(t / 7 + i));
  const temp = 39 + i * 3 + 6 * (1 - Math.exp(-t / 60)) + Math.sin(t / 6 + i);
  const vibration =
    1.4 + i * 0.16 + 0.19 * Math.sin(t / 4 + i) + 0.08 * Math.cos(t);
  const power = 2 + i * 0.4 + 0.12 * Math.sin(t / 8 + i);
  const event = events.find(
    (e) =>
      e.station === i && t > e.start && (e.end === undefined || t <= e.end),
  );
  const level = event ? Math.min(1, (t - event.start) / 20) : 0;
  return {
    rpm,
    temp: temp + (event?.kind === "Heat" ? 16 * level : 0),
    vibration: vibration + (event?.kind === "Vibration" ? 2.4 * level : 0),
    power,
  };
}
export type Settings = { speed: number; fill: number; cap: number };
export const standard: Settings = { speed: 100, fill: 800, cap: 1000 };
export const period = (p: Settings) =>
  Math.max(450 + p.fill, p.cap) + 125000 / p.speed;
export const rate = (p: Settings) => 60000 / period(p);
export type Fault = "Underfill" | "Missing cap";
export type Result = Fault | "Pass";
export const inspect = (ml: number, cap: boolean): Result =>
  !cap ? "Missing cap" : ml < 490 ? "Underfill" : "Pass";
export function check(q: Result) {
  return inspect(q === "Underfill" ? 420 : 500, q !== "Missing cap");
}
export function fresh(active = standard) {
  return {
    events: [] as Incident[],
    failures: [] as Failure[],
    t: 0,
    partial: 0,
    cycles: 0,
    faults: [] as Fault[],
    current: "Pass" as Result,
    previous: "Pass" as Result,
    rejected: 0,
    recent: [] as Result[],
    ms: 0,
    kwh: 0,
    active,
    request: active,
    history: [rate(active)],
  };
}
export type State = ReturnType<typeof fresh>;
export function request(s: State, p: Settings) {
  if (s.t === 0 && s.partial === 0)
    return {
      ...fresh(p),
      failures: s.failures,
      events: s.events,
      faults: s.faults,
    };
  return { ...s, request: p };
}
// Map actual milliseconds to the shared animation landmarks (dwell, dispense, index).
export function position(s: State) {
  const { ms, active: p } = s;
  const end = 200 + p.fill;
  return (
    s.cycles +
    (ms < 200
      ? (0.08 * ms) / 200
      : ms < end
        ? 0.08 + (0.32 * (ms - 200)) / p.fill
        : ms < end + 250
          ? 0.4 + (0.1 * (ms - end)) / 250
          : 0.5 +
            (0.5 * Math.max(0, ms - Math.max(end + 250, p.cap)) * p.speed) /
              125000)
  );
}
export function advance(s: State, delta: number,lost=0) {
  let {
    faults,
    current,
    previous,
    rejected,
    recent,
    active,
    ms,
    t,
    partial,
    kwh,
    cycles,
    history,
  } = s;
  for (const f of s.failures)
    if (f.closed === undefined)
      delta = Math.min(delta, tripAt(f) - (1000 * t + partial));
  while (delta > 0) {
    const duration = period(active);
    const dt = Math.min(delta, 1000 - partial, duration - ms);
    const kw = stations.reduce(
      (sum, _, i) =>
        sum + sample(t, i).power * (i === 0 ? active.speed / 100 : 1),
      0,
    );
    kwh += (kw * dt) / 3600000;
    ms += dt;
    partial += dt;
    delta -= dt;
    if (ms >= duration - 1e-7) {
      const result = check(current);
      if (result !== "Pass") rejected++;
      previous = result;
      recent = [result, ...recent.slice(0, 4)];
      current = faults[0] ?? "Pass";
      if (faults.length) faults = faults.slice(1);
      cycles++;
      ms = 0;
      active = s.request;
    }
    if (partial >= 1000 - 1e-7) {
      partial = 0;
      t++;
      history = [...history.slice(-60), rate(active)];
    }
  }
  return {
    ...s,
    failures:s.failures.map(f=>f.closed===undefined && f.ramp && f.tripped===undefined && tripAt(f)<=t*1000+partial?{...f,tripped:tripAt(f)+lost}:f),
    faults,
    current,
    previous,
    rejected,
    recent,
    active,
    ms,
    t,
    partial,
    kwh,
    cycles,
    history,
  };
}

export function totals(s: State) {
  const final = position(s) - s.cycles >= 0.75;
  const inspected = s.cycles + Number(final);
  const rejected = s.rejected + Number(final && check(s.current) !== "Pass");
  return {
    inspected,
    rejected,
    good: inspected - rejected,
    history: final ? [check(s.current), ...s.recent.slice(0, 4)] : s.recent,
  };
}
