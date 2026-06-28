# GuardianLink — Phase 2: Family Web Dashboard
# ==============================================
# READ CLAUDE.md FIRST for full project context.
# This session builds the dashboard/ folder ONLY.
# The backend from Phase 1 must already be running at http://localhost:8000
# Do not touch backend/ or android/ in this session.

---

## Your Goal This Session

Build a fully working React + TypeScript family dashboard that:
1. Builds cleanly with `npm run build` (zero TypeScript errors, zero ESLint errors)
2. Authenticates family members via Firebase phone OTP
3. Shows rider's live location on a Leaflet/OpenStreetMap map
4. Receives SOS alerts in real-time via WebSocket and shows a red alert banner
5. Lets family mark SOS as resolved
6. Shows full SOS history with PDF export
7. Passes all Vitest tests

**Completion check**: `npm run dev` opens at `http://localhost:5173`,
login with a test phone number works, and the dashboard map renders.

---

## Folder Structure to Create

```
guardianlink/
└── dashboard/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tsconfig.node.json
    ├── tailwind.config.ts
    ├── postcss.config.js
    ├── index.html
    ├── .env.example
    ├── .eslintrc.cjs
    ├── public/
    │   └── alert.mp3            ← short beep audio for SOS alert (use a royalty-free tone)
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── env.ts
        ├── lib/
        │   ├── api.ts
        │   ├── websocket.ts
        │   ├── firebase.ts
        │   └── utils.ts
        ├── store/
        │   ├── authStore.ts
        │   ├── riderStore.ts
        │   └── socketStore.ts
        ├── hooks/
        │   ├── useWebSocket.ts
        │   ├── useRiderLocation.ts
        │   └── useSosAlerts.ts
        ├── pages/
        │   ├── Login.tsx
        │   ├── Dashboard.tsx
        │   ├── History.tsx
        │   └── NotFound.tsx
        ├── components/
        │   ├── layout/
        │   │   ├── Header.tsx
        │   │   └── Sidebar.tsx
        │   ├── map/
        │   │   ├── RiderMap.tsx
        │   │   └── LocationMarker.tsx
        │   ├── sos/
        │   │   ├── SosAlertBanner.tsx
        │   │   ├── SosAlertCard.tsx
        │   │   └── ResolveButton.tsx
        │   ├── rider/
        │   │   ├── RiderStatusCard.tsx
        │   │   └── RiderContactInfo.tsx
        │   └── ui/
        │       ├── Button.tsx
        │       ├── Badge.tsx
        │       ├── Card.tsx
        │       └── Spinner.tsx
        ├── types/
        │   ├── sos.ts
        │   ├── location.ts
        │   └── user.ts
        └── tests/
            ├── SosAlertBanner.test.tsx
            ├── useWebSocket.test.ts
            └── api.test.ts
```

---

## `package.json`

Use these exact dependency versions:

```json
{
  "name": "guardianlink-dashboard",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint src --ext ts,tsx --report-unused-disable-directives --max-warnings 0"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.23.1",
    "zustand": "^4.5.2",
    "axios": "^1.7.2",
    "@tanstack/react-query": "^5.40.0",
    "react-leaflet": "^4.2.1",
    "leaflet": "^1.9.4",
    "firebase": "^10.12.2",
    "react-hot-toast": "^2.4.1",
    "lucide-react": "^0.383.0",
    "date-fns": "^3.6.0",
    "jspdf": "^2.5.1",
    "jspdf-autotable": "^3.8.2",
    "clsx": "^2.1.1",
    "tailwind-merge": "^2.3.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@types/leaflet": "^1.9.12",
    "@vitejs/plugin-react": "^4.3.0",
    "vite": "^5.2.13",
    "typescript": "^5.4.5",
    "tailwindcss": "^3.4.4",
    "autoprefixer": "^10.4.19",
    "postcss": "^8.4.38",
    "vitest": "^1.6.0",
    "@vitest/ui": "^1.6.0",
    "@testing-library/react": "^16.0.0",
    "@testing-library/jest-dom": "^6.4.5",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^24.1.0",
    "eslint": "^8.57.0",
    "@typescript-eslint/eslint-plugin": "^7.13.0",
    "@typescript-eslint/parser": "^7.13.0",
    "eslint-plugin-react-hooks": "^4.6.2",
    "eslint-plugin-react-refresh": "^0.4.7",
    "msw": "^2.3.1"
  }
}
```

---

## Environment & Config

