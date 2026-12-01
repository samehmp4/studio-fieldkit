import json
from pathlib import Path
import unittest

from tool import analyze


class WorkflowTests(unittest.TestCase):
    example = json.loads(Path(__file__).with_name("example.json").read_text())

    def test_padded_bounds_and_overlap(self):
        result = analyze(self.example)
        occupied = set()
        for f in result["frames"].values():
            pixels = {(x,y) for x in range(f["x"]-1, f["x"]+f["w"]+1)
                      for y in range(f["y"]-1, f["y"]+f["h"]+1)}
            self.assertTrue(all(0<=x<64 and 0<=y<result["height"] for x,y in pixels))
            self.assertTrue(occupied.isdisjoint(pixels))
            occupied.update(pixels)

    def test_deterministic_order(self):
        items = dict(reversed(list(self.example["sprites"].items())))
        self.assertEqual(analyze(self.example), analyze(dict(self.example,sprites=items)))

    def test_oversized(self):
        with self.assertRaises(ValueError):
            analyze(dict(self.example, width=24))
