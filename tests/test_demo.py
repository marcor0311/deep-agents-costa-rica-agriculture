import json
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from harvest.sim.demo import DEMO_SEED, demo
from harvest.web import FarmServer


def plot(snapshot, crop):
    return next(p for p in snapshot["plots"] if p["crop"] == crop)


class DemoTest(unittest.TestCase):
    def test_banana_is_ripe_then_harvested(self):
        sim = demo()
        before = sim.snapshot()
        self.assertGreater(plot(before, "banana")["ready_kg"], 0)
        sim.advance(1)
        after = sim.snapshot()
        self.assertEqual(plot(after, "banana")["ready_kg"], 0)
        self.assertEqual(after["stock_kg"]["banana"], round(plot(before, "banana")["ready_kg"]))
        for crop in ("pineapple", "cacao"):  # the other fields keep their look
            self.assertEqual(plot(before, crop)["ready_kg"], plot(after, crop)["ready_kg"])

    def test_plot_ids_match_the_map(self):
        ids = {p["crop"]: p["id"] for p in demo().snapshot()["plots"]}
        self.assertEqual(ids, {"pineapple": 1, "banana": 2, "cacao": 3})  # PLOT_ID in terrain.js

    def test_reset_repeats_the_same_run(self):
        a, b = demo(), demo()
        a.advance(3)
        b.advance(3)
        self.assertEqual(a.snapshot(), b.snapshot())
        self.assertEqual(a.rng.getstate(), b.rng.getstate())
        self.assertEqual(DEMO_SEED, 7)


class SimEndpointTest(unittest.TestCase):
    def setUp(self):
        self.server = FarmServer(0)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.base = f"http://{self.server.host}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()

    def call(self, path, body=None):
        request = Request(self.base + path, method="POST" if body is not None else "GET",
                          data=json.dumps(body).encode() if body is not None else None,
                          headers={"Origin": self.base, "Content-Type": "application/json"})
        with urlopen(request) as response:
            return json.load(response)

    def test_advance_and_reset(self):
        start = self.call("/api/sim")
        self.assertEqual(start, demo().snapshot())
        end = self.call("/api/sim/advance", {"days": 1})
        self.assertEqual(plot(end, "banana")["ready_kg"], 0)
        self.assertEqual(self.call("/api/sim/reset", {}), start)
        self.assertEqual(self.call("/api/sim/advance", {"days": 1}), end)

    def test_rejects_bad_days(self):
        start = self.call("/api/sim")
        for days in (0, -1, 366, True, 1.9, 1.0, "2", None):
            with self.subTest(days=days):
                with self.assertRaises(HTTPError) as caught:
                    self.call("/api/sim/advance", {"days": days})
                self.assertEqual(caught.exception.code, 400)
                self.assertEqual(self.call("/api/sim"), start)


if __name__ == "__main__":
    unittest.main()
