# Playtest Planner

Select a set of scenarios that maximizes covered risk under a fixed time budget.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

Give each scenario a whole-minute cost and impact and likelihood scores from 1 to 5. A 0/1 knapsack solver maximizes the sum of impact × likelihood. Ties prefer fewer minutes, retaining the first solution found when time and score match. Scenario risks are assumed additive. The output lists selected and deferred cases.
