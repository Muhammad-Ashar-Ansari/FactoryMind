# Dashboard navigation

The simulation, telemetry recorder and fault scheduler stay mounted while the workspace changes. Use the sidebar or the workspace selector on small screens. A browser reload starts a new session. Let queued telemetry finish before closing the browser.

| Workspace | Actions |
| --- | --- |
| Overview | Watch the factory, review production, station health, alerts and shift OEE |
| Digital twin | Inspect a station, use the camera presets, switch between 2D and 3D |
| Production | Set cycle times and targets, inject product defects and inspect quality |
| Analytics | End the shift, review OEE and downtime, refresh saved history and compare shifts |
| Maintenance | Review machine forecasts, inject heat or vibration and repair it |
| Fault simulator | Inject or repair equipment faults, review the timeline and reliability estimates |
| AI copilot | Ask about the current shift and download the brief |
| Connectivity | Check the API, MQTT, queued recordings and CSV exports |

Capacity is the configured cycle rate over running time. The live speed card drops to zero when stopped. Select a health row to inspect the station. If WebGL is unavailable use 2D view.

## Navigation regression walkthrough

Start on Overview and run a shift. Queue an underfill in Production, inspect a station in Digital twin and return to Overview. Confirm production continues. Inject a critical belt jam and follow the fault link from Overview. Repair and resume. Schedule random advisory faults, switch away for 15 running seconds and verify an alert appears. Check telemetry, end the shift in Analytics and refresh history. Check that reset clears the current counters and leaves the saved data accessible.
