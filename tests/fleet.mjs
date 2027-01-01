import assert from "node:assert/strict";
import { combine, lines } from "../src/fleet.ts";
import { fresh } from "../src/simulation.ts";
import { initialPLC, toggleInput, tick } from "../src/plc.ts";

const states = lines.map((line) => fresh(line.settings));
const plc = lines.map(() => initialPLC());
const started = states.map((s, i) =>
  tick(s, plc[i], 10000, 0, true, false, false),
);
assert.deepEqual(
  started.map((s) => s.cycles),
  [4, 5, 2],
);
plc[1] = toggleInput(plc[1], 1);
const next = started.map((s, i) =>
  tick(s, plc[i], 10000, 0, true, false, false),
);
assert.equal(next[1], started[1]);
assert.equal(next[0].cycles, 8);
assert.ok(next[2].cycles > started[2].cycles);
assert.equal(combine([]).oee, "—");
const summary = combine([
  {
    productive: 2000,
    planned: 4000,
    accepted: 1,
    rejected: 1,
    rate: 0,
    energy: 1,
    running: false,
  },
  {
    productive: 10000,
    planned: 12000,
    accepted: 5,
    rejected: 0,
    rate: 30,
    energy: 2,
    running: true,
  },
]);
assert.deepEqual(summary, {
  oee: "75.0%",
  accepted: 6,
  rejected: 1,
  energy: 3,
  rate: 30,
  running: 1,
});
console.log("Three-line independence and weighted totals passed");
