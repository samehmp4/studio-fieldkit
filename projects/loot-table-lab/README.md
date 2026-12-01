# Loot Table Lab

Balance a rare drop against a guaranteed reward interval. Compare a seeded rollout with the exact long-run target frequency.

## Run the sample

Use Python 3.8 or later from this directory. No packages are required.

```sh
python3 tool.py example.json
python3 -m unittest -v
```

The twelfth consecutive roll without an earlier prism awards the prism. A target drop resets the counter. Omit `guarantee_at` to sample the base table. Counts are per run, while the interval and long-run rate are theoretical.
