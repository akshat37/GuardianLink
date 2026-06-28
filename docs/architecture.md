# GuardianLink — System Architecture

## Overview

GuardianLink is a three-component system designed around one principle:
**the SMS must fire even if everything else fails.**

```
┌──────────────────────────────────────────────────────────────────────┐
│                     GuardianLink System                              │
│                                                                      │
│  ┌─────────────┐   HTTP POST /sos   ┌─────────────────────────────┐ │
│  │  Android    │──────────────────► │      FastAPI Backend         │ │
│  │  Rider App  │                    │  ┌──────────┐ ┌───────────┐ │ │
│  │  (Kotlin)   │◄─── JWT token ─────│  │PostgreSQL│ │   Redis   │ │ │
│  └──────┬──────┘                    │  └──────────┘ └───────────┘ │ │
│         │                           └────────────┬────────────────┘ │
│         │ SMS (via SmsManager)                   │ WebSocket         │
│         │ NO INTERNET REQUIRED                   ▼                  │
│         │                           ┌─────────────────────────────┐ │
│         └──────────────────────────►│   Family Web Dashboard       │ │
│           (direct, carrier network) │   (React + Leaflet)          │ │
│                                     └─────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

## SOS Data Flow — Online Scenario

```
T+0.0s  Rider taps SOS button
T+0.1s  3-second countdown starts (can cancel)
T+3.1s  Countdown ends, TriggerSosUseCase.execute() called
T+3.2s  GetLocationUseCase fetches GPS coords (5-second timeout)
T+3.3s  SendSmsUseCase reads contacts from Room DB (no network)
T+3.4s  SmsManager.sendMultipartTextMessage() called for each contact
T+3.5s  SMS delivered to carrier network → family receives within 5-30s
T+3.6s  HTTP POST /api/v1/sos sent to backend (parallel with SMS)
T+3.8s  Backend stores SOS in PostgreSQL
T+3.9s  Backend broadcasts SOS_ALERT via WebSocket to family dashboard
T+4.0s  Family dashboard shows red SOS banner + plays alert sound
T+4.5s  Family member calls rider + shares location with police
```

## SOS Data Flow — Offline Scenario (Dead Zone)

```
T+0.0s  Rider taps SOS (no internet)
T+3.1s  TriggerSosUseCase.execute() called
T+3.2s  GPS captured (last known location if current unavailable)
T+3.3s  Room DB contacts read (no network needed)
T+3.4s  SMS sent via carrier network → family receives within 5-30s
T+3.6s  HTTP POST attempted → IOException caught silently
T+3.7s  SOS event stored in Room DB with synced=false
T+3.8s  WorkManager job scheduled to sync when internet returns
  ···
T+X.Xs  Internet returns → WorkManager runs → backend synced
T+X.Xs  Dashboard updated retroactively
```

## Database ERD

```
users
├── id (UUID PK)
├── phone (VARCHAR 15, UNIQUE)
├── name (VARCHAR 100)
├── role (rider | family)
├── is_active (BOOL)
└── created_at, updated_at

rider_family_links
├── id (UUID PK)
├── rider_id (FK → users.id)
└── family_id (FK → users.id)

emergency_contacts
├── id (UUID PK)
├── rider_id (FK → users.id)
├── name (VARCHAR 100)
├── phone (VARCHAR 15)
└── relationship (VARCHAR 50)

sos_events
├── id (UUID PK)
├── rider_id (FK → users.id)
├── latitude, longitude (DECIMAL 10,7)
├── incident_type (SOS | CRASH | OVERDUE | TEST)
├── status (active | resolved)
├── device_battery (INT)
├── sms_sent (BOOL)
├── sms_sent_to (TEXT — JSON array)
├── resolved_at (TIMESTAMP)
└── created_at (TIMESTAMP)

location_snapshots
├── id (UUID PK)
├── rider_id (FK → users.id)
├── latitude, longitude (DECIMAL 10,7)
├── accuracy, speed (DECIMAL)
├── battery_level (INT)
└── created_at (TIMESTAMP)
   INDEX: (rider_id, created_at DESC)
```

## Android App Architecture

The Android app follows MVVM + Clean Architecture with three layers:

```
Presentation (Jetpack Compose)
    ↕ StateFlow / collectAsState
ViewModel (Hilt)
    ↕ suspend functions / Flow
Use Cases (domain layer)
    ↕ suspend functions / Flow
Repositories
    ↕ Room DAOs + Retrofit API calls
Data Sources (Room DB, Retrofit, DataStore)
```

**Key architectural invariants:**
- ViewModels never touch Room or Retrofit directly — only through repositories
- Use cases own all business logic — repositories are thin data accessors
- `TriggerSosUseCase` is the only caller of `SendSmsUseCase` and `GetLocationUseCase`
- SMS always fires before any network call (see `TriggerSosUseCase` step ordering)

## Backend Architecture

```
FastAPI app
├── routers/
│   ├── auth.py        — OTP + JWT endpoints
│   ├── users.py       — contacts CRUD
│   ├── sos.py         — SOS create/resolve/history
│   ├── location.py    — location updates
│   └── websocket.py   — real-time family channel
├── services/
│   ├── auth_service.py     — Firebase token verification, JWT creation
│   ├── sos_service.py      — SOS business logic
│   └── location_service.py — location storage
├── models/            — SQLAlchemy async ORM models
├── schemas/           — Pydantic v2 request/response schemas
└── database.py        — async SQLAlchemy engine + session factory
```

**Redis usage:**
- OTP storage: `otp:{phone}` → code, TTL 10 minutes
- Rate limiting: `ratelimit:otp:{phone}` → counter, TTL 1 hour
- WebSocket connection registry: `ws:connections:{rider_id}` → session IDs

## Key Design Decisions

| Decision | Rationale |
|---|---|
| SMS is client-side only | No server dependency for core safety. Works in dead zones. Free on Indian SIMs. |
| SMS fires before HTTP | SMS is the primary SLA. Backend is secondary. Never reversed. |
| Dark theme default | Riders work at night. Dark mode reduces eye strain and battery drain on OLED. |
| Foreground service for GPS | Android kills background services. Foreground service + notification keeps GPS alive. |
| OEM battery optimization prompt | Xiaomi/Samsung/Realme kill background services in 5-10 min without this. |
| OpenStreetMap + Leaflet | Free, no API key, production-grade. Avoids Google Maps billing. |
| Firebase Auth (phone OTP) | 10,000 free OTPs/month. No custom SMS gateway needed for auth. |
| Room DB for contacts | Contacts always available offline. SOS never blocked by network. |
| Min SDK 28 (Android 9) | Covers 95%+ of active Android devices in India (2024). |
| Hilt for DI | Official Google DI framework for Android. Compile-time safe. |
| WorkManager for retry | Survives app restart. Guaranteed delivery when internet returns. |
