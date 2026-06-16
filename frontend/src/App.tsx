import { useEffect, useMemo, useState } from "react";
import { AgentCouncil } from "./components/agents/AgentCouncil";
import { CausalLab } from "./components/causal/CausalLab";
import type { AnalysisProgressState } from "./components/causal/AnalysisProgress";
import { DataBrowser } from "./components/data-browser/DataBrowser";
import { MarketGalaxy } from "./components/galaxy/MarketGalaxy";
import { LearningCards } from "./components/learning/LearningCards";
import { Sidebar } from "./components/layout/Sidebar";
import { QuestionConsole } from "./components/question/QuestionConsole";
import { Disclaimer } from "./components/shared/Disclaimer";
import { FinancialStatementLab } from "./components/statements/FinancialStatementLab";
import { ApiClientError, financeApi } from "./lib/api";
import { fallbackData, inferExampleMetadata, loadPrototypeData } from "./lib/localData";
import type { ExampleQuestion, PrototypeData, ViewMode } from "./lib/localData";
import { getMockAnalysis } from "./lib/mockAnalysis";
import type { MockAnalysis } from "./lib/mockAnalysis";
import type { CausalTemplate, Impact } from "./types/causal";
import type { Domain } from "./types/concept";
import "./styles/globals.css";

const getQuestionText = (question: string | ExampleQuestion) =>
  typeof question === "string" ? question : question.question;

const analysisStages = [
  { min: 0, max: 20, label: "问题拆解" },
  { min: 20, max: 55, label: "多 Agent 分析" },
  { min: 55, max: 75, label: "因果链生成" },
  { min: 75, max: 90, label: "学习卡片生成" },
  { min: 90, max: 100, label: "可视化渲染完成" },
];

const getAnalysisStage = (percent: number) =>
  analysisStages.find((stage) => percent >= stage.min && percent <= stage.max)?.label ?? analysisStages[0].label;

const initialAnalysisProgress: AnalysisProgressState = {
  percent: 100,
  stage: "已完成",
};

