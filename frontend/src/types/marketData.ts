export interface DatasetManifest {
  source: string;
  downloadedAt: string;
  normalizedAt?: string;
  symbols: string[];
  functions: string[];
  macroIndicators?: string[];
  rawRoot?: string;
  processedRoot?: string;
  datasets?: LocalDatasetRecord[];
  sources?: ManifestSource[];
  usage: string;
}

export type LocalDatasetType = "price" | "fundamentals" | "macro" | "knowledge" | "unknown";

export type LocalDatasetStatus =
  | "ok"
  | "ready"
  | "partial"
  | "demo-derived"
  | "planned"
  | "missing"
  | "failed"
  | "error"
  | "unknown";

export interface LocalDatasetRecord {
  id: string;
  symbol: string;
  function?: string;
  type: LocalDatasetType;
  rawPath?: string;
  processedPath?: string;
  status: LocalDatasetStatus;
  cleaned: boolean;
  count?: number;
  message?: string | null;
}

export interface ManifestSource {
  id: string;
  name: string;
  status: LocalDatasetStatus;
  files?: string[];
  note?: string;
}
