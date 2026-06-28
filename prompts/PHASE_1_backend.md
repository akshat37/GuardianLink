# GuardianLink — Phase 1: Backend API
# =====================================
# READ CLAUDE.md FIRST for full project context.
# This session builds the backend ONLY.
# Do not touch android/ or dashboard/ in this session.

---

## Your Goal This Session

Build a fully working FastAPI backend that:
1. Runs with `docker compose up` from the repo root
2. Passes all migrations with `alembic upgrade head`
3. Serves all API endpoints listed below
4. Broadcasts SOS events via WebSocket to connected family members
5. Passes all pytest tests in `backend/tests/`

**Completion check**: `curl http://localhost:8000/health` returns `{"status": "ok"}`.

---

## Folder Structure to Create

Create every file and folder listed. No skipping.

```
guardianlink/
├── docker-compose.yml
├── docker-compose.prod.yml
├── .gitignore
│
└── backend/
    ├── Dockerfile
    ├── requirements.txt
    ├── requirements-dev.txt
    ├── alembic.ini
    ├── .env.example
    ├── app/
    │   ├── __init__.py
    │   ├── main.py
    │   ├── config.py
    │   ├── database.py
    │   ├── models/
    │   │   ├── __init__.py
    │   │   ├── user.py
    │   │   ├── contact.py
    │   │   ├── sos_event.py
    │   │   └── location.py
    │   ├── schemas/
    │   │   ├── __init__.py
    │   │   ├── user.py
    │   │   ├── sos.py
    │   │   ├── location.py
    │   │   └── auth.py
    │   ├── routers/
    │   │   ├── __init__.py
    │   │   ├── auth.py
    │   │   ├── users.py
    │   │   ├── sos.py
    │   │   ├── location.py
    │   │   └── ws.py
    │   ├── services/
    │   │   ├── __init__.py
    │   │   ├── auth_service.py
    │   │   ├── sos_service.py
    │   │   ├── location_service.py
    │   │   └── ws_manager.py
    │   ├── middleware/
    │   │   ├── __init__.py
    │   │   └── auth_middleware.py
    │   └── utils/
    │       ├── __init__.py
    │       └── helpers.py
    ├── alembic/
    │   ├── env.py
    │   └── versions/         ← leave empty; migrations auto-generated
    └── tests/
        ├── __init__.py
        ├── conftest.py
        ├── test_auth.py
        ├── test_sos.py
        └── test_location.py
```

---

## File Specifications

### `requirements.txt` (pin all versions)
```
fastapi==0.111.0
uvicorn[standard]==0.29.0
sqlalchemy[asyncio]==2.0.30
asyncpg==0.29.0
alembic==1.13.1
pydantic==2.7.1
pydantic-settings==2.2.1
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
redis==5.0.4
firebase-admin==6.5.0
python-multipart==0.0.9
httpx==0.27.0
apscheduler==3.10.4
slowapi==0.1.9
```

### `requirements-dev.txt`
```
pytest==8.2.0
pytest-asyncio==0.23.6
pytest-cov==5.0.0
httpx==0.27.0
black==24.4.2
ruff==0.4.4
```

### `docker-compose.yml` (repo root)
Services:
- `postgres`: image `postgres:15-alpine`, port 5432, env `POSTGRES_DB=guardianlink_db POSTGRES_USER=guardianlink POSTGRES_PASSWORD=password`, named volume `pg_data`
- `redis`: image `redis:7-alpine`, port 6379
- `backend`: build `./backend`, port `8000:8000`, depends_on postgres + redis, env_file `./backend/.env`, command: `sh -c "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"`

### `backend/Dockerfile`
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### `app/config.py`
Use `pydantic-settings` `BaseSettings`. Read all env vars from `.env` file.
Fields: `SECRET_KEY`, `DEBUG`, `ALLOWED_ORIGINS` (list, split by comma),
`DATABASE_URL`, `REDIS_URL`, `FIREBASE_PROJECT_ID`, `FIREBASE_CREDENTIALS_PATH`,
`JWT_SECRET_KEY`, `JWT_ALGORITHM` (default "HS256"), `JWT_EXPIRE_MINUTES` (default 43200).

### `app/database.py`
- Create async SQLAlchemy engine from `settings.DATABASE_URL`
- Create `AsyncSessionLocal` session factory
- Provide `get_db()` async dependency that yields a session and closes it

### `app/main.py`
- Create `FastAPI` app with title "GuardianLink API", version "1.0.0"
- Add `CORSMiddleware` with `settings.ALLOWED_ORIGINS`
- Include all routers with prefix `/api/v1` except WebSocket (no prefix)
- Add `GET /health` route returning `{"status": "ok", "version": "1.0.0"}`
- On startup: initialise Firebase Admin SDK from credentials file
- On startup: connect to Redis, verify connection

