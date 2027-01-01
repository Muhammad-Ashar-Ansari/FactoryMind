# Phases 14 and 15

## Navigation and shift controls

Use Find workspace or Ctrl+K (Cmd+K on Mac). Search “quality”, “OEE” or “MQTT”, select with arrow keys, then press Enter. Escape closes search. Search changes the workspace without changing the selected line.

Factory displays the current PLC step, sampled about every 300 ms. Short steps may pass between samples. Use Virtual PLC for detailed timing. An inhibited line needs its inputs restored and acknowledged. Releasing a simulated E-stop alone does not restart it. Reset opens a confirmation specific to the selected line. Cancel and Escape leave the simulation running.

The 3D module loads on demand. Opening the default 3D overview still downloads it. Factory and other nonvisual entry points can run without that download. Switch to 2D if WebGL is unavailable.

## Repeatable checks

Run from the project root with Node 24, installed npm dependencies and the backend virtual environment activated.

```cmd
npm test
python -m unittest discover -s tests
npm run lint
npm run build
npm run build:demo
```

The Python tests use a temporary SQLite file and mock MQTT publication. Check the live broker separately. The standalone build intentionally omits local telemetry requests.

## Browser regression checklist

1. Check all ten workspaces at 320, 390, 768, 980 and 1280 CSS pixels. Look for horizontal page scrolling. Check Enter and Escape in search.
2. Start the line and cancel Reset. Confirm the shift continues. Queue an underfill, change speed, inject heat, select Front in the 3D viewer, and switch to 2D.
3. Run one PLC cycle and verify exactly one completion. Test air and guard interlocks, acknowledgement, E-stop, repair and restart. End the shift, check disabled start and confirm reset.
4. Start all lines. Jam Line 02 and inhibit 01. Check that 03 keeps running. Test group pause, restart, E-stop, individual releases and ending all shifts. Reset only 03.
5. Check API history, raw and ML CSV line identifiers, MQTT topic routing, conflicting session rejection and missing sequence counts.
6. Serve dist-demo under a subdirectory. Freeze a report, change modeled recovery and save CSV. Check Connectivity shows Standalone and no calls target port 8000.

## Scope

Verification uses simulated data, Chromium, FastAPI, SQLite and a local test MQTT broker. Hardware, physical safety systems and Windows graphics performance require separate evaluation. The 3D chunk exceeds Vite's 500 kB advisory threshold.
