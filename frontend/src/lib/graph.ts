import type { ConceptNode, Domain } from "../types/concept";

export type GalaxyViewMode = "core" | "all";

export interface GalaxyLink {
  id: string;
  source: ConceptNode;
  target: ConceptNode;
  isRelatedToSelection: boolean;
}

export interface GalaxyPosition {
  x: number;
  y: number;
}

const domainAnchors: Record<Domain, GalaxyPosition> = {
  macro: { x: 26, y: 28 },
  bonds: { x: 61, y: 24 },
  equity: { x: 68, y: 53 },
  statements: { x: 34, y: 72 },
  risk: { x: 73, y: 76 },
  events: { x: 18, y: 54 },
};

const domainOffsets: GalaxyPosition[] = [
  { x: 0, y: 0 },
  { x: -8, y: -5 },
  { x: 8, y: 5 },
  { x: -9, y: 7 },
  { x: 9, y: -7 },
  { x: 0, y: 10 },
  { x: -14, y: 1 },
  { x: 14, y: -1 },
];

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const relationKey = (sourceId: string, targetId: string) =>
  [sourceId, targetId].sort((left, right) => left.localeCompare(right)).join("--");

export const getRelatedConceptIds = (concepts: ConceptNode[], selectedId?: string) => {
  const related = new Set<string>();
  if (!selectedId) return related;

  concepts.forEach((concept) => {
    if (concept.id === selectedId) {
      concept.links.forEach((linkId) => related.add(linkId));
    }

    if (concept.links.includes(selectedId)) {
      related.add(concept.id);
    }
  });

  return related;
};

export const getCoreConceptIds = (concepts: ConceptNode[], selectedId?: string) => {
  const related = getRelatedConceptIds(concepts, selectedId);
  const coreIds = new Set(
    concepts.filter((concept) => concept.difficulty === "Core").map((concept) => concept.id),
  );

  if (selectedId) {
    coreIds.add(selectedId);
    related.forEach((id) => coreIds.add(id));
  }

  if (coreIds.size === 0) {
    concepts
      .map((concept) => ({ id: concept.id, degree: concept.links.length }))
      .sort((left, right) => right.degree - left.degree)
      .slice(0, 8)
      .forEach((concept) => coreIds.add(concept.id));
  }

  return coreIds;
};

export const getVisibleConcepts = (
  concepts: ConceptNode[],
  activeDomain: Domain | "all",
  selectedId: string | undefined,
  viewMode: GalaxyViewMode,
) => {
  const domainConcepts =
    activeDomain === "all" ? concepts : concepts.filter((concept) => concept.domain === activeDomain);

  if (viewMode === "all") return domainConcepts;

  const coreIds = getCoreConceptIds(concepts, selectedId);
  return domainConcepts.filter((concept) => coreIds.has(concept.id));
};

export const getGalaxyLinks = (concepts: ConceptNode[], visibleConcepts: ConceptNode[], selectedId?: string) => {
  const byId = new Map(concepts.map((concept) => [concept.id, concept]));
  const visibleIds = new Set(visibleConcepts.map((concept) => concept.id));
  const seen = new Set<string>();
  const links: GalaxyLink[] = [];

  visibleConcepts.forEach((source) => {
    source.links.forEach((targetId) => {
      if (!visibleIds.has(targetId)) return;

      const target = byId.get(targetId);
      if (!target) return;

      const id = relationKey(source.id, target.id);
      if (seen.has(id)) return;

      seen.add(id);
      links.push({
        id,
        source,
        target,
        isRelatedToSelection: selectedId === source.id || selectedId === target.id,
      });
    });
  });

  return links;
};

export const getGalaxyLayout = (concepts: ConceptNode[]) => {
  const positions = new Map<string, GalaxyPosition>();
  const domainIndexes = new Map<Domain, number>();

  concepts.forEach((concept) => {
    const index = domainIndexes.get(concept.domain) ?? 0;
    const anchor = domainAnchors[concept.domain];
    const offset = domainOffsets[index % domainOffsets.length];
    const ring = Math.floor(index / domainOffsets.length);

    positions.set(concept.id, {
      x: clamp(anchor.x + offset.x + ring * 4, 8, 92),
      y: clamp(anchor.y + offset.y + ring * 6, 12, 88),
    });
    domainIndexes.set(concept.domain, index + 1);
  });

  return positions;
};
