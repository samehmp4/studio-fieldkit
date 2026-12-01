# Build Inventory

Fingerprint a staged build with SHA-256. Compare it with a previous build to see exactly which files were added, removed, or changed, including changes that leave a file the same size.

Run from this directory with Node.js 22 or newer.

```sh
node inventory.mjs demo
node inventory.mjs scan path/to/previous-build > previous.json
node inventory.mjs scan path/to/current-build > current.json
node inventory.mjs compare previous.json current.json
node --test
```

Write snapshots outside the folders being scanned. Paths in a snapshot are relative to the build root and sorted for stable diffs. The scan skips symbolic links, Git metadata, dependency directories, and Finder metadata. Stage the files before scanning and keep the staging folder stable during the run. The tool compares content and byte counts. It does not compare file permissions.
