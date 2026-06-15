from typing import Literal

from pydantic import BaseModel, Field


AgentStatus = Literal["thinking", "analyzing", "complete", "warning"]


class AnalysisRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=1200)
    use_deepseek: bool = True


class AgentInsight(BaseModel):
    id: str
    name: str
    role: str
    status: AgentStatus = "complete"
    confidence: float = Field(..., ge=0, le=1)
    summary: str
    reasoning: list[str] = Field(default_factory=list)
    concepts: list[str] = Field(default_factory=list)
    dataRef: str = ""


class CausalStep(BaseModel):
    id: str
    title: str
    summary: str
    polarity: Literal["positive", "negative", "mixed", "uncertain"] = "uncertain"
    confidence: float = Field(..., ge=0, le=1)
    dataRef: str = ""


class LearningCard(BaseModel):
    id: str
    concept: str
    beginnerTake: str
    whyItMatters: str
    related: list[str] = Field(default_factory=list)
    nextQuestion: str


class AnalysisResponse(BaseModel):
    question: str
    topic: str
    topicLabel: str
    headline: str
    agents: list[AgentInsight]
    causalChain: list[CausalStep]
    teacherSummary: str
    learningCards: list[LearningCard]
    dataRefs: list[str]
    warnings: list[str]
    source: Literal["deepseek", "fallback"] = "fallback"
