# Release Desk

Run the checks your repository already uses, add the results to your playtest review, and hand the build off with evidence. Release Desk combines automated tests, manual checks, and screenshots in one local workspace.

## Quickstart

Requirements are Node.js 22 or newer and a current browser. From this directory, start Release Desk.

```sh
node cli.mjs serve
```

Open <http://127.0.0.1:8090/>. In a second terminal, run the included example.

```sh
node cli.mjs run --config examples/release-checks.json --build demo-18 --out demo-18.run.json
```

In Release Desk, select **Import verification** and open `demo-18.run.json`. The import creates the build review and includes the result and timing of each check. Add manual checks or evidence, then select **Export handoff** to share a summary.

## Use it on a project

Put a `release-checks.json` file in the project directory. Point each check at a command you already run, such as `node --test`, a Python test suite, or a build command. Keep each check ID stable across builds so comparisons can match the same check. Attach a `*.run.json` as a CI artifact if reviewers need to import results from another machine.

See the [project guide](USAGE.md) for the configuration format, retries, evidence, and exports. See the [changelog](CHANGELOG.md) for release changes.

## Storage

Reviews live in IndexedDB for the browser and address you use. **Back up workspace** saves the reviews and their attachments to an importable file. Markdown handoffs contain findings and attachment names. JSON review packets include the attachments.

Command output goes to the terminal. A verification file contains the project and build names, check titles, timing, and outcomes. The browser imports the file as data.

## Tests

```sh
node --test
```

## License

[MIT](LICENSE)
