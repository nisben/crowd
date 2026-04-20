"""
CROWDOS – Route Service
Grid-based A* pathfinder that avoids high-density zones.
Produces smooth Chaikin-interpolated paths.
"""
from __future__ import annotations
import math
from typing import List, Dict, Any, Optional, Tuple
from backend.utils.simulation import state, DESTINATIONS, EXITS

# ─────────────────────────────────────────────
# Grid parameters
# ─────────────────────────────────────────────

N = 22  # grid resolution per axis (-1..1)
CELL = 2.0 / N


def _to_idx(v: float) -> int:
    return max(0, min(N - 1, int((v + 1.0) / CELL)))


def _to_world(i: int) -> float:
    return -1.0 + (i + 0.5) * CELL


NEIGHBOURS = [
    (1, 0), (-1, 0), (0, 1), (0, -1),
    (1, 1), (1, -1), (-1, 1), (-1, -1),
]

# ─────────────────────────────────────────────
# Core helpers
# ─────────────────────────────────────────────

def _build_cost_field(zones: List[Dict[str, Any]]) -> List[float]:
    cost = [1.0] * (N * N)
    for iz in range(N):
        for ix in range(N):
            wx = _to_world(ix)
            wz = _to_world(iz)
            c = 1.0
            for zn in zones:
                dx = wx - zn["x"]
                dz = wz - zn["z"]
                d2 = dx * dx + dz * dz
                w = max(0.0, 1.0 - d2 / 0.1)
                c += zn["density"] * w * 30.0
            cost[iz * N + ix] = c
    return cost


def _astar(
    sx: int, sz: int,
    tx: int, tz: int,
    cost: List[float],
) -> Optional[List[Tuple[int, int]]]:
    key = lambda x, z: z * N + x
    INF = float("inf")
    g = [INF] * (N * N)
    f = [INF] * (N * N)
    came: List[int] = [-1] * (N * N)

    h = lambda x, z: math.hypot(x - tx, z - tz)
    s = key(sx, sz)
    g[s] = 0.0
    f[s] = h(sx, sz)
    open_set: set[int] = {s}

    while open_set:
        cur = min(open_set, key=lambda k: f[k])
        cx, cz = cur % N, cur // N
        if cx == tx and cz == tz:
            # reconstruct
            path = []
            c = cur
            while c != -1:
                path.append((c % N, c // N))
                c = came[c]
            path.reverse()
            return path

        open_set.discard(cur)
        for dx, dz in NEIGHBOURS:
            nx_, nz_ = cx + dx, cz + dz
            if not (0 <= nx_ < N and 0 <= nz_ < N):
                continue
            k = key(nx_, nz_)
            step_cost = (1.414 if dx and dz else 1.0) * cost[k]
            tentative = g[cur] + step_cost
            if tentative < g[k]:
                came[k] = cur
                g[k] = tentative
                f[k] = tentative + h(nx_, nz_) * 1.05
                open_set.add(k)

    return None


def _smooth(path: List[Dict[str, Any]], passes: int = 2) -> List[Dict[str, Any]]:
    """Chaikin corner-cutting for curvy aesthetics."""
    for _ in range(passes):
        out = [path[0]]
        for i in range(len(path) - 1):
            a, b = path[i], path[i + 1]
            out.append({"x": a["x"] * 0.75 + b["x"] * 0.25,
                        "z": a["z"] * 0.75 + b["z"] * 0.25})
            out.append({"x": a["x"] * 0.25 + b["x"] * 0.75,
                        "z": a["z"] * 0.25 + b["z"] * 0.75})
        out.append(path[-1])
        path = out
    return path

# ─────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────

DEFAULT_START = {"x": -0.9, "z": 0.9}


def generate_route(
    dest_id: str,
    from_pos: Optional[Dict[str, Any]] = None,
) -> List[Dict[str, Any]]:
    """
    Compute A* route from from_pos to the destination identified by dest_id.
    Returns list of {x, z} world-space waypoints (smoothed).
    Falls back to [start, dest] straight line on failure.
    """
    zones = state.zones

    # Resolve start
    src = from_pos if from_pos else DEFAULT_START

    # Resolve destination
    if state.emergency:
        # Override: send to nearest exit
        best: Dict[str, Any] = min(
            EXITS,
            key=lambda e: (e["x"] - src["x"]) ** 2 + (e["z"] - src["z"]) ** 2,
        )
        dest = best
    else:
        dest_info = DESTINATIONS.get(dest_id)
        if dest_info is None:
            return [src, src]  # unknown dest → stay
        dest = {"x": dest_info["x"], "z": dest_info["z"]}

    cost = _build_cost_field(zones)
    sx, sz = _to_idx(src["x"]), _to_idx(src["z"])
    tx, tz = _to_idx(dest["x"]), _to_idx(dest["z"])

    raw = _astar(sx, sz, tx, tz, cost)
    if raw:
        wp = [{"x": _to_world(ix), "z": _to_world(iz)} for ix, iz in raw]
    else:
        wp = [src, dest]

    smooth = _smooth(wp)
    # Snap first/last to true world coords
    smooth[0] = src
    smooth[-1] = dest

    # Clamp all to bounds
    return [
        {"x": max(-0.98, min(0.98, p["x"])),
         "z": max(-0.98, min(0.98, p["z"]))}
        for p in smooth
    ]
