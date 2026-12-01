# Release Order

Build parallel execution waves for a release checklist and identify missing or cyclic dependencies.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

Each task names its immediate prerequisites in needs. Tasks in the same wave have no outstanding dependencies and can run in parallel. Start the next wave after the preceding wave finishes. Tasks inside a wave are sorted by id. Invalid graphs produce an error, including a concrete dependency cycle when present.
