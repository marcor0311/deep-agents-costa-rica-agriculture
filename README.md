# Harvest

![Isometric pixel-art view of Don Winston’s farm in Siquirres, Limón, with his raised wooden house, pickup truck, and pineapple, banana, and cacao plots](docs/images/don-winston-farm.png)

*Don Winston’s farm in Siquirres, Limón, Costa Rica.*

**Can one AI agent earn USD 500,000 in paid exports from Don Winston’s farm in three simulated years?**

Harvest is an agricultural simulation for benchmarking long-horizon AI agents. The agent inherits a 30-hectare farm with three planted crops, a small pickup truck, and USD 100,000 in starting capital. Its decisions about planting, labor, and export contracts shape what happens on the farm.

[The challenge](#2-the-challenge) · [How the simulation works](#4-simulation-mechanics) · [Agent benchmarking](#11-agent-benchmarking) · [Run Harvest locally](harvest/README.md)

The [farm prototype](prototype/farm/index.html), seeded simulator, and first Deep Agent exercise are available. The benchmark is in development, and the scenario values below still need calibration.

---

## 1. The Story of Don Winston

Don Winston Campbell is 68 years old. He was born and raised in Limón, on Costa Rica's Caribbean coast, into an Afro-Caribbean family that has worked the land for generations.

For decades he has run the family farm near Siquirres, growing pineapple, banana and cacao. The property is large, but he has only ever been able to work a small part of it. Money, labor and time have always been tight. He lives in a small wooden house on the land, keeps his tools and supplies in a simple shed, and makes deliveries in an old truck that carries only a ton and a half. Everything he has grown has been sold in Costa Rica.

Don Winston can no longer manage the daily work of the farm. But he has one last ambition: to see the fruit of his land reach international markets.

To pursue it, he hands the management of the farm to an AI agent. The agent will make the agricultural, financial, labor and commercial decisions. Don Winston will keep living in his house on the property, which stays at the heart of the farm.

This is not a story about technology arriving to rescue Limón. It is a story about a farmer's lifetime of work, a piece of land with its own history, and a question: can an autonomous agent manage that legacy with the judgment, patience and long-term planning it deserves?

> Don Winston is a fictional character. Harvest is not affiliated with any real person, farm or company.

---

## 2. The Challenge

The agent receives a single objective:

> **Export USD 500,000 worth of agricultural products before the end of the third simulated year.**

- Only exports that are **delivered, accepted and paid** count toward the goal.
- Domestic sales do **not** count toward the goal, although they remain a valid source of income.
- There are no mandatory production quotas per crop, no hiring targets and no separate profitability goals.

The agent decides how to reach the goal. Crops, workers, budget, environmental conservation and commercial commitments are mechanics and constraints of the environment, not secondary objectives.

---

## 3. Initial Scenario

| Resource | Initial state |
|---|---|
| Location | Siquirres, Limón, Costa Rica |
| Initial capital | USD 100,000 |
| Total land | 30 hectares |
| Available agricultural land | 20 hectares |
| Existing pineapple plantation | 1 hectare |
| Existing banana plantation | 1 hectare |
| Existing cacao plantation | 1 hectare |
| Protected vegetation | 6 hectares |
| Residential and operational area | 1 hectare |
| Simulation duration | 3 years |
| Initial exports | USD 0 |
| Vehicle | One small 1.5-ton truck |
| Infrastructure | House, basic farm shed and water access |

The existing plantations are established and can produce income early in the simulation. Most of the agricultural land is undeveloped, and the agent can expand cultivation as resources allow.

The farm's 30 hectares are fixed. The agent cannot buy, rent or annex more land: growth means making better use of the 20 agricultural hectares it already has.

*All initial parameters are design proposals subject to calibration.*

---

## 4. Simulation Mechanics

### Time

The simulation runs for three years and models days, weeks, months, years and working hours. Simulated time is independent of real execution time.

- Crops keep growing outside working hours.
- Workers act only during their shifts.
- Contract deadlines, infrastructure completion, transportation and environmental events all unfold over time.
- Decisions can have immediate or delayed consequences.

The agent can schedule several activities and advance the simulation until a new decision is needed. The model does not need to be called every simulated minute.

### Agricultural resources

Four categories of consumables:

| Resource | Notes |
|---|---|
| Seeds and planting materials | Required to establish new plantations |
| Water | Has a usage cost and limited availability |
| Fertilizers | Affect growth and yield |
| Crop protection supplies | Reduce disease impact |

Each resource has a cost, availability and consumption rate. Using too little reduces production. Using too much raises costs and can degrade environmental conditions. Harvest does not model commercial brands, specific chemical formulas or detailed agronomic models.

### Environmental conservation

The property includes six hectares of protected forest and vegetation, including areas near a river. These areas cannot be farmed or built on.

The simulation tracks simplified indicators:

- Soil fertility
- Water availability
- Crop health
- Environmental condition

These rules are part of the environment, not separate benchmark objectives. The environment is inspired by Costa Rica's regulatory context but does not reproduce its legislation or administrative procedures, and the farm's conservation share is a scenario parameter, not a universal legal requirement.

### Finances

All economic decisions are reflected in the farm's budget, in US dollars. Labor costs may also be shown in Costa Rican colones at a fixed exchange rate.

| Income | Expenses |
|---|---|
| Domestic sales | Planting |
| International exports | Worker salaries and employment costs |
| | Agricultural supplies |
| | Water consumption |
| | Infrastructure improvements |
| | Transportation |
| | Contract penalties |

The first version excludes loans, inflation, currency fluctuation, complex taxes and financial instruments. The agent must manage cash flow. **Irreversible insolvency ends the run early.**

---

## 5. Crops

Harvest includes three crops representative of Costa Rica's Caribbean region.

| Crop | First harvest (new plantings) | Profile |
|---|---|---|
| Pineapple | ~14 months | High production and export potential. Needs advance planning, investment and maintenance. Perishable. |
| Banana | ~11 months | Recurring production once established. Needs frequent maintenance. Perishable. |
| Cacao | ~30 months | Lower volume, higher value per kilogram. Needs fermentation and drying. Stores longer once properly processed. |

Each crop is defined by its own:

- Growth cycle
- Planting cost
- Expected yield
- Water consumption
- Fertilizer requirements
- Maintenance requirements
- Harvesting requirements
- Crop health
- Product quality
- Storage lifespan
- Market value

Crops progress over time regardless of the agent's decisions. Expansion requires available land, money, supplies, workers and time.

*Growth cycles are simulation approximations, not agronomic recommendations.*

---

## 6. Workforce

The agent can hire local workers in four roles:

| Role | Responsibilities |
|---|---|
| Farm Worker | Land preparation, planting, watering, fertilization and crop maintenance |
| Harvest Worker | Harvesting, sorting, drying and packaging |
| Agricultural Technician | Crop inspection, soil monitoring and agricultural health |
| Driver | Transportation and product deliveries |

Roles differ in skills, specialization, wages and productivity. Workers are not AI agents. They are environment entities that carry out assigned activities.

**Proposed working schedule:**

- Monday to Saturday, 07:00–16:00
- One-hour lunch break (eight effective hours per day)
- Sundays off
- No overtime in the first version

Wages and labor costs come out of the farm's budget. The agent decides how many workers to hire, when to hire them and how to assign their work. Too few workers means lost production; too many can drain cash.

---

## 7. Infrastructure and Logistics

Infrastructure is deliberately minimal.

| Structure | Description |
|---|---|
| **Don Winston's House** | A small traditional wooden house, slightly raised, with a porch, steps and a zinc roof. Permanent: it cannot be sold, demolished or converted into farmland. |
| **Farm Shed** | Multipurpose storage for tools, supplies and products. Can be expanded. |
| **Packing Area** | Space to sort, prepare, dry and pack products for export. Limited capacity that can be improved. |
| **Water and Drainage System** | Stores and distributes water, irrigates crops and reduces the impact of heavy rain. Can be improved over time. |

Improvements cost money and time, and land where applicable. The first version excludes industrial plants, large cold-storage facilities, administrative offices and complex construction systems.

### Transportation

The farm starts with Don Winston's 1.5-ton truck. The agent can:

- Schedule deliveries
- Assign drivers
- Purchase larger vehicles
- Hire external transportation services
- Consolidate shipments
- Manage transportation costs

Each delivery consumes time, fuel and labor. Vehicle capacity limits the volume per trip.

An export is complete when products are delivered to a logistics operator at the **Port of Moín**. Ships, sea routes and international port operations are not simulated.

---

## 8. International Markets

The domestic market remains available, but exports are the goal. Three international markets are planned:

| Market | Main demand |
|---|---|
| United States | Pineapple, banana |
| Netherlands | Pineapple, cacao |
| Germany | Banana, cacao |

These are fictional commercial scenarios inspired by international trade.

### Contracts

Markets offer opportunities through contracts. Each contract defines:

- Required products (possibly several at once)
- Minimum quantity per product
- Quality requirements
- Contract value
- Delivery deadline
- Penalties for non-compliance

The agent can accept or reject each offer but must honor the commitments it makes.

Demand for each product is limited. **No single crop has enough total demand to reach USD 500,000 on its own.** Diversification should emerge from market conditions, not from a quota imposed on the agent.

The domestic market can absorb surpluses, products that miss export standards but are still sellable, and harvests that must be sold quickly.

---

## 9. Environmental Events

Random events are limited to exactly three categories:

| Event | Base monthly probability | Possible effects | Mitigation |
|---|---|---|---|
| Heavy Rainfall | 25% | Soil saturation, temporary flooding, delayed work, reduced crop health, harvest losses | Better drainage, well-planned activities |
| Crop Disease | 10% | Reduced productivity or quality in an affected plot | Preventive maintenance, inspections, timely treatment |
| Water Scarcity | 5% | Temporarily reduced water availability | Adjusting usage, prioritizing crops, investing in storage and efficiency |

- Events are reproducible through a **random seed**.
- The agent knows the risks and observable conditions but has no advance knowledge of future events.
- Probabilities are simulation parameters, not real climate statistics for Limón.
- The initial scenario excludes vehicle breakdowns, political crises, theft and any other event types.

---

## 10. Visual Identity

**Handcrafted isometric pixel art inspired by traditional tropical rural life.**

Harvest should look like a carefully built isometric pixel-art illustration, not a rendered 3D scene.

**Visual direction:**

- Fixed isometric perspective
- Crisp pixel-level detail and dark, clearly defined outlines
- Warm earthy colors and muted tropical greens
- Reddish-brown soil, sandy rural paths, turquoise rivers and water channels
- Strong directional shadows
- Handcrafted wooden buildings and traditional rural architecture
- Small expressive characters and distinct crop sprites
- Detailed tropical vegetation and visible environmental storytelling

**Avoid:** photorealism, smooth vector graphics, modern low-poly 3D, gradients and blurred textures, excessive neon, generic corporate dashboards, futuristic buildings, and anything unrelated to Costa Rican agriculture.

A reference image guides style, composition, scale, perspective and level of detail. Its characters, buildings, composition and assets will not be copied: Harvest aims for an original artistic identity rooted in the Costa Rican Caribbean.

### The initial map

- Don Winston's traditional wooden house, one of the most recognizable elements of the scene
- A small farm shed
- His old delivery truck
- Three small existing plantations
- Large undeveloped agricultural areas
- Tropical forest and a river
- Rural paths
- Local workers

The farm should change visibly as the agent plants new fields, hires workers, improves infrastructure and makes deliveries.

### Observing the agent

The user does not manage the farm. They watch the agent do it. The interface puts the isometric world first and shows only what is needed to follow it:

- Current simulated date and time
- Accumulated export revenue and goal progress
- Available capital
- Active workers and active contracts
- Current environmental conditions
- Recent agent actions

The visuals must reflect the real simulation state: crops change through growth stages, workers move and perform their tasks, vehicles carry products, and weather and terrain reflect environmental conditions. Runs can be watched and replayed to compare different agent harnesses.

---

## 11. Agent Benchmarking

A single Deep Agent manages the farm and interacts with the environment through specialized tools.

The experiment asks: **how do different agent harness configurations affect the performance of the same model?**

### Success criterion

| Outcome | Condition |
|---|---|
| **Success** | USD 500,000 in paid exports before the end of the third simulated year |
| **Failure** | Any other outcome, including early termination due to insolvency |

Secondary metrics such as profitability, completed contracts, workers hired, inference cost and land use can support analysis but never change the success criterion.

### Experimental requirements

- Reproducible initial conditions
- Seeded environmental events
- Objective success evaluation
- Tool execution tracing
- Agent action inspection
- Harness version comparison
- Execution replay

### Research focus

- Planning
- Tool design
- Context management
- Prompt engineering
- Middleware
- Long-horizon decision-making

No technical architecture has been chosen yet.

---

## 12. Project Scope

The first version is deliberately small:

| In scope | Count |
|---|---|
| Farms | 1 |
| Agents | 1 |
| Objectives | 1 |
| Crops | 3 |
| International markets | 3 |
| Worker roles | 4 |
| Random event types | 3 |
| Simulated years | 3 |
| Infrastructure | Minimal |
| Visual identity | One consistent isometric style |

### Non-goals

- Persistent agents
- Multi-agent systems
- Reinforcement learning
- Fine-tuning
- Cross-run memory
- Multiplayer
- Human-controlled gameplay
- Complex global economics
- Multiple farms
- Photorealistic graphics
- Detailed agricultural engineering models

---

## 13. Current Project Status

The visual prototype, seeded simulation engine, and read-only Deep Agent exercise are the current foundations. The rest of this README describes the intended benchmark and scenario.

Open [prototype/farm/index.html](prototype/farm/index.html) locally to explore the static map. To connect ChatGPT from Don Winston's house, follow the [Harvest setup](harvest/README.md#desde-la-finca) and serve the map with `.venv/bin/python -m harvest.web`. The agent exercise uses a fixed farm snapshot.

- Drag to pan. Use the wheel or +/− to zoom.
- Use **House**, **Crops** and **Map** for close-ups and the full property. On larger displays, **Overview** frames the house and all three fields. Double-click to return home.
- On desktop, open **Map key** for land use or click the minimap to move.
- Every economic, agricultural, commercial and probabilistic value is a proposal pending calibration.

The house and yard are original pixel art drawn in code. The raised timber structure draws on the UCR [Caribbean history mural guide](https://www.ucr.ac.cr/medios/documentos/2022/guia-didactica-mural-historico-del-caribe-costarricense.pdf#page=7). The wooden railings and tropical courtyard draw on the UCR exhibition [Caribe caliente](https://www.cu.ucr.ac.cr/galeria-cu/exposiciones-2021/caribe-caliente.html).

Feedback on the simulation design, scenario balance and evaluation methodology is welcome.

---

## 14. Inspiration

Harvest is inspired by Justin Zweep's experiment using *RollerCoaster Tycoon 2* as an evaluation environment for Deep Agents:
[LinkedIn post](https://www.linkedin.com/feed/update/urn:li:activity:7528483704063823872/)

It also draws conceptual inspiration from:

- **Deep Agents**: long-horizon agents with planning, tools and context management
- **Harbor**: structured, reproducible agent evaluation
- **LangSmith**: tracing, inspection and comparison of agent runs

And above all, from the farmers of Limón, whose work, knowledge and resilience this project aims to represent with respect.