function App() {
  const [data, setData] = useState<PrototypeData>(fallbackData);
  const [activeDomain, setActiveDomain] = useState<Domain | "all">("all");
  const [activeMode, setActiveMode] = useState<ViewMode>("galaxy");
  const [selectedConcept, setSelectedConcept] = useState(fallbackData.concepts[0].id);
  const [selectedTemplate, setSelectedTemplate] = useState(fallbackData.causalTemplates[0].id);
  const [currentQuestion, setCurrentQuestion] = useState(fallbackData.exampleQuestions[0].question);
  const [isLoading, setIsLoading] = useState(true);
  const [dataWarnings, setDataWarnings] = useState<string[]>([]);
  const [dataSource, setDataSource] = useState<"local-json" | "fallback">("fallback");
  const [analysis, setAnalysis] = useState<MockAnalysis>(() =>
    getMockAnalysis(fallbackData.exampleQuestions[0].question, fallbackData.agents),
  );
  const [analysisSourceLabel, setAnalysisSourceLabel] = useState("本地 fallback");
  const [analysisStatus, setAnalysisStatus] = useState("本地演示分析已就绪");
  const [analysisError, setAnalysisError] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState<AnalysisProgressState>(initialAnalysisProgress);
  const [dynamicTemplate, setDynamicTemplate] = useState<CausalTemplate | null>(null);

  useEffect(() => {
    if (!isAnalyzing) return undefined;

    const timer = window.setInterval(() => {
      setAnalysisProgress((previous) => {
        const increment = previous.percent < 20 ? 5 : previous.percent < 55 ? 4 : previous.percent < 75 ? 3 : 1;
        const percent = Math.min(92, previous.percent + increment);
        return { percent, stage: getAnalysisStage(percent) };
      });
    }, 650);

    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    loadPrototypeData()
      .then((loaded) => {
        if (!isMounted) return;
        setData(loaded);
        setDataWarnings(loaded.warnings);
        setDataSource(loaded.loadedFrom);

        const firstQuestion = loaded.exampleQuestions[0] ?? fallbackData.exampleQuestions[0];
        applyQuestionContext(firstQuestion, loaded, false);
      })
      .catch((error) => {
        if (!isMounted) return;
        const message = error instanceof Error ? error.message : "未知错误";
        setDataWarnings([`本地数据加载失败，已切换到内置演示数据：${message}`]);
        setDataSource("fallback");
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const causalTemplates = useMemo(
    () => (dynamicTemplate ? [dynamicTemplate, ...data.causalTemplates.filter((item) => item.id !== dynamicTemplate.id)] : data.causalTemplates),
    [data.causalTemplates, dynamicTemplate],
  );

  const runApiAnalysis = (questionText: string, localAnalysis: MockAnalysis) => {
    setIsAnalyzing(true);
    setAnalysisProgress({ percent: 0, stage: getAnalysisStage(0) });
    setAnalysisStatus("正在请求后端分析");
    setAnalysisError("");

    financeApi
      .analyzeQuestion({ question: questionText, use_deepseek: true })
      .then((response) => {
        const nextAnalysis: MockAnalysis = {
          topic: response.topic as MockAnalysis["topic"],
          topicLabel: response.topicLabel,
          headline: response.headline,
          teacherSummary: response.teacherSummary,
          agents: response.agents.length ? response.agents : localAnalysis.agents,
          learningCards: response.learningCards.length ? response.learningCards : localAnalysis.learningCards,
        };

        setAnalysis(nextAnalysis);
        setAnalysisSourceLabel(response.source === "deepseek" ? "后端 DeepSeek" : "后端 fallback");
        setAnalysisStatus(response.source === "deepseek" ? "已使用后端 Agent 分析" : "后端返回结构化 fallback");
        setAnalysisError(response.warnings[0] ?? "");

        const apiTemplate = toCausalTemplate(response.topic, response.topicLabel, response.headline, response.causalChain);
        setDynamicTemplate(apiTemplate);
        if (apiTemplate && activeMode === "causal") setSelectedTemplate(apiTemplate.id);
      })
      .catch((error) => {
        const message =
          error instanceof ApiClientError
            ? error.detail?.message ?? error.message
            : error instanceof Error
              ? error.message
              : "未知错误";
        setAnalysis(localAnalysis);
        setDynamicTemplate(null);
        setAnalysisSourceLabel("本地 fallback");
        setAnalysisStatus("API 失败，已回退到本地 fallback 分析");
        setAnalysisError(message);
      })
      .finally(() => {
        setAnalysisProgress({ percent: 100, stage: getAnalysisStage(100) });
        setIsAnalyzing(false);
      });
  };

  const applyQuestionContext = (question: string | ExampleQuestion, sourceData = data, requestApi = true) => {
    const questionText = getQuestionText(question);
    const metadata =
      typeof question === "string"
        ? sourceData.exampleQuestions.find((example) => example.question === question) ?? {
            id: "ad-hoc",
            question,
            ...inferExampleMetadata(question),
          }
        : question;

    setCurrentQuestion(questionText);
    const localAnalysis = getMockAnalysis(questionText, sourceData.agents);
    setAnalysis(localAnalysis);
    setDynamicTemplate(null);
    setAnalysisSourceLabel("本地 fallback");
    setAnalysisStatus(requestApi ? "本地 fallback 已就绪，正在请求后端" : "本地演示分析已就绪");
    setAnalysisError("");

    setAnalysisProgress(requestApi ? { percent: 0, stage: getAnalysisStage(0) } : initialAnalysisProgress);

    const conceptId = pickExistingConcept(metadata.conceptIds, sourceData.concepts);
    const templateId = pickExistingTemplate(metadata.templateId, sourceData.causalTemplates);
    const domain = conceptId
      ? sourceData.concepts.find((concept) => concept.id === conceptId)?.domain
      : inferDomain(questionText);

    if (conceptId) setSelectedConcept(conceptId);
    if (templateId) setSelectedTemplate(templateId);
    setActiveDomain(domain ?? "all");

    if (metadata.suggestedView === "market-galaxy") {
      setActiveMode("galaxy");
      if (requestApi) runApiAnalysis(questionText, localAnalysis);
      return;
    }

    if (metadata.suggestedView === "local-data") {
      setActiveMode("data");
      if (requestApi) runApiAnalysis(questionText, localAnalysis);
      return;
    }

    if (metadata.suggestedView === "financial-statement-lab") {
      setActiveMode("statements");
      if (requestApi) runApiAnalysis(questionText, localAnalysis);
      return;
    }

    if (metadata.suggestedView === "causal-lab" || templateId) {
      setActiveMode("causal");
      if (requestApi) runApiAnalysis(questionText, localAnalysis);
      return;
    }

    setActiveMode("galaxy");
    if (requestApi) runApiAnalysis(questionText, localAnalysis);
  };

  const handleLearningNextQuestion = (question: string) => {
    applyQuestionContext(
      {
        id: "learning-next",
        question,
        ...inferExampleMetadata(question),
        suggestedView: "causal-lab",
      },
      data,
      true,
    );
  };

  return (
    <div className="app-shell">
      <Sidebar
        activeDomain={activeDomain}
        onDomainChange={setActiveDomain}
        activeMode={activeMode}
        onModeChange={setActiveMode}
      >
        {activeMode === "causal" ? (
          <div className="causal-left-rail">
            <QuestionConsole examples={data.exampleQuestions.slice(0, 4)} onAsk={applyQuestionContext} isLoading={isLoading || isAnalyzing} />
            <LearningCards cards={analysis.learningCards.slice(0, 1)} onNextQuestion={handleLearningNextQuestion} isLoading={isAnalyzing} />
          </div>
        ) : null}
      </Sidebar>

      <main className="workspace">
        {dataWarnings.length > 0 && !isLoading ? (
          <div className="data-alert" role="status">
            <strong>数据提示</strong>
            <span>{dataWarnings[0]}</span>
          </div>
        ) : null}

        {activeMode === "galaxy" ? (
          <div className="single-view galaxy-home">
            <MarketGalaxy
              concepts={data.concepts}
              activeDomain={activeDomain}
              selectedId={selectedConcept}
              onSelect={setSelectedConcept}
            />
          </div>
        ) : activeMode === "causal" ? (
          <div className="causal-page">
            <div className="causal-main-flow">
              <CausalLab
                templates={causalTemplates}
                selectedId={selectedTemplate}
                currentQuestion={currentQuestion}
                analysisProgress={analysisProgress}
                isAnalyzing={isAnalyzing}
                analysisSourceLabel={analysisSourceLabel}
              />
              <AgentCouncil
                agents={data.agents}
                analysis={analysis}
                statusMessage={analysisStatus}
                errorMessage={analysisError}
              />
            </div>
          </div>
        ) : (
          <div className="single-view">
            {activeMode === "data" ? (
              <DataBrowser manifest={data.manifest} warnings={dataWarnings} source={dataSource} />
            ) : (
              <FinancialStatementLab manifest={data.manifest} />
            )}
          </div>
        )}
        <Disclaimer source={dataSource} usage={data.manifest.usage} />
      </main>
    </div>
  );
}

const pickExistingConcept = (ids: string[] | undefined, concepts: PrototypeData["concepts"]) =>
  ids?.find((id) => concepts.some((concept) => concept.id === id));

const pickExistingTemplate = (id: string | undefined, templates: PrototypeData["causalTemplates"]) =>
  id && templates.some((template) => template.id === id) ? id : undefined;

const inferDomain = (question: string): Domain | "all" => {
  const lower = question.toLowerCase();
  if (question.includes("通胀") || question.includes("利率") || question.includes("央行")) return "macro";
  if (question.includes("债券") || question.includes("收益率") || question.includes("曲线")) return "bonds";
  if (question.includes("现金") || question.includes("利润") || question.includes("财务")) return "statements";
  if (question.includes("风险") || question.includes("危机") || question.includes("信用")) return "risk";
  if (question.includes("油价") || question.includes("美元") || question.includes("事件")) return "events";
  if (question.includes("股票") || question.includes("估值") || question.includes("成长股") || lower.includes("pe")) return "equity";
  return "all";
};

const toCausalTemplate = (
  topic: string,
  topicLabel: string,
  headline: string,
  causalChain: Array<{ id: string; title: string; summary: string; polarity: "positive" | "negative" | "mixed" | "uncertain" }>,
): CausalTemplate | null => {
  if (!causalChain.length) return null;
  return {
    id: "api-analysis",
    name: topicLabel || topic,
    summary: headline,
    steps: causalChain.map((step, index) => ({
      id: step.id || `api-step-${index + 1}`,
      label: step.title,
      detail: step.summary,
      impact: toImpact(step.polarity),
    })),
  };
};

const toImpact = (polarity: "positive" | "negative" | "mixed" | "uncertain"): Impact => {
  if (polarity === "positive" || polarity === "negative") return polarity;
  return "uncertain";
};

export default App;
