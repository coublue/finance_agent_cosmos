import {
  agents,
  causalTemplates,
  concepts,
  exampleQuestions,
  learningCards,
  manifest,
} from "./fallbackData";
import type { AgentInsight } from "../types/agent";
import type { CausalTemplate, Impact } from "../types/causal";
import type { ConceptNode, Domain, LearningCard } from "../types/concept";
import type {
  DatasetManifest,
  LocalDatasetRecord,
  LocalDatasetStatus,
  LocalDatasetType,
  ManifestSource,
} from "../types/marketData";

export type ViewMode = "galaxy" | "causal" | "data" | "statements";
export type SuggestedView = "market-galaxy" | "causal-lab" | "financial-statement-lab" | "local-data";

export interface ExampleQuestion {
  id: string;
  question: string;
  conceptIds?: string[];
  templateId?: string;
  dataRefs?: string[];
  suggestedView?: SuggestedView;
}

export interface PrototypeData {
  concepts: ConceptNode[];
  causalTemplates: CausalTemplate[];
  manifest: DatasetManifest;
  agents: AgentInsight[];
  learningCards: LearningCard[];
  exampleQuestions: ExampleQuestion[];
  warnings: string[];
  loadedFrom: "local-json" | "fallback";
}

export const fallbackData: PrototypeData = {
  concepts,
  causalTemplates,
  manifest,
  agents,
  learningCards,
  exampleQuestions: exampleQuestions.map((question, index) => ({
    id: `fallback-${index + 1}`,
    question,
    ...inferExampleMetadata(question),
  })),
  warnings: [],
  loadedFrom: "fallback",
};

const readJson = async <T,>(path: string): Promise<{ data?: T; warning?: string }> => {
  try {
    const response = await fetch(path);
    if (!response.ok) return { warning: `${path} 读取失败：HTTP ${response.status}` };
    return { data: (await response.json()) as T };
  } catch (error) {
    const message = error instanceof Error ? error.message : "未知错误";
    return { warning: `${path} 解析失败：${message}` };
  }
};

export const loadPrototypeData = async (): Promise<PrototypeData> => {
  const [conceptResult, templateResult, exampleResult, manifestResult] = await Promise.all([
    readJson<RawConcept[]>("/concepts.json"),
    readJson<RawCausalTemplate[]>("/causal-templates.json"),
    readJson<Array<RawExampleQuestion | string>>("/example-questions.json"),
    readJson<RawManifest | DatasetManifest>("/manifest.json"),
  ]);

  const loadedConcepts = conceptResult.data ?? [];
  const loadedTemplates = templateResult.data ?? [];
  const loadedExamples = exampleResult.data ?? [];
  const loadedManifest = manifestResult.data ?? manifest;
  const loadedFrom = loadedConcepts.length || loadedTemplates.length || loadedExamples.length ? "local-json" : "fallback";
  const warnings = [
    conceptResult.warning,
    templateResult.warning,
    exampleResult.warning,
    manifestResult.warning,
  ].filter(Boolean) as string[];

  return {
    concepts: loadedConcepts.length ? normalizeConcepts(loadedConcepts) : concepts,
    causalTemplates: loadedTemplates.length ? normalizeTemplates(loadedTemplates) : causalTemplates,
    manifest: normalizeManifest(loadedManifest),
    agents,
    learningCards,
    exampleQuestions: loadedExamples.length ? normalizeExampleQuestions(loadedExamples) : fallbackData.exampleQuestions,
    warnings,
    loadedFrom,
  };
};

interface RawConcept {
  id: string;
  name: string;
  domain: string;
  definition: string;
  difficulty: string;
  relatedConceptIds?: string[];
  exampleQuestions?: string[];
  dataRefs?: string[];
}

interface RawCausalTemplate {
  id: string;
  title?: string;
  name?: string;
  summary: string;
  nodes?: Array<{ id: string; label: string; conceptId?: string; type?: string }>;
  edges?: Array<{ from: string; to: string; impact: string; explanation: string }>;
  explanations?: string[];
  impact?: Record<string, string | string[]>;
}

