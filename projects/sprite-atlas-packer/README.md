# Sprite Atlas Packer

Plan a non-rotating texture atlas from sprite dimensions. Export a JSON frame manifest for a renderer or an image compositor.

## Run the sample

Use Python 3.8 or later from this directory. No packages are required.

```sh
python3 tool.py example.json
python3 -m unittest -v
```

Coordinates start at the top left and exclude padding. Every sprite reserves its own border on all four sides. The fixed-width sheet grows vertically. Tall sprites are placed first, then fitted into available shelf space. The tool produces layout coordinates only.
