# GuardianLink — Project Context for Claude Code
# ================================================
# This file is auto-read by Claude Code at every session start.
# It stays in memory throughout the entire build.
# DO NOT build everything at once — wait for phase instructions in chat.
# Tell Claude Code which phase to build in your first message each session.

---

## What You Are Building

**GuardianLink** — a production-ready, open-source safety and SOS application
for gig delivery riders in India. Three components, built in phases:

| Component | Technology | Phase |
|---|---|---|
| Backend REST + WebSocket API | FastAPI + Python + PostgreSQL | Phase 1 |
| Family Web Dashboard | React + TypeScript + Vite + Leaflet | Phase 2 |
| Android Rider App | Kotlin + Jetpack Compose | Phase 3 |
| Docs, Tests, Final Polish | Markdown + pytest + JUnit + Vitest | Phase 4 |

---

## How To Use These Files

There are 5 files in this folder. Each Claude Code session should load ONE phase file:

```
CLAUDE.md            ← Always in memory (this file)
PHASE_1_backend.md   ← Session 1: build backend only
PHASE_2_dashboard.md ← Session 2: build dashboard only
PHASE_3_android.md   ← Session 3: build Android app only
PHASE_4_docs_tests.md← Session 4: write all docs and tests
```

**Start each session by telling Claude Code:**
> "Read PHASE_X_whatever.md and build everything in it. Do not touch other components."

---

## Repository Root Structure

The final repo must look exactly like this:

```
guardianlink/
├── CLAUDE.md                        ← This file (keep in repo root)
├── README.md
├── LICENSE                          ← MIT
├── .gitignore
├── docker-compose.yml               ← Runs backend + postgres + redis
├── docker-compose.prod.yml
├── CONTRIBUTING.md
├── docs/
│   ├── architecture.md
│   ├── api-reference.md
│   └── deployment.md
├── backend/                         ← Phase 1
├── dashboard/                       ← Phase 2
└── android/                         ← Phase 3
```

---

## Core Safety Logic — Never Deviate From This

1. Rider taps SOS → app **always** sends SMS **first** via Android `SmsManager`.
   SMS requires zero internet. It fires even in dead zones.
2. If internet is available, app **also** sends HTTP POST to backend (parallel, non-blocking).
3. Backend broadcasts SOS event to family dashboard via WebSocket.
4. Family dashboard shows live Leaflet map with rider pin + red SOS alert banner.

**The SMS is the primary SLA. The backend is secondary. Never reverse this.**

---

## Tech Stack (Reference)

### Backend
- Python 3.11+, FastAPI, SQLAlchemy 2.0 async, PostgreSQL 15, Alembic
- Redis (rate limiting, OTP TTL), JWT auth, Firebase Auth (phone OTP)
- Docker + Docker Compose for local dev and production

### Dashboard
- React 18, TypeScript, Vite, Zustand, React Router v6
- Leaflet.js + React-Leaflet + OpenStreetMap (free, no API key)
- Tailwind CSS + shadcn/ui, Axios + TanStack Query, Firebase Auth JS SDK
- Hosted on Vercel (free tier)

### Android
- Kotlin, Jetpack Compose, MVVM + Clean Architecture
- Hilt DI, Retrofit 2 + OkHttp, Room DB + DataStore
- `FusedLocationProviderClient` for GPS, `SmsManager` for SMS (built-in, zero dependency)
- `WorkManager` + `ForegroundService` for background tasks
- Min SDK 28 (Android 9), Target SDK 34

---

## Hard Constraints — Never Break These

- **Free forever**: no paid APIs for core features
- **Android only**: no iOS
- **SMS is purely client-side**: `SmsManager` on the device. No Twilio, no MSG91.
- **Open-source**: MIT license, clean code, commented
- **India-first**: English default, Hindi (`hi`) string resources scaffolded
- **Low-end device support**: must run on 2 GB RAM, Android 9 (Redmi, Moto G, Samsung A-series)
- **No placeholders**: every function must have a working implementation
- **Pin all dependency versions**