---

## Database Models

### `app/models/user.py`
```python
class User(Base):
    __tablename__ = "users"
    id: UUID (PK, server_default=text("gen_random_uuid()"))
    phone: str (VARCHAR 15, unique, not null, index)
    name: str (VARCHAR 100, nullable)
    role: str (VARCHAR 10, not null)   # "rider" or "family"
    is_active: bool (default True)
    created_at: datetime (server_default=func.now())
    updated_at: datetime (server_default=func.now(), onupdate=func.now())

    # Relationships
    emergency_contacts: list[EmergencyContact]
    sos_events: list[SosEvent]
    location_snapshots: list[LocationSnapshot]
```

### `app/models/contact.py`
```python
class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"
    id: UUID (PK, server_default gen_random_uuid())
    rider_id: UUID (FK users.id, not null, index)
    name: str (VARCHAR 100, not null)
    phone: str (VARCHAR 15, not null)
    relationship: str (VARCHAR 50, nullable)
    created_at: datetime (server_default func.now())
```

### `app/models/sos_event.py`
```python
class SosEvent(Base):
    __tablename__ = "sos_events"
    id: UUID (PK, server_default gen_random_uuid())
    rider_id: UUID (FK users.id, not null, index)
    latitude: Numeric(10, 7) (not null)
    longitude: Numeric(10, 7) (not null)
    incident_type: str (VARCHAR 10, not null)   # SOS | CRASH | OVERDUE | TEST
    status: str (VARCHAR 10, default "active")  # active | resolved
    device_battery: int (nullable)
    sms_sent: bool (default False)
    sms_sent_to: str (Text, nullable)           # JSON array of phones
    resolved_at: datetime (nullable)
    created_at: datetime (server_default func.now())
```

### `app/models/location.py`
```python
class LocationSnapshot(Base):
    __tablename__ = "location_snapshots"
    id: UUID (PK, server_default gen_random_uuid())
    rider_id: UUID (FK users.id, not null)
    latitude: Numeric(10, 7) (not null)
    longitude: Numeric(10, 7) (not null)
    accuracy: Numeric(8, 2) (nullable)
    speed: Numeric(8, 2) (nullable)
    battery_level: int (nullable)
    created_at: datetime (server_default func.now())

# Add composite index: (rider_id, created_at DESC) for fast latest-location queries
```

Also create `app/models/rider_family_link.py`:
```python
class RiderFamilyLink(Base):
    __tablename__ = "rider_family_links"
    id: UUID (PK)
    rider_id: UUID (FK users.id)
    family_id: UUID (FK users.id)
    created_at: datetime
    # UniqueConstraint on (rider_id, family_id)
```

---

## Pydantic Schemas

### `app/schemas/auth.py`
```python
class OtpRequest(BaseModel):
    phone: str  # validated: +91XXXXXXXXXX or 10-digit

class OtpVerify(BaseModel):
    phone: str
    otp: str
    session_id: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead
```

### `app/schemas/user.py`
```python
class UserRead(BaseModel):
    id: UUID
    phone: str
    name: Optional[str]
    role: str
    created_at: datetime

class ContactCreate(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    phone: str  # validated Indian mobile number
    relationship: Optional[str]

class ContactRead(ContactCreate):
    id: UUID
    rider_id: UUID
    created_at: datetime
```

### `app/schemas/sos.py`
```python
class SosCreate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    incident_type: Literal["SOS", "CRASH", "OVERDUE", "TEST"]
    device_battery: Optional[int] = Field(None, ge=0, le=100)

class SosRead(BaseModel):
    id: UUID
    rider_id: UUID
    latitude: float
    longitude: float
    incident_type: str
    status: str
    device_battery: Optional[int]
    sms_sent: bool
    created_at: datetime
    resolved_at: Optional[datetime]
```

### `app/schemas/location.py`
```python
class LocationUpdate(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    accuracy: Optional[float]
    speed: Optional[float]
    battery_level: Optional[int] = Field(None, ge=0, le=100)

class LocationRead(BaseModel):
    latitude: float
    longitude: float
    accuracy: Optional[float]
    battery_level: Optional[int]
    updated_at: datetime
```

---

## Routers

### `app/routers/auth.py`

`POST /auth/send-otp`
- Validate phone number format (regex `^\+91[6-9]\d{9}$`, or auto-prefix +91)
- Rate limit: 5 requests per phone per hour (use slowapi + Redis)
- Call Firebase Auth `generate_sign_in_with_email_link` or use Firebase Admin to send OTP
- For development fallback: if `DEBUG=True`, accept OTP "123456" without Firebase
- Return: `{"message": "OTP sent", "session_id": "..."}`

