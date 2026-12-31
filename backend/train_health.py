"""Rebuild FactoryMind's synthetic five-second limit forecast without dependencies."""
import csv
import json
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def dataset(seed, count):
    rng = random.Random(seed)
    for run in range(count):
        # Each trajectory stays entirely in one split. Include steady elevated loads.
        rate = rng.uniform(.025, .09) if run % 4 else 0
        level = rng.uniform(0, .9) if not rate else 0
        series = [max(0, level + rate*t + rng.uniform(-.01, .01)) for t in range(50)]
        for t in range(4, 45):
            if series[t] >= 1:
                break
            yield (run, t, series[t], series[t]-series[t-4],
                   int(max(series[t+1:t+6]) >= 1))


def fit(rows):
    w = [0., 0., 0.]
    for _ in range(200):
        g = [0., 0., 0.]
        for _, _, level, delta, target in rows:
            x = (1, level, delta)
            err = 1/(1+math.exp(-(w[0]+w[1]*level+w[2]*delta))) - target
            for i in range(3):
                g[i] += err*x[i]
        w = [a-4*b/len(rows) for a, b in zip(w, g)]
    return w


if __name__ == "__main__":
    train = list(dataset(71, 240))
    test = list(dataset(94, 80))
    w = fit(train)
    counts = dict(tp=0, tn=0, fp=0, fn=0)
    for _, _, x, d, y in test:
        pred = w[0]+w[1]*x+w[2]*d >= 0
        counts[('t' if pred == y else 'f') + ('p' if pred else 'n')] += 1
    model = dict(weights=w, training=len(train), validation=len(test), **counts)
    (ROOT/'src'/'health.json').write_text(json.dumps(model, indent=2)+'\n', encoding='utf8')
    with (ROOT/'backend'/'training.csv').open('w', newline='') as out:
        writer = csv.writer(out)
        writer.writerow(['run','second','level','delta4','limit_next_5s'])
        writer.writerows(train)
    print(model)
