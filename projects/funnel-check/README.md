# Funnel Check

Measure how many playtest sessions progress through a defined sequence, including where participants drop out.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

Events are ordered per session by elapsed milliseconds and input order for ties. Each step must occur after the previous one in that order. Retries and unrelated events are ignored. All observed sessions form the first denominator, including sessions that never enter the funnel. Conversion is a fraction, or null when its denominator is zero.
