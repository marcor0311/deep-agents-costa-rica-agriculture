import json
import unittest
from subprocess import CompletedProcess
from unittest.mock import patch

from harvest.__main__ import get_farm_status, plan
from harvest.luna import ask_luna


class HarvestTest(unittest.TestCase):
    def test_snapshot(self):
        state = get_farm_status()
        self.assertEqual(state["available_agricultural_ha"] + sum(state["planted_ha"].values()), 20)
        self.assertEqual(state["capital_usd"], 100_000)
        self.assertEqual(state["paid_exports_usd"], 0)

    @patch("harvest.luna.ask_luna")
    def test_delegation(self, model):
        model.side_effect = [
            {"action": "get_farm_status", "text": ""},
            {"action": "task", "text": "Evaluá las tres parcelas."},
            {"action": "answer", "text": "Verificar madurez."},
            {"action": "answer", "text": "Plan de 30 días"},
        ]
        state, report, strategy = plan()
        self.assertEqual(json.loads(state), get_farm_status())
        self.assertEqual(report, "Verificar madurez.")
        self.assertEqual(strategy, "Plan de 30 días")
        inspect, delegate, specialist, finish = model.call_args_list
        self.assertIn("get_farm_status", inspect.args[1])
        self.assertIn("100000", delegate.args[0])
        self.assertEqual(specialist.args[1], ["answer"])
        self.assertIn("tres parcelas", specialist.args[0])
        self.assertIn(report, finish.args[0])
        self.assertEqual(finish.args[1], ["answer"])

    @patch("harvest.luna.subprocess.run")
    def test_reject_api_auth(self, run):
        run.return_value = CompletedProcess([], 0, "", "Logged in using an API key")
        with self.assertRaisesRegex(RuntimeError, "ChatGPT"):
            ask_luna("test", ["answer"])
        run.assert_called_once()
        self.assertNotIn("OPENAI_API_KEY", run.call_args.kwargs["env"])

    @patch("harvest.luna.ask_luna", return_value={"action": "answer", "text": "Skipped"})
    def test_reject_skipped_tools(self, model):
        with self.assertRaisesRegex(RuntimeError, "inspection"):
            plan()