### `.env.example`
```env
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### `src/env.ts`
Typed wrapper around `import.meta.env`. Export a `env` object with
all `VITE_*` vars typed as `string`. Throw at startup if any required
var is missing in production.

---

## TypeScript Types

### `src/types/user.ts`
```typescript
export interface User {
  id: string;
  phone: string;
  name: string | null;
  role: 'rider' | 'family';
  created_at: string;
}
```

### `src/types/sos.ts`
```typescript
export type IncidentType = 'SOS' | 'CRASH' | 'OVERDUE' | 'TEST';
export type SosStatus = 'active' | 'resolved';

export interface SosEvent {
  id: string;
  rider_id: string;
  latitude: number;
  longitude: number;
  incident_type: IncidentType;
  status: SosStatus;
  device_battery: number | null;
  sms_sent: boolean;
  created_at: string;
  resolved_at: string | null;
}

export type WsMessageType =
  | 'SOS_ALERT'
  | 'SOS_RESOLVED'
  | 'LOCATION_UPDATE'
  | 'RIDER_ONLINE'
  | 'RIDER_OFFLINE';

export interface WsMessage<T = unknown> {
  type: WsMessageType;
  data: T;
  timestamp: string;
}
```

### `src/types/location.ts`
```typescript
export interface LocationSnapshot {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  battery_level: number | null;
  updated_at: string;
}
```

---

## State Management (Zustand)

### `src/store/authStore.ts`
```typescript
interface AuthState {
  user: User | null;           // current family member
  token: string | null;        // JWT from backend
  riderId: string | null;      // which rider this family is watching
  isAuthenticated: boolean;
  setAuth: (user: User, token: string, riderId: string) => void;
  logout: () => void;
}
// Persist token to localStorage
// On init: read token from localStorage, validate, restore state
```

### `src/store/riderStore.ts`
```typescript
interface RiderState {
  riderName: string | null;
  riderPhone: string | null;
  location: LocationSnapshot | null;
  activeSos: SosEvent | null;       // null if no active SOS
  sosHistory: SosEvent[];
  isOnline: boolean;
  setLocation: (loc: LocationSnapshot) => void;
  setActiveSos: (sos: SosEvent | null) => void;
  setSosHistory: (events: SosEvent[]) => void;
  resolveSos: (sosId: string) => void;
  setOnlineStatus: (online: boolean) => void;
}
```

### `src/store/socketStore.ts`
```typescript
interface SocketState {
  isConnected: boolean;
  isReconnecting: boolean;
  lastMessageAt: string | null;
  setConnected: (v: boolean) => void;
  setReconnecting: (v: boolean) => void;
  setLastMessageAt: (ts: string) => void;
}
```

---

## API Layer

### `src/lib/api.ts`
```typescript
// Axios instance with:
// - baseURL from env.VITE_API_URL + "/api/v1"
// - request interceptor: attach Authorization: Bearer <token> from authStore
// - response interceptor: on 401, clear auth state → redirect to /login

export const api = axios.create({ baseURL: ... });

// Typed API functions (not just raw axios calls):
export const authApi = {
  sendOtp: (phone: string) => api.post('/auth/send-otp', { phone }),
  verifyOtp: (phone: string, otp: string, sessionId: string) =>
    api.post<TokenResponse>('/auth/verify-otp', { phone, otp, session_id: sessionId }),
  getMe: () => api.get<User>('/auth/me'),
};

export const sosApi = {
  getHistory: (page = 1, limit = 20) =>
    api.get<SosEvent[]>('/sos/history', { params: { page, limit } }),
  resolve: (sosId: string) => api.put(`/sos/${sosId}/resolve`),
};

export const locationApi = {
  getLatest: (riderId: string) =>
    api.get<LocationSnapshot>(`/location/latest/${riderId}`),
};
```

### `src/lib/firebase.ts`
```typescript
// Initialise Firebase app with env vars
// Export auth instance
// Export signInWithPhoneNumber helper (wraps Firebase RecaptchaVerifier)
// Export confirmOtp helper
```

### `src/lib/utils.ts`
```typescript
export function formatTimestamp(iso: string): string  // "27 Jun 2024, 11:31 AM"
export function formatCoords(lat: number, lng: number): string  // "19.0760°N, 72.8777°E"
export function getBatteryIcon(level: number | null): string  // "🔋" | "🪫"
export function getGoogleMapsUrl(lat: number, lng: number): string
export function cn(...classes: string[]): string  // clsx + tailwind-merge
```

---

## Hooks

### `src/hooks/useWebSocket.ts`

This is the most critical hook. Implement it completely.

```typescript
export function useWebSocket(riderId: string | null) {
  // 1. Connect to ws://VITE_WS_URL/ws/{riderId}?token=JWT
  // 2. On message: parse JSON, dispatch to riderStore based on type:
  //    - LOCATION_UPDATE → riderStore.setLocation(data)
  //    - SOS_ALERT       → riderStore.setActiveSos(data), play alert.mp3, show browser notification
  //    - SOS_RESOLVED    → riderStore.resolveSos(data.id)
  //    - RIDER_ONLINE    → riderStore.setOnlineStatus(true)
  //    - RIDER_OFFLINE   → riderStore.setOnlineStatus(false)
  // 3. On close: exponential backoff reconnect (1s, 2s, 4s, 8s, max 30s)
  //    Set socketStore.setReconnecting(true) while retrying
  // 4. On open: set socketStore.setConnected(true), reset backoff counter
  // 5. Cleanup on unmount: close WebSocket, clear reconnect timer
  // 6. Return: { isConnected, isReconnecting, lastMessageAt }
}

