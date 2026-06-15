"""Smoke tests for the Finance Agent Cosmos backend API.

Run from the repository root:
    python backend/tests/smoke_api.py

The script starts a local uvicorn process, exercises the V1 API surface, and
checks that responses do not expose configured API keys.
"""

from __future__ import annotations

import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[2]
HOST = "127.0.0.1"
PORT = int(os.getenv("FINANCE_API_TEST_PORT", "8765"))
BASE_URL = f"http://{HOST}:{PORT}"
SENSITIVE_NAMES = ("ALPHA_VANTAGE_API_KEY", "DEEPSEEK_API_KEY")


class SmokeTestError(AssertionError):
    pass


def main() -> int:
    secrets = _load_secret_values()
    process = _start_server()
    try:
        _wait_for_server(process)
        responses = [
            _test_health(),
            _test_concepts(),
            _test_causal_templates(),
            _test_manifest(),
            _test_spy_prices(),
            _test_aapl_facts(),
            _test_analysis_fallback(),
            _test_missing_price_error(),
            _test_missing_company_error(),
        ]
        _assert_no_secret_leak(responses, secrets)
    finally:
        _stop_server(process)

    print("Backend API smoke tests passed.")
    return 0


def _start_server() -> subprocess.Popen[str]:
    env = os.environ.copy()
    env["PYTHONPATH"] = str(ROOT / "backend")
    command = [
        sys.executable,
        "-m",
        "uvicorn",
        "app.main:app",
        "--app-dir",
        str(ROOT / "backend"),
        "--host",
        HOST,
        "--port",
        str(PORT),
        "--log-level",
        "warning",
    ]
    return subprocess.Popen(
        command,
        cwd=ROOT,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )


def _stop_server(process: subprocess.Popen[str]) -> None:
    if process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait(timeout=5)


def _wait_for_server(process: subprocess.Popen[str], timeout_seconds: float = 20.0) -> None:
    deadline = time.time() + timeout_seconds
    last_error: Exception | None = None
    while time.time() < deadline:
        if process.poll() is not None:
            stdout = process.stdout.read() if process.stdout else ""
            stderr = process.stderr.read() if process.stderr else ""
            raise SmokeTestError(
                "Server process exited before becoming ready.\n"
                f"stdout:\n{stdout[-2000:]}\n"
                f"stderr:\n{stderr[-2000:]}"
            )
        try:
            _request("GET", "/health")
            return
        except Exception as exc:  # noqa: BLE001 - keep startup polling broad.
            last_error = exc
            time.sleep(0.25)
    raise SmokeTestError(f"Server did not become ready: {last_error}")


def _request(method: str, path: str, body: dict[str, Any] | None = None) -> tuple[int, Any]:
    data = None
    headers = {"Accept": "application/json"}
    if body is not None:
        data = json.dumps(body).encode("utf-8")
        headers["Content-Type"] = "application/json"

    request = urllib.request.Request(
        f"{BASE_URL}{path}",
        data=data,
        headers=headers,
        method=method,
    )
    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            payload = response.read().decode("utf-8")
            return response.status, json.loads(payload) if payload else None
    except urllib.error.HTTPError as exc:
        payload = exc.read().decode("utf-8")
        return exc.code, json.loads(payload) if payload else None


def _test_health() -> Any:
    status, payload = _request("GET", "/health")
    _assert(status == 200, "GET /health should return 200")
    _assert(payload["status"] == "ok", "health status should be ok")
    _assert(payload["mode"] == "education", "health mode should be education")
    return payload


def _test_concepts() -> Any:
    status, payload = _request("GET", "/api/concepts")
    _assert(status == 200, "GET /api/concepts should return 200")
    _assert(isinstance(payload, list) and len(payload) > 0, "concepts should be a non-empty list")
    return payload


def _test_causal_templates() -> Any:
    status, payload = _request("GET", "/api/causal-templates")
    _assert(status == 200, "GET /api/causal-templates should return 200")
    _assert(isinstance(payload, list) and len(payload) > 0, "causal templates should be a non-empty list")
    return payload


