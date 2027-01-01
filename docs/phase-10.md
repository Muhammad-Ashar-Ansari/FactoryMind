# Virtual PLC | Line 01

Open Virtual PLC under Engineering. The same controller gates production across all workspaces. It runs entirely in the browser. It does not connect to a hardware PLC or implement a safety-rated control system.

## Demonstration

1. Select Single cycle and Run cycle. At standard settings the simulated cycle takes 2.50 running seconds. The drive holds at the next boundary. A paused partial cycle finishes its remaining time.
2. Select Auto and resume. Watch I/O changes and the three sequence timers.
3. Turn off Air available. All simulated outputs turn off. The current cycle freezes and PLC interlock downtime starts if the shift has run.
4. Restore the input, acknowledge the latch and resume separately. Releasing an E-stop or clearing a critical fault is independent and does not restart production.
5. End the shift in Analytics. Reset clears production and defaults to Auto. Reset preserves the three test inputs, their latch and any active E-stop.

## Input and output map

| Address | Meaning |
| --- | --- |
| I0.0 | Guard closed |
| I0.1 | Air available |
| I0.2 | Outfeed clear |
| I0.3 | E-stop released |
| I0.4 | No tripped equipment fault |
| I0.5 | Shift open |
| Q0.0 | Conveyor advance after filler and capper finish |
| Q0.1 | Fill valve during dispensing |
| Q0.2 | Capper active for the configured cap time |
| Q0.3 | Run command |

T0 includes approach, fill and return. T1 overlaps T0. T2 begins after the longer of T0 and T1. The nominal browser update interval is 33 ms while running. Elapsed simulation time can differ from wall time. The three operator-testable contacts are independent of the advisory fault channels.

## Recording

Use the matching backend version 10.0. The old backend rejects the added field. The local API records the PLC image with telemetry and sends a read-only sampled copy to factorymind/line/plc through the MQTT mirror. It accepts no PLC commands over MQTT. Short pulses can occur between samples. Earlier snapshots have no PLC image. The raw CSV contains the optional plc field.

## Automated checks

    node tests/plc.mjs
    node tests/reliability.mjs
    node tests/health.mjs
    node tests/copilot.mjs
    npm run build
