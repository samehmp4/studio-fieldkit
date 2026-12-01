"""Inspect and simulate a weighted drop table, with optional guaranteed pity."""
from bisect import bisect_right
from itertools import accumulate
import math
import random


def analyze(data):
    items = data["items"]
    if not isinstance(items, dict) or not items:
        raise ValueError("items must map unique names to positive integer weights")
    if any(type(w) is not int or w <= 0 for w in items.values()):
        raise ValueError("weights must be positive integers")
    rolls = data.get("rolls", 10000)
    if type(rolls) is not int or not 1 <= rolls <= 1000000:
        raise ValueError("rolls must be between 1 and 1000000")
    target = data["target"]
    if target not in items:
        raise ValueError("unknown target")
    pity = data.get("guarantee_at")
    if pity is not None and (type(pity) is not int or pity < 1):
        raise ValueError("guarantee_at must be a positive integer")
    probability = items[target] / sum(items.values())
    expected_wait = 1 / probability
    if pity is not None and probability < 1:
        expected_wait *= -math.expm1(pity * math.log1p(-probability))
    rng = random.Random(data.get("seed", 42))
    counts = dict.fromkeys(items, 0)
    names = list(items)
    total = sum(items.values())
    thresholds = list(accumulate(items.values()))
    streak = 0
    for _ in range(rolls):
        streak += 1
        drop = target if streak == pity else names[bisect_right(thresholds, rng.randrange(total))]
        counts[drop] += 1
        if drop == target:
            streak = 0
    return {"rolls": rolls, "counts": counts, "base_target_rate": probability,
            "long_run_target_rate": 1 / expected_wait, "mean_rolls_between_targets": expected_wait}


if __name__ == "__main__":
    import argparse
    import json
    from pathlib import Path

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="path to a JSON input file")
    args = parser.parse_args()
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("input must be a JSON object")
        report = analyze(payload)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(2, f"Invalid input: {error}\n")
    print(json.dumps(report, indent=2))