`POST /auth/verify-otp`
- Verify OTP with Firebase Admin SDK
- If valid: find or create User record in DB with role="rider"
- Generate JWT token (`python-jose`, expire = `JWT_EXPIRE_MINUTES`)
- Return: `TokenResponse`

`GET /auth/me`
- Requires JWT bearer token
- Return current user from DB

### `app/routers/users.py`

`GET /users/contacts` — list rider's emergency contacts
`POST /users/contacts` — add contact (validate Indian phone, max 5 contacts per rider)
`PUT /users/contacts/{contact_id}` — update contact
`DELETE /users/contacts/{contact_id}` — delete contact (must belong to requesting rider)

### `app/routers/sos.py`

`POST /sos`
- Rate limit: 10 per minute per user
- Create SosEvent in DB
- Call `sos_service.broadcast_sos(rider_id, event)` → sends via WebSocket
- Return 201 with SosRead schema

`GET /sos/history`
- Return rider's past SOS events, ordered by created_at DESC, paginated (page, limit params)

`PUT /sos/{sos_id}/resolve`
- Set status="resolved", resolved_at=now()
- Broadcast `SOS_RESOLVED` via WebSocket

### `app/routers/location.py`

`POST /location/update`
- Save LocationSnapshot to DB
- Broadcast `LOCATION_UPDATE` via WebSocket to rider's family channel
- Return 200

`GET /location/latest/{rider_id}`
- Return most recent LocationSnapshot for that rider
- Family members only (check JWT role)
- Return 404 if no location found

### `app/routers/ws.py`

`WebSocket /ws/{rider_id}`
- Accept connection
- Extract `token` from query param `?token=...`
- Validate JWT, confirm caller is a family member linked to `rider_id`
- Register connection in `ConnectionManager`
- Keep alive: handle ping/pong
- On disconnect: unregister

---

## Services

### `app/services/ws_manager.py`
```python
class ConnectionManager:
    """Manages WebSocket connections per rider channel."""

    def __init__(self):
        # Maps rider_id → list of active WebSocket connections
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
            self.active_connections[rider_id].remove(websocket)

    async def broadcast(self, rider_id: str, message: dict) -> None:
        """Send message to all family members watching this rider."""
        connections = self.active_connections.get(rider_id, [])
        dead = []
        for ws in connections:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            await self.disconnect(ws, rider_id)

# Singleton instance used by all routers
manager = ConnectionManager()
```

### `app/services/sos_service.py`
```python
async def create_sos_event(db, rider_id, sos_data) -> SosEvent:
    """Save SOS to DB and broadcast to family dashboard."""
    event = SosEvent(rider_id=rider_id, **sos_data.model_dump())
    db.add(event)
    await db.commit()
    await db.refresh(event)

    await manager.broadcast(str(rider_id), {
        "type": "SOS_ALERT",
        "data": {
            "id": str(event.id),
            "latitude": float(event.latitude),
            "longitude": float(event.longitude),
            "incident_type": event.incident_type,
            "status": event.status,
            "device_battery": event.device_battery,
        },
        "timestamp": event.created_at.isoformat(),
    })
    return event
```

### `app/services/location_service.py`
```python
async def update_location(db, rider_id, location_data) -> LocationSnapshot:
    """Save location snapshot and broadcast to family dashboard."""
    snapshot = LocationSnapshot(rider_id=rider_id, **location_data.model_dump())
    db.add(snapshot)
    await db.commit()

    await manager.broadcast(str(rider_id), {
        "type": "LOCATION_UPDATE",
        "data": {
            "latitude": float(snapshot.latitude),
            "longitude": float(snapshot.longitude),
            "battery_level": snapshot.battery_level,
        },
        "timestamp": snapshot.created_at.isoformat(),
    })
    return snapshot

async def get_latest_location(db, rider_id) -> LocationSnapshot | None:
    """Get most recent location snapshot for a rider."""
    # ORDER BY created_at DESC LIMIT 1
    ...

async def cleanup_old_snapshots(db) -> int:
    """Delete location_snapshots older than 30 days. Run daily via APScheduler."""
    ...
```

### `app/services/auth_service.py`
```python
def create_jwt(user_id: str, phone: str, role: str) -> str:
    """Create JWT token with 30-day expiry."""
    payload = {
        "sub": user_id,
        "phone": phone,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=settings.JWT_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

def verify_jwt(token: str) -> dict:
    """Decode and validate JWT. Raise HTTPException 401 if invalid."""
    ...

async def verify_firebase_otp(id_token: str) -> dict:
    """Verify Firebase ID token. Return decoded claims."""
    ...
```

### `app/middleware/auth_middleware.py`
```python
async def get_current_user(
    authorization: str = Header(None),
    db: AsyncSession = Depends(get_db)
) -> User:
    """
    FastAPI dependency. Extracts Bearer token from Authorization header.
    Verifies JWT. Returns User from DB.
    Raises HTTP 401 if missing or invalid.
    """
    ...
```

