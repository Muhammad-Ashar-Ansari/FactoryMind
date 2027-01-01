# FactoryMind

### AI-Powered Industrial Digital Twin & Predictive Maintenance Platform

**Simulate. Monitor. Predict. Optimize.**

FactoryMind is an industrial engineering project exploring the
integration of manufacturing simulation, industrial automation,
machine learning and agentic AI.

The project aims to provide an interactive virtual manufacturing
environment where users can monitor equipment, introduce machinery
faults and investigate maintenance decisions.

> Development status: Phase 15 — Dashboard refinement and system validation

---

## Project Vision

FactoryMind aims to make industrial monitoring and predictive
maintenance concepts accessible through an interactive,
browser-based manufacturing simulation.

The initial manufacturing environment will represent an automated
beverage bottling and packaging production line.

## Planned Features

- Interactive 3D manufacturing environment
- Real-time simulated sensor monitoring
- SCADA-inspired industrial dashboard
- Machinery fault injection
- Machine learning-based anomaly detection
- AI-assisted maintenance investigation
- Retrieval-Augmented Generation (RAG)
- Maintenance work order management
- Energy consumption analytics
- Production performance monitoring
- Engineering report generation

## Manufacturing Process

Bottle Feeding → Filling → Capping → Labeling →
Quality Inspection → Packaging → Storage

## Technology Stack

| Category | Technologies |
|----------|-------------|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Visualization | Three.js, React Three Fiber |
| Data Visualization | Recharts |
| State Management | Zustand |
| Backend (Planned) | Python, FastAPI |
| Machine Learning (Planned) | Scikit-learn |
| Industrial Communication (Planned) | MQTT |
| Database (Planned) | SQLite |

## Implemented milestones

- 01–04 · Dashboard and interactive 2D and 3D bottling line
- 05–07 · Quality, OEE, telemetry and simulated health forecasts
- 08–10 · Fault testing, maintenance copilot and PLC simulation
- 11 · Three independently controlled lines
- 12 · Factory loss analysis and recovery scenarios
- 13 · Shift reports and standalone demo build
- 14 · Workspace search, guided controls and on-demand 3D
- 15 · [Regression testing and verification guide](docs/phase-14-15.md)

## Getting Started

### Prerequisites

- Node.js 24
- npm
- Git

### Installation

After cloning the repository, open the project directory and run:

```bash
npm ci
npm run dev
```

Open the local URL displayed in your terminal.

### Production Build

```bash
npm run build
```

## Standalone demo

Run `npm run build:demo` and serve the contents of `dist-demo` on a static host. The demo works under a subdirectory and disables local API calls. No public deployment is configured.

Open Factory → Loss analysis & shift report. See [analytics and demo guide](docs/phase-12-13.md).

## Engineering Scope

FactoryMind currently targets a simulated manufacturing environment.

The project does not control physical industrial equipment.
Future machine learning results will be evaluated and documented
with their associated datasets and limitations.

## Developer

**Muhammad Ashar Ansari**

Mechatronics Engineering
Mehran University of Engineering and Technology, Jamshoro

Areas of interest:
- Industrial Automation
- Artificial Intelligence
- Robotics
- Machine Vision
- Industrial IoT
- Digital Twins

---

Built as an independent engineering project with a zero-budget
development approach.