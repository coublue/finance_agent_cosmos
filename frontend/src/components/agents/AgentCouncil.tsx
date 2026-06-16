import type { AgentInsight, AgentStatus } from "../../types/agent";
import type { MockAnalysis } from "../../lib/mockAnalysis";
import { dataRefLabel, percent } from "../../lib/formatters";
import { DataSourceBadge } from "../shared/DataSourceBadge";

interface AgentCouncilProps {
  agents: AgentInsight[];
  analysis: MockAnalysis;
  statusMessage?: string;
  errorMessage?: string;
}

const statusLabels: Record<AgentStatus, string> = {
  thinking: "思考中",
  analyzing: "分析中",
  complete: "完成",
  warning: "风险提示",
};

export function AgentCouncil({ analysis, statusMessage, errorMessage }: AgentCouncilProps) {
  const activeAgents = analysis.agents.filter((agent) => agent.id !== "teacher");
  const teacher = analysis.agents.find((agent) => agent.id === "teacher");
  const visibleAgents = activeAgents.slice(0, 3);

  return (
    <section className="side-panel agent-council-panel" aria-label="Agent Council 模拟分析工作流">
      <div className="compact-heading">
        <div>
          <p className="eyebrow">Agent 委员会</p>
          <h2>分析工作流</h2>
        </div>
      </div>

      {statusMessage ? (
        <div className={`analysis-status ${errorMessage ? "warning" : ""}`} role="status">
          <strong>{statusMessage}</strong>
          {errorMessage ? <span>{errorMessage}</span> : null}
        </div>
      ) : null}

      <div className="agent-flowline" aria-label="Agent 委员会分析流程">
        <article className="agent-flow-stage problem-stage">
          <Avatar label="问" />
          <div className="agent-flow-copy">
            <span>问题拆解</span>
            <h3>{analysis.topicLabel}</h3>
            <p>{analysis.headline}</p>
          </div>
        </article>

        <div className="flow-connector" aria-hidden="true" />

        <article className="agent-flow-stage multi-agent-stage">
          <div className="stage-title">
            <span>多 Agent 分析</span>
            <strong>{visibleAgents.length} 个视角并行</strong>
          </div>
          <div className="agent-avatar-grid">
            {visibleAgents.map((agent, index) => (
              <AgentBrief key={agent.id} agent={agent} index={index} />
            ))}
          </div>
        </article>

        <div className="flow-connector" aria-hidden="true" />

        <article className="agent-flow-stage teacher-stage">
          <Avatar label="师" />
          <div className="agent-flow-copy">
            <span>老师 Agent 结论</span>
            <h3>{teacher?.summary ?? "综合结论"}</h3>
            <p>{analysis.teacherSummary}</p>
          </div>
        </article>
      </div>
    </section>
  );
}

function AgentBrief({ agent, index }: { agent: AgentInsight; index: number }) {
  return (
    <section className={`agent-orbit-card ${agent.status}`}>
      <Avatar label={agent.name.slice(0, 1)} index={index} />
      <div>
        <header>
          <strong>{agent.name}</strong>
          <span>{statusLabels[agent.status]} / {percent(agent.confidence)}</span>
        </header>
        <p>{agent.summary}</p>
        <ul>
          {agent.reasoning.slice(0, 3).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="agent-data-ref">
          <em>{dataRefLabel(agent.dataRef)}</em>
          <DataSourceBadge {...badgeFromDataRef(agent.dataRef)} compact />
        </div>
      </div>
    </section>
  );
}

function badgeFromDataRef(dataRef: string) {
  if (dataRef.startsWith("policy:")) {
    return { source: "Policy boundary", status: "ready" as const, cleaned: true };
  }
  if (dataRef.includes("concepts") || dataRef.includes("knowledge")) {
    return { source: "Local knowledge", status: "ready" as const, cleaned: true };
  }
  if (dataRef.includes("processed/companies")) {
    return { source: "Company financials", status: "ready" as const, cleaned: true };
  }
  if (dataRef.includes("processed/macro") || dataRef.includes("processed/prices")) {
    return { source: "Local Alpha Vantage", status: "ready" as const, cleaned: true };
  }
  return { source: "Local reference", status: "unknown" as const };
}

function Avatar({ label, index = 0 }: { label: string; index?: number }) {
  return (
    <span className={`agent-avatar tone-${index % 3}`} aria-hidden="true">
      {label}
    </span>
  );
}
