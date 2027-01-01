# Phase 11 — Factory overview

Open Factory in the sidebar or visit /#factory. Line 01 starts with Standard settings, 02 with Fast and 03 with Slow. All three simulate the same bottling process. Select a line to inspect it or change its settings. Switching lines keeps the others running. Only the selected 3D view renders.

## Controls

Group start skips closed, inhibited and single-cycle lines. Pause all stops running lines. E-stop all latches each open line independently. Release and restart each separately. These controls operate only on simulated equipment.

Each line owns its shift, PLC inputs, inspection queue and fault state. End shift freezes one report. Reset replaces only that line's current shift. Refreshing the browser starts new simulations. Saved history remains in the local database.

## Reading the totals

The overview refreshes about every 300 ms. Counts and energy include closed shifts until reset. Rate sums running lines only. Factory OEE divides total ideal time for accepted completed cycles by total planned time across current shifts. A line with zero planned time contributes no weight.

## Telemetry

Run the matching 11.0 API. History and raw CSV support ?line=02 for example. Legacy snapshots default to 01. Raw and ML exports include the line identifier. A conflicting line for an existing session returns HTTP 409.

Subscribe to factorymind/lines/+/line/plc to compare PLC states. Line 01 also publishes legacy topics. Avoid counting both copies. Heartbeat is broker-wide for this bridge. Browser scheduling can delay samples. Check gap counts before analyzing short runs.

## Verification

Run npm run build and node tests/fleet.mjs. Start all three lines, inject a jam on 02 and check that 01 and 03 advance. Test a PLC interlock on 01 and check 03 again. Pause and group start. Confirm inhibited lines stay stopped. Clear faults, test group E-stop and individual release. End each shift, check history and export by line, then reset 03. Lines 01 and 02 should remain closed.
