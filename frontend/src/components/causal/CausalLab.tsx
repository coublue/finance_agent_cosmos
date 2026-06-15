import type { CausalStep, CausalTemplate, Impact } from "../../types/causal";

interface CausalLabProps {
  templates: CausalTemplate[];
  selectedId: string;
}

const impactText: Record<Impact, string> = {
  positive: "正向影响",
  negative: "负向影响",
  uncertain: "不确定影响",
};

const impactTone: Record<Impact, string> = {
  positive: "变量同向传导或强化后续结果。",
  negative: "变量反向传导或压低后续结果。",
  uncertain: "方向取决于增长、流动性、风险偏好等其他条件。",
};

export function CausalLab({ templates, selectedId }: CausalLabProps) {
  const selected = templates.find((template) => template.id === selectedId) ?? templates[0];

  if (!selected) {
    return (
      <section className="main-panel" aria-label="因果实验室">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">因果实验室</p>
            <h1>暂无因果模板</h1>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="main-panel causal-lab" aria-label="因果实验室">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">因果实验室</p>
          <h1>{selected.name}</h1>
        </div>
      </div>

      <div className="causal-axis-workspace" aria-label={`${selected.name} 因果递进轴`}>
        <p className="causal-summary">{selected.summary}</p>
        <div className="causal-axis">
          {selected.steps.map((step, index) => (
            <CausalAxisNode key={step.id} step={step} index={index} />
          ))}
        </div>
        {selected.explanations?.length ? (
          <p className="causal-axis-footnote">{selected.explanations[0]}</p>
        ) : null}
      </div>
    </section>
  );
}

interface CausalStepCardProps {
  step: CausalStep;
  index: number;
}

function CausalAxisNode({ step, index }: CausalStepCardProps) {
  return (
    <article className={`causal-axis-node ${step.impact}`}>
      <div className="causal-axis-marker">
        <span>{String(index + 1).padStart(2, "0")}</span>
      </div>
      <div className="causal-axis-copy">
        <span className={`impact-badge ${step.impact}`}>{impactText[step.impact]}</span>
        <h2>{step.label}</h2>
        <p>{step.detail}</p>
        <em>{impactTone[step.impact]}</em>
      </div>
    </article>
  );
}
