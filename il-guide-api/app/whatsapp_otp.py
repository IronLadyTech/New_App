"""WhatsApp OTP for app login: send a code (WATI or Meta Cloud API), verify it,
then mint a Firebase custom token so the app can signInWithCustomToken."""

import hashlib
import hmac
import re
import secrets
import threading
import time

import httpx
from fastapi import HTTPException

from .config import settings
from .firebase_admin_client import get_app

CODE_TTL_SECONDS = 300
RESEND_COOLDOWN_SECONDS = 30
MAX_ATTEMPTS = 5
MAX_SENDS_PER_HOUR = 5

# phone -> {hash, expires, attempts, sent_at: [timestamps]}
# In-memory: fine for one instance (Render free). Move to Redis if you scale out.
_store: dict[str, dict] = {}
_lock = threading.Lock()
_secret = secrets.token_bytes(32)


def normalize_phone(raw: str) -> str:
    """Return digits-only E.164 (no '+'), defaulting 10-digit numbers to India."""
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 10:
        digits = "91" + digits
    if not 11 <= len(digits) <= 15:
        raise HTTPException(status_code=400, detail="Enter a valid mobile number.")
    return digits


def _hash(phone: str, code: str) -> str:
    return hmac.new(_secret, f"{phone}:{code}".encode(), hashlib.sha256).hexdigest()


def _wati_api_host() -> str:
    host = (settings.wati_api_host or "").strip().rstrip("/")
    if not host:
        return ""
    # Strip accidental /api suffix or tenant paths users paste from docs
    host = re.sub(r"/api(?:/ext/v\d+)?/?$", "", host, flags=re.I)
    # e.g. https://live-mt-server.wati.io/113236 → host only (tenant is WATI_TENANT_ID)
    host = re.sub(r"/\d{4,}$", "", host)
    return host


def _wati_custom_params(code: str) -> list[dict[str, str]]:
    names = (settings.wati_otp_param_names or "{{1}}").strip()
    return [{"name": n.strip(), "value": code} for n in names.split(",") if n.strip()]


def is_configured() -> bool:
    if settings.effective_otp_provider == "wati":
        return bool(
            settings.wati_api_token.strip()
            and _wati_api_host()
            and settings.resolved_wati_otp_template
        )
    return bool(settings.whatsapp_token and settings.whatsapp_phone_number_id)


def otp_provider_label() -> str:
    return settings.effective_otp_provider


async def _send_meta(phone: str, code: str) -> None:
    url = (
        f"https://graph.facebook.com/{settings.whatsapp_api_version}/"
        f"{settings.whatsapp_phone_number_id}/messages"
    )
    payload = {
        "messaging_product": "whatsapp",
        "to": phone,
        "type": "template",
        "template": {
            "name": settings.whatsapp_otp_template,
            "language": {"code": settings.whatsapp_otp_language},
            "components": [
                {"type": "body", "parameters": [{"type": "text", "text": code}]},
                {
                    "type": "button",
                    "sub_type": "url",
                    "index": "0",
                    "parameters": [{"type": "text", "text": code}],
                },
            ],
        },
    }
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.post(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {settings.whatsapp_token}"},
        )
    if res.status_code >= 400:
        try:
            err = res.json().get("error", {})
        except ValueError:
            err = {}
        print(f"Meta WhatsApp send failed {res.status_code}: {err or res.text}")
        raise HTTPException(
            status_code=502,
            detail="Could not send the WhatsApp code. Check the number has WhatsApp.",
        )


def _wati_send_failed(res: httpx.Response, data: dict | None) -> bool:
    if res.status_code >= 400:
        return True
    if not isinstance(data, dict):
        return True
    if data.get("success") is False:
        return True
    err = data.get("error")
    if err:
        return True
    recipients = data.get("recipients")
    if isinstance(recipients, list):
        for item in recipients:
            if isinstance(item, dict) and item.get("error"):
                return True
    return False


