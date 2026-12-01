import json
from pathlib import Path
import unittest

from tool import analyze


class WorkflowTests(unittest.TestCase):
    example = json.loads(Path(__file__).with_name("example.json").read_text())

    def test_cheaper_detour(self):
        result = analyze(self.example)
        self.assertEqual(result["cost"], 7)
        self.assertEqual(result["map"], ["S99G","*##*","****"])

    def test_blocked(self):
        self.assertFalse(analyze({"rows":["S#G"]})["reachable"])

    def test_invalid_map(self):
        with self.assertRaises(ValueError):
            analyze({"rows":["S.", "G"]})
