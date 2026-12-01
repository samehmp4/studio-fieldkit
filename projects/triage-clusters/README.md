# Triage Clusters

Find candidate duplicate issue reports in the same subsystem. Ranked pairs include their shared words for human review.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

The engine normalizes case and tokenizes Unicode letters and numbers. Similarity is intersection size divided by union size after dropping a small English stopword list. Threshold is inclusive. Reports from different areas are never paired. The tool leaves all reports intact. Pairwise comparison is intended for small triage batches.
