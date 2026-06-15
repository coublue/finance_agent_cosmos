"""Local JSON dataset API routes for Finance Agent Cosmos V1."""

from __future__ import annotations

from typing import Any

from fastapi import APIRouter, HTTPException, Path

from app.models.local_data import (
    ApiError,
    CompanyFactsResponse,
    LocalDataIndexResponse,
    PriceDatasetResponse,
)
from app.services.local_data_service import LocalDataService


router = APIRouter(prefix="/api", tags=["local-data"])
service = LocalDataService()


def _error(status_code: int, code: str, message: str, hint: str | None = None) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail=ApiError(code=code, message=message, hint=hint).model_dump(),
    )


@router.get("/concepts", response_model=list[dict[str, Any]])
def get_concepts() -> list[dict[str, Any]]:
    try:
        return service.get_concepts()
    except ValueError as exc:
        raise _error(500, "LOCAL_JSON_INVALID", "本地概念数据 JSON 格式无效。", str(exc)) from exc


@router.get("/causal-templates", response_model=list[dict[str, Any]])
def get_causal_templates() -> list[dict[str, Any]]:
    try:
        return service.get_causal_templates()
    except ValueError as exc:
        raise _error(500, "LOCAL_JSON_INVALID", "本地因果模板 JSON 格式无效。", str(exc)) from exc


@router.get("/local-data/manifest", response_model=LocalDataIndexResponse)
def get_local_data_manifest() -> LocalDataIndexResponse:
    try:
        return LocalDataIndexResponse(
            manifest=service.get_manifest(),
            availablePriceFiles=service.list_price_files(),
            availableCompanyFiles=service.list_company_files(),
            availableMacroFiles=service.list_macro_files(),
        )
    except ValueError as exc:
        raise _error(500, "LOCAL_JSON_INVALID", "本地数据清单 JSON 格式无效。", str(exc)) from exc


@router.get("/local-data/prices/{symbol}", response_model=PriceDatasetResponse)
def get_price_dataset(
    symbol: str = Path(..., min_length=1, max_length=16, pattern=r"^[A-Za-z0-9.\-]+$"),
) -> PriceDatasetResponse:
    try:
        result = service.get_price_data(symbol)
    except ValueError as exc:
        raise _error(500, "LOCAL_DATA_PATH_INVALID", "本地价格数据路径不安全或不可读取。", str(exc)) from exc
    if result is None:
        normalized = symbol.upper()
        raise _error(
            404,
            "PRICE_DATA_NOT_FOUND",
            f"没有找到 {normalized} 的本地价格数据。",
            "请先运行 Alpha Vantage 下载和清洗流程，或确认 data/processed/prices 中存在对应 JSON 文件。",
        )
    return PriceDatasetResponse.model_validate(result)


@router.get("/company/{ticker}/facts", response_model=CompanyFactsResponse)
def get_company_facts(
    ticker: str = Path(..., min_length=1, max_length=16, pattern=r"^[A-Za-z0-9.\-]+$"),
) -> CompanyFactsResponse:
    try:
        result = service.get_company_facts(ticker)
    except ValueError as exc:
        raise _error(500, "LOCAL_DATA_PATH_INVALID", "本地公司数据路径不安全或不可读取。", str(exc)) from exc
    if result is None:
        normalized = ticker.upper()
        raise _error(
            404,
            "COMPANY_FACTS_NOT_FOUND",
            f"没有找到 {normalized} 的本地公司财务数据。",
            "请先运行 Alpha Vantage 下载和清洗流程，或确认 data/processed/companies 中存在对应 JSON 文件。",
        )
    return CompanyFactsResponse.model_validate(result)
