export type AgentStatus = "thinking" | "analyzing" | "complete" | "warning";

export interface AgentInsight {
  id: string;
  name: string;
  role: string;
  status: AgentStatus;
  confidence: number;
  summary: string;
  reasoning: string[];
  concepts: string[];
  dataRef: string;
}
