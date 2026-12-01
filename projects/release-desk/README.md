# Release Desk

Run a build review, capture what passed or broke, and hand the results to the person who owns the next build. Release Desk runs on your computer and works offline after startup. It requires Python 3 to serve the files and a recent browser.

## Open it

Run this command from the Release Desk folder.

```sh
python3 -m http.server 8090 --bind 127.0.0.1
```

Open <http://127.0.0.1:8090/>. Use that same address each time so the browser opens the same workspace. Press Ctrl+C in the terminal to stop the server.

## Run a review

1. Select **New** and enter a project and build. Start from the Roblox playtest or Web release checklist, or build your own. The sample shows how a review looks with results.
2. Mark each check **Pass**, **Fail**, **Blocked**, or **Not run**. Record the expected result, observation, and reproduction steps. Attach a screenshot or a version 1 Playtest Trace JSON file when it helps explain the result.
3. The **Release gate** shows **Needs attention** when a required check fails or is blocked. It shows **Ready for review** when every required check passes, and **In progress** while required checks remain unrun or none are marked required. Optional results are visible in the totals.
4. For the next build, select **Copy checklist**. Release Desk carries the check names, expected results, and required settings forward. Results, observations, and attachments start fresh. **Compare with** shows checks that regressed, recovered, were added, or were removed.
5. Select **Export handoff** for a Markdown report with the findings and attachment names. Select **Export packet** to include the evidence in a JSON file a teammate can import. Include the baseline when sharing comparisons by sending a workspace backup containing both builds. Check the contents of a backup before sending it because it contains every review and attachment in your workspace.

## Storage and backups

The browser stores reviews in IndexedDB for this address and browser profile. Include **Back up workspace** in your release routine, especially before switching devices or clearing site data. Each import preserves existing reviews and brings in new copies when IDs already exist. A stale tab will prompt you to reload before it can save.

The workspace supports up to 60 reviews and each review up to 100 checks. Each check supports four attachments. PNG, JPEG, and WebP screenshots can be up to 2 MB each. A Playtest Trace JSON file can be up to 1 MB. Packets are limited to 30 MB, with a 24 MiB workspace limit for encoded attachments.

## Run model tests

```sh
node --test test/model.test.mjs
```
