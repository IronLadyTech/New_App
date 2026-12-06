from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    il_guide_api_key: str = ""

    redis_url: str = ""
    chroma_persist_dir: str = ""
    chroma_collection: str = "iron_lady_curriculum"

    host: str = "0.0.0.0"
    port: int = 8080
    cors_origins: str = "*"

    # OTP delivery: wati | meta | auto (wati when token+host set, else meta)
    otp_provider: str = "auto"

    # WATI — WhatsApp OTP via POST /api/ext/v3/messageTemplates/send
    wati_api_token: str = ""
    # Host only, e.g. https://live-server-xxxx.wati.io (no tenant path, no /api suffix)
    wati_api_host: str = ""
    wati_otp_template: str = ""
    wati_otp_broadcast_name: str = "iron-lady-login-otp"
    # Comma-separated WATI param names; auth templates often use {{1}} for body + button
    wati_otp_param_names: str = "{{1}}"
    # Optional sending channel name/number; omit for workspace default
    wati_channel: str = ""
    # Legacy V1 only: {host}/{tenant}/api/v1/sendTemplateMessage
    wati_tenant_id: str = ""

    # WhatsApp Cloud API (Meta) — OTP via an approved authentication template
    whatsapp_token: str = ""
    whatsapp_phone_number_id: str = ""
    whatsapp_api_version: str = "v23.0"
    whatsapp_otp_template: str = "login_otp"
    whatsapp_otp_language: str = "en"

    # Service account JSON (whole file contents) for minting Firebase custom tokens
    firebase_service_account_json: str = ""

    @property
    def effective_otp_provider(self) -> str:
        p = (self.otp_provider or "").strip().lower()
        if p == "wati":
            return "wati"
        if p == "meta":
            return "meta"
        if self.wati_api_token.strip() and self.wati_api_host.strip():
            return "wati"
        return "meta"

    @property
    def resolved_wati_otp_template(self) -> str:
        return (self.wati_otp_template or self.whatsapp_otp_template or "login_otp").strip()

    @property
    def cors_origin_list(self) -> list[str]:
        if self.cors_origins.strip() == "*":
            return ["*"]
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
