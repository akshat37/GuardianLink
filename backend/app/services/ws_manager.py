from fastapi import WebSocket


class ConnectionManager:
    """Manages WebSocket connections per rider channel."""

    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, rider_id: str) -> None:
        """Accept and register a WebSocket connection."""
        await websocket.accept()
        if rider_id not in self.active_connections:
            self.active_connections[rider_id] = []
        self.active_connections[rider_id].append(websocket)

    async def disconnect(self, websocket: WebSocket, rider_id: str) -> None:
        """Remove a disconnected WebSocket."""
        if rider_id in self.active_connections:
            try:
                self.active_connections[rider_id].remove(websocket)
            except ValueError:
                pass

    async def broadcast(self, rider_id: str, message: dict) -> None:
        """Send message to all family members watching this rider."""
        connections = self.active_connections.get(rider_id, [])
        dead: list[WebSocket] = []
        for ws in connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            await self.disconnect(ws, rider_id)

    def connection_count(self, rider_id: str) -> int:
        return len(self.active_connections.get(rider_id, []))


manager = ConnectionManager()
