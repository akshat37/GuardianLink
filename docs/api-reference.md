# GuardianLink API Reference

Base URL: `http://localhost:8000` (local) / `https://api.guardianlink.app` (production)

All endpoints are prefixed with `/api/v1/`.

---

## Authentication

GuardianLink uses JWT bearer tokens. After verifying your phone OTP, you receive an `access_token`. Include it in every subsequent request:

```
Authorization: Bearer <access_token>
```

Tokens expire after 30 days (`JWT_EXPIRE_MINUTES=43200`). Re-authenticate via the OTP flow when expired.

**Phone number format:** All phone numbers must be in E.164 format: `+91XXXXXXXXXX` (10-digit Indian mobile number with country code). The app prepends `+91` automatically; API callers must include it.

---

## Rate Limiting

| Endpoint | Limit |
|---|---|
| `POST /auth/send-otp` | 5 requests per phone per hour |
| `POST /sos` | 10 requests per user per minute |
| All other endpoints | No hard rate limit (auth required) |

Exceeding the limit returns `HTTP 429 Too Many Requests`.

---

## Endpoints

### POST /api/v1/auth/send-otp

Triggers a Firebase phone OTP to the given number.

**Request body:**
```json
{
  "phone": "+919876543210"
}
```

| Field | Type | Required | Validation |
|---|---|---|---|
| `phone` | string | Yes | E.164 format, must start with `+91` |

**Response `200 OK`:**
```json
{
  "message": "OTP sent successfully"
}
```

**Error responses:**
- `400` — Invalid phone format
- `429` — Rate limit exceeded (5/hour per phone)

---

### POST /api/v1/auth/verify-otp

Verifies the Firebase OTP and returns a JWT token.

**Request body:**
```json
{
  "phone": "+919876543210",
  "otp": "123456",
  "firebaseToken": "eyJhbGciOiJSUzI1NiIs..."
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `phone` | string | Yes | Same number used in send-otp |
| `otp` | string | Yes | 6-digit code (used for backend logging only) |
| `firebaseToken` | string | Yes | ID token from Firebase `getIdToken()` |

**Response `200 OK`:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

**Error responses:**
- `401` — Firebase token invalid or expired
- `400` — Phone mismatch between token and request

---

### GET /api/v1/auth/me

Returns the currently authenticated user's profile.

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "phone": "+919876543210",
  "name": "Rajesh Kumar",
  "role": "rider",
  "is_active": true,
  "created_at": "2024-06-15T10:30:00Z"
}
```

**Error responses:**
- `401` — Missing or invalid token

---

### GET /api/v1/users/contacts

Returns all emergency contacts for the authenticated rider.

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**
```json
[
  {
    "id": "c1a2b3d4-e5f6-7890-abcd-ef1234567890",
    "name": "Sunita Kumar",
    "phone": "+919123456789",
    "relationship": "Wife"
  },
  {
    "id": "d2e3f4a5-b6c7-8901-bcde-f01234567891",
    "name": "Ramesh Kumar",
    "phone": "+919234567890",
    "relationship": "Father"
  }
]
```

---

### POST /api/v1/users/contacts

Adds a new emergency contact (max 5 per rider).

**Headers:** `Authorization: Bearer <token>`

**Request body:**
```json
{
  "name": "Sunita Kumar",
  "phone": "+919123456789",
  "relationship": "Wife"
}
```

| Field | Type | Required | Validation |
|---|---|---|---|
| `name` | string | Yes | 1–100 characters |
| `phone` | string | Yes | E.164 format |
| `relationship` | string | No | Max 50 characters |

**Response `201 Created`:**
```json
{
  "id": "c1a2b3d4-e5f6-7890-abcd-ef1234567890",
  "name": "Sunita Kumar",
  "phone": "+919123456789",
  "relationship": "Wife"
}
```

**Error responses:**
- `400` — Already have 5 contacts, or invalid phone
- `401` — Unauthorized

---

### PUT /api/v1/users/contacts/{id}

Updates an existing emergency contact.

**Headers:** `Authorization: Bearer <token>`

**Path parameter:** `id` — UUID of the contact

**Request body:** Same as POST (all fields optional for partial update)

**Response `200 OK`:** Updated contact object

**Error responses:**
- `404` — Contact not found or doesn't belong to this rider
- `401` — Unauthorized

---

### DELETE /api/v1/users/contacts/{id}

Deletes an emergency contact.

**Headers:** `Authorization: Bearer <token>`

**Path parameter:** `id` — UUID of the contact

**Response `204 No Content`**

**Error responses:**
- `404` — Contact not found
- `401` — Unauthorized

---

### POST /api/v1/sos

Creates a new SOS event. Stores in DB and broadcasts to family dashboard via WebSocket.

**Headers:** `Authorization: Bearer <token>`

**Request body:**
```json
{
  "latitude": 19.076090,
  "longitude": 72.877426,
  "incident_type": "SOS"
}
```

| Field | Type | Required | Validation |
|---|---|---|---|
| `latitude` | float | Yes | -90 to 90 |
| `longitude` | float | Yes | -180 to 180 |
| `incident_type` | string | Yes | One of: `SOS`, `CRASH`, `OVERDUE`, `TEST` |

