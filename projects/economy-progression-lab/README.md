# Economy Progression Lab

Forecast a player's upgrade schedule and final wallet for a fixed number of earning sessions.

## Run the sample

Use Python 3.8 or later from this directory. No packages are required.

```sh
python3 tool.py example.json
python3 -m unittest -v
```

The player buys upgrades in the listed order as soon as affordable, including at session zero. Each purchase increases income for subsequent sessions. Multiple affordable upgrades can happen at the same boundary.
