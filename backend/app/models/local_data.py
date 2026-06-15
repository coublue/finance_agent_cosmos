"""Response models for local data API endpoints."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class ApiError(BaseModel):
    code: str
    message: str
    hint: str | None = None


class PriceDatasetResponse(BaseModel):
    symbol: str
    source_path: str = Field(alias="sourcePath")
    data: Any

    model_config = {"populate_by_name": True}


class CompanyFactsResponse(BaseModel):
    ticker: str
    source_path: str = Field(alias="sourcePath")
    facts: Any

    model_config = {"populate_by_name": True}


class LocalDataIndexResponse(BaseModel):
    manifest: dict[str, Any]
    available_price_files: list[str] = Field(alias="availablePriceFiles")
    available_company_files: list[str] = Field(alias="availableCompanyFiles")
    available_macro_files: list[str] = Field(alias="availableMacroFiles")

    model_config = {"populate_by_name": True}
