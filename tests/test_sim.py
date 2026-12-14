import unittest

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

    def test_delivery_counts_as_export(self):
        sim = staffed()
        sim.advance(12)
        c = next(c for c in sim.farm.contracts if c.product == "banana")
        c.kg, c.min_quality = 1_000, 0.5  # make it deliverable for the test
        sim.accept_contract(c.id)
        before = sim.farm.capital
        sim.deliver(c.id)
        self.assertEqual(sim.farm.exports_paid, c.value_usd)
        self.assertAlmostEqual(sim.farm.capital, before + c.value_usd - C.TRIP_COST_EXTERNAL)

    def test_missed_contract_penalty(self):
        sim = Simulation(1)
        c = sim.farm.contracts[0]
        sim.accept_contract(c.id)
        sim.advance(c.deadline_day + 1)
        self.assertEqual(c.status, "failed")

    def test_bankruptcy_ends_run(self):
        sim = Simulation(1)
        sim.hire("technician", 90)
        sim.advance(60)
        self.assertEqual(sim.farm.status, "bankrupt")
        with self.assertRaises(SimError):
            sim.plant("banana", 1)

    def test_run_ends_after_three_years(self):
        sim = Simulation(1)
        sim.advance(C.DURATION_DAYS + 10)
        self.assertIn(sim.farm.status, ("time_up", "bankrupt"))
        self.assertLessEqual(sim.farm.day, C.DURATION_DAYS)

    def test_no_single_crop_reaches_goal(self):
        self.assertTrue(all(v < C.GOAL_USD for v in C.EXPORT_DEMAND_USD.values()))
        self.assertGreater(sum(C.EXPORT_DEMAND_USD.values()), C.GOAL_USD)


if __name__ == "__main__":
    unittest.main()
