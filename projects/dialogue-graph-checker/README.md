# Dialogue Graph Checker

Check a branching conversation before it reaches a playtest. The report points to broken choice labels, unused nodes and branches that cannot reach an ending.

## Run the sample

Use Python 3.8 or later from this directory. No packages are required.

```sh
python3 tool.py example.json
python3 -m unittest -v
```

Each node maps choice labels to destination IDs. An empty choice map ends the conversation. A cycle is allowed if a player can leave it. Exit code 1 flags graph findings, and 2 flags malformed input.