**Response `201 Created`:**
```json
{
  "id": "f7e6d5c4-b3a2-1098-7654-321098765432",
  "rider_id": "550e8400-e29b-41d4-a716-446655440000",
  "latitude": 19.076090,
  "longitude": 72.877426,
  "incident_type": "SOS",
  "status": "active",
  "device_battery": null,
  "sms_sent": false,
  "sms_sent_to": null,
  "resolved_at": null,
  "created_at": "2024-06-28T14:32:00Z"
}
```

**Side effects:**
- WebSocket broadcast sent to all connected family members watching this rider's channel

**Error responses:**
- `401` — Unauthorized
- `429` — Rate limit exceeded (10/min)

---

### GET /api/v1/sos/history

Returns the authenticated rider's SOS event history, newest first.

**Headers:** `Authorization: Bearer <token>`

**Response `200 OK`:**
```json
[
  {
    "id": "f7e6d5c4-b3a2-1098-7654-321098765432",
    "latitude": 19.076090,
    "longitude": 72.877426,
    "incident_type": "SOS",
    "status": "resolved",
    "sms_sent": true,
    "resolved_at": "2024-06-28T14:45:00Z",
    "created_at": "2024-06-28T14:32:00Z"
  }
]
```

---

### PUT /api/v1/sos/{id}/resolve

Marks an SOS event as resolved. Broadcasts `SOS_RESOLVED` to dashboard.

**Headers:** `Authorization: Bearer <token>`

**Path parameter:** `id` — UUID of the SOS event

**Response `200 OK`:** Updated SOS event object with `status: "resolved"`

**Error responses:**
- `404` — SOS event not found or doesn't belong to this rider
- `400` — Already resolved

---

### POST /api/v1/location/update

Updates the rider's current GPS location. Called by the Android foreground service every 2 minutes.

**Headers:** `Authorization: Bearer <token>`

**Request body:**
```json
{
  "latitude": 19.076090,
  "longitude": 72.877426,
  "accuracy": 12.5,
  "speed": 8.3,
  "battery_level": 72
}
```

| Field | Type | Required | Notes |
|---|---|---|---|
| `latitude` | float | Yes | |
| `longitude` | float | Yes | |
| `accuracy` | float | No | Metres |
| `speed` | float | No | Metres/second |
| `battery_level` | int | No | 0–100 |

**Response `200 OK`:**
```json
{ "status": "ok" }
```

**Side effects:**
- Stores snapshot in `location_snapshots` table
- Broadcasts `LOCATION_UPDATE` to family dashboard via WebSocket

---

### GET /api/v1/location/latest/{rider_id}

Returns the most recent location snapshot for a rider. Used by the family dashboard on initial load.

**Headers:** `Authorization: Bearer <token>`

**Path parameter:** `rider_id` — UUID of the rider

**Response `200 OK`:**
```json
{
  "rider_id": "550e8400-e29b-41d4-a716-446655440000",
  "latitude": 19.076090,
  "longitude": 72.877426,
  "accuracy": 12.5,
  "speed": 8.3,
  "battery_level": 72,
  "created_at": "2024-06-28T14:30:00Z"
}
```

**Error responses:**
- `404` — No location data for this rider

---

### WS /ws/{rider_id}

WebSocket channel for real-time family dashboard updates. Connect after authenticating:

```
wss://api.guardianlink.app/ws/550e8400-e29b-41d4-a716-446655440000?token=eyJ...
```

**Connection:** Pass JWT as query param `?token=<jwt>`. Connection rejected if token invalid.

**Message envelope (all messages use this format):**
```json
{
  "type": "MESSAGE_TYPE",
  "data": { ... },
  "timestamp": "2024-06-28T14:32:00Z"
}
```

**Message types sent by server:**

#### `SOS_ALERT`
Sent when rider triggers SOS.
```json
{
  "type": "SOS_ALERT",
  "data": {
    "sos_id": "f7e6d5c4-...",
    "rider_id": "550e8400-...",
    "rider_name": "Rajesh Kumar",
    "latitude": 19.076090,
    "longitude": 72.877426,
    "incident_type": "SOS",
    "sms_sent": true
  },
  "timestamp": "2024-06-28T14:32:00Z"
}
```

#### `LOCATION_UPDATE`
Sent every 2 minutes while rider is on shift.
```json
{
  "type": "LOCATION_UPDATE",
  "data": {
    "rider_id": "550e8400-...",
    "latitude": 19.076090,
    "longitude": 72.877426,
    "battery_level": 72,
    "speed": 8.3
  },
  "timestamp": "2024-06-28T14:32:00Z"
}
```

#### `SOS_RESOLVED`
Sent when rider taps "I'm Safe" or family marks resolved.
```json
{
  "type": "SOS_RESOLVED",
  "data": {
    "sos_id": "f7e6d5c4-...",
    "rider_id": "550e8400-...",
    "resolved_at": "2024-06-28T14:45:00Z"
  },
  "timestamp": "2024-06-28T14:45:00Z"
}
```

#### `RIDER_ONLINE` / `RIDER_OFFLINE`
Sent when rider starts or ends shift.
```json
{
  "type": "RIDER_ONLINE",
  "data": { "rider_id": "550e8400-..." },
  "timestamp": "2024-06-28T08:00:00Z"
}
```

---

## Health Check

### GET /health

No authentication required. Used by load balancers and monitoring.

**Response `200 OK`:**
```json
{
  "status": "ok",
  "version": "1.0.0"
}
```
