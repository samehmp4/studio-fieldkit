import json
from pathlib import Path
import unittest

from tool import analyze


class WorkflowTests(unittest.TestCase):
    example = json.loads(Path(__file__).with_name("example.json").read_text())

    def test_loop_with_exit(self):
        self.assertTrue(analyze(self.example)["valid"])

    def test_broken_and_trapped(self):
        result = analyze({"entry":"a","nodes":{"a":{"Stay":"a","Leave":"typo"},"b":{}}})
        self.assertEqual(result["broken_choices"][0]["target"], "typo")
        self.assertEqual(result["unreachable"], ["b"])
        self.assertEqual(result["no_path_to_ending"], ["a"])

    def test_invalid_entry(self):
        with self.assertRaises(ValueError):
            analyze(dict(self.example, entry="missing"))
