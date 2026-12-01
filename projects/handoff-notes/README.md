# Handoff Notes

Compile a structured release log into Markdown that a teammate can scan at shift change.

## Run locally

Requires Node.js 20 or newer. No packages, network connection, or accounts are required. From this directory run:

```sh
node cli.mjs sample.json
node --test test.mjs
```

Pass a JSON file, or pipe JSON through standard input with `node cli.mjs -`. Errors go to standard error and set a failing exit status. The sample contains fictional data.

## How it works

Allowed statuses are shipped, changed and blocked. Every entry requires an id, summary and owner. Blocked entries also require a next action. The formatter preserves order within sections, skips empty categories and escapes Markdown-sensitive text. Redirect output to a Markdown file to share it.
