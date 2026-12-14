"""First Harvest experiment: inspect, delegate and plan. No simulation writes."""

import argparse
import os

from deepagents import create_deep_agent
from langchain_core.messages import ToolMessage
from langsmith import tracing_context

from .luna import Luna


def get_farm_status() -> dict:
    """Read the fictional opening snapshot of Don Winston's farm."""
    return {
        "location": "Siquirres, Limón", "day": 1, "capital_usd": 100_000,
        "paid_exports_usd": 0, "area_ha": 30, "protected_ha": 6, "yard_ha": 1,
        "available_agricultural_ha": 17, "truck_tonnes": 1.5,
        "planted_ha": {"pineapple": 1, "banana": 1, "cacao": 1},
    }


def plan():
    agent = create_deep_agent(
        model=Luna(role="manager"), tools=[get_farm_status],
        subagents=[{
            "name": "general-purpose",
            "description": "Agricultural specialist for crop risks and priorities.",
            "system_prompt": "Assess the supplied farm snapshot and recommend crop priorities.",
            "model": Luna(role="agronomist"), "tools": [],
        }],
    )
    request = """Primero llama a get_farm_status una sola vez. Con esos datos llama a task
una sola vez, incluyendo los datos de la finca y pidiendo al agrónomo prioridades y riesgos
en tres frases. Tras recibir su informe, responde con un plan de 30 días en tres bloques
breves y una métrica de seguimiento. La meta a tres años es USD 500 000 en exportaciones
entregadas, aceptadas y cobradas. No ejecutes acciones."""
    result = agent.invoke({"messages": [{"role": "user", "content": request}]},
                          config={"recursion_limit": 10, "run_name": "Harvest · 30 días"})
    messages = result["messages"]
    steps = [m for m in messages if isinstance(m, ToolMessage)]
    if [m.name for m in steps] != ["get_farm_status", "task"]:
        raise RuntimeError("Expected one inspection followed by one consultation.")
    return steps[0].content, steps[1].content, messages[-1].content


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--trace", action="store_true", help="Send fictional run data to LangSmith")
    args = parser.parse_args()
    if args.trace and not os.getenv("LANGSMITH_API_KEY"):
        parser.error("Set LANGSMITH_API_KEY to enable tracing.")
    with tracing_context(enabled=args.trace, project_name="harvest"):
        for title, value in zip(("Finca", "Agrónomo", "Plan"), plan()):
            print(f"\n{title}\n{value}")


if __name__ == "__main__":
    main()
