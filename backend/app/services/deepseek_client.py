from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from app.config import get_settings


class DeepSeekClientError(RuntimeError):
    pass


class DeepSeekClient:
    def __init__(self) -> None:
        settings = get_settings()
        self.api_key = settings.deepseek_api_key or _read_env_value("DEEPSEEK_API_KEY")
        self.base_url = (settings.deepseek_base_url or "https://api.deepseek.com").rstrip("/")
        self.model = settings.deepseek_model or "deepseek-v4-pro"

    @property
    def available(self) -> bool:
        return bool(self.api_key)

    def chat_json(self, messages: list[dict[str, str]], timeout_seconds: int = 40) -> dict[str, Any]:
        if not self.api_key:
            raise DeepSeekClientError("DEEPSEEK_API_KEY is not configured.")

        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": 0.2,
            "response_format": {"type": "json_object"},
        }
        request = urllib.request.Request(
            f"{self.base_url}/chat/completions",
            data=json.dumps(payload).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            },
            method="POST",
        )

        try:
            with urllib.request.urlopen(request, timeout=timeout_seconds) as response:
                body = json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as exc:
            raise DeepSeekClientError(f"DeepSeek request failed: {exc}") from exc

        try:
            content = body["choices"][0]["message"]["content"]
            parsed = json.loads(content)
        except (KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
            raise DeepSeekClientError("DeepSeek response did not contain valid JSON content.") from exc

        if not isinstance(parsed, dict):
            raise DeepSeekClientError("DeepSeek JSON response must be an object.")
        return parsed


def _read_env_value(key: str) -> str | None:
    value = os.getenv(key)
    if value:
        return value

    root = Path(__file__).resolve().parents[3]
    env_path = root / ".env"
    if not env_path.exists():
        return None

    for line in env_path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        name, raw_value = stripped.split("=", 1)
        if name.strip() == key:
            return raw_value.strip().strip('"').strip("'") or None
    return None
