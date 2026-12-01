import json
from pathlib import Path
import unittest

from tool import analyze


class WorkflowTests(unittest.TestCase):
    example = json.loads(Path(__file__).with_name("example.json").read_text())

    def test_schedule(self):
        result = analyze(self.example)
        self.assertEqual([p["session"] for p in result["purchases"]], [2,6])
        self.assertEqual(result["end_balance"], 73)

    def test_zero_income(self):
        result = analyze(dict(self.example, income_per_session=0))
        self.assertEqual(result["end_balance"], 10)
        self.assertEqual(len(result["pending"]), 2)

    def test_session_zero(self):
        result = analyze(dict(self.example, starting_balance=55, sessions=0))
        self.assertEqual([p["session"] for p in result["purchases"]], [0,0])
