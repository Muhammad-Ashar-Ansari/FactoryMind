import { period, type State } from "./simulation";
export const ideal = period({ speed: 150, fill: 400, cap: 500 });
export type Reason =
  | "PLC interlock"
  | "Equipment fault"
  | "Operator pause"
  | "E-stop"
  | "Awaiting restart";
export function emptyLog() {
  return {
    totals: {
      "PLC interlock": 0,
      "Equipment fault": 0,
      "Operator pause": 0,
      "E-stop": 0,
      "Awaiting restart": 0,
    },
    events: [] as { start: number; reason: Reason; duration: number }[],
    count: 0,
    open: false,
  };
}
export type Log = ReturnType<typeof emptyLog>;
export function downtime(log: Log, reason: Reason, dt: number, run: number) {
  const totals = { ...log.totals };
  const last = log.events[0];
  const extend = log.open && last?.reason === reason;
  const start = run + Object.values(totals).reduce((a, b) => a + b, 0);
  totals[reason] += dt;
  const event = extend
    ? { ...last, duration: last.duration + dt }
    : { start, reason, duration: dt };
  return {
    totals,
    events: [event, ...log.events.slice(extend ? 1 : 0, 6)],
    count: log.count + Number(!extend),
    open: true,
  };
}
export function metrics(s: State, log: Log) {
  const run = s.t * 1000 + s.partial;
  const lost = Object.values(log.totals).reduce((a, b) => a + b, 0);
  const planned = run + lost;
  // Only closed cycles earn credit. QC may show an exit before the index finishes.
  const good = s.cycles - s.rejected;
  return {
    run,
    lost,
    planned,
    good,
    availability: planned ? run / planned : null,
    performance: run ? (ideal * s.cycles) / run : null,
    quality: s.cycles ? good / s.cycles : null,
    oee: s.cycles ? (ideal * good) / planned : null,
  };
}
