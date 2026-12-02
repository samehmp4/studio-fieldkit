# Release Desk

**Automated checks and hands-on playtests in one release review.**

Run the commands your project already uses. Import the results into a browser workspace, add playtest notes and screenshots, then compare builds and send a Markdown handoff.

[Latest release](https://github.com/samehmp4/studio-fieldkit/releases/latest) · [Usage guide](projects/release-desk/USAGE.md) · [Changelog](projects/release-desk/CHANGELOG.md) · [Project catalog](CATALOG.md)

![Release Desk showing an Orbit Workbench build with automated test results and a manual playtest](docs/release-desk.webp)

## Quickstart

Use Node.js 22 or newer. On the [latest release](https://github.com/samehmp4/studio-fieldkit/releases/latest), download and unzip the `studio-fieldkit` ZIP. You can also clone the repository. Open the extracted or cloned folder in a terminal and start the workspace.

```sh
node projects/release-desk/cli.mjs serve
```

Open <http://127.0.0.1:8090/>. In a second terminal, verify the Orbit Workbench project with its checked-in configuration.

```sh
node projects/release-desk/cli.mjs run \
  --config projects/orbit-workbench/release-checks.json \
  --build orbit-1.0.0 --out orbit-1.0.0.run.json
```

Select **Import verification** in the browser and open `orbit-1.0.0.run.json`. Release Desk shows which checks passed and whether the build is ready for review. Use **Add check** for a manual playtest and **Export handoff** to share the findings.

## Install the command

The release also includes a standalone `release-desk` ZIP and an npm `.tgz`. Follow the [installation instructions](projects/release-desk/USAGE.md#distribute-the-app) to install the tarball locally and use `release-desk serve` and `release-desk run` from your terminal.

## Run a release review

| Step | What Release Desk does |
| --- | --- |
| Run | Executes the commands in your project's check configuration and records each outcome and duration. |
| Review | Combines the automated outcomes with manual checks, screenshots, and Playtest Trace evidence. |
| Retest | Updates the matching build by check ID and keeps the reviewer's notes and attachments. |
| Compare | Highlights regressions and recoveries against a previous build. |
| Hand off | Exports a Markdown summary or a JSON review packet with attachments. |

The runner can run on a developer's machine or in a CI job. The browser workspace keeps its data locally. Use **Back up workspace** to export the data before switching devices or clearing your browser.

## More in Studio Fieldkit

[Orbit Workbench](projects/orbit-workbench/) is the working project used in the quickstart. [Playtest Trace](projects/playtest-trace/) captures input timing for a bug report, and [Trace Replay](projects/trace-replay/) plays those files back. The [catalog](CATALOG.md) indexes the rest of the collection by project.

[Build and verify a release](RELEASING.md)

## License

[MIT](LICENSE)
