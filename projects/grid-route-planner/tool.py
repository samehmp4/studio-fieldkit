"""Find the least-cost cardinal walking route through a tiled map."""
from heapq import heappush, heappop


def analyze(data):
    rows = data["rows"]
    if not isinstance(rows, list) or not rows or not all(isinstance(row, str) and row for row in rows):
        raise ValueError("rows must be a nonempty list of strings")
    if len({len(row) for row in rows}) != 1:
        raise ValueError("map must be rectangular")
    if set(''.join(rows)) - set("#.SG123456789"):
        raise ValueError("unknown tile")
    def locate(symbol):
        matches = [(x, y) for y, row in enumerate(rows) for x, tile in enumerate(row) if tile == symbol]
        if len(matches) != 1:
            raise ValueError("map must contain exactly one " + symbol)
        return matches[0]
    start, goal = locate("S"), locate("G")
    frontier = [(0, start)]
    distance, parent = {start: 0}, {}
    while frontier:
        cost, cell = heappop(frontier)
        if distance[cell] != cost:
            continue
        if cell == goal:
            break
        x, y = cell
        for nx, ny in ((x+1,y), (x,y+1), (x-1,y), (x,y-1)):
            if not (0 <= ny < len(rows) and 0 <= nx < len(rows[0])):
                continue
            tile = rows[ny][nx]
            if tile == "#":
                continue
            next_cost = cost + (int(tile) if tile.isdigit() else 1)
            neighbor = nx, ny
            if next_cost < distance.get(neighbor, float("inf")):
                distance[neighbor] = next_cost
                parent[neighbor] = cell
                heappush(frontier, (next_cost, neighbor))
    if goal not in distance:
        return {"reachable": False, "cost": None, "path": [], "map": rows}
    path = [goal]
    while path[-1] != start:
        path.append(parent[path[-1]])
    path.reverse()
    overlay = [list(row) for row in rows]
    for x, y in path[1:-1]:
        overlay[y][x] = "*"
    return {"reachable": True, "cost": distance[goal], "path": path,
            "map": ["".join(row) for row in overlay]}


if __name__ == "__main__":
    import argparse
    import json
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
