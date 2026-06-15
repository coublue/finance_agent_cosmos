export type Impact = "positive" | "negative" | "uncertain";

export interface CausalStep {
  id: string;
  label: string;
  detail: string;
  impact: Impact;
  from?: string;
  to?: string;
}

export interface CausalNode {
  id: string;
  label: string;
  conceptId?: string;
  type?: string;
}

export interface CausalEdge {
  id: string;
  from: string;
  to: string;
  impact: Impact;
  explanation: string;
}

export interface CausalTemplate {
  id: string;
  name: string;
  summary: string;
  steps: CausalStep[];
  nodes?: CausalNode[];
  edges?: CausalEdge[];
  explanations?: string[];
  impactSummary?: Record<string, string | string[]>;
}
