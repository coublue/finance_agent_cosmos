"""Normalize local Alpha Vantage raw JSON files into frontend-friendly JSON."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


SCRIPT_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = SCRIPT_DIR.parents[2]
RAW_ROOT = PROJECT_ROOT / "data" / "raw" / "alpha-vantage"
PROCESSED_ROOT = PROJECT_ROOT / "data" / "processed"
MANIFEST_PATH = PROJECT_ROOT / "data" / "manifest.json"
DOWNLOAD_STATUS_PATH = RAW_ROOT / "download_status.json"

PRICE_SYMBOLS = ["SPY", "QQQ", "TLT", "GLD", "UUP", "USO"]
FUNDAMENTAL_SYMBOLS = ["AAPL", "MSFT", "NVDA", "TSLA", "JPM", "KO", "XOM"]
PRICE_SERIES_KEYS = {
    "TIME_SERIES_DAILY": "Time Series (Daily)",
    "TIME_SERIES_WEEKLY": "Weekly Time Series",
    "TIME_SERIES_MONTHLY": "Monthly Time Series",
}
PRICE_SUFFIXES = {
    "TIME_SERIES_DAILY": "daily",
    "TIME_SERIES_WEEKLY": "weekly",
    "TIME_SERIES_MONTHLY": "monthly",
}
FUNDAMENTAL_FUNCTIONS = {"OVERVIEW", "INCOME_STATEMENT", "BALANCE_SHEET", "CASH_FLOW", "EARNINGS"}
FUNDAMENTAL_FUNCTION_ORDER = ["OVERVIEW", "INCOME_STATEMENT", "BALANCE_SHEET", "CASH_FLOW", "EARNINGS"]
MACRO_FUNCTIONS = ["CPI", "FEDERAL_FUNDS_RATE", "REAL_GDP", "UNEMPLOYMENT", "NONFARM_PAYROLL", "TREASURY_YIELD"]
MACRO_OUTPUT_NAMES = {
    "CPI": "cpi",
    "FEDERAL_FUNDS_RATE": "federal_funds_rate",
    "REAL_GDP": "real_gdp",
    "UNEMPLOYMENT": "unemployment",
    "NONFARM_PAYROLL": "nonfarm_payroll",
    "TREASURY_YIELD": "treasury_yield_10year",
}


def main() -> int:
    ensure_processed_dirs()
    price_outputs = normalize_prices()
    company_outputs = normalize_companies()
    macro_outputs = normalize_macro()
    write_manifest(price_outputs, company_outputs, macro_outputs)
    print_summary(price_outputs, company_outputs, macro_outputs)
    return 0


def normalize_prices() -> list[dict[str, Any]]:
    outputs: list[dict[str, Any]] = []
    for path in sorted((RAW_ROOT / "prices").glob("*.json")):
        symbol, function = split_symbol_function(path.stem)
        payload, read_error = read_json(path)
        if read_error:
            outputs.append(output_record(path, None, "error", read_error, symbol=symbol, function=function))
            continue

        problem = alpha_vantage_problem(payload)
        series_key = PRICE_SERIES_KEYS.get(function)
        series = payload.get(series_key, {}) if series_key else {}
        if problem:
            outputs.append(output_record(path, None, "skipped", problem, symbol=symbol, function=function))
            continue
        if not isinstance(series, dict) or not series:
            outputs.append(output_record(path, None, "empty", f"Missing price series key: {series_key}", symbol=symbol, function=function))
            continue

        rows = [normalize_price_row(date, values) for date, values in sorted(series.items()) if isinstance(values, dict)]
        output_path = PROCESSED_ROOT / "prices" / f"{symbol.lower()}.{PRICE_SUFFIXES.get(function, function.lower())}.json"
        write_json(
            output_path,
            {
                "symbol": symbol,
                "function": function,
                "source": "Alpha Vantage",
                "normalizedAt": utc_now(),
                "points": rows,
            },
        )
        outputs.append(output_record(path, output_path, "ok", None, symbol=symbol, function=function, count=len(rows)))
    return outputs


def normalize_companies() -> list[dict[str, Any]]:
    grouped: dict[str, dict[str, Any]] = {}
    raw_records: list[dict[str, Any]] = []
    function_records: dict[str, dict[str, dict[str, Any]]] = {}
    for path in sorted((RAW_ROOT / "fundamentals").glob("*.json")):
        symbol, function = split_symbol_function(path.stem)
        if function not in FUNDAMENTAL_FUNCTIONS:
            raw_records.append(output_record(path, None, "skipped", "Unsupported fundamentals function", symbol=symbol, function=function))
            continue

        payload, read_error = read_json(path)
        if read_error:
            raw_records.append(output_record(path, None, "error", read_error, symbol=symbol, function=function))
            continue

        problem = alpha_vantage_problem(payload)
        if problem:
            record = output_record(path, None, alpha_vantage_problem_status(payload), problem, symbol=symbol, function=function)
            function_records.setdefault(symbol, {})[function] = record
            raw_records.append(record)
            continue

        grouped.setdefault(symbol, {})[function.lower()] = payload
        record = output_record(path, None, "raw", None, symbol=symbol, function=function)
        function_records.setdefault(symbol, {})[function] = record
        raw_records.append(record)

    outputs: list[dict[str, Any]] = []
    download_records = load_download_status_records()
    for symbol, functions in sorted(grouped.items()):
        overview = functions.get("overview", {})
        output_path = PROCESSED_ROOT / "companies" / f"{symbol.lower()}.financials.json"
        function_status = build_fundamental_function_status(symbol, function_records.get(symbol, {}), download_records)
        available_functions = sorted(functions.keys())
        missing_functions = [
            item["function"]
            for item in function_status
            if item["status"] != "raw"
        ]
        output_status = "ok" if not missing_functions else "partial"
        output_message = fundamentals_message(available_functions, function_status)
        write_json(
            output_path,
            {
                "symbol": symbol,
                "source": "Alpha Vantage",
                "normalizedAt": utc_now(),
                "profile": normalize_overview(overview),
                "incomeStatement": normalize_report_rows(functions.get("income_statement", {}).get("annualReports", [])),
                "balanceSheet": normalize_report_rows(functions.get("balance_sheet", {}).get("annualReports", [])),
                "cashFlow": normalize_report_rows(functions.get("cash_flow", {}).get("annualReports", [])),
                "earnings": normalize_report_rows(functions.get("earnings", {}).get("annualEarnings", [])),
                "rawFunctions": available_functions,
                "functionStatus": function_status,
                "coverage": {
                    "overview": bool(functions.get("overview")),
                    "incomeStatement": bool(functions.get("income_statement", {}).get("annualReports")),
                    "balanceSheet": bool(functions.get("balance_sheet", {}).get("annualReports")),
                    "cashFlow": bool(functions.get("cash_flow", {}).get("annualReports")),
                    "earnings": bool(functions.get("earnings", {}).get("annualEarnings")),
                },
            },
        )
        outputs.append(
            output_record(
                Path(f"data/raw/alpha-vantage/fundamentals/{symbol}_*.json"),
                output_path,
                output_status,
                output_message,
                symbol=symbol,
                function="FINANCIALS",
                count=len(functions),
            )
        )
    return raw_records + outputs


def normalize_macro() -> list[dict[str, Any]]:
    outputs: list[dict[str, Any]] = []
    for path in sorted((RAW_ROOT / "macro").glob("*.json")):
        function = path.stem.upper()
        payload, read_error = read_json(path)
        if read_error:
            outputs.append(output_record(path, None, "error", read_error, function=function))
            continue

        problem = alpha_vantage_problem(payload)
        data = payload.get("data", [])
        if problem:
            outputs.append(output_record(path, None, "skipped", problem, function=function))
            continue
        if not isinstance(data, list) or not data:
            outputs.append(output_record(path, None, "empty", "Missing macro data array", function=function))
            continue

        observations = [normalize_macro_row(row) for row in data if isinstance(row, dict)]
        output_name = MACRO_OUTPUT_NAMES.get(function, function.lower())
        output_path = PROCESSED_ROOT / "macro" / f"{output_name}.json"
        write_json(
            output_path,
            {
                "function": function,
                "name": payload.get("name", function),
                "interval": payload.get("interval"),
                "unit": payload.get("unit"),
                "source": "Alpha Vantage",
                "normalizedAt": utc_now(),
                "observations": observations,
            },
        )
        outputs.append(output_record(path, output_path, "ok", None, function=function, count=len(observations)))
    return outputs


def normalize_price_row(date: str, values: dict[str, Any]) -> dict[str, Any]:
    return {
        "date": date,
        "open": to_float(values.get("1. open")),
        "high": to_float(values.get("2. high")),
        "low": to_float(values.get("3. low")),
        "close": to_float(values.get("4. close")),
        "adjustedClose": to_float(values.get("5. adjusted close")),
        "volume": to_int(values.get("5. volume") or values.get("6. volume")),
    }


def normalize_overview(payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "name": payload.get("Name"),
        "symbol": payload.get("Symbol"),
        "exchange": payload.get("Exchange"),
        "currency": payload.get("Currency"),
        "country": payload.get("Country"),
        "sector": payload.get("Sector"),
        "industry": payload.get("Industry"),
        "description": payload.get("Description"),
        "marketCapitalization": to_int(payload.get("MarketCapitalization")),
        "peRatio": to_float(payload.get("PERatio")),
        "pegRatio": to_float(payload.get("PEGRatio")),
        "dividendYield": to_float(payload.get("DividendYield")),
        "profitMargin": to_float(payload.get("ProfitMargin")),
        "beta": to_float(payload.get("Beta")),
    }


def normalize_report_rows(rows: Any) -> list[dict[str, Any]]:
    if not isinstance(rows, list):
        return []
    normalized = []
    for row in rows:
        if isinstance(row, dict):
            normalized.append({key: normalize_scalar(value) for key, value in row.items()})
    return normalized


def normalize_macro_row(row: dict[str, Any]) -> dict[str, Any]:
    return {"date": row.get("date"), "value": to_float(row.get("value"))}


def alpha_vantage_problem(payload: dict[str, Any]) -> str | None:
    for key in ("Error Message", "Note", "Information"):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value
    return None


def alpha_vantage_problem_status(payload: dict[str, Any]) -> str:
    if payload.get("Error Message"):
        return "error"
    if payload.get("Note") or payload.get("Information"):
        return "limited"
    return "skipped"


def load_download_status_records() -> dict[tuple[str | None, str], dict[str, Any]]:
    payload, error = read_json(DOWNLOAD_STATUS_PATH)
    if error:
        return {}
    records = {}
    for record in payload.get("records", []):
        if isinstance(record, dict) and record.get("category") == "fundamentals":
            records[(record.get("symbol"), record.get("function"))] = record
    return records


def build_fundamental_function_status(
    symbol: str,
    raw_records: dict[str, dict[str, Any]],
    download_records: dict[tuple[str | None, str], dict[str, Any]],
) -> list[dict[str, Any]]:
    statuses = []
    for function in FUNDAMENTAL_FUNCTION_ORDER:
        raw_record = raw_records.get(function)
        download_record = download_records.get((symbol, function), {})
        if raw_record:
            statuses.append(
                {
                    "function": function,
                    "status": raw_record["status"],
                    "rawPath": raw_record["rawPath"],
                    "message": raw_record["message"],
                }
            )
            continue
        state = download_record.get("state", "planned")
        statuses.append(
            {
                "function": function,
                "status": state,
                "rawPath": download_record.get("path") or f"data/raw/alpha-vantage/fundamentals/{symbol}_{function}.json",
                "message": download_record.get("error") or "Raw file has not been downloaded yet.",
            }
        )
    return statuses


def fundamentals_message(available_functions: list[str], function_status: list[dict[str, Any]]) -> str:
    available = [key.upper() for key in available_functions]
    unavailable = [
        f"{item['function']}={item['status']}"
        for item in function_status
        if item["status"] != "raw"
    ]
    if not unavailable:
        return f"Normalized {len(available)} fundamentals functions: {', '.join(available)}."
    return (
        f"Normalized {len(available)} real Alpha Vantage fundamentals functions: {', '.join(available)}. "
        f"Incomplete functions: {', '.join(unavailable)}."
    )


def split_symbol_function(stem: str) -> tuple[str, str]:
    known_functions = set(PRICE_SERIES_KEYS) | FUNDAMENTAL_FUNCTIONS
    for function in sorted(known_functions, key=len, reverse=True):
        suffix = f"_{function}"
        if stem.upper().endswith(suffix):
            return stem[: -len(suffix)].upper(), function
    parts = stem.split("_", 1)
    if len(parts) == 1:
        return stem.upper(), ""
    return parts[0].upper(), parts[1].upper()


def output_record(
    raw_path: Path,
    output_path: Path | None,
    status: str,
    message: str | None,
    symbol: str | None = None,
    function: str | None = None,
    count: int | None = None,
) -> dict[str, Any]:
    return {
        "rawPath": relative(raw_path),
        "outputPath": relative(output_path) if output_path else None,
        "symbol": symbol,
        "function": function,
        "status": status,
        "message": message,
        "count": count,
    }


def write_manifest(prices: list[dict[str, Any]], companies: list[dict[str, Any]], macro: list[dict[str, Any]]) -> None:
    manifest = load_existing_manifest()
    generated_at = utc_now()
    successful_download_at = latest_download_time()
    datasets = build_dataset_index(prices, companies, macro)

    manifest.update(
        {
            "name": manifest.get("name", "Finance Agent Cosmos V1 Local Demo Dataset"),
            "version": manifest.get("version", "0.1.0"),
            "generatedAt": generated_at,
            "mode": manifest.get("mode", "local-demo"),
            "usage": "financial education and demo use only",
            "containsSecrets": False,
            "apiKeys": [],
        }
    )
    manifest["sources"] = [
        {
            "id": "static-knowledge",
            "name": "Local static finance knowledge base",
            "status": "ready",
            "files": ["concepts.json", "causal-templates.json", "example-questions.json"],
        },
        {
            "id": "alpha-vantage-local-package",
            "name": "Alpha Vantage local data package",
            "status": "ready" if any(item.get("cleaned") for item in datasets) else "planned",
            "note": "Raw and processed data are prepared by download and normalization scripts. No API key is stored in this manifest.",
        },
    ]
    manifest["staticKnowledge"] = {
        "conceptCount": manifest.get("staticKnowledge", {}).get("conceptCount", 42),
        "causalTemplateCount": manifest.get("staticKnowledge", {}).get("causalTemplateCount", 6),
        "exampleQuestionCount": manifest.get("staticKnowledge", {}).get("exampleQuestionCount", 7),
        "domains": ["宏观经济", "股票", "债券", "财务报表", "风险管理", "衍生品", "市场事件"],
    }
    manifest["demoQuestions"] = [
        "为什么利率上升会导致成长股下跌？",
        "为什么收益率上升时债券价格会下跌？",
        "收益率曲线倒挂意味着什么？",
        "为什么一家盈利公司可能现金流很差？",
        "高 PE 一定代表估值过高吗？",
        "通胀如何在金融系统中传导？",
        "美元走强或油价上涨会影响什么？",
    ]
    manifest["alphaVantage"] = {
        "downloadedAt": successful_download_at,
        "normalizedAt": generated_at,
        "rawRoot": "data/raw/alpha-vantage",
        "processedRoot": "data/processed",
        "priceSymbols": PRICE_SYMBOLS,
        "fundamentalSymbols": FUNDAMENTAL_SYMBOLS,
        "priceFunctions": list(PRICE_SERIES_KEYS),
        "fundamentalFunctions": sorted(FUNDAMENTAL_FUNCTIONS),
        "macroIndicators": MACRO_FUNCTIONS,
        "datasets": datasets,
        "summary": {
            "prices": summarize_records(prices),
            "companies": summarize_records(companies),
            "macro": summarize_records(macro),
        },
    }
    write_json(MANIFEST_PATH, manifest)


def build_dataset_index(prices: list[dict[str, Any]], companies: list[dict[str, Any]], macro: list[dict[str, Any]]) -> list[dict[str, Any]]:
    datasets = default_dataset_index()
    by_id = {item["id"]: item for item in datasets}
    for record in prices:
        item = to_dataset(record, "price")
        by_id[item["id"]] = {**by_id.get(item["id"], {}), **item}
    for record in companies:
        if record["status"] in {"ok", "partial"}:
            item = to_dataset(record, "fundamentals")
            by_id[item["id"]] = {**by_id.get(item["id"], {}), **item}
    for record in macro:
        item = to_dataset(record, "macro")
        by_id[item["id"]] = {**by_id.get(item["id"], {}), **item}
    return list(by_id.values())


def default_dataset_index() -> list[dict[str, Any]]:
    datasets: list[dict[str, Any]] = []
    for symbol in PRICE_SYMBOLS:
        for function, suffix in PRICE_SUFFIXES.items():
            datasets.append(
                {
                    "id": f"{symbol.lower()}-{function.lower()}",
                    "symbol": symbol,
                    "function": function,
                    "type": "price",
                    "rawPath": f"data/raw/alpha-vantage/prices/{symbol}_{function}.json",
                    "processedPath": f"data/processed/prices/{symbol.lower()}.{suffix}.json",
                    "status": "planned",
                    "cleaned": False,
                    "count": None,
                    "message": "Raw file has not been downloaded yet.",
                }
            )
    for symbol in FUNDAMENTAL_SYMBOLS:
        datasets.append(
            {
                "id": f"{symbol.lower()}-fundamentals",
                "symbol": symbol,
                "function": "FINANCIALS",
                "type": "fundamentals",
                "rawPath": f"data/raw/alpha-vantage/fundamentals/{symbol}_*.json",
                "processedPath": f"data/processed/companies/{symbol.lower()}.financials.json",
                "status": "planned",
                "cleaned": False,
                "count": None,
                "message": "Raw fundamentals files have not been downloaded yet.",
            }
        )
    for function in MACRO_FUNCTIONS:
        output_name = MACRO_OUTPUT_NAMES.get(function, function.lower())
        datasets.append(
            {
                "id": f"{function.lower()}-macro",
                "symbol": None,
                "function": function,
                "type": "macro",
                "rawPath": f"data/raw/alpha-vantage/macro/{function}.json",
                "processedPath": f"data/processed/macro/{output_name}.json",
                "status": "planned",
                "cleaned": False,
                "count": None,
                "message": "Raw macro file has not been downloaded yet.",
            }
        )
    return datasets


def to_dataset(record: dict[str, Any], dataset_type: str) -> dict[str, Any]:
    name = record.get("symbol") or record.get("function") or record.get("rawPath")
    suffix = record.get("function") or dataset_type
    if dataset_type == "fundamentals" and record.get("symbol"):
        dataset_id = f"{str(record['symbol']).lower()}-fundamentals"
    elif dataset_type == "macro" and record.get("function"):
        dataset_id = f"{str(record['function']).lower()}-macro"
    else:
        dataset_id = f"{str(name).lower()}-{str(suffix).lower()}"
    return {
        "id": dataset_id,
        "symbol": record.get("symbol"),
        "function": record.get("function"),
        "type": dataset_type,
        "rawPath": record.get("rawPath"),
        "processedPath": record.get("outputPath"),
        "status": record.get("status"),
        "cleaned": record.get("status") in {"ok", "partial"} and bool(record.get("outputPath")),
        "count": record.get("count"),
        "message": record.get("message"),
    }


def summarize_records(records: list[dict[str, Any]]) -> dict[str, int]:
    summary: dict[str, int] = {}
    for record in records:
        status = str(record.get("status") or "unknown")
        summary[status] = summary.get(status, 0) + 1
    return summary


def latest_download_time() -> str | None:
    payload, error = read_json(DOWNLOAD_STATUS_PATH)
    if error:
        return None
    records = payload.get("records", [])
    ok_times = [record.get("checkedAt") for record in records if record.get("state") == "ok" and record.get("checkedAt")]
    if ok_times:
        return sorted(ok_times)[-1]
    return payload.get("updatedAt")


def load_existing_manifest() -> dict[str, Any]:
    payload, error = read_json(MANIFEST_PATH)
    if error:
        return {}
    return payload


def ensure_processed_dirs() -> None:
    for category in ("prices", "companies", "macro"):
        (PROCESSED_ROOT / category).mkdir(parents=True, exist_ok=True)


def read_json(path: Path) -> tuple[dict[str, Any], str | None]:
    try:
        with path.open("r", encoding="utf-8-sig") as file:
            payload = json.load(file)
    except FileNotFoundError:
        return {}, f"File not found: {relative(path)}"
    except json.JSONDecodeError as exc:
        return {}, f"Invalid JSON: {exc.msg}"
    if not isinstance(payload, dict):
        return {}, "JSON root is not an object"
    return payload, None


def write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)
        file.write("\n")


def normalize_scalar(value: Any) -> Any:
    if value in (None, "", "None", "none", "-"):
        return None
    parsed_int = to_int(value)
    if parsed_int is not None:
        return parsed_int
    parsed_float = to_float(value)
    if parsed_float is not None:
        return parsed_float
    return value


def to_float(value: Any) -> float | None:
    try:
        if value in (None, "", "None", "none", "-"):
            return None
        return float(value)
    except (TypeError, ValueError):
        return None


def to_int(value: Any) -> int | None:
    try:
        if value in (None, "", "None", "none", "-"):
            return None
        return int(float(value))
    except (TypeError, ValueError):
        return None


def relative(path: Path | None) -> str | None:
    if path is None:
        return None
    try:
        return str(path.relative_to(PROJECT_ROOT)).replace("\\", "/")
    except ValueError:
        return str(path).replace("\\", "/")


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def print_summary(prices: list[dict[str, Any]], companies: list[dict[str, Any]], macro: list[dict[str, Any]]) -> None:
    print("Alpha Vantage normalization complete.")
    print(f"prices: {summarize_records(prices)}")
    print(f"companies: {summarize_records(companies)}")
    print(f"macro: {summarize_records(macro)}")


if __name__ == "__main__":
    raise SystemExit(main())
