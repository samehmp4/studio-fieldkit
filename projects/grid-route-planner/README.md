# Grid Route Planner

Evaluate whether a level's short, slow corridor beats a longer walking route using Dijkstra’s algorithm.

## Run the sample

Use Python 3.8 or later from this directory. No packages are required.

```sh
python3 tool.py example.json
python3 -m unittest -v
```

Coordinates are zero-based [column, row]. Entering a digit costs its value. Entering floor or the goal costs one. Movement is cardinal and walls are impassable. An unreachable goal returns an empty route.