---

## Alembic Setup

### `alembic.ini`
- Set `script_location = alembic`
- Set `sqlalchemy.url` to use env var (don't hardcode)

### `alembic/env.py`
- Import all models so Alembic can detect them
- Use `asyncio` run for async engine
- Target metadata: `Base.metadata` from all models

After creating models, the developer runs:
```bash
alembic revision --autogenerate -m "initial schema"
alembic upgrade head
```

The auto-generated migration must create all 5 tables with correct types,
constraints, indexes, and foreign keys.

---

## APScheduler Jobs (in `app/main.py` startup)

```python
from apscheduler.schedulers.asyncio import AsyncIOScheduler

scheduler = AsyncIOScheduler()

@app.on_event("startup")
async def startup():
    # Cleanup old location snapshots daily at 2 AM
    scheduler.add_job(
        cleanup_old_snapshots_job,
        "cron",
        hour=2,
        minute=0
    )
    scheduler.start()
```

---

## Error Handling Standards

All routers must return:
- `200` — successful GET / UPDATE
- `201` — successful POST (resource created)
- `400` — validation error (bad phone number, missing fields)
- `401` — missing or invalid JWT
- `403` — forbidden (e.g. family member trying to delete another rider's contact)
- `404` — resource not found
- `422` — Pydantic validation error (FastAPI default, keep it)
- `429` — rate limited

Use FastAPI's `HTTPException` for all error responses.
Error response format: `{"detail": "human-readable message"}`

---

## Tests to Write

### `tests/conftest.py`
- `@pytest.fixture` async test client using `httpx.AsyncClient`
- `@pytest.fixture` in-memory SQLite async DB (or test PostgreSQL)
- `@pytest.fixture` that creates a test rider user + valid JWT
- `@pytest.fixture` that creates a test family user + valid JWT

### `tests/test_auth.py`
```python
async def test_send_otp_valid_phone():        # returns 200, message "OTP sent"
async def test_send_otp_invalid_phone():      # returns 400
async def test_send_otp_rate_limit():         # 6th request returns 429
async def test_verify_otp_debug_mode():       # otp "123456" works in DEBUG=True
async def test_verify_otp_wrong():            # returns 401
async def test_get_me_valid_token():          # returns user object
async def test_get_me_no_token():             # returns 401
```

### `tests/test_sos.py`
```python
async def test_create_sos_event():            # returns 201 with SosRead
async def test_create_sos_broadcasts_ws():    # WS client receives SOS_ALERT message
async def test_create_sos_rate_limit():       # 11th request in 1 min returns 429
async def test_get_sos_history():             # returns list of events
async def test_resolve_sos():                 # status changes to "resolved"
async def test_create_sos_unauthenticated():  # returns 401
```

### `tests/test_location.py`
```python
async def test_update_location():             # returns 200
async def test_update_location_broadcasts_ws(): # WS receives LOCATION_UPDATE
async def test_get_latest_location():         # returns most recent snapshot
async def test_get_latest_location_not_found(): # returns 404 if no snapshots
async def test_cleanup_old_snapshots():       # old records deleted, new kept
```

---

## Build & Run Commands

```bash
# From repo root — starts everything
docker compose up -d

# View backend logs
docker compose logs -f backend

# Run migrations manually (if needed)
docker compose exec backend alembic upgrade head

# Run tests
docker compose exec backend pytest tests/ -v --asyncio-mode=auto

# Test the health endpoint
curl http://localhost:8000/health
# Expected: {"status": "ok", "version": "1.0.0"}

# Test SOS endpoint (replace TOKEN with a real JWT)
curl -X POST http://localhost:8000/api/v1/sos \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"latitude": 19.0760, "longitude": 72.8777, "incident_type": "TEST"}'
```

---

## Phase 1 Completion Checklist

Before finishing this session, verify all of these:

- [ ] `docker compose up` starts all 3 services without errors
- [ ] `GET /health` returns 200
- [ ] `alembic upgrade head` creates all 5 tables
- [ ] `POST /auth/send-otp` with valid phone returns 200
- [ ] `POST /auth/verify-otp` with otp "123456" in DEBUG mode returns JWT
- [ ] `POST /sos` with valid JWT returns 201
- [ ] WebSocket at `/ws/{rider_id}` accepts connection and receives SOS_ALERT
- [ ] `POST /location/update` returns 200 and broadcasts LOCATION_UPDATE via WS
- [ ] Rate limiting works (429 on 6th OTP request)
- [ ] All pytest tests pass
- [ ] `.env.example` has all variables used in code
- [ ] No hardcoded credentials anywhere in code

---

*End of Phase 1 — Backend*
*Next: Run PHASE_2_dashboard.md in a new Claude Code session*
