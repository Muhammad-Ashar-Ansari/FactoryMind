# Factory analysis and demo

## Phase 12

Open Factory and start ready auto lines. Expand Loss analysis & shift report. Each bar covers one line's current or last closed shift. The right column is OEE. Times across lines are cumulative line seconds, so three concurrent minutes can represent nine line minutes.

- Downtime equals planned time less running time.
- Speed loss equals elapsed time in completed cycles less their ideal time.
- Reject loss equals rejected cycles multiplied by ideal cycle duration.
- Good output credits accepted completed cycles at ideal duration.
- Time in a partial cycle remains separate until it finishes.

These five components sum to planned time before rounding. OEE divides credited good time by total planned time. The largest loss determines the suggested investigation. Ties use display order. The short-sample reminder below 100 completed cycles is a heuristic.

Choose one loss and the fraction recovered. The model adds that fraction of the selected time to good time at fixed planned time. The result is an optimistic upper bound in percentage points (pp), with no automatic changes to the simulator.

## Phase 13

Freeze report captures the displayed shifts together while production continues. Choose a scenario and download the CSV for three lines and the factory. The capture time is UTC. The snapshot lasts until returning to live, leaving Factory or reloading. Download before navigating away. For a final report, end each shift before capturing it.

### Preparing a static host

Use Node 24 and npm ci. Run npm run build:demo. Publish only the contents of dist-demo, including assets and index.html, when authorized. A subdirectory such as /FactoryMind/ works with hash navigation. Use HTTPS for browser features. No backend, database, environment files or broker credentials belong in the upload. Standalone mode excludes persisted API history and MQTT. The local version still uses npm run dev and the matching FastAPI service.

### Checks

Run node tests/insights.mjs and node tests/fleet.mjs. Build both modes. Serve the standalone directory over HTTP. Start three lines, pause, freeze, move the recovery slider and export. Verify that the timestamp stays fixed, the factory totals reconcile and Connectivity shows Standalone. Check browser network activity for absence of requests to port 8000.
