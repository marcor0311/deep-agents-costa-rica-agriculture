"""Deterministic farm simulation. Same seed and same actions give the same run."""

import math
import random
from dataclasses import asdict, dataclass, field

from . import config as C


class SimError(ValueError):
    """An action the rules do not allow."""


@dataclass
class Plot:
    id: int
    crop: str
    hectares: float
    next_harvest_day: int
    health: float = 1.0
    ready_kg: float = 0.0
    ready_until: int = 0


@dataclass
class Lot:
    product: str
    kg: float
    quality: float
    expires_day: int


@dataclass
class Contract:
    id: int
    market: str
    product: str
    kg: float
    min_quality: float
    value_usd: float
    deadline_day: int
    status: str = "offered"  # offered, accepted, paid, failed, expired


@dataclass
class Farm:
    day: int = 0
    capital: float = C.START_CAPITAL_USD
    exports_paid: float = 0.0
    domestic_sales: float = 0.0
    plots: list = field(default_factory=list)
    workers: dict = field(default_factory=lambda: {r: 0 for r in C.WORKERS})
    inventory: list = field(default_factory=list)
    contracts: list = field(default_factory=list)
    exported_by_product: dict = field(default_factory=lambda: {p: 0.0 for p in C.CROPS})
    log: list = field(default_factory=list)
    status: str = "running"  # running, success, bankrupt, time_up


