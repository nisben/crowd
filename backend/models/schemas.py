"""
CROWDOS – AI Crowd Operating System
Pydantic schemas for request / response validation.
"""
from __future__ import annotations
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, field_validator


# ─────────────────────────────────────────────
#  Primitives
# ─────────────────────────────────────────────

class Vec2(BaseModel):
    x: float = Field(..., ge=-1.0, le=1.0, description="Normalised X (-1..1)")
    z: float = Field(..., ge=-1.0, le=1.0, description="Normalised Z (-1..1)")


class Person(BaseModel):
    id: int
    x: float
    z: float
    vx: float
    vz: float


class Zone(BaseModel):
    id: str
    x: float
    z: float
    density: float = Field(..., ge=0.0, le=1.0)
    label: str


class Prediction(BaseModel):
    zone_id: str
    x: float
    z: float
    future_density: float = Field(..., ge=0.0, le=1.0)
    delta: float          # future_density – current density
    flow_angle: float     # radians, dominant inflow direction


class RoutePoint(BaseModel):
    x: float
    z: float


class Alert(BaseModel):
    id: str
    level: Literal["info", "warning", "danger"]
    title: str
    message: str
    time: int             # unix ms


# ─────────────────────────────────────────────
#  Request bodies
# ─────────────────────────────────────────────

class LocationUpdate(BaseModel):
    x: float = Field(..., ge=-1.0, le=1.0)
    z: float = Field(..., ge=-1.0, le=1.0)
    id: Optional[int] = None   # if None server auto-assigns


class RouteRequest(BaseModel):
    dest_id: str = Field(..., min_length=1, max_length=32)


class EmergencyRequest(BaseModel):
    active: bool


# ─────────────────────────────────────────────
#  WebSocket broadcast envelopes
# ─────────────────────────────────────────────

class CrowdUpdate(BaseModel):
    type: Literal["crowdUpdate"] = "crowdUpdate"
    people: List[Person]
    zones: List[Zone]
    total_people: int
    high_density_zones: int
    avg_wait_min: float
    emergency: bool
    tick: int


class PredictionUpdate(BaseModel):
    type: Literal["predictionUpdate"] = "predictionUpdate"
    predictions: List[Prediction]
    tick: int


class RouteUpdate(BaseModel):
    type: Literal["routeUpdate"] = "routeUpdate"
    path: List[RoutePoint]
    dest_id: str
    tick: int


class AlertMessage(BaseModel):
    type: Literal["alert"] = "alert"
    alert: Alert


# ─────────────────────────────────────────────
#  HTTP response models
# ─────────────────────────────────────────────

class CrowdResponse(BaseModel):
    people: List[Person]
    zones: List[Zone]
    total_people: int
    high_density_zones: int
    avg_wait_min: float
    emergency: bool


class PredictionResponse(BaseModel):
    predictions: List[Prediction]


class RouteResponse(BaseModel):
    path: List[RoutePoint]
    dest_id: str


class StatusResponse(BaseModel):
    status: str
    emergency: bool
    connected_clients: int
    tick: int