interface RawExampleQuestion {
  id?: string;
  question: string;
  conceptIds?: string[];
  templateId?: string;
  dataRefs?: string[];
  suggestedView?: SuggestedView;
}

interface RawManifest {
  name?: string;
  source?: string;
  generatedAt?: string;
  downloadedAt?: string | null;
  usage?: string;
  sources?: Array<{
    id?: string;
    name?: string;
    status?: string;
    files?: string[];
    note?: string;
  }>;
  alphaVantage?: {
    downloadedAt?: string | null;
    normalizedAt?: string | null;
    rawRoot?: string;
    processedRoot?: string;
    symbols?: string[];
    priceSymbols?: string[];
    fundamentalSymbols?: string[];
    functions?: string[];
    priceFunctions?: string[];
    fundamentalFunctions?: string[];
    macroIndicators?: string[];
    datasets?: Array<{
      id?: string;
      symbol?: string;
      function?: string;
      type?: string;
      rawPath?: string;
      processedPath?: string;
      status?: string;
      cleaned?: boolean;
      count?: number;
      message?: string | null;
    }>;
  };
}

const normalizeConcepts = (items: RawConcept[]): ConceptNode[] => {
  const radiusX = 36;
  const radiusY = 30;
  return items.map((item, index) => {
    const angle = (index / Math.max(items.length, 1)) * Math.PI * 2;
    return {
      id: item.id,
      name: item.name,
      domain: normalizeDomain(item.domain),
      definition: item.definition,
      difficulty: normalizeDifficulty(item.difficulty),
      x: Math.round(50 + Math.cos(angle) * radiusX),
      y: Math.round(50 + Math.sin(angle) * radiusY),
      links: item.relatedConceptIds ?? [],
      exampleQuestion: item.exampleQuestions?.[0] ?? "可以在问题控制台继续探索这个概念。",
      dataRefs: item.dataRefs,
    };
  });
};

const normalizeTemplates = (items: RawCausalTemplate[]): CausalTemplate[] =>
  items.map((item) => {
    const labels = new Map(item.nodes?.map((node) => [node.id, node.label]) ?? []);
    const steps =
      item.edges?.map((edge, index) => ({
        id: `${edge.from}-${edge.to}-${index}`,
        label: `${labels.get(edge.from) ?? edge.from} -> ${labels.get(edge.to) ?? edge.to}`,
        detail: edge.explanation,
        impact: normalizeImpact(edge.impact),
        from: edge.from,
        to: edge.to,
      })) ?? [];

    return {
      id: item.id,
      name: item.title ?? item.name ?? item.id,
      summary: item.summary,
      steps,
      nodes: item.nodes,
      edges: item.edges?.map((edge, index) => ({
        id: `${edge.from}-${edge.to}-${index}`,
        from: edge.from,
        to: edge.to,
        impact: normalizeImpact(edge.impact),
        explanation: edge.explanation,
      })),
      explanations: item.explanations,
      impactSummary: item.impact,
    };
  });

const normalizeExampleQuestions = (items: Array<RawExampleQuestion | string>): ExampleQuestion[] =>
  items.map((item, index) => {
    if (typeof item === "string") {
      return { id: `example-${index + 1}`, question: item, ...inferExampleMetadata(item) };
    }
    const inferred = inferExampleMetadata(item.question);
    return {
      id: item.id ?? `example-${index + 1}`,
      question: item.question,
      conceptIds: item.conceptIds ?? inferred.conceptIds,
      templateId: item.templateId ?? inferred.templateId,
      dataRefs: item.dataRefs ?? inferred.dataRefs,
      suggestedView: item.suggestedView ?? inferred.suggestedView,
    };
  });

