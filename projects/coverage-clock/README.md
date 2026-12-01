# Coverage Clock

Find shared handoff windows for a team whose members work in different time zones.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

Open index.html directly for the interactive shift editor and coverage chart. The CLI accepts the same schedule as JSON. The selected date is a UTC day. Each member repeats their local shift daily, with start inclusive and end exclusive. Overnight shifts and daylight-saving changes use the runtime’s IANA time-zone data. JSON segment bounds are minute offsets from UTC midnight. A team may contain 1–24 members.
