# Studio Fieldkit

A collection of 20 small projects for making and testing games. Try a browser app, run a command-line tool against its example, or adapt the workflow to your own project.

## Try the browser apps

Start a server from this directory with Python 3, then open <http://127.0.0.1:8000/>.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The included examples use fictional projects and records. The browser tools read local files or save their own state in the browser where applicable. The project guides describe what each one stores and exports.

## Featured projects

| Project | What to try |
| --- | --- |
| [Orbit Workbench](projects/orbit-workbench/) | Play procedural arcade rooms, then walk a staff case or a campaign draft through review. |
| [Release Desk](projects/release-desk/) | Copy a build's checklist, attach evidence, compare results, and export the release handoff. |
| [Playtest Trace](projects/playtest-trace/) | Record a short sequence of directional controls and touch inputs and export the timeline. |
| [Camera Keyframe Studio](projects/camera-keyframe-studio/) | Block a camera move across a 2D harbor, scrub the shot, and export the keyframes. |
| [Coverage Clock](projects/coverage-clock/) | Find a handoff window across time zones, including overnight shifts and daylight-saving transitions. |

## More projects

| Project | What it does |
| --- | --- |
| [Build Inventory](projects/build-inventory/) | Fingerprints staged files and shows what changed between builds. |
| [Dialogue Graph Checker](projects/dialogue-graph-checker/) | Finds broken choices, unreachable branches, and routes with no ending. |
| [Economy Progression Lab](projects/economy-progression-lab/) | Simulates earnings and the timing of upgrades over a series of sessions. |
| [Funnel Check](projects/funnel-check/) | Measures drop-off across a sequence of playtest events. |
| [Grid Route Planner](projects/grid-route-planner/) | Compares walking routes using tile costs and obstacles. |
| [Handoff Notes](projects/handoff-notes/) | Compiles a structured shift log into a Markdown handoff. |
| [Localization Review](projects/localization-review/) | Finds missing strings and broken placeholders in translated catalogs. |
| [Loot Table Lab](projects/loot-table-lab/) | Compares simulated rare-drop odds against an exact long-run calculation. |
| [Playtest Planner](projects/playtest-planner/) | Selects the highest-value scenarios that fit a playtest time budget. |
| [Release Order](projects/release-order/) | Schedules tasks in parallel waves and identifies dependency cycles. |
| [Save Schema Review](projects/save-schema-review/) | Finds schema changes that would reject previously accepted saves. |
| [Scene Budget](projects/scene-budget/) | Compares scene totals with device limits and finds the biggest zones. |
| [Sprite Atlas Packer](projects/sprite-atlas-packer/) | Packs rectangles with configurable padding and exports frame coordinates. |
| [Trace Replay](projects/trace-replay/) | Plays back a Playtest Trace file and shows input state at a chosen timestamp. |
| [Triage Clusters](projects/triage-clusters/) | Groups similar bug reports to help reviewers spot likely duplicates. |

Every command-line project has an example and its own usage guide. The Node.js tools use Node.js 22 or newer. The Python tools use the standard library.

## Check and package a release

```sh
node --test
for folder in projects/*; do
  if test -f "$folder/test_tool.py"; then
    (cd "$folder" && python3 -B -m unittest -q) || exit 1
  fi
done
python3 scripts/package.py 1.0.0 ../fieldkit-release
```

The packager creates the collection plus standalone archives for Orbit Workbench, Release Desk, and Playtest Trace. Each archive contains its own instructions and has an entry in `SHA256SUMS.txt`.
