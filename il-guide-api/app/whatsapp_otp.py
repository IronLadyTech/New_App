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


_PLACEHOLDER = re.compile(r"\{\{\s*([^{}]+?)\s*\}\}")
# names, and which of those are the expiry-minutes slot rather than the code
_template_cache: dict = {"at": 0.0, "names": None, "minute_names": frozenset()}


def _remember_name(names: list[str], raw: str) -> None:
    name = (raw or "").strip()
    if not name or name in names:
        return
    # Numbered slots are sent as {{1}}. Named slots (otp, name) are sent as stored.
    if name.isdigit():
        name = "{{" + name + "}}"
    if name not in names:
        names.append(name)


def _names_from_mapping(mapping, names: list[str]) -> None:
    if isinstance(mapping, list):
        for item in mapping:
            _names_from_mapping(item, names)
        return
    if not isinstance(mapping, dict):
        return
    for key in ("paramName", "param_name"):
        if isinstance(mapping.get(key), str):
            _remember_name(names, mapping[key])
            return
    index = mapping.get("index")
    if isinstance(index, int):
        _remember_name(names, str(index))


def _names_from_template(template: dict) -> list[str]:
    names: list[str] = []
    for key in ("customParams", "custom_params"):
        items = template.get(key) or []
        if not isinstance(items, list):
            continue
        for item in items:
            if not isinstance(item, dict):
                continue
            raw = item.get("paramName") or item.get("param_name") or item.get("name")
            if isinstance(raw, str):
                _remember_name(names, raw)
    for key in ("bodyOriginal", "body_original", "hsmOriginal", "hsm_original"):
        text = template.get(key)
        if isinstance(text, str):
            for token in _PLACEHOLDER.findall(text):
                _remember_name(names, token)
    header = template.get("header") if isinstance(template.get("header"), dict) else {}
    _names_from_mapping(header.get("headerParamMapping") or header.get("header_param_mapping"), names)
    buttons = template.get("buttons") or []
    if isinstance(buttons, list):
        for button in buttons:
            if not isinstance(button, dict):
                continue
            param = button.get("parameter") if isinstance(button.get("parameter"), dict) else {}
            _names_from_mapping(
                param.get("buttonParamMapping") or param.get("button_param_mapping"),
                names,
            )
            original = param.get("urlOriginal") or param.get("url_original")
            if isinstance(original, str):
                for token in _PLACEHOLDER.findall(original):
                    _remember_name(names, token)
    if not names:
        for key in ("body", "hsm"):
            text = template.get(key)
            if isinstance(text, str):
                for token in _PLACEHOLDER.findall(text):
                    _remember_name(names, token)
    expiry = template.get("includeExpiryTime")
    if expiry is None:
        expiry = template.get("include_expiry_time")
    if expiry and len(names) == 1:
        _remember_name(names, "2")
    return names


def _minute_names(names: list[str], template: dict | None) -> frozenset[str]:
    expiry = False
    if isinstance(template, dict):
        flag = template.get("includeExpiryTime")
        if flag is None:
            flag = template.get("include_expiry_time")
        expiry = bool(flag)
    marked = []
    for name in names:
        key = name.lower().strip("{}")
        if any(word in key for word in ("minute", "expir", "ttl")):
            marked.append(name)
    if expiry and len(names) >= 2 and not marked:
        marked.append(names[-1])
    return frozenset(marked)


def _template_identity(template: dict) -> str:
    raw = template.get("elementName") or template.get("name") or template.get("template_name") or ""
    return str(raw).strip().lower()


def _find_template(templates, want: str) -> dict | None:
    want = want.strip().lower()
    if not isinstance(templates, list):
        return None
    for template in templates:
        if isinstance(template, dict) and _template_identity(template) == want:
            return template
    return None


async def _fetch_otp_template() -> dict | None:
    host = _wati_api_host()
    token = settings.wati_api_token.strip()
    want = settings.resolved_wati_otp_template
    if not host or not token or not want:
        return None
    headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
    async with httpx.AsyncClient(timeout=20) as client:
        for page in range(1, 6):
            try:
                res = await client.get(
                    f"{host}/api/ext/v3/messageTemplates",
                    params={"page_number": page, "page_size": 100},
                    headers=headers,
                )
            except httpx.HTTPError as exc:
                print(f"WATI template lookup failed: {exc}")
                break
            if res.status_code >= 400:
                print(f"WATI template lookup HTTP {res.status_code}")
                break
            try:
                data = res.json()
            except ValueError:
                break
            templates = []
            if isinstance(data, dict):
                templates = data.get("templates") or data.get("messageTemplates") or []
            found = _find_template(templates, want)
            if found:
                return found
            if not isinstance(templates, list) or len(templates) < 100:
                break
        tenant = (settings.wati_tenant_id or "").strip().strip("/")
        if not tenant:
            return None
        try:
            res = await client.get(
                f"{host}/{tenant}/api/v1/getMessageTemplates",
                params={"pageSize": 100, "pageNumber": 1},
                headers=headers,
            )
        except httpx.HTTPError as exc:
            print(f"WATI v1 template lookup failed: {exc}")
            return None
        if res.status_code >= 400:
            print(f"WATI v1 template lookup HTTP {res.status_code}")
            return None
        try:
            data = res.json()
        except ValueError:
            return None
        templates = data.get("messageTemplates") if isinstance(data, dict) else None
        return _find_template(templates, want)


