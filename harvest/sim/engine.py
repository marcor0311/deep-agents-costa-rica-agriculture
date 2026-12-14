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
    # offered -> signed -> delivered -> accepted -> paid; or expired (never signed), failed (not delivered)
    status: str = "offered"
    history: list = field(default_factory=list)  # every transition with its simulated day


@dataclass
class Payment:
    """One export payment. The paid exports total is the sum of these."""
    contract_id: int
    market: str
    product: str
    usd: float
    day: int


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
    payments: list = field(default_factory=list)
    log: list = field(default_factory=list)
    status: str = "running"  # running, success, bankrupt, time_up
    ended_day: int = None
    end_reason: str = None


END_REASONS = {
    "success": "Paid exports reached the USD {goal:,} goal.",
    "time_up": "Three simulated years passed before paid exports reached the goal.",
    "bankrupt": "The farm became insolvent: capital fell below zero.",
}


# Contracts still in play: they count against market demand and show in the snapshot.
OPEN = ("offered", "signed", "delivered", "accepted")


def _positive(x):
    return not isinstance(x, bool) and isinstance(x, (int, float)) and math.isfinite(x) and x > 0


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
        if not _positive(hectares):
            raise SimError("Plant a positive number of hectares")
        if hectares > self.free_hectares():
            raise SimError(f"Only {self.free_hectares()} ha free")
        cost = C.CROPS[crop]["plant_cost_ha"] * hectares
        self._afford(cost)
        self.farm.capital -= cost
        plot = Plot(self._id(), crop, hectares, self.farm.day + C.CROPS[crop]["first_harvest_days"])
        self.farm.plots.append(plot)
        self._note(f"Planted {hectares} ha {crop} for ${cost:,.0f}")
        return plot

    def hire(self, role: str, count: int = 1):
        self._running()
        self._count(count)
        self._set_workers(role, self._role(role) + count)

    def fire(self, role: str, count: int = 1):
        self._running()
        self._count(count)
        if count > self._role(role):
            raise SimError(f"Only {self.farm.workers[role]} {role} workers")
        self._set_workers(role, self.farm.workers[role] - count)

    def accept_contract(self, contract_id: int) -> Contract:
        self._running()
        c = self._contract(contract_id, "offered")
        self._move(c, "signed", f"{c.kg:,.0f} kg {c.product} to {c.market} by day {c.deadline_day}")
        return c

    def deliver(self, contract_id: int) -> Contract:
        """Deliver to the Port of Moín. The buyer accepts it later, then pays: see _settle."""
        self._running()
        c = self._contract(contract_id, "signed")
        lots = [l for l in self.farm.inventory if l.product == c.product and l.quality >= c.min_quality]
        if sum(l.kg for l in lots) < c.kg:
            raise SimError(f"Not enough {c.product} at quality {c.min_quality:.2f}")
        cost = self._transport_cost(c.kg)
        self._afford(cost)
        self.farm.capital -= cost
        self._take(lots, c.kg)
        self._move(c, "delivered", f"transport ${cost:,.0f}")
        return c

    def sell_domestic(self, product: str, kg: float) -> float:
        self._running()
        if product not in C.CROPS:
            raise SimError(f"Unknown product: {product}")
        if not _positive(kg):
            raise SimError("Sell a positive number of kilograms")
        lots = [l for l in self.farm.inventory if l.product == product]
        if sum(l.kg for l in lots) < kg:
            raise SimError(f"Not enough {product} in stock")
        self._take(lots, kg)
        income = kg * C.CROPS[product]["domestic_usd_kg"]
        self.farm.capital += income
        self.farm.domestic_sales += income
        self._note(f"Sold {kg:,.0f} kg {product} locally: +${income:,.0f}")
        return income

    def advance(self, days: int):
        self._running()
        self._count(days, "days")
        for _ in range(days):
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
            "day": f.day, "status": f.status, "ended_day": f.ended_day, "end_reason": f.end_reason,
            "capital_usd": round(f.capital, 2),
            "exports_paid_usd": round(f.exports_paid, 2), "goal_usd": C.GOAL_USD,
            "export_payments": [asdict(p) for p in f.payments],
            "domestic_sales_usd": round(f.domestic_sales, 2), "free_ha": self.free_hectares(),
            "workers": dict(f.workers), "plots": [asdict(p) for p in f.plots],
            "stock_kg": {k: round(v) for k, v in stock.items()},
            "contracts": [asdict(c) for c in f.contracts if c.status in OPEN],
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
        self._settle()
        for c in f.contracts:
            if c.deadline_day < f.day and c.status == "signed":
                penalty = c.value_usd * C.CONTRACT_PENALTY
                f.capital -= penalty
                self._move(c, "failed", f"not delivered, -${penalty:,.0f} penalty")
            elif c.deadline_day < f.day and c.status == "offered":
                self._move(c, "expired", "offer lapsed")
        if f.status == "running" and f.day % C.MONTH_DAYS == 0:
            self._month_end()
        if f.status == "running" and f.day >= C.DURATION_DAYS:
            self._end("time_up")

    def _settle(self):
        """The buyer accepts each delivery, then pays it. Only payment counts as income."""
        f = self.farm
        for c in f.contracts:
            since = f.day - c.history[-1]["day"]
            if c.status == "delivered" and since >= C.ACCEPTANCE_DAYS:
                self._move(c, "accepted", "quality and quantity approved")
            elif c.status == "accepted" and since >= C.PAYMENT_DAYS:
                self._move(c, "paid", f"+${c.value_usd:,.0f} export")
                f.capital += c.value_usd
                f.exports_paid += c.value_usd
                f.exported_by_product[c.product] += c.value_usd
                f.payments.append(Payment(c.id, c.market, c.product, c.value_usd, f.day))
        if f.status == "running" and f.exports_paid >= C.GOAL_USD:
            self._end("success")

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
            self._end("bankrupt")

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
                              if c.product == product and c.status in OPEN)
                if f.exported_by_product[product] + offered + value > C.EXPORT_DEMAND_USD[product]:
                    continue
                c = Contract(self._id(), market, product, kg, round(self.rng.uniform(0.6, 0.85), 2),
                             value, f.day + self.rng.randint(30, 120))
                c.history.append({"status": "offered", "day": f.day})
                f.contracts.append(c)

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

    def _afford(self, amount):
        if amount > self.farm.capital:
            raise SimError(f"Need ${amount:,.0f}, have ${self.farm.capital:,.0f}")

    @staticmethod
    def _count(n, what="workers"):
        if isinstance(n, bool) or not isinstance(n, int) or n < 1:
            raise SimError(f"Give a whole number of {what}, 1 or more")

    def _set_workers(self, role, count):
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

    def _move(self, c, status, detail):
        c.status = status
        c.history.append({"status": status, "day": self.farm.day})
        self._note(f"Contract {c.id} {status}: {detail}")

    def _end(self, status):
        f = self.farm
        f.status, f.ended_day = status, f.day
        f.end_reason = END_REASONS[status].format(goal=C.GOAL_USD)
        self._note(f"Run ended: {f.end_reason}")

    def _running(self):
        if self.farm.status != "running":
            raise SimError(f"Run finished on day {self.farm.ended_day}: {self.farm.end_reason}")

    def _note(self, text):
        self.farm.log.append(f"day {self.farm.day}: {text}")

    def _id(self):
        self._ids += 1
        return self._ids
