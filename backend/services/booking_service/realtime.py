import asyncio
from collections import defaultdict

from fastapi import WebSocket


class RealtimeHub:
    def __init__(self):
        self._rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, room: str, websocket: WebSocket):
        await websocket.accept()
        async with self._lock:
            self._rooms[room].add(websocket)

    async def disconnect(self, room: str, websocket: WebSocket):
        async with self._lock:
            room_connections = self._rooms.get(room, set())
            room_connections.discard(websocket)
            if not room_connections and room in self._rooms:
                del self._rooms[room]

    async def broadcast(self, room: str, payload: dict):
        async with self._lock:
            connections = list(self._rooms.get(room, []))

        stale = []
        for connection in connections:
            try:
                await connection.send_json(payload)
            except Exception:
                stale.append(connection)

        if stale:
            async with self._lock:
                for connection in stale:
                    self._rooms.get(room, set()).discard(connection)


realtime_hub = RealtimeHub()
