import type { DatasetManifest, LocalDatasetRecord, LocalDatasetStatus } from "../../types/marketData";

interface DataSourceBadgeProps {
  dataset?: LocalDatasetRecord | null;
  manifest?: DatasetManifest;
  source?: string;
  status?: LocalDatasetStatus;
  cleaned?: boolean;
  timestamp?: string;
  message?: string | null;
  compact?: boolean;
}

const statusLabels: Record<LocalDatasetStatus, string> = {
  ok: "real",
  ready: "ready",
  partial: "partial",
  "demo-derived": "demo-derived",
  planned: "planned",
  missing: "missing",
  failed: "failed",
  error: "failed",
  unknown: "unknown",
};

const sourceLabels: Record<string, string> = {
  fundamentals: "Alpha Vantage",
  price: "Alpha Vantage",
  macro: "Alpha Vantage",
  knowledge: "Local knowledge",
  unknown: "Local data",
};

export function DataSourceBadge({
  dataset,
  manifest,
  source,
  status,
  cleaned,
  timestamp,
  message,
  compact = false,
}: DataSourceBadgeProps) {
  const resolvedStatus = status ?? dataset?.status ?? inferStatusFromSource(source);
  const resolvedCleaned = cleaned ?? dataset?.cleaned ?? false;
  const resolvedSource = source ?? (dataset ? sourceLabels[dataset.type] : undefined) ?? "Local data";
  const resolvedTimestamp = timestamp ?? manifest?.normalizedAt ?? manifest?.downloadedAt;
  const resolvedMessage = message ?? dataset?.message;
  const statusText = buildStatusText(resolvedStatus, resolvedCleaned);
  const title = [resolvedSource, statusText, resolvedTimestamp].filter(Boolean).join(" | ");

  return (
    <span className={`data-source-badge ${resolvedStatus} ${compact ? "compact" : ""}`} title={title}>
      <strong>{resolvedSource}</strong>
      <em>{statusText}</em>
      {!compact && resolvedTimestamp ? <small>{formatTimestamp(resolvedTimestamp)}</small> : null}
      {!compact && resolvedMessage ? <small className="badge-message">{resolvedMessage}</small> : null}
    </span>
  );
}

function buildStatusText(status: LocalDatasetStatus, cleaned: boolean) {
  const label = statusLabels[status] ?? "unknown";
  if (status === "ok" && cleaned) return "real / cleaned";
  if (status === "ready") return "ready";
  if (status === "partial" && cleaned) return "partial / cleaned";
  return label;
}

function inferStatusFromSource(source: string | undefined): LocalDatasetStatus {
  const normalized = source?.toLowerCase() ?? "";
  if (normalized.includes("demo-derived")) return "demo-derived";
  if (normalized.includes("fallback")) return "demo-derived";
  if (normalized.includes("alpha vantage")) return "ready";
  return "unknown";
}

function formatTimestamp(value: string) {
  if (!value || value === "尚未下载") return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString().replace(".000Z", "Z");
}
