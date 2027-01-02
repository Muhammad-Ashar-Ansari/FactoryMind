# FactoryMind

### Industrial digital twin and maintenance simulation for a bottling line

FactoryMind is a browser-based simulation of an automated beverage bottling line. You can run three lines, inject quality and equipment faults, watch a virtual PLC, and track OEE and downtime.

All sensor data is simulated. The project does not connect to or control physical equipment.

**[Live demo](https://factory-mind-six.vercel.app/)**

## Features

- Interactive 2D and 3D bottling line with three independently controlled lines
- Virtual PLC with interlocks, acknowledgement, auto and single-cycle modes
- Quality inspection for underfilled and uncapped bottles
- OEE (availability, performance, quality), downtime log and loss analysis
- Fault simulator with severity levels, MTBF, MTTR and a downtime Pareto
- Heat and vibration scenarios with a short-horizon limit forecast
- Shift copilot for questions about the current run
- Shift reports and CSV export
- Local telemetry history (FastAPI and SQLite) with an optional MQTT mirror

## How the "AI" parts work

- **Forecast:** a logistic regression trained on synthetic data. It scores whether an injected heat or vibration rise will reach the simulated limit within five running seconds. Its scores are uncalibrated and say nothing about real machines.
- **Copilot:** a small Naive Bayes classifier that routes a question to one of eight rule-based reports. It is not a large language model and cannot operate the line.

## Limitations

- Faults from the Fault simulator use their own channels. They do not change the temperature and vibration readings used by the forecast.
- Refreshing the page resets the running shifts.
- Browsers throttle background tabs, so the simulation slows down when hidden.
- The backend is for local use only and has no authentication.

## Tech stack

| Area | Technologies |
|------|--------------|
| Frontend | React, TypeScript, Vite |
| 3D | Three.js |
| Backend | Python, FastAPI, SQLite |
| Messaging | MQTT (paho-mqtt, Mosquitto broker) |

## Getting started

Requires Node.js 24 and npm.

```bash
npm ci
npm run dev
```

### Local backend (optional)

Requires Python 3. Run from the project root:

```bash
python -m venv .venv
.venv\Scripts\activate        # Windows
source .venv/bin/activate     # macOS or Linux
pip install -r backend/requirements.txt
uvicorn backend.main:app --port 8000
```

Use only the activation line for your system. Open the dashboard at the `localhost` address shown by Vite. MQTT needs a Mosquitto broker on port 1883. Recording works without it.

## Standalone demo

```bash
npm run build:demo
```

The static site is written to `dist-demo`. It needs no backend, so saved history, raw CSV export and MQTT are unavailable.

## Tests

```bash
npm test
python -m unittest discover -s tests
npm run lint
```

See the [verification guide](docs/phase-14-15.md) and the [analytics and demo guide](docs/phase-12-13.md).

## Developer

**Muhammad Ashar Ansari**  
Mechatronics Engineering, Mehran University of Engineering and Technology, Jamshoro