// Alert sound helper:
function playAlertSound() {
  const audio = new Audio('/alert.mp3');
  audio.volume = 0.8;
  audio.play().catch(() => {}); // catch autoplay policy errors silently
}

// Browser push notification helper:
async function sendBrowserNotification(riderName: string, location: string) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(`🚨 SOS from ${riderName}`, { body: location, icon: '/favicon.ico' });
  } else if (Notification.permission !== 'denied') {
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      new Notification(`🚨 SOS from ${riderName}`, { body: location });
    }
  }
}
```

### `src/hooks/useRiderLocation.ts`
```typescript
export function useRiderLocation(riderId: string | null) {
  // On mount: call locationApi.getLatest(riderId), set in riderStore
  // Also subscribe to LOCATION_UPDATE via riderStore (populated by useWebSocket)
  // Return: { location, isLoading, error }
}
```

### `src/hooks/useSosAlerts.ts`
```typescript
export function useSosAlerts() {
  // Read activeSos and sosHistory from riderStore
  // Provide resolveAlert(sosId) function that calls sosApi.resolve() then riderStore.resolveSos()
  // Return: { activeSos, sosHistory, resolveAlert, isResolving }
}
```

---

## Pages

### `src/pages/Login.tsx`

Layout: centered card on white background. GuardianLink logo/name at top.

Step 1 — Phone input:
- Input field with "+91" prefix label (not editable)
- 10-digit number input (numeric keyboard on mobile)
- "Send OTP" button
- On submit: call `firebase.signInWithPhoneNumber()` with invisible reCAPTCHA
- Show loading spinner while Firebase processes
- On success: show OTP step

Step 2 — OTP input:
- 6 individual single-digit input boxes in a row
- Auto-focus first box on render
- Auto-advance to next box on digit entry
- Auto-submit when 6th digit entered
- "Didn't receive? Resend" link (30-second cooldown)
- On submit: call `firebase.confirmOtp()` → get Firebase ID token
  → call backend `POST /auth/verify-otp` → get JWT → store in authStore
  → redirect to `/dashboard`

Error states:
- Invalid phone: "Enter a valid 10-digit Indian mobile number"
- Wrong OTP: "Incorrect code. Please try again."
- Network error: "Something went wrong. Check your connection."

### `src/pages/Dashboard.tsx`

This is the main page. Two-column layout on desktop (≥768px), single column on mobile.

**Left panel (60% on desktop, full width on mobile):**
- `<RiderMap />` fills the entire panel height
- Minimum height: 400px on mobile, full viewport height minus header on desktop

**Right panel (40% on desktop, full width on mobile):**
Stack these components vertically with gap:
1. `<SosAlertBanner />` — only renders when `activeSos !== null`; has pulsing red animation
2. `<RiderStatusCard />` — name, online status, last seen, battery
3. `<RiderContactInfo />` — phone number with click-to-call button
4. Quick actions section:
   - "View History" link → `/history`
   - "Share with Police" button → generates and downloads PDF incident report
     using jsPDF with: rider name, incident time, GPS coordinates, Google Maps link

On mount:
- Call `locationApi.getLatest(riderId)` to populate initial location
- Call `sosApi.getHistory()` to populate history
- Start `useWebSocket(riderId)` for real-time updates

**Reconnection banner:**
If `socketStore.isReconnecting === true`, show a yellow bar at top:
"⚡ Reconnecting to live updates..."

### `src/pages/History.tsx`

Table with columns: Date/Time | Type | Location | Status | Duration | Actions

- "Type" column: coloured badge (red=SOS, orange=CRASH, grey=TEST, yellow=OVERDUE)
- "Status" column: green "Resolved" or red "Active" badge
- "Duration": time between created_at and resolved_at (or "Ongoing")
- "Actions" column: "View on Map" button → opens Google Maps link in new tab
- Expandable row: click to see full lat/lng, address (reverse geocoded via Nominatim), SMS sent to
- Pagination: show 20 per page, "Load more" button
- "Export PDF" button at top right → exports entire history table via jsPDF-AutoTable

Reverse geocoding (OpenStreetMap Nominatim, free, no key):
```typescript
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const url = `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`;
  const resp = await fetch(url, { headers: { 'User-Agent': 'GuardianLink/1.0' } });
  const data = await resp.json();
  return data.display_name ?? `${lat}, ${lng}`;
}
```
Cache results in a Map to avoid redundant calls.

---

## Components

### `src/components/map/RiderMap.tsx`

```typescript
// Uses react-leaflet MapContainer + TileLayer + Marker + Popup
// OpenStreetMap tiles: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
// Attribution: "© OpenStreetMap contributors"

