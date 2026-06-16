"""Download Alpha Vantage raw JSON files for local dataset preparation.

This script is safe to import. It only performs network requests when executed
directly from the command line.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.services.alpha_vantage_client import AlphaVantageClient, AlphaVantageError


PRICE_SYMBOLS = ["SPY", "QQQ", "TLT", "GLD", "UUP", "USO"]
FUNDAMENTAL_SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA", "JPM", "KO", "XOM"]
PRICE_FUNCTIONS = {"TIME_SERIES_DAILY", "TIME_SERIES_WEEKLY", "TIME_SERIES_MONTHLY"}
FUNDAMENTAL_FUNCTIONS = {"OVERVIEW", "INCOME_STATEMENT", "BALANCE_SHEET", "CASH_FLOW", "EARNINGS"}
MACRO_FUNCTIONS = {"CPI", "FEDERAL_FUNDS_RATE", "REAL_GDP", "UNEMPLOYMENT", "NONFARM_PAYROLL", "TREASURY_YIELD"}
DEFAULT_FUNCTIONS = sorted(PRICE_FUNCTIONS | FUNDAMENTAL_FUNCTIONS | MACRO_FUNCTIONS)
RAW_ROOT = PROJECT_ROOT / "data" / "raw" / "alpha-vantage"
STATUS_PATH = RAW_ROOT / "download_status.json"
ERROR_LOG_PATH = RAW_ROOT / "download_errors.jsonl"


def main() -> int:
    args = parse_args()
    api_key = load_env_value(PROJECT_ROOT / ".env", "ALPHA_VANTAGE_API_KEY")
    if not api_key:
        print("ALPHA_VANTAGE_API_KEY is missing in .env", file=sys.stderr)
        return 2

    client = AlphaVantageClient(api_key=api_key, timeout=args.timeout)
    symbols = parse_csv(args.symbols)
    functions = normalize_functions(parse_csv(args.functions) or DEFAULT_FUNCTIONS)
    status = load_status()

    ensure_raw_dirs()
    for function in functions:
        targets = build_targets(function, symbols, outputsize=args.outputsize)
        if not targets:
            record_status(status, function=function, symbol=None, category="unknown", state="skipped", error="Unsupported function")
            continue

        for symbol, category, output_path, params in targets:
            if output_path.exists() and not args.force:
                existing_state, existing_message = classify_existing_file(output_path)
                record_status(
                    status,
                    function=function,
                    symbol=symbol,
                    category=category,
                    state=existing_state,
                    path=output_path,
                    error=existing_message,
                )
                continue

            try:
                response = client.fetch(function=function, symbol=symbol, **params)
                safe_payload = sanitize_payload(response.payload)
                safe_message = sanitize_text(response.message)
                write_json(output_path, safe_payload)
                record_status(
                    status,
                    function=function,
                    symbol=symbol,
                    category=category,
                    state=response.status,
                    path=output_path,
                    error=safe_message,
                    params=response.params,
                )
                if response.status != "ok":
                    append_error_log(function=function, symbol=symbol, category=category, path=output_path, error=safe_message)
            except AlphaVantageError as exc:
                safe_error = sanitize_text(str(exc))
                record_status(status, function=function, symbol=symbol, category=category, state="error", path=output_path, error=safe_error)
                append_error_log(function=function, symbol=symbol, category=category, path=output_path, error=safe_error)

            save_status(status)
            if args.interval > 0:
                time.sleep(args.interval)

    save_status(status)
    return 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Download Alpha Vantage raw JSON into data/raw/alpha-vantage.")
    parser.add_argument("--force", action="store_true", help="Download again even when the raw JSON file already exists.")
    parser.add_argument("--interval", type=float, default=15.0, help="Seconds to sleep between Alpha Vantage requests.")
    parser.add_argument("--symbols", default="", help="Comma-separated symbols. Defaults depend on selected functions.")
    parser.add_argument("--functions", default="", help="Comma-separated Alpha Vantage functions.")
    parser.add_argument("--timeout", type=int, default=30, help="HTTP timeout in seconds.")
    parser.add_argument("--outputsize", choices=["compact", "full"], default="compact", help="Price history size for time series endpoints.")
    return parser.parse_args()


def build_targets(function: str, symbols: list[str], outputsize: str = "compact") -> list[tuple[str | None, str, Path, dict[str, str]]]:
    function = function.upper()
    if function in PRICE_FUNCTIONS:
        selected_symbols = symbols or PRICE_SYMBOLS
        return [
            (symbol, "prices", RAW_ROOT / "prices" / f"{symbol}_{function}.json", {"outputsize": outputsize})
            for symbol in selected_symbols
        ]
    if function in FUNDAMENTAL_FUNCTIONS:
        selected_symbols = symbols or FUNDAMENTAL_SYMBOLS
        return [(symbol, "fundamentals", RAW_ROOT / "fundamentals" / f"{symbol}_{function}.json", {}) for symbol in selected_symbols]
    if function in MACRO_FUNCTIONS:
        return [(None, "macro", RAW_ROOT / "macro" / f"{function}.json", macro_params(function))]
    return []


def macro_params(function: str) -> dict[str, str]:
    if function == "TREASURY_YIELD":
        return {"interval": "monthly", "maturity": "10year"}
    if function in {"CPI", "FEDERAL_FUNDS_RATE"}:
        return {"interval": "monthly"}
    if function == "REAL_GDP":
        return {"interval": "quarterly"}
    return {}


def normalize_functions(functions: list[str]) -> list[str]:
    aliases = {
        "GDP": "REAL_GDP",
        "REALGDP": "REAL_GDP",
        "FED_FUNDS": "FEDERAL_FUNDS_RATE",
        "FEDFUNDS": "FEDERAL_FUNDS_RATE",
        "YIELD": "TREASURY_YIELD",
    }
    normalized = []
    seen = set()
    for function in functions:
        value = aliases.get(function.upper(), function.upper())
        if value not in seen:
            normalized.append(value)
            seen.add(value)
    return normalized


def load_env_value(path: Path, key: str) -> str | None:
    if not path.exists():
        return None
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or "=" not in stripped:
            continue
        name, value = stripped.split("=", 1)
        if name.strip() == key:
            return value.strip().strip('"').strip("'")
    return None


def parse_csv(value: str) -> list[str]:
    return [item.strip().upper() for item in value.split(",") if item.strip()]


def ensure_raw_dirs() -> None:
    for category in ("prices", "fundamentals", "macro"):
        (RAW_ROOT / category).mkdir(parents=True, exist_ok=True)


def load_status() -> dict[str, Any]:
    if not STATUS_PATH.exists():
        return {"source": "Alpha Vantage", "updatedAt": None, "records": []}
    with STATUS_PATH.open("r", encoding="utf-8-sig") as file:
        return json.load(file)


def classify_existing_file(path: Path) -> tuple[str, str | None]:
    try:
        with path.open("r", encoding="utf-8-sig") as file:
            payload = json.load(file)
    except (OSError, json.JSONDecodeError) as exc:
        return "error", sanitize_text(str(exc))
    if not isinstance(payload, dict):
        return "error", "JSON root is not an object"
    for key in ("Error Message", "Note", "Information"):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            state = "error" if key == "Error Message" else "limited"
            return state, sanitize_text(value)
    return "skipped_existing", None


def save_status(status: dict[str, Any]) -> None:
    status["updatedAt"] = utc_now()
    write_json(STATUS_PATH, status)


def record_status(
    status: dict[str, Any],
    function: str,
    symbol: str | None,
    category: str,
    state: str,
    path: Path | None = None,
    error: str | None = None,
    params: dict[str, str] | None = None,
) -> None:
    record = {
        "checkedAt": utc_now(),
        "category": category,
        "symbol": symbol,
        "function": function.upper(),
        "state": state,
        "path": str(path.relative_to(PROJECT_ROOT)).replace("\\", "/") if path else None,
        "error": error,
        "params": params or {},
    }
    records = status.setdefault("records", [])
    for index, existing in enumerate(records):
        if existing.get("category") == category and existing.get("symbol") == symbol and existing.get("function") == function.upper():
            records[index] = record
            return
    records.append(record)


def append_error_log(function: str, symbol: str | None, category: str, path: Path, error: str | None) -> None:
    ERROR_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "checkedAt": utc_now(),
        "category": category,
        "symbol": symbol,
        "function": function.upper(),
        "path": str(path.relative_to(PROJECT_ROOT)).replace("\\", "/"),
        "error": error or "Unknown Alpha Vantage error",
    }
    with ERROR_LOG_PATH.open("a", encoding="utf-8") as file:
        file.write(json.dumps(payload, ensure_ascii=False) + "\n")


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)
        file.write("\n")


def sanitize_payload(payload: Any) -> Any:
    if isinstance(payload, dict):
        return {key: sanitize_payload(value) for key, value in payload.items()}
    if isinstance(payload, list):
        return [sanitize_payload(value) for value in payload]
    if isinstance(payload, str):
        return sanitize_text(payload)
    return payload


def sanitize_text(value: str | None) -> str | None:
    if value is None:
        return None
    return re.sub(r"(API key as )\S+", r"\1[REDACTED]", value)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


if __name__ == "__main__":
    raise SystemExit(main())
