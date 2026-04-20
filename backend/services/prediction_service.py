"""
CROWDOS – Prediction Service
Forecasts crowd density ~3 min into the future using velocity projection.
Also classifies zones using DBSCAN on projected positions.
"""
from __future__ import annotations
import math
from typing import List, Dict, Any
from backend.utils.simulation import state, clamp, ZONE_DEFS

FORECAST_STEPS = 180  # ~3 min at 1-step/sec
FORECAST_R2 = 0.22 * 0.22
FORECAST_DENOM = 55.0


def compute_predictions() -> List[Dict[str, Any]]:
    """
    Project each agent forward FORECAST_STEPS ticks using current velocity,
    then recount densities.  Returns per-zone prediction dicts.
    """
    people = state.people
    zones  = state.zones

    predictions = []
    for zn in zones:
        count = 0
        sum_vx = 0.0
        sum_vz = 0.0
        for p in people:
            fx = p["x"] + p["vx"] * FORECAST_STEPS
            fz = p["z"] + p["vz"] * FORECAST_STEPS
            dx = fx - zn["x"]
            dz = fz - zn["z"]
            if dx * dx + dz * dz < FORECAST_R2:
                count += 1
                sum_vx += p["vx"]
                sum_vz += p["vz"]

        future_density = clamp(count / FORECAST_DENOM, 0.0, 1.0)
        flow_angle = math.atan2(sum_vz, sum_vx) if count > 0 else 0.0
        predictions.append({
            "zone_id":       zn["id"],
            "x":             zn["x"],
            "z":             zn["z"],
            "future_density": future_density,
            "delta":         future_density - zn["density"],
            "flow_angle":    flow_angle,
        })

    return predictions
