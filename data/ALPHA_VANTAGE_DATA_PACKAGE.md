# Alpha Vantage Local Data Package

This directory is prepared by two scripts:

```powershell
python backend/app/scripts/download_alpha_vantage.py
python backend/app/scripts/normalize_alpha_vantage.py
```

The downloader reads `ALPHA_VANTAGE_API_KEY` from the project root `.env`. The key is never written to `data/manifest.json`, `download_status.json`, or logs.

## Default V1 Coverage

Prices:

- `SPY`, `QQQ`, `TLT`, `GLD`, `UUP`, `USO`
- `TIME_SERIES_DAILY`, `TIME_SERIES_WEEKLY`, `TIME_SERIES_MONTHLY`

Company fundamentals:

- `AAPL`, `MSFT`, `NVDA`, `TSLA`, `JPM`, `KO`, `XOM`
- `OVERVIEW`, `INCOME_STATEMENT`, `BALANCE_SHEET`, `CASH_FLOW`, `EARNINGS`

Macro indicators:

- `CPI`
- `FEDERAL_FUNDS_RATE`
- `REAL_GDP`
- `UNEMPLOYMENT`
- `NONFARM_PAYROLL`
- `TREASURY_YIELD` with monthly `10year` maturity

## Useful Commands

Download everything with the default API-friendly delay:

```powershell
python backend/app/scripts/download_alpha_vantage.py
```

Download a small smoke-test subset:

```powershell
python backend/app/scripts/download_alpha_vantage.py --functions TIME_SERIES_DAILY,OVERVIEW,CPI --symbols SPY,AAPL --interval 15
```

Download the AAPL financial statement package in a small batch:

```powershell
python backend/app/scripts/download_alpha_vantage.py --functions INCOME_STATEMENT,BALANCE_SHEET,CASH_FLOW,EARNINGS --symbols AAPL --interval 15 --timeout 30
python backend/app/scripts/normalize_alpha_vantage.py
```

For free Alpha Vantage keys, keep small batches to 4-5 requests and wait before the next batch if the response records a rate-limit `Note` or `Information` payload. The scripts keep these responses as skipped/error states and do not turn them into demo data.

Force refresh existing raw files:

```powershell
python backend/app/scripts/download_alpha_vantage.py --force
```

Normalize raw JSON into processed frontend/backend data:

```powershell
python backend/app/scripts/normalize_alpha_vantage.py
```

## Outputs

Raw files:

- `data/raw/alpha-vantage/prices/`
- `data/raw/alpha-vantage/fundamentals/`
- `data/raw/alpha-vantage/macro/`

Processed files:

- `data/processed/prices/`
- `data/processed/companies/`
- `data/processed/macro/`

Status files:

- `data/raw/alpha-vantage/download_status.json`
- `data/raw/alpha-vantage/download_errors.jsonl`
- `data/manifest.json`

Alpha Vantage rate-limit notes and error payloads are recorded as skipped/error states. They are not treated as successful market data.
