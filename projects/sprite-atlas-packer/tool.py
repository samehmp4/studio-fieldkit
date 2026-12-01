"""Generate padded shelf-packing coordinates for a fixed-width texture sheet."""


def integer(value, name, minimum):
    if type(value) is not int or value < minimum:
        raise ValueError(f"{name} must be an integer >= {minimum}")
    return value


def analyze(data):
    width = integer(data["width"], "width", 1)
    padding = integer(data.get("padding", 0), "padding", 0)
    sprites = data["sprites"]
    if not isinstance(sprites, dict) or not sprites:
        raise ValueError("sprites must map names to [width, height]")
    sizes = []
    for name, dims in sprites.items():
        if not isinstance(dims, list) or len(dims) != 2:
            raise ValueError("each sprite needs two dimensions")
        w, h = (integer(n, "sprite dimension", 1) for n in dims)
        if w + 2 * padding > width:
            raise ValueError(f"{name} exceeds the padded sheet width")
        sizes.append((name, w, h))
    shelves, frames = [], {}
    height = 0
    for name, w, h in sorted(sizes, key=lambda s: (-s[2], -s[1], s[0])):
        outer_w, outer_h = w + 2 * padding, h + 2 * padding
        # Choose the tightest existing shelf with enough horizontal space.
        shelf = max((s for s in shelves if s[1]+outer_w <= width), key=lambda s: s[1], default=None)
        if shelf is None:
            shelf = [height, 0]
            shelves.append(shelf)
            height += outer_h
        frames[name] = {"x": shelf[1]+padding, "y": shelf[0]+padding, "w": w, "h": h}
        shelf[1] += outer_w
    return {"width": width, "height": height, "frames": frames,
            "pixel_utilization": sum(w*h for _, w, h in sizes) / (width * height)}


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
