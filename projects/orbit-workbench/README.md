# Orbit Workbench

Orbit Workbench combines a browser arcade, a staff case queue, and a campaign dashboard in one offline demo. It shows the workflows behind the projects using fictional records and a fresh interface.

[Download Orbit Workbench 1.0.0](https://github.com/samehmp4/orbit-workbench/releases/tag/v1.0.0)

## Run locally

From the repository root, start a static server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). The demo uses plain HTML, CSS, and JavaScript modules. It requires no package install, account, environment variables, or external service.

## Explore the workbench

| Area | What to try |
| --- | --- |
| Arcade | Collect beacons with keyboard or touch controls. Switch between three fixed rooms and procedurally generated endless rooms. |
| Staff queue | Claim a sample case, request and record a second review, then resolve it and inspect the timeline. |
| Marketing | Submit a draft for review, request changes or approve it, mark it published, and enter results to update the campaign target. |

Staff and marketing records reset on reload. Relay Run stores fixed-room best scores in browser storage when available.

The case and campaign workflows are simulations. All actions stay in the browser. The demo has no live accounts, service calls, deployment settings, production datasets, or original repository history.

## Tests

Run the workflow tests with Node.js 20 or later.

```sh
node --test test/*.test.mjs
```

## Verify a build in Release Desk

Use `release-checks.json` with [Release Desk](https://github.com/samehmp4/studio-fieldkit). The runner captures the existing workflow tests and browser module checks. Import its output to combine the automated results with a manual arcade playtest.
