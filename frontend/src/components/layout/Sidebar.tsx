import type { Domain } from "../../types/concept";
import { domainLabel } from "../../lib/formatters";
import type { ViewMode } from "../../lib/localData";
import type { ReactNode } from "react";

interface SidebarProps {
  activeDomain: Domain | "all";
  onDomainChange: (domain: Domain | "all") => void;
  activeMode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  children?: ReactNode;
}

const domains: Array<Domain | "all"> = ["all", "macro", "equity", "bonds", "statements", "risk", "events"];

export function Sidebar({ activeDomain, onDomainChange, activeMode, onModeChange, children }: SidebarProps) {
  const showDomainFilter = activeMode === "galaxy";

  return (
    <aside className="sidebar" aria-label="金融领域导航">
      <div className="brand-block">
        <div>
          <strong>Finance Agent Cosmos</strong>
          <span>金融学习驾驶舱</span>
        </div>
      </div>

      <div className="mode-switch" role="tablist" aria-label="主视图">
        <button
          className={activeMode === "galaxy" ? "active" : ""}
          onClick={() => onModeChange("galaxy")}
          type="button"
        >
          知识星图
        </button>
        <button
          className={activeMode === "causal" ? "active" : ""}
          onClick={() => onModeChange("causal")}
          type="button"
        >
          因果实验室
        </button>
        <button
          className={activeMode === "statements" ? "active" : ""}
          onClick={() => onModeChange("statements")}
          type="button"
        >
          财务实验室
        </button>
        <button
          className={activeMode === "data" ? "active" : ""}
          onClick={() => onModeChange("data")}
          type="button"
        >
          本地数据
        </button>
      </div>

      {showDomainFilter ? (
        <nav className="domain-nav" aria-label="领域筛选">
          {domains.map((domain) => (
            <button
              key={domain}
              className={activeDomain === domain ? "active" : ""}
              onClick={() => onDomainChange(domain)}
              type="button"
            >
              <span className={`domain-dot ${domain}`} />
              <span>{domain === "all" ? "全部领域" : domainLabel(domain)}</span>
            </button>
          ))}
        </nav>
      ) : (
        <div className="sidebar-context">
          <span>当前视图</span>
          <strong>{modeContextLabel(activeMode)}</strong>
          <p>{modeContextCopy(activeMode)}</p>
        </div>
      )}

      {children}

      <div className="dataset-chip">
        <span>本地优先</span>
        <strong>知识库与数据包就绪</strong>
      </div>
    </aside>
  );
}

const modeContextLabel = (mode: ViewMode) => {
  if (mode === "causal") return "因果链解释";
  if (mode === "statements") return "三张表学习";
  if (mode === "data") return "本地数据状态";
  return "概念筛选";
};

const modeContextCopy = (mode: ViewMode) => {
  if (mode === "causal") return "因果实验室不需要领域筛选，直接聚焦当前问题的变量传导。";
  if (mode === "statements") return "财务实验室聚焦公司报表与现金流，不显示概念领域筛选。";
  if (mode === "data") return "本地数据页展示数据包状态、图表预览和清洗结果。";
  return "选择领域后，星图只保留相关概念。";
};
