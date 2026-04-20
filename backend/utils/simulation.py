"""
CROWDOS – Crowd Simulation Engine
Generates 200-500 agents with boid-style movement, zone density, and emergency mode.
"""
from __future__ import annotations
import math
import random
import time
from typing import List, Dict, Any

# ─────────────────────────────────────────────
# Constants
# ─────────────────────────────────────────────

PEOPLE_COUNT = 280

ZONE_DEFS: List[Dict[str, Any]] = [
    {"id": "A", "x": -0.6, "z": -0.6, "label": "Zone A · North Gate"},
    {"id": "B", "x":  0.6, "z": -0.55, "label": "Zone B · East Stand"},
    {"id": "C", "x":  0.65,"z":  0.6, "label": "Zone C · South Gate"},
    {"id": "D", "x": -0.55,"z":  0.6, "label": "Zone D · West Stand"},
    {"id": "E", "x":  0.0, "z":  0.0, "label": "Zone E · Pitch Center"},
    {"id": "F", "x":  0.0, "z": -0.85,"label": "Zone F · VIP Lounge"},
]

DESTINATIONS: Dict[str, Dict[str, Any]] = {
    "gate-n":  {"label": "North Gate",   "category": "gate", "x": -0.6,  "z": -0.85},
    "gate-e":  {"label": "East Gate",    "category": "gate", "x":  0.85, "z": -0.4},
    "gate-s":  {"label": "South Gate",   "category": "gate", "x":  0.55, "z":  0.85},
    "gate-w":  {"label": "West Gate",    "category": "gate", "x": -0.85, "z":  0.45},
    "food-1":  {"label": "Food Court A", "category": "food", "x": -0.35, "z": -0.15},
    "food-2":  {"label": "Food Court B", "category": "food", "x":  0.4,  "z":  0.2},
    "vip":     {"label": "VIP Lounge",   "category": "vip",  "x":  0.0,  "z": -0.7},
    "exit-ne": {"label": "Exit NE",      "category": "exit", "x":  0.95, "z": -0.95},
    "exit-sw": {"label": "Exit SW",      "category": "exit", "x": -0.95, "z":  0.95},
}

EXITS = [
    {"x": -0.95, "z": -0.95},
    {"x":  0.95, "z": -0.95},
    {"x":  0.95, "z":  0.95},
    {"x": -0.95, "z":  0.95},
]

NEIGHBOR_R2 = 0.18 * 0.18
ZONE_R2 = 0.18 * 0.18
DENSITY_DENOM = 45.0
MAX_SPEED_NORMAL = 0.018
MAX_SPEED_EMERGENCY = 0.028

ALERT_TEMPLATES = [
    {"level": "warning", "title": "Density Rising",      "message": "Zone B will be congested in ~2 minutes."},
    {"level": "info",    "title": "Flow Optimized",      "message": "AI rerouted 38 attendees away from Zone E."},
    {"level": "warning", "title": "Bottleneck Detected", "message": "South Gate throughput dropped 24%."},
    {"level": "info",    "title": "New Route Available", "message": "Faster path to West Stand via concourse 2."},
    {"level": "danger",  "title": "Critical Density",    "message": "Zone A exceeded safe occupancy threshold."},
    {"level": "info",    "title": "Weather Update",      "message": "Light rain expected — covered routes prioritized."},
]


# ─────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────

def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


# ─────────────────────────────────────────────
# State container
# ─────────────────────────────────────────────

