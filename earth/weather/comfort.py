"""Transparent comfort-target scenarios for city weather adaptation.

These are counterfactual planning targets, NOT weather forecasts, atmospheric
control outputs, or claims that weather can be physically changed by software.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any


@dataclass(frozen=True, slots=True)
class ComfortTarget:
    temperature_min_c: float = 18.0
    temperature_max_c: float = 26.0
    wind_max_kmh: float = 30.0
    humidity_min_pct: float = 30.0
    humidity_max_pct: float = 60.0


DEFAULT_TARGET = ComfortTarget()


def build_comfort_scenario(weather: dict[str, Any],
                           target: ComfortTarget = DEFAULT_TARGET) -> dict[str, Any]:
    """Compare a forecast snapshot with a non-predictive comfort planning envelope."""
    temperature = weather.get("temperature_c")
    wind = weather.get("wind_speed_kmh")
    humidity = weather.get("relative_humidity_pct")
    rain = weather.get("precipitation_mm")
    actions: list[str] = []
    gaps: dict[str, float | None] = {}

    if temperature is not None:
        if temperature > target.temperature_max_c:
            gaps["temperature_to_target_c"] = round(target.temperature_max_c - temperature, 1)
            actions.extend([
                "Prioritize heat-health alerts, shaded public spaces and cooling centres.",
                "Model urban tree canopy, cool roofs and reflective surfaces for local heat reduction.",
            ])
        elif temperature < target.temperature_min_c:
            gaps["temperature_to_target_c"] = round(target.temperature_min_c - temperature, 1)
            actions.extend([
                "Prioritize cold-weather shelters, insulated housing and targeted heating support.",
                "Protect vulnerable residents and monitor cold exposure.",
            ])
        else:
            gaps["temperature_to_target_c"] = 0.0

    if wind is not None and wind > target.wind_max_kmh:
        gaps["wind_to_target_kmh"] = round(target.wind_max_kmh - wind, 1)
        actions.append("Issue wind-safety guidance and assess infrastructure; no wind alteration is assumed.")
    else:
        gaps["wind_to_target_kmh"] = 0.0 if wind is not None else None

    if humidity is not None and humidity > target.humidity_max_pct:
        gaps["humidity_to_target_pct"] = round(target.humidity_max_pct - humidity, 1)
        actions.append("Improve ventilation and dampness control in buildings; monitor heat stress.")
    elif humidity is not None and humidity < target.humidity_min_pct:
        gaps["humidity_to_target_pct"] = round(target.humidity_min_pct - humidity, 1)
        actions.append("Support indoor humidity management and hydration where appropriate.")
    else:
        gaps["humidity_to_target_pct"] = 0.0 if humidity is not None else None

    if rain is not None and rain > 0:
        actions.append(
            "Retain rainfall in the scenario: assess drainage, retention basins, permeable surfaces "
            "and river/catchment conditions rather than assuming rain can be switched off."
        )

    if not actions:
        actions.append("No threshold-triggered adaptation action from the available snapshot.")

    return {
        "scenario_type": "counterfactual_comfort_planning_target",
        "physical_weather_control": False,
        "target_envelope": asdict(target),
        "target_temperature_c": (
            target.temperature_max_c if temperature is not None and temperature > target.temperature_max_c
            else target.temperature_min_c if temperature is not None and temperature < target.temperature_min_c
            else temperature
        ),
        "target_wind_speed_kmh": (
            target.wind_max_kmh if wind is not None and wind > target.wind_max_kmh else wind
        ),
        "target_humidity_pct": (
            target.humidity_max_pct if humidity is not None and humidity > target.humidity_max_pct
            else target.humidity_min_pct if humidity is not None and humidity < target.humidity_min_pct
            else humidity
        ),
        "precipitation_scenario": "unchanged; manage impacts through adaptation",
        "estimated_deltas": gaps,
        "recommended_adaptations": actions,
        "limitations": [
            "Target values are planning thresholds, not a forecast or a physically engineered outcome.",
            "Urban adaptation can reduce local exposure but does not control regional or global weather.",
            "Rainfall, wind and humidity are not assumed to be directly controllable.",
            "The displayed input is a provider forecast snapshot unless a measured observation is explicitly identified.",
        ],
    }
