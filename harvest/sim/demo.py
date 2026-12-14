"""A fixed local demo: the banana plot is ripe and a crew is ready to harvest it."""

from .engine import Simulation

DEMO_SEED = 7
RIPE_DAY = 10  # the existing banana plot produces on day 10
HARVEST_CREW = 5  # 4,000 kg a day, enough for the whole plot in one working day


def demo() -> Simulation:
    sim = Simulation(DEMO_SEED)
    sim.advance(RIPE_DAY)  # nobody to harvest yet, so the fruit stays on the plants
    sim.hire("harvest", HARVEST_CREW)
    return sim
