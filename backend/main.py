"""
CROWDOS – FastAPI Application Entry Point
WebSocket hub + REST API + background tick loop
"""
from __future__ import annotations
import asyncio
import json
import logging
import time
from typing import Set

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from backend.routes.api import router as api_router
from backend.services import prediction_service, route_service
from backend.utils.simulation import state

logging.basicConfig(level=logging.INFO, format="%(levelname)s │ %(message)s")
log = logging.getLogger("crowdos")

# ─────────────────────────────────────────────
# WebSocket Connection Manager
# ─────────────────────────────────────────────

class ConnectionManager:
    def __init__(self):
        self._connections: Set[WebSocket] = set()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        self._connections.add(ws)
        log.info(f"WS connected. Total clients: {len(self._connections)}")

    def disconnect(self, ws: WebSocket):
        self._connections.discard(ws)
        log.info(f"WS disconnected. Total clients: {len(self._connections)}")

    async def broadcast_json(self, payload: dict):
        dead = set()
        for ws in list(self._connections):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self._connections.discard(ws)

    def count(self) -> int:
        return len(self._connections)


manager = ConnectionManager()

# ─────────────────────────────────────────────
# App factory
# ─────────────────────────────────────────────

app = FastAPI(
    title="CROWDOS – AI Crowd Operating System",
    description="Real-time crowd intelligence backend. WebSocket at /ws.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.state.ws_manager = manager

# CORS: allow Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://127.0.0.1:5173",
                    "http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:8081"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST routes
app.include_router(api_router, prefix="")

# ─────────────────────────────────────────────
# Background tick loop
# ─────────────────────────────────────────────

TICK_INTERVAL = 1.0  # seconds between simulation steps + broadcasts


async def simulation_loop():
    log.info("Simulation loop started ⚡")
    while True:
        t_start = asyncio.get_event_loop().time()

        # --- advance simulation ---
        state.step()

        # --- build crowd update ---
        stats = state.get_stats()
        crowd_payload = {
            "type": "crowdUpdate",
            "people": state.people,
            "zones":  state.zones,
            **stats,
            "emergency": state.emergency,
            "tick": state.tick,
        }

        # --- build prediction update ---
        preds = prediction_service.compute_predictions()
        pred_payload = {
            "type": "predictionUpdate",
            "predictions": preds,
            "tick": state.tick,
        }

        # --- broadcast to all WS clients ---
        if manager.count() > 0:
            await manager.broadcast_json(crowd_payload)
            await manager.broadcast_json(pred_payload)

            # Flush any pending alerts
            alerts = state.pop_alerts()
            for a in alerts:
                await manager.broadcast_json({"type": "alert", "alert": a})

        # --- maintain 1Hz cadence ---
        elapsed = asyncio.get_event_loop().time() - t_start
        await asyncio.sleep(max(0.0, TICK_INTERVAL - elapsed))


@app.on_event("startup")
async def startup_event():
    asyncio.create_task(simulation_loop())
    log.info("CROWDOS backend is live 🚀")
    log.info("  REST docs → http://localhost:8000/docs")
    log.info("  WebSocket → ws://localhost:8000/ws")


# ─────────────────────────────────────────────
# WebSocket endpoint
# ─────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await manager.connect(ws)
    try:
        # Send immediate snapshot so the client doesn't wait 1 sec
        stats = state.get_stats()
        await ws.send_json({
            "type": "crowdUpdate",
            "people": state.people,
            "zones":  state.zones,
            **stats,
            "emergency": state.emergency,
            "tick": state.tick,
        })

        # Listen for inbound messages (optional client→server commands)
        while True:
            try:
                data = await asyncio.wait_for(ws.receive_json(), timeout=30)
                await _handle_ws_message(ws, data)
            except asyncio.TimeoutError:
                # Send keepalive ping
                await ws.send_json({"type": "ping", "tick": state.tick})

    except WebSocketDisconnect:
        manager.disconnect(ws)
    except Exception as e:
        log.warning(f"WS error: {e}")
        manager.disconnect(ws)


async def _handle_ws_message(ws: WebSocket, data: dict):
    """Handle optional client → server WebSocket commands."""
    msg_type = data.get("type", "")

    if msg_type == "location":
        x = float(data.get("x", 0))
        z = float(data.get("z", 0))
        pid = int(data.get("id", 99999))
        state.inject_person(pid, x, z)

    elif msg_type == "requestRoute":
        dest_id = str(data.get("dest_id", "gate-n"))
        path = route_service.generate_route(dest_id)
        await ws.send_json({
            "type": "routeUpdate",
            "path": path,
            "dest_id": dest_id,
            "tick": state.tick,
        })

    elif msg_type == "emergency":
        active = bool(data.get("active", True))
        state.set_emergency(active)

    elif msg_type == "ping":
        await ws.send_json({"type": "pong", "tick": state.tick})
