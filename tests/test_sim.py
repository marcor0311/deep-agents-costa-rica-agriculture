import unittest
from unittest.mock import patch

from harvest.sim import SimError, Simulation
from harvest.sim import config as C


def staffed(seed=1):
    sim = Simulation(seed)
    sim.hire("farm", 1)
    sim.hire("harvest", 2)
    return sim


class SimulationTest(unittest.TestCase):
    def test_initial_state(self):
        s = Simulation(1).snapshot()
        self.assertEqual(s["capital_usd"], 100_000)
        self.assertEqual(s["exports_paid_usd"], 0)
        self.assertEqual(s["free_ha"], 17)
        self.assertEqual(len(s["plots"]), 3)

    def test_same_seed_same_run(self):
        a, b = Simulation(7), Simulation(7)
        a.advance(400)
        b.advance(400)
        self.assertEqual(a.snapshot(), b.snapshot())
        c = Simulation(8)
        c.advance(400)
        self.assertNotEqual(a.farm.log, c.farm.log)

    def test_plant_costs_money_and_land(self):
        sim = Simulation(1)
        sim.plant("banana", 2)
        self.assertEqual(sim.farm.capital, 100_000 - 12_000)
        self.assertEqual(sim.free_hectares(), 15)
        with self.assertRaises(SimError):
            sim.plant("banana", 16)
        with self.assertRaises(SimError):
            sim.plant("coffee", 1)

    def test_banana_harvested_into_stock(self):
        sim = staffed()
        sim.advance(12)
        self.assertGreater(sim.snapshot()["stock_kg"].get("banana", 0), 3_000)

    def test_unharvested_crop_rots(self):
        sim = Simulation(1)
        sim.advance(25)
        self.assertNotIn("banana", sim.snapshot()["stock_kg"])
        self.assertTrue(any("rotted" in line for line in sim.farm.log))

    def test_domestic_sales_do_not_count_as_exports(self):
        sim = staffed()
        sim.advance(12)
        sim.sell_domestic("banana", 1_000)
        self.assertEqual(sim.farm.exports_paid, 0)
        self.assertAlmostEqual(sim.farm.domestic_sales, 150)

    def deliverable(self, sim):
        c = next(c for c in sim.farm.contracts if c.product == "banana")
        c.kg, c.min_quality = 1_000, 0.5  # make it deliverable for the test
        return c

    def test_export_is_delivered_accepted_then_paid_once(self):
        sim = staffed()
        sim.advance(12)
        c = self.deliverable(sim)
        c.value_usd = 20_000  # larger than a month of wages, so the payment shows in cash
        sim.accept_contract(c.id)
        before = sim.farm.capital
        sim.deliver(c.id)
        self.assertEqual(c.status, "delivered")
        self.assertEqual(sim.farm.capital, before - C.TRIP_COST_EXTERNAL)
        self.assertEqual(sim.farm.exports_paid, 0)
        sim.advance(C.ACCEPTANCE_DAYS)
        self.assertEqual(c.status, "accepted")
        self.assertEqual(sim.farm.exports_paid, 0)
        capital = sim.farm.capital
        sim.advance(C.PAYMENT_DAYS)
        self.assertEqual(c.status, "paid")
        self.assertEqual(sim.farm.exports_paid, c.value_usd)
        self.assertEqual([p.contract_id for p in sim.farm.payments], [c.id])
        self.assertGreater(sim.farm.capital, capital)  # the payment went to cash
        sim.advance(60)  # nothing pays twice
        self.assertEqual(sim.farm.exports_paid, c.value_usd)
        self.assertEqual(len(sim.farm.payments), 1)
        days = {h["status"]: h["day"] for h in c.history}
        self.assertEqual(list(days), ["offered", "signed", "delivered", "accepted", "paid"])
        self.assertEqual(days["accepted"] - days["delivered"], C.ACCEPTANCE_DAYS)
        self.assertEqual(days["paid"] - days["accepted"], C.PAYMENT_DAYS)
        closed = next(entry for entry in sim.snapshot()["closed_contracts"] if entry["id"] == c.id)
        self.assertEqual(closed["history"], c.history)
        with self.assertRaises(SimError):
            sim.deliver(c.id)

    def test_rejected_actions_keep_the_farm(self):
        sim = staffed()
        sim.advance(12)
        c = self.deliverable(sim)
        before = sim.snapshot()
        cases = [
            (sim.plant, ("banana", 18), "ha free"),
            (sim.plant, ("banana", 0), "positive"),
            (sim.plant, ("coffee", 1), "Unknown crop"),
            (sim.sell_domestic, ("banana", 10**6), "Not enough"),
            (sim.sell_domestic, ("banana", -5), "positive"),
            (sim.hire, ("harvest", 0), "whole number"),
            (sim.fire, ("driver", 1), "Only 0"),
            (sim.deliver, (c.id,), "No signed contract"),
            (sim.advance, (0,), "whole number"),
        ]
        for action, args, reason in cases:
            with self.assertRaises(SimError) as caught:
                action(*args)
            self.assertIn(reason, str(caught.exception))
        sim.accept_contract(c.id)
        signed = sim.snapshot()
        sim.farm.capital = 100  # cannot pay the truck
        with self.assertRaises(SimError) as caught:
            sim.deliver(c.id)
        self.assertIn("Need $300", str(caught.exception))
        sim.farm.capital = signed["capital_usd"]
        self.assertEqual(sim.snapshot(), signed)
        sim.farm.capital = 1_000  # cannot pay the planting
        with self.assertRaises(SimError):
            sim.plant("banana", 1)
        self.assertEqual(sim.free_hectares(), before["free_ha"])

    def test_missed_contract_penalty(self):
        sim = Simulation(1)
        c = sim.farm.contracts[0]
        sim.accept_contract(c.id)
        sim.advance(c.deadline_day + 1)
        self.assertEqual(c.status, "failed")
        self.assertEqual(c.history[-1], {"status": "failed", "day": c.deadline_day + 1})

    def test_bankruptcy_ends_run(self):
        sim = Simulation(1)
        sim.hire("technician", 90)
        sim.advance(60)
        s = sim.snapshot()
        self.assertEqual((s["status"], s["ended_day"]), ("bankrupt", 30))
        self.assertIn("insolvent", s["end_reason"])
        with self.assertRaises(SimError) as caught:
            sim.plant("banana", 1)
        self.assertIn("insolvent", str(caught.exception))
        self.assertEqual(sim.snapshot(), s)  # still readable, unchanged

    def test_penalty_can_end_run_before_month_close(self):
        sim = Simulation(1)
        contract = sim.accept_contract(sim.farm.contracts[0].id)
        contract.deadline_day = 1
        sim.farm.capital = 0
        sim.advance(10)
        s = sim.snapshot()
        self.assertEqual((s["status"], s["ended_day"]), ("bankrupt", 2))
        self.assertLess(s["capital_usd"], 0)
        closed = next(entry for entry in s["closed_contracts"] if entry["id"] == contract.id)
        self.assertEqual(closed["status"], "failed")

    def test_goal_payment_on_month_end_still_charges_costs(self):
        sim = staffed()
        sim.advance(12)
        contract = self.deliverable(sim)
        contract.value_usd = C.GOAL_USD
        sim.accept_contract(contract.id)
        sim.deliver(contract.id)
        advance_days = C.ACCEPTANCE_DAYS + C.PAYMENT_DAYS
        payment_day = sim.farm.day + advance_days
        capital = sim.farm.capital
        wages = sum(count * C.WORKERS[role]["wage_month"] for role, count in sim.farm.workers.items())
        upkeep = sum(plot.hectares * C.CROPS[plot.crop]["upkeep_ha_month"] for plot in sim.farm.plots)
        with patch.object(C, "MONTH_DAYS", payment_day):
            sim.advance(advance_days)
        self.assertEqual(sim.farm.ended_day, payment_day)
        self.assertEqual(sim.farm.status, "success")
        self.assertAlmostEqual(sim.farm.capital, capital + C.GOAL_USD - wages - upkeep)

    def test_goal_ends_run_with_its_payments(self):
        sim = staffed()
        sim.advance(12)
        c = self.deliverable(sim)
        c.value_usd = C.GOAL_USD
        sim.accept_contract(c.id)
        sim.deliver(c.id)
        sim.advance(C.ACCEPTANCE_DAYS + C.PAYMENT_DAYS)
        s = sim.snapshot()
        self.assertEqual(s["status"], "success")
        self.assertEqual(s["ended_day"], c.history[-1]["day"])
        self.assertIn("500,000", s["end_reason"])
        self.assertEqual(sum(p["usd"] for p in s["export_payments"]), s["exports_paid_usd"])
        with self.assertRaises(SimError):
            sim.advance(1)

    def test_run_ends_after_three_years(self):
        sim = Simulation(1)
        sim.advance(C.DURATION_DAYS + 10)
        self.assertIn(sim.farm.status, ("time_up", "bankrupt"))
        self.assertLessEqual(sim.farm.day, C.DURATION_DAYS)
        self.assertEqual(sim.farm.ended_day, sim.farm.day)
        self.assertTrue(sim.farm.end_reason)

    def test_time_up_reason(self):
        sim = Simulation(1)
        sim.farm.capital = 10**9  # stay solvent to reach the deadline
        sim.advance(C.DURATION_DAYS)
        self.assertEqual((sim.farm.status, sim.farm.ended_day), ("time_up", C.DURATION_DAYS))
        self.assertIn("Three simulated years", sim.farm.end_reason)

    def test_no_single_crop_reaches_goal(self):
        self.assertTrue(all(v < C.GOAL_USD for v in C.EXPORT_DEMAND_USD.values()))
        self.assertGreater(sum(C.EXPORT_DEMAND_USD.values()), C.GOAL_USD)


if __name__ == "__main__":
    unittest.main()