// Props: none (reads from riderStore)

// Rider marker:
//   - Custom green motorcycle icon (use Leaflet DivIcon with emoji 🏍️ or inline SVG)
//   - Popup: "Rider Name\nLast seen: X min ago\nBattery: 65%"

// SOS marker (when activeSos !== null):
//   - Custom red pulsing circle (CSS animation via DivIcon)
//   - Popup: "🚨 SOS Alert\nTime: 11:31 AM\nType: SOS"

// Map auto-centers on rider location whenever location changes
// Default center: [20.5937, 78.9629] (India center) with zoom 5 if no location yet
// Zoom to 15 when first location arrives

// IMPORTANT: Leaflet CSS must be imported in this component:
// import 'leaflet/dist/leaflet.css';
// Fix Leaflet default icon paths (known Vite issue):
// import L from 'leaflet';
// delete (L.Icon.Default.prototype as any)._getIconUrl;
// L.Icon.Default.mergeOptions({ iconRetinaUrl: ..., iconUrl: ..., shadowUrl: ... });
```

### `src/components/sos/SosAlertBanner.tsx`

```typescript
// Only renders when activeSos !== null
// Full-width red banner pinned to top of right panel
// Content:
//   🚨 SOS ALERT — [incident_type] — [formatted time]
//   📍 [Google Maps link text] → opens maps link
//   [Call Rider] button (tel: link)
//   [Mark as Resolved] button → calls resolveAlert()

// Styling:
//   background: #D32F2F
//   text: white
//   pulsing border animation (CSS keyframes: opacity 1→0.6→1, 2s loop)
//   box-shadow: 0 0 20px rgba(211, 47, 47, 0.5)
```

### `src/components/rider/RiderStatusCard.tsx`

```typescript
// Shows:
//   Rider name (from riderStore.riderName)
//   Online/offline status dot (green/grey) + label
//   "Last seen: X minutes ago" (use date-fns formatDistanceToNow)
//   Battery level:
//     > 50%: green battery icon
//     20-50%: amber battery icon
//     < 20%: red battery icon + "Low battery" text
//     null: "Battery unknown"
```

### `src/components/rider/RiderContactInfo.tsx`

```typescript
// Shows rider's phone number
// "Call Rider" button: <a href="tel:+91XXXXXXXXXX">
//   Styled as a green button (not just a link)
//   Icon: phone icon from lucide-react
```

### `src/components/ui/` — Build these 4 UI primitives:

**`Button.tsx`**: variants `primary` (red bg), `secondary` (grey bg), `ghost`, `danger`.
Accept `loading` boolean prop that shows spinner and disables the button.

**`Badge.tsx`**: variants `success` (green), `danger` (red), `warning` (amber), `neutral` (grey).
Small pill-shaped label.

**`Card.tsx`**: white card with border, rounded corners, padding. Accept `title` prop for card header.

**`Spinner.tsx`**: circular CSS spinner, sizes `sm | md | lg`.

---

## Auth Guard

### `src/App.tsx`

```typescript
// Routes:
//   /login     → <Login />  (public)
//   /dashboard → <Dashboard /> (protected)
//   /history   → <History />  (protected)
//   *          → <NotFound />

// ProtectedRoute component:
//   If authStore.isAuthenticated → render children
//   Else → redirect to /login

