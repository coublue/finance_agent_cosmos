"""Helpers for reading local V1 demo data and processed market datasets."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Iterable


PROJECT_ROOT = Path(__file__).resolve().parents[3]
DATA_ROOT = PROJECT_ROOT / "data"
PROCESSED_ROOT = DATA_ROOT / "processed"
MANIFEST_PATH = DATA_ROOT / "manifest.json"


class LocalDataService:
    def __init__(self, data_root: Path | str = DATA_ROOT) -> None:
        self.data_root = Path(data_root).resolve()
        self.processed_root = self.data_root / "processed"
        self.manifest_path = self.data_root / "manifest.json"

    def get_concepts(self) -> list[dict[str, Any]]:
        return self._read_json(self.data_root / "concepts.json", default=[])

    def get_causal_templates(self) -> list[dict[str, Any]]:
        return self._read_json(self.data_root / "causal-templates.json", default=[])

    def get_manifest(self) -> dict[str, Any]:
        return self._read_json(self.manifest_path, default={})

    def get_price_data(self, symbol: str) -> dict[str, Any] | None:
        path = self._find_dataset_file(
            category="prices",
            symbol=symbol,
            dataset_type="price",
            fallback_names=[
                f"{symbol.lower()}.daily.json",
                f"{symbol.upper()}_TIME_SERIES_DAILY.json",
                f"{symbol.upper()}.json",
            ],
        )
        if path is None:
            return None
        payload = self._read_json(path, default={})
        return {
            "symbol": symbol.upper(),
            "sourcePath": self._relative_to_data(path),
            "data": payload,
        }

    def get_company_facts(self, ticker: str) -> dict[str, Any] | None:
        path = self._find_dataset_file(
            category="companies",
            symbol=ticker,
            dataset_type="fundamentals",
            fallback_names=[
                f"{ticker.lower()}.financials.json",
                f"{ticker.upper()}_OVERVIEW.json",
                f"{ticker.upper()}.json",
            ],
        )
        if path is None:
            return None
        payload = self._read_json(path, default={})
        return {
            "ticker": ticker.upper(),
            "sourcePath": self._relative_to_data(path),
            "facts": payload,
        }

    def list_price_files(self) -> list[str]:
        return self._list_json_names(self.processed_root / "prices")

    def list_company_files(self) -> list[str]:
        return self._list_json_names(self.processed_root / "companies")

    def list_macro_files(self) -> list[str]:
        return self._list_json_names(self.processed_root / "macro")

    def read_price(self, name: str) -> dict[str, Any]:
        return self._read_json(self.processed_root / "prices" / name, default={})

    def read_company(self, name: str) -> dict[str, Any]:
        return self._read_json(self.processed_root / "companies" / name, default={})

    def read_macro(self, name: str) -> dict[str, Any]:
        return self._read_json(self.processed_root / "macro" / name, default={})

    def _find_dataset_file(
        self,
        *,
        category: str,
        symbol: str,
        dataset_type: str,
        fallback_names: Iterable[str],
    ) -> Path | None:
        normalized_symbol = symbol.upper()
        manifest = self.get_manifest()
        datasets = manifest.get("alphaVantage", {}).get("datasets", [])

        for dataset in datasets:
            if not isinstance(dataset, dict):
                continue
            if dataset.get("symbol", "").upper() != normalized_symbol:
                continue
            if dataset.get("type") != dataset_type:
                continue
            processed_path = dataset.get("processedPath")
            if not processed_path:
                continue
            path = self._resolve_data_path(processed_path)
            if path.exists() and path.is_file():
                return path

        category_root = self.processed_root / category
        for name in fallback_names:
            path = category_root / self._safe_file_name(name)
            if path.exists() and path.is_file():
                return path
        return None

    def _resolve_data_path(self, path_value: str) -> Path:
        path = Path(path_value)
        if not path.is_absolute():
            if path.parts and path.parts[0] == self.data_root.name:
                path = self.data_root.parent / path
            else:
                path = self.data_root / path
        resolved = path.resolve()
        if not self._is_inside_data_root(resolved):
            raise ValueError(f"Path is outside data root: {path_value}")
        return resolved

    def _relative_to_data(self, path: Path) -> str:
        try:
            return path.resolve().relative_to(self.data_root).as_posix()
        except ValueError:
            return path.name

    def _is_inside_data_root(self, path: Path) -> bool:
        try:
            path.relative_to(self.data_root)
            return True
        except ValueError:
            return False

    @staticmethod
    def _safe_file_name(value: str) -> str:
        return Path(value).name

    @staticmethod
    def _read_json(path: Path, default: Any) -> Any:
        if not path.exists():
            return default
        try:
            with path.open("r", encoding="utf-8") as file:
                return json.load(file)
        except json.JSONDecodeError as exc:
            raise ValueError(f"JSON file is invalid: {path}") from exc

    @staticmethod
    def _list_json_names(path: Path) -> list[str]:
        if not path.exists():
            return []
        return sorted(item.name for item in path.glob("*.json") if item.is_file())
