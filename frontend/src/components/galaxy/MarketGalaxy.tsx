import { useMemo, useState } from "react";
import type { ConceptNode, Domain } from "../../types/concept";
import { dataRefLabel, difficultyLabel, domainLabel } from "../../lib/formatters";
import {
  getGalaxyLayout,
  getGalaxyLinks,
  getRelatedConceptIds,
  getVisibleConcepts,
  type GalaxyViewMode,
} from "../../lib/graph";

interface MarketGalaxyProps {
  concepts: ConceptNode[];
  activeDomain: Domain | "all";
  selectedId: string;
  onSelect: (id: string) => void;
}

const legendDomains: Domain[] = ["macro", "equity", "bonds", "statements", "risk", "events"];

export function MarketGalaxy({ concepts, activeDomain, selectedId, onSelect }: MarketGalaxyProps) {
  const selected = concepts.find((concept) => concept.id === selectedId) ?? concepts[0];
  const selectedGraphId = selected?.id;
  const [viewMode, setViewMode] = useState<GalaxyViewMode>("core");

  const layout = useMemo(() => getGalaxyLayout(concepts), [concepts]);
  const relatedIds = useMemo(() => getRelatedConceptIds(concepts, selectedGraphId), [concepts, selectedGraphId]);
  const visibleConcepts = useMemo(
    () => getVisibleConcepts(concepts, activeDomain, selectedGraphId, viewMode),
    [activeDomain, concepts, selectedGraphId, viewMode],
  );
  const galaxyLinks = useMemo(
    () => getGalaxyLinks(concepts, visibleConcepts, selectedGraphId),
    [concepts, selectedGraphId, visibleConcepts],
  );

  const activeRelations = galaxyLinks.filter((link) => link.isRelatedToSelection).length;
  const visibleDescription =
    viewMode === "core" ? `核心视图：显示 ${visibleConcepts.length} 个关键概念` : `全部视图：显示 ${visibleConcepts.length} 个概念`;

  return (
    <section className="main-panel galaxy-panel" aria-label="金融知识星图">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">知识星图</p>
          <h1>金融概念关系地图</h1>
        </div>
        <div className="galaxy-actions" aria-label="星图显示模式">
          <button
            className={viewMode === "core" ? "active" : ""}
            type="button"
            aria-pressed={viewMode === "core"}
            onClick={() => setViewMode("core")}
          >
            核心视图
          </button>
          <button
            className={viewMode === "all" ? "active" : ""}
            type="button"
            aria-pressed={viewMode === "all"}
            onClick={() => setViewMode("all")}
          >
            显示全部
          </button>
        </div>
      </div>

      <div className="galaxy-stage">
        <div className="galaxy-help">
          <strong>节点 = 金融概念，颜色 = 领域，连线 = 相关关系</strong>
          <span>{visibleDescription}。选中节点后，只突出它的直接关系，其余连接会弱化。</span>
        </div>
        <div className="galaxy-legend" aria-label="领域图例">
          {legendDomains.map((domain) => (
            <span key={domain}>
              <i className={`domain-dot ${domain}`} />
              {domainLabel(domain)}
            </span>
          ))}
        </div>

        <svg className="galaxy-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {galaxyLinks.map((link) => {
            const sourcePosition = layout.get(link.source.id) ?? link.source;
            const targetPosition = layout.get(link.target.id) ?? link.target;
            return (
              <line
                key={link.id}
                x1={sourcePosition.x}
                y1={sourcePosition.y}
                x2={targetPosition.x}
                y2={targetPosition.y}
                className={link.isRelatedToSelection ? "selected" : "muted"}
              />
            );
          })}
        </svg>

        {visibleConcepts.map((concept) => {
          const position = layout.get(concept.id) ?? concept;
          const isSelected = selectedGraphId === concept.id;
          const isRelated = relatedIds.has(concept.id);
          const isDimmed = Boolean(selectedGraphId) && !isSelected && !isRelated;

          return (
            <button
              key={concept.id}
              className={`concept-node ${concept.domain} ${isSelected ? "selected" : ""} ${
                isRelated ? "related" : ""
              } ${isDimmed ? "dimmed" : ""}`}
              style={{ left: `${position.x}%`, top: `${position.y}%` }}
              onClick={() => onSelect(concept.id)}
              type="button"
              title={concept.definition}
            >
              <span className="node-core" />
              <span className="node-label">{concept.name}</span>
            </button>
          );
        })}
      </div>

      <div className="concept-detail">
        <div>
          <span className={`domain-badge ${selected?.domain}`}>{domainLabel(selected?.domain)}</span>
          <h2>{selected?.name}</h2>
          <p>{selected?.definition}</p>
        </div>
        <div className="detail-grid">
          <span>
            难度 <strong>{selected ? difficultyLabel(selected.difficulty) : "核心"}</strong>
          </span>
          <span>
            直接关系 <strong>{activeRelations} 条高亮连接</strong>
          </span>
          <span>
            示例问题 <strong>{selected?.exampleQuestion}</strong>
          </span>
          <span>
            关联数据 <strong>{selected?.dataRefs?.map(dataRefLabel).join("，") ?? "本地知识库"}</strong>
          </span>
        </div>
      </div>
    </section>
  );
}
