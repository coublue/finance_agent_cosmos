import type { AgentInsight } from "../types/agent";
import type { LearningCard } from "../types/concept";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000";

export interface ApiErrorDetail {
  code: string;
  message: string;
  hint?: string;
}

export class ApiClientError extends Error {
  status: number;
  detail?: ApiErrorDetail;

  constructor(status: number, message: string, detail?: ApiErrorDetail) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.detail = detail;
  }
}

export type AnalysisSource = "deepseek" | "fallback";

export interface AnalysisRequest {
  question: string;
  use_deepseek?: boolean;
}

export interface ApiCausalStep {
  id: string;
  title: string;
  summary: string;
  polarity: "positive" | "negative" | "mixed" | "uncertain";
  confidence: number;
  dataRef: string;
}

export interface AnalysisResponse {
  question: string;
  topic: string;
  topicLabel: string;
  headline: string;
  agents: AgentInsight[];
  causalChain: ApiCausalStep[];
  teacherSummary: string;
  learningCards: LearningCard[];
  dataRefs: string[];
  warnings: string[];
  source: AnalysisSource;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    let detail: ApiErrorDetail | undefined;
    try {
      const payload = (await response.json()) as { detail?: ApiErrorDetail };
      detail = payload.detail;
    } catch {
      detail = undefined;
    }
    throw new ApiClientError(response.status, detail?.message ?? `API 请求失败：HTTP ${response.status}`, detail);
  }
  return (await response.json()) as T;
}

export const financeApi = {
  getConcepts: () => requestJson<unknown[]>("/api/concepts"),
  getCausalTemplates: () => requestJson<unknown[]>("/api/causal-templates"),
  getLocalDataManifest: () => requestJson<unknown>("/api/local-data/manifest"),
  getPriceData: (symbol: string) => requestJson<unknown>(`/api/local-data/prices/${encodeURIComponent(symbol)}`),
  getCompanyFacts: (ticker: string) => requestJson<unknown>(`/api/company/${encodeURIComponent(ticker)}/facts`),
  analyzeQuestion: (payload: AnalysisRequest) =>
    requestJson<AnalysisResponse>("/api/analysis", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }),
};
