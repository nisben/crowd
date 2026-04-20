"""
CROWDOS – Crowd Service
Thin wrapper around simulation state; exposes serialisable dicts.
"""
from __future__ import annotations
from typing import List, Dict, Any
from backend.utils.simulation import state


def get_crowd_snapshot() -> Dict[str, Any]:
    stats = state.get_stats()
    return {
        "people": list(state.people),
        "zones":  list(state.zones),
        **stats,
        "emergency": state.emergency,
    }


def inject_location(pid: int, x: float, z: float) -> None:
    state.inject_person(pid, x, z)


def trigger_emergency(active: bool) -> None:
    state.set_emergency(active)


def get_zones() -> List[Dict[str, Any]]:
    return list(state.zones)
