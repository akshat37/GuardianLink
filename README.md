# GuardianLink

> Open-source safety & SOS app for gig delivery riders in India.
> Free forever. Works offline. Transparent code.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Android](https://img.shields.io/badge/Android-9%2B-green.svg)](android/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688.svg)](backend/)
[![React](https://img.shields.io/badge/Dashboard-React-61DAFB.svg)](dashboard/)

---

## What it does

GuardianLink gives gig delivery riders a one-tap SOS button that always works —
even without internet. When a rider taps SOS, the app immediately sends an SMS
to every saved family contact using the phone's own SMS capability (no server
required). If the internet is available, it simultaneously updates a live family
dashboard showing the rider's exact location on a map.

**Core features:**
- 🚨 One-tap SOS with 3-second confirmation countdown
- 📍 Real-time GPS location sharing (every 2 minutes while on shift)
- 📱 SMS fallback — works in dead zones, no internet required
- 🗺️ Family web dashboard with live Leaflet map
- ⏱️ 10-minute check-in timer with auto-follow-up SMS
- 🔒 Open-source — you can read and audit every line of code
- 🇮🇳 India-first: Hindi support, Indian phone number format, free on Indian SIM plans

---

## Architecture

GuardianLink has three components:

```
[Android Rider App] ──HTTP/WS──► [FastAPI Backend] ──WS──► [Family Web Dashboard]
       │                                  │
       └──── SMS (no internet) ──────────►└──────────────────────────────────────►
             via SmsManager                    PostgreSQL + Redis
```

| Component | Technology | Purpose |
|---|---|---|
| Android App | Kotlin + Jetpack Compose | Rider-facing: SOS, GPS, SMS |
| Backend | FastAPI + PostgreSQL + Redis | Auth, SOS storage, real-time relay |
| Dashboard | React + Leaflet + WebSocket | Family-facing: live map, alerts |

---

## Quick Start

### Option A: Backend only (for dashboard dev)

Prerequisites: Docker Desktop, Node.js 20+

```bash
git clone https://github.com/yourusername/guardianlink.git
cd guardianlink

# 1. Start backend + database
cp backend/.env.example backend/.env
# Edit backend/.env — see docs/deployment.md for Firebase setup
docker compose up -d

# 2. Verify backend is running
curl http://localhost:8000/health
# → {"status": "ok", "version": "1.0.0"}

# 3. Start family dashboard
cd dashboard
cp .env.example .env.local
# Edit .env.local with your Firebase credentials
npm install && npm run dev
# → http://localhost:5173
```
To restart the stack anytime:

1. cd c:\Users\Akshat\Projects\GuardianLink
2. docker compose up -d        # backend + DB + Redis
3. cd dashboard && npm run dev  # dashboard at localhost:5173

### Option B: Full stack including Android

After the above, open Android Studio:
- File → Open → select `guardianlink/android/`
- Copy your Firebase `google-services.json` into `android/app/`
- Edit `android/local.properties`: set `BACKEND_BASE_URL=http://10.0.2.2:8000`
- Run on emulator (API 28+) or physical device

---

## Screenshots

> Screenshots coming soon — contributions welcome!
> See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add screenshots.

---

## Documentation

| Doc | Description |
|---|---|
| [Architecture](docs/architecture.md) | System design, data flow diagrams |
| [API Reference](docs/api-reference.md) | All backend endpoints |
| [Deployment Guide](docs/deployment.md) | How to deploy to production |
| [Contributing](CONTRIBUTING.md) | How to contribute |

---

## Contributing

We welcome contributions! See [CONTRIBUTING.md](CONTRIBUTING.md) for:
- Development setup
- Code style guide
- How to run tests
- Good first issues

---

## License

MIT License — see [LICENSE](LICENSE). Free to use, modify, and distribute.

---

## Support

- 🐛 **Bug reports**: [GitHub Issues](https://github.com/yourusername/guardianlink/issues)
- 💡 **Feature requests**: [GitHub Discussions](https://github.com/yourusername/guardianlink/discussions)
- 🔐 **Security issues**: email guardianlink-security@example.com (do not open public issues)
