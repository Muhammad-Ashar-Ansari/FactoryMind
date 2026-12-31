# FactoryMind Phase 7 | Predictive maintenance simulation

With Phase 6 running, open Predictive maintenance above Local telemetry. Start a line, select Heat on the conveyor and watch the score. A warning should appear around second 16, before the simulated limit at second 20. Repair, wait one running second and repeat with Vibration on the capper. Pause and E-stop freeze sensor time. Reset clears the scenario. Only one fault runs at once.

The live graph, snapshot, SQLite history, MQTT telemetry and feature CSV use the same adjusted sensor values. The event controls and forecast scores are local to the running dashboard. They are not saved as training labels. Absolute sensor alerts have separate thresholds. No control action follows a forecast.

## Reproduction from the repository root

    python backend/train_health.py
    node tests/health.mjs
    npm run build

Python generates backend/training.csv and src/health.json. The checked-in weights work offline without retraining. The test uses Node 24. The existing Phase 6 API remains version 6.5.

## Model and limitations

Separate seeds generate 240 training and 80 validation trajectories with steady or increasing sensor excess and small noise. Each example uses current excess relative to a known simulator baseline and its change over four running seconds. A positive label means the next five seconds include a limit crossing. Fit uses batch logistic regression. Test trajectories never enter training. Overlapping windows within a trajectory are correlated.

The dashboard normalizes heat by 16 degrees Celsius and vibration by 2.4 mm/s. The larger logistic score drives warnings at 0.5. Health is a separate linear margin to the simulated limit. The model assumes continued operation without repair. The generated training trajectories are independent of recorded shifts. These results do not establish real machine failure rates, remaining useful life or safety limits.

Validation on 1,772 synthetic windows yielded 255 true positives, 1,467 true negatives, 5 false positives and 45 false negatives. This is 85% recall. The live fault ramp is simpler than the synthetic validation set.