def _test_manifest() -> Any:
    status, payload = _request("GET", "/api/local-data/manifest")
    _assert(status == 200, "GET /api/local-data/manifest should return 200")
    _assert("manifest" in payload, "manifest response should include manifest")
    _assert("availablePriceFiles" in payload, "manifest response should include price file list")
    _assert("availableCompanyFiles" in payload, "manifest response should include company file list")
    _assert("availableMacroFiles" in payload, "manifest response should include macro file list")
    return payload


def _test_spy_prices() -> Any:
    status, payload = _request("GET", "/api/local-data/prices/SPY")
    _assert(status == 200, "GET /api/local-data/prices/SPY should return 200")
    _assert(payload["symbol"] == "SPY", "SPY price response should use uppercase symbol")
    _assert(payload.get("sourcePath"), "SPY price response should include sourcePath")
    _assert(payload.get("data"), "SPY price response should include data")
    return payload


def _test_aapl_facts() -> Any:
    status, payload = _request("GET", "/api/company/AAPL/facts")
    _assert(status == 200, "GET /api/company/AAPL/facts should return 200")
    _assert(payload["ticker"] == "AAPL", "AAPL facts response should use uppercase ticker")
    _assert(payload.get("sourcePath"), "AAPL facts response should include sourcePath")
    _assert(payload.get("facts"), "AAPL facts response should include facts")
    return payload


def _test_analysis_fallback() -> Any:
    status, payload = _request(
        "POST",
        "/api/analysis",
        {"question": "收益率曲线倒挂意味着什么？", "use_deepseek": False},
    )
    _assert(status == 200, "POST /api/analysis fallback should return 200")
    _assert(payload["source"] == "fallback", "analysis should return fallback when use_deepseek is false")
    _assert(payload["question"], "analysis response should include question")
    _assert(payload["agents"], "analysis response should include agents")
    _assert(payload["causalChain"], "analysis response should include causalChain")
    _assert(payload["warnings"], "analysis response should include warnings")
    return payload


def _test_missing_price_error() -> Any:
    status, payload = _request("GET", "/api/local-data/prices/NO_SUCH_SYMBOL")
    _assert(status == 404, "missing price symbol should return 404")
    detail = _error_detail(payload)
    _assert(detail["code"] == "PRICE_DATA_NOT_FOUND", "missing price error should expose code")
    _assert(detail["message"], "missing price error should expose message")
    return payload


def _test_missing_company_error() -> Any:
    status, payload = _request("GET", "/api/company/NO_SUCH_TICKER/facts")
    _assert(status == 404, "missing company ticker should return 404")
    detail = _error_detail(payload)
    _assert(detail["code"] == "COMPANY_FACTS_NOT_FOUND", "missing company error should expose code")
    _assert(detail["message"], "missing company error should expose message")
    return payload


def _error_detail(payload: Any) -> dict[str, Any]:
    detail = payload.get("detail") if isinstance(payload, dict) else None
    _assert(isinstance(detail, dict), "error response should include object detail")
    _assert(isinstance(detail.get("code"), str), "error detail should include code")
    _assert(isinstance(detail.get("message"), str), "error detail should include message")
    return detail


def _load_secret_values() -> list[str]:
    values: list[str] = []
    values.extend(_env_secret_values())
    env_path = ROOT / ".env"
    if env_path.exists():
        for line in env_path.read_text(encoding="utf-8-sig").splitlines():
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            name, value = stripped.split("=", 1)
            if name.strip() in SENSITIVE_NAMES:
                cleaned = value.strip().strip('"').strip("'")
                if cleaned:
                    values.append(cleaned)
    return sorted(set(values))


def _env_secret_values() -> list[str]:
    values: list[str] = []
    for name in SENSITIVE_NAMES:
        value = os.getenv(name)
        if value:
            values.append(value)
    return values


def _assert_no_secret_leak(responses: list[Any], secret_values: list[str]) -> None:
    serialized = json.dumps(responses, ensure_ascii=False)
    for marker in SENSITIVE_NAMES:
        _assert(marker not in serialized, f"response leaked sensitive marker {marker}")
    for value in secret_values:
        _assert(value not in serialized, "response leaked a configured secret value")


def _assert(condition: bool, message: str) -> None:
    if not condition:
        raise SmokeTestError(message)


if __name__ == "__main__":
    raise SystemExit(main())