async def _resolved_param_names() -> tuple[list[str], frozenset[str]]:
    now = time.time()
    cached = _template_cache.get("names")
    if isinstance(cached, list) and now - float(_template_cache.get("at") or 0) < 600:
        return cached, _template_cache.get("minute_names") or frozenset()
    template = await _fetch_otp_template()
    if not template:
        configured = [n.strip() for n in (settings.wati_otp_param_names or "{{1}}").split(",") if n.strip()]
        print(f"WATI template {settings.resolved_wati_otp_template} not readable; using {configured}")
        return configured, frozenset()
    names = _names_from_template(template)
    minutes = _minute_names(names, template)
    if not names:
        names = [n.strip() for n in (settings.wati_otp_param_names or "{{1}}").split(",") if n.strip()]
    print(
        f"WATI template {settings.resolved_wati_otp_template} parameters: {names}"
        + (f" (minutes: {sorted(minutes)})" if minutes else "")
    )
    _template_cache["at"] = now
    _template_cache["names"] = names
    _template_cache["minute_names"] = minutes
    return names, minutes


def _params_for(names: list[str], code: str, minute_names: frozenset[str]) -> list[dict[str, str]]:
    minute_keys = {name.strip("{}") for name in minute_names}
    params = []
    for name in names:
        value = "5" if name.strip("{}") in minute_keys else code
        params.append({"name": name, "value": value})
    return params


def _name_variants(names: list[str]) -> list[list[str]]:
    variants = [names]
    unbraced = [n[2:-2] if re.fullmatch(r"\{\{\d+\}\}", n) else n for n in names]
    if unbraced != names:
        variants.append(unbraced)
    braced = ["{{" + n + "}}" if n.isdigit() else n for n in names]
    if braced not in variants:
        variants.append(braced)
    return variants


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


async def _post_wati_v3(
    phone: str, code: str, custom_params: list[dict[str, str]] | None = None
) -> tuple[httpx.Response, dict | None]:
    host = _wati_api_host()
    url = f"{host}/api/ext/v3/messageTemplates/send"
    payload: dict = {
        "template_name": settings.resolved_wati_otp_template,
        "broadcast_name": settings.wati_otp_broadcast_name,
        "recipients": [
            {
                "target": phone,
                "local_message_id": f"login-otp-{phone}",
                "custom_params": custom_params if custom_params is not None else _wati_custom_params(code),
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


def _param_shortage(data: dict | None) -> bool:
    return "enough parameter" in str(data or "").lower()


async def _send_wati_v1(phone: str, code: str, parameters: list[dict[str, str]] | None = None) -> None:
    tenant = (settings.wati_tenant_id or "").strip().strip("/")
    host = _wati_api_host()
    if not tenant:
        raise HTTPException(status_code=503, detail="WhatsApp OTP is not configured.")
    url = f"{host}/{tenant}/api/v1/sendTemplateMessage"
    params = {"whatsappNumber": phone}
    body = {
        "template_name": settings.resolved_wati_otp_template,
        "broadcast_name": settings.wati_otp_broadcast_name,
        "parameters": parameters if parameters is not None else _wati_custom_params(code),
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
    names, minute_names = await _resolved_param_names()
    variants = _name_variants(names)
    last_res = None
    last_data = None
    try:
        for index, variant in enumerate(variants):
            params = _params_for(variant, code, minute_names)
            res, data = await _post_wati_v3(phone, code, params)
            last_res, last_data = res, data
            if not _wati_send_failed(res, data):
                return
            if not _param_shortage(data):
                break
            if index < len(variants) - 1:
                print(f"WATI rejected parameter names {[p['name'] for p in params]}")
    except httpx.HTTPError as exc:
        print(f"WATI v3 transport error: {exc}")
        if tenant:
            await _send_wati_v1(phone, code, _params_for(names, code, minute_names))
            return
        raise HTTPException(
            status_code=502,
            detail="Could not send the WhatsApp code. Check the number has WhatsApp.",
        ) from exc

    if last_res is not None and not _wati_send_failed(last_res, last_data):
        return
    if tenant and (last_res is None or _param_shortage(last_data) or last_res.status_code in (404, 405)):
        await _send_wati_v1(phone, code, _params_for(names, code, minute_names))
        return
    print(f"WATI v3 send failed {last_res.status_code if last_res else '?'}: {last_data or ''}")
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