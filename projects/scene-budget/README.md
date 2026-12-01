# Scene Budget

Check a scene inventory against several device budgets. For every exceeded limit, see the three zones contributing the most so you know where to start profiling.

```sh
node budget.mjs demo
node budget.mjs example.json
node --test
```

Use Node.js 22 or newer. Each object group has a zone, an instance count, and optional per-instance estimates for triangles, lights, and texture bytes. Profiles set independent ceilings for any of those totals. Model shared texture memory separately when preparing the input. This tool estimates totals from an inventory. Use an engine profiler to measure rendering cost and runtime memory.

Input exits 0 when all configured budgets pass, 2 on overages, or 1 on invalid data. Demo mode displays intentional overages and exits 0.
