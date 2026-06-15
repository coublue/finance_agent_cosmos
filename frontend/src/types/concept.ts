export type Domain =
  | "macro"
  | "equity"
  | "bonds"
  | "statements"
  | "risk"
  | "events";

export interface ConceptNode {
  id: string;
  name: string;
  domain: Domain;
  definition: string;
  difficulty: "Intro" | "Core" | "Advanced";
  x: number;
  y: number;
  links: string[];
  exampleQuestion: string;
  dataRefs?: string[];
}

export interface LearningCard {
  id: string;
  concept: string;
  beginnerTake: string;
  whyItMatters: string;
  related: string[];
  nextQuestion: string;
}
