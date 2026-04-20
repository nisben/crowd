"""
CROWDOS – REST API Routes
All HTTP endpoints: /location, /crowd, /predict, /route, /emergency, /status, /destinations
"""
from __future__ import annotations
import time
from typing import List, Optional

from fastapi import APIRouter, Query, HTTPException, Request
from fastapi.responses import JSONResponse

from backend.models.schemas import (
    LocationUpdate,
    EmergencyRequest,
    CrowdResponse,
    PredictionResponse,
    RouteResponse,
    StatusResponse,
)
from backend.services import crowd_service, prediction_service, route_service
from backend.utils.simulation import state, DESTINATIONS

router = APIRouter()

# ─────────────────────────────────────────────
# GET /status
# ─────────────────────────────────────────────

@router.get("/status", response_model=StatusResponse, tags=["System"])
async def get_status(request: Request):
    """Health check + live client count."""
    manager = request.app.state.ws_manager
    return StatusResponse(
        status="ok",
        emergency=state.emergency,
        connected_clients=manager.count(),
        tick=state.tick,
    )


# ─────────────────────────────────────────────
# POST /location
# ─────────────────────────────────────────────

_next_user_id = 10_000  # Real users get IDs >= 10000 to not clash with sims

@router.post("/location", tags=["Crowd"])
async def post_location(body: LocationUpdate):
    """Inject or update a real user's position into the simulation."""
    global _next_user_id
    pid = body.id if body.id is not None else _next_user_id
    if body.id is None:
        _next_user_id += 1
    crowd_service.inject_location(pid, body.x, body.z)
    return {"status": "ok", "id": pid}


# ─────────────────────────────────────────────
# GET /crowd
# ─────────────────────────────────────────────

@router.get("/crowd", response_model=CrowdResponse, tags=["Crowd"])
async def get_crowd():
    """Snapshot of current crowd state."""
    snap = crowd_service.get_crowd_snapshot()
    return CrowdResponse(**snap)


# ─────────────────────────────────────────────
# GET /predict
# ─────────────────────────────────────────────

@router.get("/predict", response_model=PredictionResponse, tags=["AI"])
async def get_predictions():
    """Predicted zone densities ~3 minutes ahead."""
    preds = prediction_service.compute_predictions()
    return PredictionResponse(predictions=preds)


# ─────────────────────────────────────────────
# GET /route
# ─────────────────────────────────────────────

@router.get("/route", response_model=RouteResponse, tags=["Routing"])
async def get_route(dest: str = Query(..., description="Destination ID e.g. gate-n")):
    """Compute optimised route to destination (A* avoiding dense zones)."""
    if dest not in DESTINATIONS and not state.emergency:
        raise HTTPException(status_code=404, detail=f"Unknown destination: {dest}")
    path = route_service.generate_route(dest)
    return RouteResponse(path=path, dest_id=dest)


# ─────────────────────────────────────────────
# POST /emergency
# ─────────────────────────────────────────────

@router.post("/emergency", tags=["Emergency"])
async def post_emergency(body: EmergencyRequest, request: Request):
    """Toggle emergency mode. Forces all routing to nearest exits."""
    crowd_service.trigger_emergency(body.active)
    manager = request.app.state.ws_manager
    # Broadcast emergency alert immediately
    alerts = state.pop_alerts()
    for a in alerts:
        import asyncio
        asyncio.create_task(manager.broadcast_json({"type": "alert", "alert": a}))
    return {"status": "ok", "emergency": state.emergency}


# ─────────────────────────────────────────────
# GET /destinations
# ─────────────────────────────────────────────

@router.get("/destinations", tags=["Routing"])
async def list_destinations():
    """All known destinations with coordinates."""
    return {
        "destinations": [
            {"id": did, **info}
            for did, info in DESTINATIONS.items()
        ]
    }