const normalizeManifest = (value: RawManifest | DatasetManifest): DatasetManifest => {
  const raw = value as RawManifest;
  const direct = value as Partial<DatasetManifest>;
  const datasets = normalizeDatasets(direct.datasets || raw.alphaVantage?.datasets || []);
  const symbolsFromDatasets = Array.from(new Set(datasets.map((dataset) => dataset.symbol).filter(Boolean)));
  const functionsFromDatasets = Array.from(
    new Set(datasets.map((dataset) => dataset.function).filter((item): item is string => Boolean(item))),
  );
  const alphaSymbols = [
    ...(raw.alphaVantage?.symbols ?? []),
    ...(raw.alphaVantage?.priceSymbols ?? []),
    ...(raw.alphaVantage?.fundamentalSymbols ?? []),
  ];
  const alphaFunctions = [
    ...(raw.alphaVantage?.functions ?? []),
    ...(raw.alphaVantage?.priceFunctions ?? []),
    ...(raw.alphaVantage?.fundamentalFunctions ?? []),
  ];

  return {
    source: direct.source || raw.name || "本地演示数据包",
    downloadedAt:
      direct.downloadedAt ||
      raw.alphaVantage?.downloadedAt ||
      raw.alphaVantage?.normalizedAt ||
      raw.generatedAt ||
      "尚未下载",
    normalizedAt: direct.normalizedAt || raw.alphaVantage?.normalizedAt || undefined,
    symbols: direct.symbols?.length ? direct.symbols : alphaSymbols.length ? alphaSymbols : symbolsFromDatasets,
    functions: direct.functions?.length ? direct.functions : alphaFunctions.length ? alphaFunctions : functionsFromDatasets,
    macroIndicators: direct.macroIndicators || raw.alphaVantage?.macroIndicators || [],
    rawRoot: direct.rawRoot || raw.alphaVantage?.rawRoot,
    processedRoot: direct.processedRoot || raw.alphaVantage?.processedRoot,
    datasets,
    sources: normalizeSources(direct.sources || raw.sources || []),
    usage: direct.usage ?? "仅用于金融教育和本地演示，不构成投资建议。",
  };
};

const normalizeDatasets = (items: unknown[]): LocalDatasetRecord[] =>
  items.map((item, index) => {
    const record = item as Partial<LocalDatasetRecord>;
    return {
      id: String(record.id ?? `dataset-${index + 1}`),
      symbol: String(record.symbol ?? "UNKNOWN"),
      function: typeof record.function === "string" ? record.function : undefined,
      type: normalizeDatasetType(String(record.type ?? "unknown")),
      rawPath: record.rawPath,
      processedPath: record.processedPath,
      status: normalizeStatus(String(record.status ?? "unknown")),
      cleaned: Boolean(record.cleaned),
      count: typeof record.count === "number" ? record.count : undefined,
      message: typeof record.message === "string" ? record.message : null,
    };
  });

const normalizeSources = (items: unknown[]): ManifestSource[] =>
  items.map((item, index) => {
    const source = item as Partial<ManifestSource>;
    return {
      id: String(source.id ?? `source-${index + 1}`),
      name: String(source.name ?? source.id ?? `数据源 ${index + 1}`),
      status: normalizeStatus(String(source.status ?? "unknown")),
      files: source.files,
      note: source.note,
    };
  });

const normalizeDatasetType = (type: string): LocalDatasetType => {
  if (type === "price" || type === "fundamentals" || type === "macro" || type === "knowledge") return type;
  return "unknown";
};

const normalizeStatus = (status: string): LocalDatasetStatus => {
  if (
    status === "ok" ||
    status === "ready" ||
    status === "partial" ||
    status === "demo-derived" ||
    status === "planned" ||
    status === "missing" ||
    status === "failed" ||
    status === "error"
  ) {
    return status;
  }
  return "unknown";
};

const normalizeDomain = (domain: string): Domain => {
  const key = domain.toLowerCase();
  if (key.includes("macro") || domain.includes("宏观")) return "macro";
  if (key.includes("equity") || domain.includes("股票")) return "equity";
  if (key.includes("bond") || domain.includes("债券")) return "bonds";
  if (key.includes("statement") || domain.includes("财务")) return "statements";
  if (key.includes("risk") || domain.includes("风险")) return "risk";
  return "events";
};

