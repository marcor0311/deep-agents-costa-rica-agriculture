"""Scenario parameters. Every number is a design proposal pending calibration."""

GOAL_USD = 500_000
START_CAPITAL_USD = 100_000
DURATION_DAYS = 3 * 365
MONTH_DAYS = 30
AGRICULTURAL_HA = 20
TRUCK_KG = 1_500

# Per crop. Yield is kg per hectare per harvest at full health.
CROPS = {
    "pineapple": {"first_harvest_days": 420, "interval_days": 180, "yield_kg_ha": 60_000,
                  "plant_cost_ha": 12_000, "upkeep_ha_month": 400, "field_days": 14,
                  "shelf_days": 21, "domestic_usd_kg": 0.20, "export_usd_kg": 0.45},
    "banana": {"first_harvest_days": 330, "interval_days": 30, "yield_kg_ha": 3_500,
               "plant_cost_ha": 6_000, "upkeep_ha_month": 300, "field_days": 7,
               "shelf_days": 14, "domestic_usd_kg": 0.15, "export_usd_kg": 0.35},
    "cacao": {"first_harvest_days": 900, "interval_days": 90, "yield_kg_ha": 150,
              "plant_cost_ha": 4_000, "upkeep_ha_month": 150, "field_days": 21,
              "shelf_days": 365, "domestic_usd_kg": 2.50, "export_usd_kg": 7.00},
}

# Days until the existing 1 ha plantations next produce.
EXISTING_PLOTS = {"pineapple": 60, "banana": 10, "cacao": 45}

WORKERS = {
    "farm": {"wage_month": 700, "ha_capacity": 3},
    "harvest": {"wage_month": 650, "kg_per_day": 800},
    "technician": {"wage_month": 1_200},
    "driver": {"wage_month": 750},
}

TRIP_COST_OWN = 120        # per truck trip with a hired driver
TRIP_COST_EXTERNAL = 300   # per 1.5 t of external transport

# Monthly probability and crop-health loss.
EVENTS = {
    "heavy_rain": {"p": 0.25, "health_loss": 0.10},
    "crop_disease": {"p": 0.10, "health_loss": 0.30},
    "water_scarcity": {"p": 0.05, "health_loss": 0.08},
}

MARKETS = {
    "united_states": ["pineapple", "banana"],
    "netherlands": ["pineapple", "cacao"],
    "germany": ["banana", "cacao"],
}
# Total export demand per product across the run. No crop reaches the goal alone.
EXPORT_DEMAND_USD = {"pineapple": 220_000, "banana": 180_000, "cacao": 160_000}
CONTRACT_PENALTY = 0.20
# Days from delivery at the Port of Moín to the buyer's acceptance, and from acceptance to payment.
ACCEPTANCE_DAYS = 7
PAYMENT_DAYS = 30
