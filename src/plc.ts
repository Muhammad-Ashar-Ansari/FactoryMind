import { advance, period, type State } from "./simulation.ts";
import { trip } from "./reliability.ts";

export const contacts = [
  "Guard closed",
  "Air available",
  "Outfeed clear",
] as const;
export const initialPLC = () => ({
  inputs: [true, true, true],
  latched: false,
  single: false,
  target: 0,
});
export type PLC = ReturnType<typeof initialPLC>;
export function toggleInput(p: PLC, i: number): PLC {
  return {
    ...p,
    inputs: p.inputs.map((v, j) => (j === i ? !v : v)),
    latched: true,
  };
}
export function acknowledge(p: PLC) {
  return p.inputs.every(Boolean) ? { ...p, latched: false } : p;
}
export function scan(
  s: State,
  p: PLC,
  enabled: boolean,
  stop: boolean,
  ended: boolean,
) {
  const equipmentClear = !trip(s.failures, s.t * 1000 + s.partial);
  const inputs = [...p.inputs, !stop, equipmentClear, !ended];
  const permit = inputs.every(Boolean) && !p.latched;
  const running = permit && enabled && (!p.single || s.cycles < p.target);
  const { ms, active: a } = s;
  const fillDone = ms >= a.fill + 450,
    capDone = ms >= a.cap;
  const outputs = [
    running && fillDone && capDone,
    running && ms >= 200 && ms < 200 + a.fill,
    running && !capDone,
    running,
  ];
  const step = ended
    ? "Closed"
    : stop
      ? "E-stop"
      : !equipmentClear
        ? "Fault stop"
        : !permit
          ? "Inhibited"
          : !running
            ? "Idle"
            : outputs[0]
              ? "Index"
              : ms < 200
                ? "Approach"
                : outputs[1]
                  ? "Fill"
                  : !fillDone
                    ? "Return"
                    : "Wait for cap";
  return {
    mode: p.single ? "Single" : "Auto",
    step,
    inputs,
    outputs,
    permit,
    latched: p.latched,
    running,
  };
}
// One simulation tick. A single-cycle command cannot spend surplus time on the next bottle.
export function tick(
  s: State,
  p: PLC,
  dt: number,
  lost: number,
  enabled: boolean,
  stop: boolean,
  ended: boolean,
) {
  if (!scan(s, p, enabled, stop, ended).running) return s;
  return advance(
    s,
    p.single ? Math.min(dt, period(s.active) - s.ms) : dt,
    lost,
  );
}