class Simulation:
    def __init__(self, seed: int = 0):
        self.rng = random.Random(seed)
        self.farm = Farm()
        self._ids = 0
        for crop, days in C.EXISTING_PLOTS.items():
            self.farm.plots.append(Plot(self._id(), crop, 1, days))
        self._offer_contracts()

    # ---------- agent actions ----------
    def plant(self, crop: str, hectares: float) -> Plot:
        self._running()
        if crop not in C.CROPS:
            raise SimError(f"Unknown crop: {crop}")
        if hectares <= 0 or hectares > self.free_hectares():
            raise SimError(f"Only {self.free_hectares()} ha free")
        cost = C.CROPS[crop]["plant_cost_ha"] * hectares
        self._spend(cost)
        plot = Plot(self._id(), crop, hectares, self.farm.day + C.CROPS[crop]["first_harvest_days"])
        self.farm.plots.append(plot)
        self._note(f"Planted {hectares} ha {crop} for ${cost:,.0f}")
        return plot

    def hire(self, role: str, count: int = 1):
        self._set_workers(role, self._role(role) + count)

    def fire(self, role: str, count: int = 1):
        if count > self._role(role):
            raise SimError(f"Only {self.farm.workers[role]} {role} workers")
        self._set_workers(role, self.farm.workers[role] - count)

    def accept_contract(self, contract_id: int) -> Contract:
        self._running()
        c = self._contract(contract_id, "offered")
        c.status = "accepted"
        self._note(f"Accepted contract {c.id}: {c.kg:,.0f} kg {c.product} to {c.market}")
        return c

    def deliver(self, contract_id: int) -> Contract:
        """Deliver to the Port of Moín. Paid on acceptance of quality and quantity."""
        self._running()
        c = self._contract(contract_id, "accepted")
        lots = [l for l in self.farm.inventory if l.product == c.product and l.quality >= c.min_quality]
        if sum(l.kg for l in lots) < c.kg:
            raise SimError(f"Not enough {c.product} at quality {c.min_quality:.2f}")
        self._spend(self._transport_cost(c.kg))
        self._take(lots, c.kg)
        c.status = "paid"
        self.farm.capital += c.value_usd
        self.farm.exports_paid += c.value_usd
        self.farm.exported_by_product[c.product] += c.value_usd
        self._note(f"Delivered contract {c.id}: +${c.value_usd:,.0f} export")
        self._check_goal()
        return c

    def sell_domestic(self, product: str, kg: float) -> float:
        self._running()
        lots = [l for l in self.farm.inventory if l.product == product]
        if kg <= 0 or sum(l.kg for l in lots) < kg:
            raise SimError(f"Not enough {product} in stock")
        self._take(lots, kg)
        income = kg * C.CROPS[product]["domestic_usd_kg"]
        self.farm.capital += income
        self.farm.domestic_sales += income
        self._note(f"Sold {kg:,.0f} kg {product} locally: +${income:,.0f}")
        return income

    def advance(self, days: int):
        self._running()
        for _ in range(max(1, days)):
            self._tick()
            if self.farm.status != "running":
                break

    # ---------- observation ----------
    def free_hectares(self) -> float:
        return C.AGRICULTURAL_HA - sum(p.hectares for p in self.farm.plots)

    def snapshot(self) -> dict:
        f = self.farm
        stock = {}
        for l in f.inventory:
            stock[l.product] = stock.get(l.product, 0) + l.kg
        return {
            "day": f.day, "status": f.status, "capital_usd": round(f.capital, 2),
            "exports_paid_usd": round(f.exports_paid, 2), "goal_usd": C.GOAL_USD,
            "domestic_sales_usd": round(f.domestic_sales, 2), "free_ha": self.free_hectares(),
            "workers": dict(f.workers), "plots": [asdict(p) for p in f.plots],
            "stock_kg": {k: round(v) for k, v in stock.items()},
            "contracts": [asdict(c) for c in f.contracts if c.status in ("offered", "accepted")],
            "recent_log": f.log[-10:],
        }

    # ---------- daily rules ----------
    def _tick(self):
        f = self.farm
        f.day += 1
        working = f.day % 7 != 0  # Sunday off
        self._grow()
        if working:
            self._harvest()
        f.inventory = [l for l in f.inventory if l.expires_day > f.day]
        for c in f.contracts:
            if c.deadline_day < f.day and c.status in ("offered", "accepted"):
                if c.status == "accepted":
                    penalty = c.value_usd * C.CONTRACT_PENALTY
                    f.capital -= penalty
                    self._note(f"Missed contract {c.id}: -${penalty:,.0f} penalty")
                c.status = "failed" if c.status == "accepted" else "expired"
        if f.day % C.MONTH_DAYS == 0:
            self._month_end()
        if f.status == "running" and f.day >= C.DURATION_DAYS:
            f.status = "time_up"

    def _grow(self):
        planted = sum(p.hectares for p in self.farm.plots)
        capacity = self.farm.workers["farm"] * C.WORKERS["farm"]["ha_capacity"]
        cared = min(1.0, capacity / planted) if planted else 1.0
        for p in self.farm.plots:
            p.health = min(1.0, max(0.0, p.health + (0.002 if cared >= 1 else -0.004 * (1 - cared))))
            if p.ready_kg and self.farm.day > p.ready_until:
                self._note(f"{p.ready_kg:,.0f} kg {p.crop} rotted in plot {p.id}")
                p.ready_kg = 0
            if self.farm.day >= p.next_harvest_day:
                spec = C.CROPS[p.crop]
                p.ready_kg += spec["yield_kg_ha"] * p.hectares * p.health
                p.ready_until = self.farm.day + spec["field_days"]
                p.next_harvest_day = self.farm.day + spec["interval_days"]

    def _harvest(self):
        capacity = self.farm.workers["harvest"] * C.WORKERS["harvest"]["kg_per_day"]
        for p in sorted(self.farm.plots, key=lambda p: p.ready_until):
            kg = min(p.ready_kg, capacity)
            if kg <= 0:
                continue
            p.ready_kg -= kg
            capacity -= kg
            self.farm.inventory.append(
                Lot(p.crop, kg, round(p.health, 3), self.farm.day + C.CROPS[p.crop]["shelf_days"]))

    def _month_end(self):
        f = self.farm
        wages = sum(n * C.WORKERS[r]["wage_month"] for r, n in f.workers.items())
        upkeep = sum(p.hectares * C.CROPS[p.crop]["upkeep_ha_month"] for p in f.plots)
        f.capital -= wages + upkeep
        self._events()
        self._offer_contracts()
        if f.capital < 0:
            f.status = "bankrupt"
            self._note(f"Insolvent on day {f.day}")

    def _events(self):
        techs = self.farm.workers["technician"] > 0
        for name, e in C.EVENTS.items():
            if self.rng.random() >= e["p"] or not self.farm.plots:
                continue
            loss = e["health_loss"]
            if name == "crop_disease":
                targets = [self.rng.choice(self.farm.plots)]
                loss *= 0.5 if techs else 1
            else:
                targets = self.farm.plots
            for p in targets:
                p.health = max(0.0, p.health - loss)
            self._note(f"Event {name} hit {len(targets)} plot(s)")

    def _offer_contracts(self):
        f = self.farm
        for market, products in C.MARKETS.items():
            for _ in range(self.rng.randint(0, 2)):
                product = self.rng.choice(products)
                spec = C.CROPS[product]
                kg = round(self.rng.uniform(0.5, 2.0) * spec["yield_kg_ha"] / (6 if product == "pineapple" else 1))
                value = round(kg * spec["export_usd_kg"] * self.rng.uniform(0.9, 1.2), 2)
                offered = sum(c.value_usd for c in f.contracts
                              if c.product == product and c.status in ("offered", "accepted"))
                if f.exported_by_product[product] + offered + value > C.EXPORT_DEMAND_USD[product]:
                    continue
                f.contracts.append(Contract(self._id(), market, product, kg,
                                            round(self.rng.uniform(0.6, 0.85), 2), value,
                                            f.day + self.rng.randint(30, 120)))

    # ---------- helpers ----------
    def _transport_cost(self, kg):
        trips = math.ceil(kg / C.TRUCK_KG)
        per_trip = C.TRIP_COST_OWN if self.farm.workers["driver"] else C.TRIP_COST_EXTERNAL
        return trips * per_trip

    def _take(self, lots, kg):
        for l in sorted(lots, key=lambda l: l.expires_day):
            used = min(l.kg, kg)
            l.kg -= used
            kg -= used
        self.farm.inventory = [l for l in self.farm.inventory if l.kg > 0]

    def _spend(self, amount):
        if amount > self.farm.capital:
            raise SimError(f"Need ${amount:,.0f}, have ${self.farm.capital:,.0f}")
        self.farm.capital -= amount

    def _set_workers(self, role, count):
        self._running()
        self.farm.workers[role] = count
        self._note(f"Now {count} {role} worker(s)")

    def _role(self, role):
        if role not in C.WORKERS:
            raise SimError(f"Unknown role: {role}")
        return self.farm.workers[role]

    def _contract(self, cid, status):
        for c in self.farm.contracts:
            if c.id == cid and c.status == status:
                return c
        raise SimError(f"No {status} contract {cid}")

    def _check_goal(self):
        if self.farm.exports_paid >= C.GOAL_USD:
            self.farm.status = "success"

    def _running(self):
        if self.farm.status != "running":
            raise SimError(f"Run finished: {self.farm.status}")

    def _note(self, text):
        self.farm.log.append(f"day {self.farm.day}: {text}")

    def _id(self):
        self._ids += 1
        return self._ids
