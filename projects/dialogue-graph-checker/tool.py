"""Find unreachable dialogue, broken choices, and reachable branches with no exit."""


def analyze(data):
    nodes, entry = data["nodes"], data["entry"]
    if not isinstance(nodes, dict) or entry not in nodes:
        raise ValueError("entry must name a node")
    reverse = {node: [] for node in nodes}
    broken = []
    endings = []
    for node, choices in nodes.items():
        if not isinstance(choices, dict) or not all(isinstance(t, str) for t in choices.values()):
            raise ValueError("choices must map labels to node names")
        if not choices:
            endings.append(node)
        for label, target in choices.items():
            if target in nodes:
                reverse[target].append(node)
            else:
                broken.append({"node": node, "choice": label, "target": target})

    def visit(starts, neighbors):
        seen = set()
        pending = list(starts)
        while pending:
            node = pending.pop()
            if node in seen or node not in nodes:
                continue
            seen.add(node)
            pending.extend(neighbors(node))
        return seen

    reached = visit([entry], lambda n: nodes[n].values())
    escapable = visit(endings, reverse.get)
    unreachable = sorted(nodes.keys() - reached)
    trapped = sorted(reached - escapable)
    return {"valid": not (broken or unreachable or trapped), "broken_choices": broken,
            "unreachable": unreachable, "no_path_to_ending": trapped,
            "reachable_endings": sorted(set(endings) & reached)}


if __name__ == "__main__":
    import argparse
    import json
    import sys
    from pathlib import Path

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="path to a JSON input file")
    args = parser.parse_args()
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("input must be a JSON object")
        report = analyze(payload)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(2, f"Invalid input: {error}\n")
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["valid"] else 1)
