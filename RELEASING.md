# Build a Studio Fieldkit release

From the repository root, check the JavaScript and Python projects.

```sh
node --test
for folder in projects/*; do
  if test -f "$folder/test_tool.py"; then
    (cd "$folder" && python3 -B -m unittest -q) || exit 1
  fi
done
```

Run Release Desk against a project checkout and import the result into a fresh browser workspace. The root README uses the included Orbit Workbench manifest. A failed required check should hold the release gate. A subsequent passing run for the same build should update the gate and preserve review notes.

Build the source ZIPs and local-install tarball from the repository root.

```sh
mkdir -p ../fieldkit-release
(cd projects/release-desk && npm pack --pack-destination ../../../fieldkit-release)
python3 scripts/package.py 1.1.0 ../fieldkit-release
cd ../fieldkit-release
shasum -a 256 *.zip *.tgz > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

The packager includes the full collection and standalone source ZIPs for Orbit Workbench, Release Desk, and Playtest Trace. Open a fresh extraction to check the instructions and the application startup command. Each ZIP and the local-install tarball include the MIT license. Check that its version matches `package.json`, then open a fresh installation using `release-desk serve`.

Publish a GitHub release from the commit that matches the archives. Link the changelog in the release notes and attach the downloads with their checksums.