const normalizeDifficulty = (difficulty: string): ConceptNode["difficulty"] => {
  const key = difficulty.toLowerCase();
  if (key.includes("advanced") || difficulty.includes("高级") || difficulty.includes("进阶")) return "Advanced";
  if (key.includes("intermediate") || key.includes("core") || difficulty.includes("中级") || difficulty.includes("核心")) {
    return "Core";
  }
  return "Intro";
};

const normalizeImpact = (impact: string): Impact => {
  if (impact === "positive" || impact === "negative") return impact;
  return "uncertain";
};

export function inferExampleMetadata(question: string): Omit<ExampleQuestion, "id" | "question"> {
  const lower = question.toLowerCase();
  if (question.includes("通胀") || lower.includes("inflation") || lower.includes("cpi")) {
    return {
      conceptIds: ["inflation", "monetary-policy", "yield", "discount-rate"],
      templateId: "inflation-shock",
      dataRefs: ["processed/macro/cpi.json", "processed/prices/spy.daily.json"],
      suggestedView: "causal-lab",
    };
  }
  if (question.includes("收益率曲线") || question.includes("倒挂") || lower.includes("curve")) {
    return {
      conceptIds: ["yield-curve-inversion", "yield", "recession", "credit-risk"],
      templateId: "yield-curve-inversion",
      dataRefs: ["processed/macro/rates.json", "processed/prices/spy.daily.json", "processed/prices/tlt.daily.json"],
      suggestedView: "causal-lab",
    };
  }
  if (question.includes("现金") || question.includes("利润") || question.includes("盈利") || lower.includes("cash")) {
    return {
      conceptIds: ["earnings", "income-statement", "cash-flow-statement", "free-cash-flow", "working-capital"],
      templateId: "earnings-slowdown",
      dataRefs: ["processed/companies/aapl.financials.json"],
      suggestedView: "financial-statement-lab",
    };
  }
  if (question.includes("高 PE") || question.includes("市盈率") || lower.includes("pe")) {
    return {
      conceptIds: ["pe-ratio", "equity-valuation", "growth-stock", "earnings", "discount-rate"],
      templateId: "earnings-slowdown",
      dataRefs: ["processed/companies/aapl.financials.json", "processed/prices/spy.daily.json"],
      suggestedView: "market-galaxy",
    };
  }
  if (question.includes("油价") || question.includes("美元") || lower.includes("oil") || lower.includes("dollar")) {
    return {
      conceptIds: ["oil-price", "dollar-strength", "inflation", "risk-premium"],
      templateId: "oil-price-rise",
      dataRefs: ["processed/prices/uup.daily.json", "processed/prices/uso.daily.json", "processed/macro/cpi.json"],
      suggestedView: "causal-lab",
    };
  }
  if (question.includes("危机") || question.includes("2008") || question.includes("信用") || lower.includes("crisis")) {
    return {
      conceptIds: ["financial-crisis", "credit-risk", "liquidity-risk", "leverage", "market-risk"],
      templateId: "yield-curve-inversion",
      dataRefs: ["processed/prices/spy.daily.json", "processed/prices/tlt.daily.json"],
      suggestedView: "market-galaxy",
    };
  }
  if (question.includes("债券") || question.includes("收益率") || lower.includes("bond") || lower.includes("yield")) {
    return {
      conceptIds: ["yield", "duration", "discount-rate"],
      templateId: "interest-rate-rise",
      dataRefs: ["processed/prices/tlt.daily.json", "processed/macro/rates.json"],
      suggestedView: "causal-lab",
    };
  }
  if (question.includes("利率") || question.includes("成长股") || lower.includes("growth")) {
    return {
      conceptIds: ["growth-stock", "discount-rate", "equity-valuation", "yield", "monetary-policy"],
      templateId: "interest-rate-rise",
      dataRefs: ["processed/prices/qqq.daily.json", "processed/prices/tlt.daily.json", "processed/macro/rates.json"],
      suggestedView: "causal-lab",
    };
  }
  return { suggestedView: "market-galaxy" };
}
