# GuardianLink Deployment Guide

This guide covers every deployment path. Start with Section 1 (Firebase) regardless of which hosting option you choose.

---

## Section 1: Firebase Project Setup (Required First)

Firebase provides phone OTP authentication for both the Android app and the web dashboard. Complete this before anything else.

**Step 1.** Go to [console.firebase.google.com](https://console.firebase.google.com) and click **Add project**.
- Project name: `guardianlink`
- Disable Google Analytics (not needed)
- Click **Create project**

**Step 2.** Enable Phone Authentication:
- Left sidebar → **Authentication** → **Sign-in method** tab
- Click **Phone** → Enable toggle → **Save**

**Step 3.** Get the Android config file:
- Left sidebar → **Project Settings** (gear icon) → **General** tab
- Scroll to **Your apps** → Click **Add app** → Android icon
- Package name: `app.guardianlink`
- Download `google-services.json`
- Place it at: `android/app/google-services.json`

**Step 4.** Get the backend service account key:
- Left sidebar → **Project Settings** → **Service accounts** tab
- Click **Generate new private key** → **Generate key**
- Save the downloaded JSON file as: `backend/firebase-credentials.json`
- **Never commit this file** — it's in `.gitignore`

**Step 5.** Set the project ID in your backend config:
- Open `backend/.env`
- Set `FIREBASE_PROJECT_ID=your-project-id` (visible in Project Settings → General)

---

## Section 2: Deploy Backend to Railway (Recommended — Free Tier)

Railway gives you PostgreSQL, Redis, and Python hosting on a free tier sufficient for development and small production use.

**Step 1.** Create an account at [railway.app](https://railway.app) (free, no credit card required for hobby tier).

**Step 2.** Create a new project:
- Click **New Project** → **Deploy from GitHub repo**
- Connect your GitHub account → Select the `guardianlink` repo
- Set **Root directory** to `backend/`

**Step 3.** Add PostgreSQL:
- In your project dashboard → **Add Service** → **Database** → **PostgreSQL**
- Railway auto-creates the database and sets `DATABASE_URL` in env vars

**Step 4.** Add Redis:
- **Add Service** → **Database** → **Redis**
- Railway auto-sets `REDIS_URL`

**Step 5.** Set all remaining environment variables:
- Click your backend service → **Variables** tab
- Add every variable from `backend/.env.example` that's not already set:
  ```
  SECRET_KEY=<generate: python -c "import secrets; print(secrets.token_hex(32))">
  JWT_SECRET_KEY=<generate another random 32-char hex>
  DEBUG=False
  FIREBASE_PROJECT_ID=your-project-id
  FIREBASE_CREDENTIALS_PATH=./firebase-credentials.json
  ALLOWED_ORIGINS=http://localhost:5173,https://your-dashboard.vercel.app
  ```

**Step 6.** Upload the Firebase credentials file:
- Railway doesn't support file uploads directly — use a secret or mount
- Option A (simpler): Set `FIREBASE_CREDENTIALS_JSON` env var with the entire JSON content as a single-line string, then update `backend/app/main.py` to read from env if the file doesn't exist
- Option B: Use Railway volumes (paid feature) to mount the credentials file

**Step 7.** Railway auto-deploys on every git push. The Dockerfile CMD runs `alembic upgrade head` before starting the server.

**Step 8.** Set a custom domain:
- Railway service → **Settings** → **Domains** → **Add custom domain**
- Add `api.yourdomain.com` → Update your DNS A record
- Update `ALLOWED_ORIGINS` to include your Vercel dashboard URL

---

## Section 3: Deploy Dashboard to Vercel (Free)

**Step 1.** Push your code to GitHub (if not already done).

**Step 2.** Go to [vercel.com](https://vercel.com) → **New Project** → **Import Git Repository**.
- Select the `guardianlink` repo
- Set **Root Directory** to `dashboard/`
- Framework preset: Vite (auto-detected)

**Step 3.** Set build settings:
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

**Step 4.** Add environment variables (Vercel → Project → Settings → Environment Variables):
```
VITE_API_URL=https://api.yourdomain.com
VITE_WS_URL=wss://api.yourdomain.com
VITE_FIREBASE_API_KEY=<from Firebase Project Settings → General → Your apps → Web app>
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
```

**Step 5.** Click **Deploy**. Vercel gives you a URL like `https://guardianlink-xyz.vercel.app`.

**Step 6.** Add the Vercel URL to your backend's `ALLOWED_ORIGINS` env var.

**Step 7.** (Optional) Add a custom domain in Vercel → Project → **Domains**.

---

## Section 4: Build Android APK for Distribution

### Debug APK (for testing)

```bash
cd android
cp local.properties.example local.properties
# Edit local.properties: set sdk.dir to your Android SDK path
# e.g. sdk.dir=C\:\\Users\\YourName\\AppData\\Local\\Android\\Sdk (Windows)
# e.g. sdk.dir=/Users/yourname/Library/Android/sdk (macOS)

# Place your google-services.json in android/app/
cp /path/to/google-services.json app/google-services.json

./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

### Release APK (for distribution)

**Step 1.** Generate a signing keystore (do this once, store it safely):
```bash
keytool -genkey -v -keystore guardianlink-release.jks \
  -alias guardianlink -keyalg RSA -keysize 2048 -validity 10000
# You will be prompted for a password and your name/organisation
```

**Step 2.** Store the keystore securely — **never commit it to git** (`.jks` files are in `.gitignore`).

**Step 3.** Add signing config to `android/app/build.gradle.kts`:
```kotlin
android {
    signingConfigs {
        create("release") {
            storeFile = file("../guardianlink-release.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = "guardianlink"
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}
```

**Step 4.** Build the release APK:
```bash
export KEYSTORE_PASSWORD=your_keystore_password
export KEY_PASSWORD=your_key_password
./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

**Step 5.** Distribute the APK:
- **Direct download:** Upload to GitHub Releases (recommended for open-source)
- **Google Play Store:** Create a developer account at play.google.com/console ($25 one-time fee), create an app listing, upload the APK or AAB (`.aab` via `./gradlew bundleRelease`)

---

## Section 5: Self-Host Everything on a VPS

Use this if you want full control and don't want to depend on Railway/Vercel.

**Step 1.** Get a VPS:
- DigitalOcean Droplet: $6/month (1 vCPU, 1 GB RAM) — sufficient for small deployments
- Hetzner CX11: ~€3/month (cheaper, excellent for EU)
- AWS Lightsail: $3.50/month (US-East)

**Step 2.** SSH into your VPS and install dependencies:
```bash
# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker

# Install Docker Compose plugin
sudo apt-get install -y docker-compose-plugin

# Verify
docker compose version
```

**Step 3.** Clone the repo:
```bash
git clone https://github.com/yourusername/guardianlink.git
cd guardianlink
```

**Step 4.** Configure the backend:
```bash
cp backend/.env.example backend/.env
nano backend/.env
# Fill in all values: DATABASE_URL, REDIS_URL, SECRET_KEY, FIREBASE_PROJECT_ID, etc.
# Also upload firebase-credentials.json to backend/firebase-credentials.json
```

**Step 5.** Start everything:
```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

**Step 6.** Verify the backend is running:
```bash
curl http://localhost:8000/health
# → {"status": "ok", "version": "1.0.0"}
```

**Step 7.** Set up Nginx as a reverse proxy with HTTPS:
```bash
sudo apt-get install -y nginx certbot python3-certbot-nginx

# Create Nginx config
sudo nano /etc/nginx/sites-available/guardianlink
```

Paste this Nginx config:
```nginx
server {
    server_name api.yourdomain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/guardianlink /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Get free SSL certificate
sudo certbot --nginx -d api.yourdomain.com
```

**Step 8.** Deploy the dashboard:
```bash
# On your local machine
cd dashboard
cp .env.example .env.local
# Edit .env.local with your VPS API URL
npm run build

# Upload dist/ to VPS
scp -r dist/ user@your-vps-ip:/var/www/guardianlink/
```

On the VPS, add an Nginx server block for the dashboard:
```nginx
server {
    server_name yourdomain.com;
    root /var/www/guardianlink;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
}
```

```bash
sudo certbot --nginx -d yourdomain.com
```

---

## Updating a Live Deployment

### Backend on Railway
Railway auto-deploys on git push to `main`. No manual steps needed.

### Backend on VPS
```bash
cd guardianlink
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build backend
```

### Dashboard on Vercel
Vercel auto-deploys on git push to `main`. No manual steps needed.

### Dashboard on VPS
```bash
# Local machine
cd dashboard && npm run build
scp -r dist/ user@your-vps-ip:/var/www/guardianlink/
```

### Android APK
Build a new release APK and upload to GitHub Releases or Play Store.

---

## Environment Variables Reference

### `backend/.env`

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | Yes | 32-char random hex. Used for session signing. |
| `JWT_SECRET_KEY` | Yes | 32-char random hex. Signs JWT tokens. |
| `JWT_ALGORITHM` | Yes | `HS256` |
| `JWT_EXPIRE_MINUTES` | Yes | `43200` (30 days) |
| `DATABASE_URL` | Yes | `postgresql+asyncpg://user:pass@host:5432/dbname` |
| `REDIS_URL` | Yes | `redis://host:6379/0` |
| `FIREBASE_PROJECT_ID` | Yes | From Firebase Project Settings |
| `FIREBASE_CREDENTIALS_PATH` | Yes | Path to service account JSON file |
| `ALLOWED_ORIGINS` | Yes | Comma-separated CORS origins |
| `DEBUG` | No | `False` in production |

### `dashboard/.env.local`

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | Backend base URL, no trailing slash |
| `VITE_WS_URL` | Yes | WebSocket URL (ws:// or wss://) |
| `VITE_FIREBASE_API_KEY` | Yes | From Firebase Web App config |
| `VITE_FIREBASE_AUTH_DOMAIN` | Yes | `your-project.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |

### `android/local.properties`

| Variable | Required | Description |
|---|---|---|
| `sdk.dir` | Yes | Absolute path to Android SDK |
| `BACKEND_BASE_URL` | No | Defaults to `http://10.0.2.2:8000` (emulator localhost) |
