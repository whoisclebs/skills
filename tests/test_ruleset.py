import json
import unittest

import yaml

from scripts.catalog import ROOT


class RulesetTests(unittest.TestCase):
    def test_required_checks_match_ci(self):
        workflow = yaml.safe_load((ROOT / ".github/workflows/ci.yml").read_text())
        jobs = workflow["jobs"]
        gates = {jobs[key]["name"] for key in jobs["release"]["needs"]}
        ruleset = json.loads((ROOT / ".github/rulesets/main.json").read_text())
        rules = {item["type"]: item.get("parameters") for item in ruleset["rules"]}
        checks = rules["required_status_checks"]["required_status_checks"]
        self.assertEqual({item["context"] for item in checks}, gates)
        self.assertTrue(all(item["integration_id"] == 15368 for item in checks))
        self.assertEqual(rules["pull_request"]["allowed_merge_methods"], ["rebase"])