// On app init:
//   Read token from localStorage
//   Call GET /auth/me to verify token is still valid
//   If valid → restore auth state
//   If 401 → clear localStorage, show login
```

---

## Tailwind Configuration

### `tailwind.config.ts`
```typescript
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        danger: {
          DEFAULT: '#D32F2F',
          light: '#EF5350',
          dark: '#B71C1C',
        },
        safe: {
          DEFAULT: '#388E3C',
          light: '#4CAF50',
        },
      },
      animation: {
        pulse_sos: 'pulse_sos 2s ease-in-out infinite',
      },
      keyframes: {
        pulse_sos: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
};
```

---

## Tests

### `src/tests/SosAlertBanner.test.tsx`
```typescript
// Test 1: renders when activeSos is not null
//   render <SosAlertBanner /> with riderStore.activeSos = mockSosEvent
//   expect screen.getByText(/SOS ALERT/i) to be in document

// Test 2: does NOT render when activeSos is null
//   render with riderStore.activeSos = null
//   expect SOS ALERT text NOT to be in document

// Test 3: "Mark as Resolved" button calls resolveAlert
//   mock useSosAlerts hook
//   click "Mark as Resolved"
//   expect resolveAlert to have been called with correct sosId

// Test 4: "Call Rider" renders correct tel: href
//   expect anchor href to equal "tel:+919876543210"
```

### `src/tests/useWebSocket.test.ts`
```typescript
// Use a mock WebSocket class (set window.WebSocket = MockWebSocket before each test)

// Test 1: connects on mount with correct URL
//   renderHook(() => useWebSocket('rider-123'))
//   expect MockWebSocket to have been called with correct ws:// URL

// Test 2: LOCATION_UPDATE message updates riderStore
//   simulate ws.onmessage with LOCATION_UPDATE payload
//   expect riderStore.location to equal the data

// Test 3: SOS_ALERT message sets activeSos in riderStore
//   simulate SOS_ALERT message
//   expect riderStore.activeSos to be set

// Test 4: SOS_RESOLVED message clears activeSos
//   set riderStore.activeSos = mockEvent
//   simulate SOS_RESOLVED message
//   expect riderStore.activeSos to be null

// Test 5: reconnects after disconnect (exponential backoff)
//   simulate ws.onclose
//   advanceTimers(1000)
//   expect a new MockWebSocket to have been created
```

### `src/tests/api.test.ts`
```typescript
// Use msw (Mock Service Worker) to intercept HTTP requests

// Test 1: authApi.sendOtp sends correct payload
//   mock POST /api/v1/auth/send-otp → 200 { message: "OTP sent" }
//   call authApi.sendOtp("+919876543210")
//   expect request body to have phone: "+919876543210"

// Test 2: sosApi.getHistory returns list
//   mock GET /api/v1/sos/history → 200 [mockSosEvent]
//   call sosApi.getHistory()
//   expect result.data to have length 1

// Test 3: api interceptor attaches auth header
//   set authStore.token = "test-jwt"
//   make any api call
//   expect request headers to have Authorization: "Bearer test-jwt"

// Test 4: api interceptor redirects on 401
//   mock any endpoint → 401
//   make api call
//   expect authStore.logout to have been called
```

---

## Build & Run Commands

```bash
cd dashboard

# Install dependencies
npm install

# Copy env file and fill in your values
cp .env.example .env.local

# Development server (requires backend running at localhost:8000)
npm run dev
# Opens at http://localhost:5173

# Production build
npm run build
# Output: dist/ folder

# Run tests
npm run test

# Lint
npm run lint

# Preview production build locally
npm run preview
```

---

## Phase 2 Completion Checklist

Before finishing this session, verify all of these:

- [ ] `npm run build` completes with zero TypeScript errors
- [ ] `npm run lint` passes with zero warnings
- [ ] `npm run test` — all tests pass
- [ ] Login page renders at `/login`; phone input shows +91 prefix
- [ ] OTP step appears after phone submit
- [ ] After login, `/dashboard` renders with Leaflet map
- [ ] Map shows OpenStreetMap tiles (not a blank grey box)
- [ ] `RiderStatusCard` renders with online/offline status
- [ ] `SosAlertBanner` is hidden when no active SOS
- [ ] `SosAlertBanner` appears and pulses when mock SOS event is in store
- [ ] WebSocket hook connects to `ws://localhost:8000/ws/{riderId}`
- [ ] WebSocket reconnects automatically on disconnect
- [ ] `/history` page renders table of SOS events
- [ ] "Export PDF" in history generates a downloadable file
- [ ] All Zustand stores initialise without errors
- [ ] Auth guard redirects unauthenticated users to `/login`
- [ ] `.env.example` matches all env vars used in code

---

*End of Phase 2 — Family Web Dashboard*
*Next: Run PHASE_3_android.md in a new Claude Code session*