class SimulationState:
    def __init__(self):
        self.tick: int = 0
        self.emergency: bool = False
        self._next_alert_tick: int = random.randint(5, 12)
        self.pending_alerts: List[Dict[str, Any]] = []
        self.people: List[Dict[str, Any]] = self._seed_people()
        self.zones: List[Dict[str, Any]] = self._init_zones()

    # ── Init ──────────────────────────────────

    def _seed_people(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": i,
                "x":  (random.random() - 0.5) * 1.8,
                "z":  (random.random() - 0.5) * 1.8,
                "vx": (random.random() - 0.5) * 0.01,
                "vz": (random.random() - 0.5) * 0.01,
            }
            for i in range(PEOPLE_COUNT)
        ]

    def _init_zones(self) -> List[Dict[str, Any]]:
        return [dict(zd, density=0.0) for zd in ZONE_DEFS]

    # ── Tick ──────────────────────────────────

    def step(self) -> None:
        self.tick += 1
        self._move_people()
        self._recount_zones()
        self._maybe_emit_alert()

    def _move_people(self) -> None:
        people = self.people
        zones = self.zones
        next_people = []

        for i, p in enumerate(people):
            vx, vz = p["vx"], p["vz"]

            # 1. Neighbour alignment + cohesion (sampled every 3rd for perf)
            aVx = aVz = cX = cZ = 0.0
            n = 0
            step_n = 3
            for j in range(i % step_n, len(people), step_n):
                if j == i:
                    continue
                q = people[j]
                dx = q["x"] - p["x"]
                dz = q["z"] - p["z"]
                d2 = dx * dx + dz * dz
                if d2 < NEIGHBOR_R2:
                    aVx += q["vx"]; aVz += q["vz"]
                    cX += q["x"];   cZ += q["z"]
                    n += 1
            if n > 0:
                aVx /= n; aVz /= n
                cX = cX / n - p["x"]
                cZ = cZ / n - p["z"]
                vx += (aVx - vx) * 0.18 + cX * 0.0035
                vz += (aVz - vz) * 0.18 + cZ * 0.0035

            # 2. Goal / attractor
            if self.emergency:
                # nearest exit
                best_d2 = math.inf
                ex_x = ex_z = 0.0
                for ex in EXITS:
                    dx = ex["x"] - p["x"]
                    dz = ex["z"] - p["z"]
                    d2 = dx * dx + dz * dz
                    if d2 < best_d2:
                        best_d2 = d2
                        ex_x, ex_z = ex["x"], ex["z"]
                vx += (ex_x - p["x"]) * 0.018
                vz += (ex_z - p["z"]) * 0.018
            else:
                hot = ZONE_DEFS[p["id"] % len(ZONE_DEFS)]
                vx += (hot["x"] - p["x"]) * 0.0022
                vz += (hot["z"] - p["z"]) * 0.0022

            # 3. Repulsion from dense zones
            for zn in zones:
                if zn["density"] < 0.6:
                    continue
                dx = p["x"] - zn["x"]
                dz = p["z"] - zn["z"]
                d2 = dx * dx + dz * dz + 0.002
                force = (zn["density"] - 0.5) * 0.006 / d2
                vx += dx * force
                vz += dz * force

            # 4. Damping + noise
            vx = vx * 0.92 + (random.random() - 0.5) * 0.003
            vz = vz * 0.92 + (random.random() - 0.5) * 0.003

            # 5. Speed cap
            sp = math.hypot(vx, vz)
            max_sp = MAX_SPEED_EMERGENCY if self.emergency else MAX_SPEED_NORMAL
            if sp > max_sp:
                vx = (vx / sp) * max_sp
                vz = (vz / sp) * max_sp

            nx = clamp(p["x"] + vx, -0.98, 0.98)
            nz = clamp(p["z"] + vz, -0.98, 0.98)
            next_people.append({**p, "x": nx, "z": nz, "vx": vx, "vz": vz})

        self.people = next_people

    def _recount_zones(self) -> None:
        updated = []
        for zd in self.zones:
            count = 0
            for p in self.people:
                dx = p["x"] - zd["x"]
                dz = p["z"] - zd["z"]
                if dx * dx + dz * dz < ZONE_R2:
                    count += 1
            density = clamp(count / DENSITY_DENOM, 0.0, 1.0)
            updated.append({**zd, "density": density})
        self.zones = updated

    def _maybe_emit_alert(self) -> None:
        if self.emergency:
            return
        if self.tick >= self._next_alert_tick:
            tpl = random.choice(ALERT_TEMPLATES)
            self.pending_alerts.append({
                **tpl,
                "id": f"a-{self.tick}",
                "time": int(time.time() * 1000),
            })
            self._next_alert_tick = self.tick + random.randint(6, 14)

    # ── Derived stats ─────────────────────────

    def get_stats(self):
        high_density = sum(1 for z in self.zones if z["density"] > 0.7)
        avg_density = sum(z["density"] for z in self.zones) / max(len(self.zones), 1)
        avg_wait = round(avg_density * 12, 1)
        return {
            "total_people": len(self.people),
            "high_density_zones": high_density,
            "avg_wait_min": avg_wait,
        }

    # ── Inject real location ──────────────────

    def inject_person(self, pid: int, x: float, z: float) -> None:
        """Inject or update a real user position."""
        for p in self.people:
            if p["id"] == pid:
                p["x"] = x
                p["z"] = z
                return
        # New real-user slot
        self.people.append({"id": pid, "x": x, "z": z, "vx": 0.0, "vz": 0.0})

    # ── Emergency toggle ──────────────────────

    def set_emergency(self, active: bool) -> None:
        self.emergency = active
        if active:
            self.pending_alerts.append({
                "id": f"em-{self.tick}",
                "level": "danger",
                "title": "EMERGENCY PROTOCOL ACTIVE",
                "message": "All routes recalculated to nearest exits.",
                "time": int(time.time() * 1000),
            })

    def pop_alerts(self) -> List[Dict[str, Any]]:
        out = list(self.pending_alerts)
        self.pending_alerts.clear()
        return out


# ── Module-level singleton ─────────────────────────────────────────────────
state = SimulationState()
