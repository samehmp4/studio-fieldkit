import json
from pathlib import Path
import unittest

from tool import analyze


class WorkflowTests(unittest.TestCase):
    example = json.loads(Path(__file__).with_name("example.json").read_text())

    def test_guaranteed(self):
        data = dict(self.example, guarantee_at=1)
        self.assertEqual(analyze(data)["counts"]["prism"], data["rolls"])
        self.assertAlmostEqual(analyze(data)["mean_rolls_between_targets"], 1)

    def test_repeatable(self):
        self.assertEqual(analyze(self.example), analyze(self.example))
        self.assertEqual(sum(analyze(self.example)["counts"].values()), 20000)
        self.assertGreater(analyze(self.example)["long_run_target_rate"], .05)

    def test_bad_weight(self):
        with self.assertRaises(ValueError):
            analyze(dict(self.example, items={"prism": 0}))