---

## Shared Environment Variables

### Backend `.env` (created in Phase 1)
```env
SECRET_KEY=your-32-char-random-secret-key
DEBUG=False
ALLOWED_ORIGINS=http://localhost:5173,https://yourdashboard.vercel.app
DATABASE_URL=postgresql+asyncpg://guardianlink:password@localhost:5432/guardianlink_db
REDIS_URL=redis://localhost:6379/0
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json
JWT_SECRET_KEY=another-32-char-secret
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=43200
```

### Dashboard `.env.local` (created in Phase 2)
```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

### Android `local.properties` (created in Phase 3)
```properties
sdk.dir=/Users/yourname/Library/Android/sdk
BACKEND_BASE_URL=http://10.0.2.2:8000
```

---

## Database Schema (Summary)

Five tables. Migrations managed by Alembic.

| Table | Key Columns |
|---|---|
| `users` | id (UUID), phone, name, role (rider/family), is_active |
| `rider_family_links` | rider_id FK, family_id FK — links riders to their family members |
| `emergency_contacts` | rider_id FK, name, phone, relationship |
| `sos_events` | rider_id FK, lat, lng, incident_type, status, sms_sent, sms_sent_to |
| `location_snapshots` | rider_id FK, lat, lng, accuracy, speed, battery_level |

---

## API Endpoints (Summary)

```
POST   /auth/send-otp          → trigger Firebase OTP
POST   /auth/verify-otp        → verify OTP, return JWT
GET    /auth/me                → current user info

GET    /users/contacts         → list emergency contacts
POST   /users/contacts         → add contact
PUT    /users/contacts/{id}    → edit contact
DELETE /users/contacts/{id}    → delete contact

POST   /sos                    → create SOS event + broadcast via WS
GET    /sos/history            → list past SOS events
PUT    /sos/{id}/resolve       → mark SOS as resolved

POST   /location/update        → rider sends location update
GET    /location/latest/{id}   → family fetches rider's latest location

WS     /ws/{rider_id}          → family dashboard real-time channel
```

---

## WebSocket Message Types

All messages use this JSON envelope:
```json
{
  "type": "SOS_ALERT | LOCATION_UPDATE | SOS_RESOLVED | RIDER_ONLINE | RIDER_OFFLINE",
  "data": { ... },
  "timestamp": "ISO-8601"
}
```

---

## UI Colours

| Token | Hex | Used For |
|---|---|---|
| Primary (Android) | `#D32F2F` | SOS button, critical alerts |
| Background (Android) | `#121212` | Dark theme (default) |
| Surface (Android) | `#1E1E1E` | Cards, bottom sheet |
| Safe/Online | `#4CAF50` | "I'm safe", online status |
| Warning | `#FF9800` | Battery low, cautions |
| Dashboard accent | `#D32F2F` | SOS alert banner |

---

## Security Rules (Apply Everywhere)

- Never log GPS coordinates, phone numbers, or JWT tokens
- Rate limit: POST /sos → 10/min per user; POST /auth/send-otp → 5/hour per phone
- CORS: dashboard domain + localhost only
- SQLAlchemy parameterized queries only — no raw SQL with user input
- HTTPS + wss:// in production
- Android: wrap all sensitive logs in `if (BuildConfig.DEBUG)`

---

## Performance Targets

| Metric | Target |
|---|---|
| SOS trigger → SMS sent | < 2 seconds |
| Android cold start | < 2 seconds (Redmi 9, 2GB RAM) |
| SOS HTTP POST | < 1 second on 4G |
| WS update → dashboard render | < 500ms |
| Background GPS battery drain | < 3% per hour |
| APK size | < 15 MB |
| Dashboard initial load | < 3 seconds on 4G |

---

*GuardianLink | MIT License | Open-source safety for gig delivery riders in India*