async def _post_wati_v3(phone: str, code: str) -> tuple[httpx.Response, dict | None]:
    host = _wati_api_host()
    url = f"{host}/api/ext/v3/messageTemplates/send"
    payload: dict = {
        "template_name": settings.resolved_wati_otp_template,
        "broadcast_name": settings.wati_otp_broadcast_name,
        "recipients": [
            {
                "target": phone,
                "local_message_id": f"login-otp-{phone}",
                "custom_params": _wati_custom_params(code),
            }
        ],
    }
    channel = (settings.wati_channel or "").strip()
    if channel:
        payload["channel"] = channel
    headers = {
        "Authorization": f"Bearer {settings.wati_api_token.strip()}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.post(url, json=payload, headers=headers)
    try:
        data = res.json()
    except ValueError:
        data = None
    return res, data


async def _send_wati_v1(phone: str, code: str) -> None:
    tenant = (settings.wati_tenant_id or "").strip().strip("/")
    host = _wati_api_host()
    if not tenant:
        raise HTTPException(status_code=503, detail="WhatsApp OTP is not configured.")
    url = f"{host}/{tenant}/api/v1/sendTemplateMessage"
    params = {"whatsappNumber": phone}
    body = {
        "template_name": settings.resolved_wati_otp_template,
        "broadcast_name": settings.wati_otp_broadcast_name,
        "parameters": _wati_custom_params(code),
    }
    headers = {
        "Authorization": f"Bearer {settings.wati_api_token.strip()}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=20) as client:
        res = await client.post(url, params=params, json=body, headers=headers)
    try:
        data = res.json()
    except ValueError:
        data = None
    if _wati_send_failed(res, data):
        print(f"WATI v1 send failed {res.status_code}: {data or res.text}")
        raise HTTPException(
            status_code=502,
            detail="Could not send the WhatsApp code. Check the number has WhatsApp.",
        )


async def _send_wati(phone: str, code: str) -> None:
    tenant = (settings.wati_tenant_id or "").strip()
    try:
        res, data = await _post_wati_v3(phone, code)
    except httpx.HTTPError as exc:
        print(f"WATI v3 transport error: {exc}")
        if tenant:
            await _send_wati_v1(phone, code)
            return
        raise HTTPException(
            status_code=502,
            detail="Could not send the WhatsApp code. Check the number has WhatsApp.",
        ) from exc

    if not _wati_send_failed(res, data):
        return
    if res.status_code in (404, 405) and tenant:
        await _send_wati_v1(phone, code)
        return
    print(f"WATI v3 send failed {res.status_code}: {data or res.text}")
    raise HTTPException(
        status_code=502,
        detail="Could not send the WhatsApp code. Check the number has WhatsApp.",
    )


async def _send_template(phone: str, code: str) -> None:
    if settings.effective_otp_provider == "wati":
        await _send_wati(phone, code)
    else:
        await _send_meta(phone, code)


async def send_otp(raw_phone: str) -> dict:
    if not is_configured():
        raise HTTPException(status_code=503, detail="WhatsApp OTP is not configured.")
    phone = normalize_phone(raw_phone)
    now = time.time()

    with _lock:
        entry = _store.get(phone) or {"sent_at": []}
        sent_at = [t for t in entry["sent_at"] if now - t < 3600]
        if sent_at and now - sent_at[-1] < RESEND_COOLDOWN_SECONDS:
            wait = int(RESEND_COOLDOWN_SECONDS - (now - sent_at[-1])) + 1
            raise HTTPException(status_code=429, detail=f"Wait {wait}s before resending.")
        if len(sent_at) >= MAX_SENDS_PER_HOUR:
            raise HTTPException(status_code=429, detail="Too many codes. Try again later.")

        code = f"{secrets.randbelow(1_000_000):06d}"
        _store[phone] = {
            "hash": _hash(phone, code),
            "expires": now + CODE_TTL_SECONDS,
            "attempts": 0,
            "sent_at": sent_at + [now],
        }

    await _send_template(phone, code)
    return {"sent": True, "expiresIn": CODE_TTL_SECONDS, "resendIn": RESEND_COOLDOWN_SECONDS}


def _firebase_custom_token(phone: str) -> str:
    from firebase_admin import auth as fb_auth

    if get_app() is None:
        raise HTTPException(status_code=503, detail="Firebase admin is not configured.")

    e164 = f"+{phone}"
    try:
        user = fb_auth.get_user_by_phone_number(e164)
    except fb_auth.UserNotFoundError:
        user = fb_auth.create_user(phone_number=e164)
    token = fb_auth.create_custom_token(user.uid)
    return token.decode() if isinstance(token, bytes) else token


def verify_otp(raw_phone: str, code: str) -> dict:
    phone = normalize_phone(raw_phone)
    code = re.sub(r"\D", "", code or "")
    now = time.time()

    with _lock:
        entry = _store.get(phone)
        if not entry or "hash" not in entry or now > entry["expires"]:
            raise HTTPException(status_code=400, detail="Code expired. Request a new one.")
        if entry["attempts"] >= MAX_ATTEMPTS:
            raise HTTPException(status_code=429, detail="Too many attempts. Request a new code.")
        entry["attempts"] += 1
        if not hmac.compare_digest(entry["hash"], _hash(phone, code)):
            raise HTTPException(status_code=400, detail="That code is not right.")
        _store[phone] = {"sent_at": entry["sent_at"]}

    return {"verified": True, "token": _firebase_custom_token(phone)}