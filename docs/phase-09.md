# Fault injection and reliability

Restart FastAPI after upgrading. The 9.0 API accepts an optional equipment list on telemetry packets. Existing database rows default to an empty list. Previous backends reject the new field. Use the local Vite dashboard and the updated backend together.

Start a shift. Open Fault injection and choose the type, severity and onset. Use 25–75% to observe advisories. For a trip use 100%. Gradual faults reach the configured severity over eight running seconds. Pausing freezes the ramp. The optional random scheduler picks an inactive type every 15 running seconds using the selected severity and onset. It skips when all eight are active.

A critical trip freezes simulated production and requires repair and manual resume. E-stop remains independent. Red beacons mark affected areas in the 3D bay. The line-level supply fault lights all four. The reliability topic in the copilot shows possible causes from the scenario catalog. These are simulated teaching prompts, not inferred diagnoses.

## Measurement scope

The eight diagnostic channels model belt slip, rated current, bearing vibration, level error, sensor packet loss, supply voltage, air pressure and robot position error. Advisories affect these channels and visual indicators. They do not independently alter the original motor readings, product quality or throughput. Loss of a simulated sensor link leaves the telemetry recorder connected. Critical severity stops the simulated line. No hardware is controlled.

MTBF is total running seconds divided by trip count. MTTR averages elapsed simulated time from trip to repair for closed trips. Both are shift estimates. An early repair before a gradual trip counts in neither. The Pareto ranks trip-to-repair durations, including open trips and overlapping stops, so the total may differ from exclusive OEE downtime. E-stop has priority in OEE. Unrepaired trips remain open when a shift ends.

Export the current timeline before reset or reload. JSON times are elapsed shift milliseconds. SQLite snapshots, raw CSV and MQTT alerts include sampled active equipment messages. A short event between samples may appear only in the timeline.

## Checks from the repository root

    node tests/reliability.mjs
    node tests/health.mjs
    node tests/copilot.mjs
    npm run build
