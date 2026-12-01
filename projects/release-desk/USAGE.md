# Review a build with Release Desk

## Configure real checks

Create `release-checks.json` at the root of the project you want to verify. The runner starts commands relative to that directory. A check can set `cwd` to a subdirectory inside the project and `timeoutSeconds` to an integer from 1 to 1,800. The default timeout is 120 seconds.

```json
{
  "project": "Arcade",
  "platform": "Web",
  "checks": [
    {
      "id": "workflow-tests",
      "title": "Arcade workflow tests",
      "command": ["node", "--test"]
    },
    {
      "id": "syntax",
      "title": "Browser entry point syntax",
      "command": ["node", "--check", "arcade.mjs"],
      "required": false,
      "timeoutSeconds": 30
    }
  ]
}
```

Project names can have up to 72 characters and build names up to 64. Check IDs use lowercase ASCII letters, digits, dashes, or underscores, starting with a letter or digit. Each ID appears once per run. Keep a stable ID when renaming a check so baseline comparisons still match it. Commands use an executable and a list of arguments. Use executable program paths for Windows checks.

## Run it locally or in CI

```sh
node /path/to/release-desk/cli.mjs run --config release-checks.json --build "build-42" --out build-42.run.json
```

When you install the release tarball, use `release-desk run` in place of `node /path/to/release-desk/cli.mjs run`. The runner prints command output to the terminal and writes the verification file after running the checks. It exits 0 when required checks pass, 2 when a required check fails or is blocked, and 1 on setup or report-write errors. Upload the JSON as an artifact even when exit 2 stops other CI steps. The output directory must exist.

## Review and retest

1. Open the browser workspace and select **Import verification**. A matching project and build get the new automated results. A new build gets its own review. If several review copies match, first select the one you intend to update.
2. Run your manual checks and attach screenshots or Playtest Trace files to the relevant result. Enter notes on automated checks when a failure needs context.
3. Rerun the checks and import the new file into the same build. Results update by check ID, and your notes, manual checks, and attachments stay with the review. An older run cannot replace a newer result. If a check disappears from your config, remove it from the review when it is no longer part of the release.
4. For the next build, select **Copy checklist** to carry manual test definitions forward and select a baseline. A copied review starts with pending results. Run the new build’s commands and import the matching verification file.
5. Select **Export handoff** to send the release gate, regressions, outcomes, and observations. For evidence or a workspace transfer, use the corresponding JSON packet.

A failing or blocked required check holds the release gate. Optional checks appear in the results and do not change the gate. The gate shows **Ready for review** when every required check passes.

## Distribute the app

Run the CLI from source with Node.js 22 or newer. From a downloaded tarball, install to an existing Node environment with:

```sh
npm install --global ./studio-fieldkit-release-desk-1.1.0.tgz
release-desk serve
```

The browser server listens on `127.0.0.1`. Use the same address and port each time for access to your saved workspace. A review supports up to 100 checks and four attachments per check. Screenshots may be up to 2 MiB each, and Playtest Trace files up to 1 MiB. A verification import is capped at 512 KiB.
