"""Small Alpha Vantage client for offline dataset preparation scripts."""

from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Any


ALPHA_VANTAGE_BASE_URL = "https://www.alphavantage.co/query"


class AlphaVantageError(RuntimeError):
    """Raised when Alpha Vantage returns an error or a non-JSON response."""


@dataclass(frozen=True)
class AlphaVantageResponse:
    function: str
    symbol: str | None
    params: dict[str, str]
    payload: dict[str, Any]
    status: str
    message: str | None = None


class AlphaVantageClient:
    """OpenAI-style project wrapper around Alpha Vantage HTTP calls.

    The client intentionally does not log anything. Callers can decide how to
    persist status while keeping API keys out of stdout and JSON manifests.
    """

    def __init__(self, api_key: str, base_url: str = ALPHA_VANTAGE_BASE_URL, timeout: int = 30) -> None:
        if not api_key:
            raise ValueError("ALPHA_VANTAGE_API_KEY is required")
        self._api_key = api_key
        self._base_url = base_url
        self._timeout = timeout

    def fetch(self, function: str, symbol: str | None = None, **params: str) -> AlphaVantageResponse:
        request_params = self.build_params(function=function, symbol=symbol, **params)
        url = f"{self._base_url}?{urllib.parse.urlencode(request_params)}"

        try:
            with urllib.request.urlopen(url, timeout=self._timeout) as response:
                raw_body = response.read().decode("utf-8")
        except urllib.error.URLError as exc:
            raise AlphaVantageError(f"Alpha Vantage request failed: {exc.reason}") from exc

        try:
            payload = json.loads(raw_body)
        except json.JSONDecodeError as exc:
            raise AlphaVantageError("Alpha Vantage returned a non-JSON response") from exc

        status, message = classify_alpha_vantage_payload(payload)
        safe_params = {key: value for key, value in request_params.items() if key != "apikey"}
        return AlphaVantageResponse(
            function=function,
            symbol=symbol,
            params=safe_params,
            payload=payload,
            status=status,
            message=message,
        )

    def build_params(self, function: str, symbol: str | None = None, **params: str) -> dict[str, str]:
        request_params = {"function": function, "apikey": self._api_key}
        if symbol:
            request_params["symbol"] = symbol
        request_params.update({key: value for key, value in params.items() if value is not None})
        return request_params


def classify_alpha_vantage_payload(payload: dict[str, Any]) -> tuple[str, str | None]:
    """Classify success, rate-limit notes, and API errors from a payload."""

    for key in ("Error Message", "Note", "Information"):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            if key == "Error Message":
                return "error", value
            return "limited", value

    if not payload:
        return "error", "Empty Alpha Vantage payload"

    return "ok", None
