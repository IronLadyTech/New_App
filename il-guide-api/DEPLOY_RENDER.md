# Deploy il-guide-api on Render (WhatsApp / WATI OTP)

Use this if you do not see **il-guide-api** in the Render dashboard yet.

## 1. Push latest code to GitHub

Render builds from `https://github.com/IronLadyTech/New_App`. Commit and push the `il-guide-api` folder (including WATI OTP changes) before deploying.

## 2. Create the web service

1. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Web Service**.
2. Connect **GitHub** → repository **IronLadyTech/New_App**.
3. Settings:

| Field | Value |
|-------|--------|
| **Name** | `il-guide-api` |
| **Root Directory** | `il-guide-api` |
| **Runtime** | Python 3 |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Plan** | Free (or paid if you need always-on) |

4. **Advanced** → Health Check Path: `/health`
5. Create Web Service (first deploy may fail until env vars are set — that is OK).

## 3. Environment variables

In the service → **Environment** → add:

| Key | Value |
|-----|--------|
| `OTP_PROVIDER` | `wati` |
| `WATI_API_HOST` | `https://live-mt-server.wati.io` |
| `WATI_API_TOKEN` | From WATI → API (secret) |
| `WATI_OTP_TEMPLATE` | `appotp` |
| `WATI_OTP_PARAM_NAMES` | `{{1}}` |
| `WATI_TENANT_ID` | `113236` |
| `IL_GUIDE_API_KEY` | Long random string (copy for Expo below) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Firebase Console → Project **lmsironlady** → Settings → Service accounts → Generate key → paste **entire JSON on one line** |
| `CORS_ORIGINS` | `*` |
| `OPENAI_API_KEY` | Optional (IL Guide whisper LLM; OTP does not need it) |

Save → Render redeploys.

## 4. Verify

Open `https://<your-service-name>.onrender.com/health`

Expect: `"whatsappOtp": true`, `"otpProvider": "wati"`.

## 5. Point the Expo app

EAS **preview** environment (or `.env`):

- `EXPO_PUBLIC_IL_GUIDE_API_URL=https://<your-service-name>.onrender.com`
- `EXPO_PUBLIC_IL_GUIDE_API_KEY` = same as `IL_GUIDE_API_KEY`
- `EXPO_PUBLIC_PHONE_OTP=whatsapp`
- `EXPO_PUBLIC_WHATSAPP_OTP=true`

Then: `npm run ota -- "WhatsApp login"`.

## Optional: Blueprint

**New +** → **Blueprint** → same repo → Render reads `/render.yaml` at repo root and can create `il-guide-api` for you. You still must enter `WATI_API_TOKEN` and `FIREBASE_SERVICE_ACCOUNT_JSON` in the dashboard.