import type { AgentInsight } from "../types/agent";
import type { LearningCard } from "../types/concept";

export type AnalysisTopic =
  | "rates-growth"
  | "bond-price-yield"
  | "yield-curve-inversion"
  | "profit-cash-flow"
  | "valuation-multiple"
  | "inflation-transmission"
  | "dollar-oil-stress"
  | "crisis-liquidity";

export interface MockAnalysis {
  topic: AnalysisTopic;
  topicLabel: string;
  headline: string;
  teacherSummary: string;
  agents: AgentInsight[];
  learningCards: LearningCard[];
}

const riskBoundary =
  "以下内容仅用于金融教育和研究演示，不构成买入、卖出或持有建议，也不替代个性化投资、法律或税务判断。";

const teacherAgent = (summary: string): AgentInsight => ({
  id: "teacher",
  name: "教师 Agent",
  role: "初学者综合解释",
  status: "complete",
  confidence: 0.86,
  summary,
  reasoning: ["翻译术语", "保持因果链可见", "给出下一步学习问题"],
  concepts: ["因果链", "学习卡片"],
  dataRef: "local: concepts.json",
});

const riskAgent = (concepts: string[] = ["风险溢价", "教育边界"]): AgentInsight => ({
  id: "risk",
  name: "风险 Agent",
  role: "边界与不确定性",
  status: "warning",
  confidence: 0.72,
  summary: riskBoundary,
  reasoning: ["标记不确定性", "检查反例和边界条件", "移除交易建议口吻"],
  concepts,
  dataRef: "policy: education-only",
});

const agent = (
  id: string,
  name: string,
  role: string,
  confidence: number,
  summary: string,
  reasoning: string[],
  concepts: string[],
  dataRef: string,
): AgentInsight => ({
  id,
  name,
  role,
  status: confidence < 0.78 ? "analyzing" : "complete",
  confidence,
  summary,
  reasoning,
  concepts,
  dataRef,
});

const makeAgents = (topic: AnalysisTopic): AgentInsight[] => {
  switch (topic) {
    case "bond-price-yield":
      return [
        agent(
          "macro",
          "宏观 Agent",
          "利率环境",
          0.8,
          "收益率上升通常意味着市场要求更高回报，来源可能是政策、通胀或期限溢价变化。",
          ["识别收益率上升来源", "区分短端与长端利率", "检查通胀预期"],
          ["利率", "期限溢价"],
          "local: processed/macro/rates.json",
        ),
        agent(
          "bond",
          "债券 Agent",
          "价格、票息与收益率",
          0.9,
          "固定票息债券要匹配更高市场收益率，通常通过价格下调实现。",
          ["锁定票息现金流", "用更高收益率重新贴现", "解释价格下调如何提高新买入者回报"],
          ["债券价格", "到期收益率", "久期"],
          "local: processed/prices/tlt.daily.json",
        ),
        riskAgent(["久期风险", "再投资风险"]),
        teacherAgent("旧债券像固定优惠券：市场新券更划算时，旧券需要降价才有人愿意接受。"),
      ];

    case "yield-curve-inversion":
      return [
        agent(
          "macro",
          "宏观 Agent",
          "政策紧缩与增长预期",
          0.83,
          "倒挂通常说明短端被政策利率推高，而长端反映未来增长或通胀预期回落。",
          ["比较短端和长端收益率", "识别政策利率对短端的影响", "解释长端包含未来增长预期"],
          ["收益率曲线", "增长预期"],
          "local: processed/macro/rates.json",
        ),
        agent(
          "bond",
          "债券 Agent",
          "曲线形态与期限溢价",
          0.86,
          "收益率曲线是不同期限资金价格的集合；倒挂说明期限结构出现异常形态。",
          ["定位短端和长端利差", "检查期限溢价是否偏低", "说明倒挂与债券价格的关系"],
          ["期限利差", "期限溢价"],
          "local: processed/prices/tlt.daily.json",
        ),
        riskAgent(["衰退风险", "信用条件"]),
        teacherAgent("倒挂就是短钱比长钱更贵，说明市场在担心后面的路；它是风险仪表盘，不是衰退倒计时。"),
      ];

    case "profit-cash-flow":
      return [
        agent(
          "equity",
          "股票 Agent",
          "盈利质量与财报勾稽",
          0.87,
          "利润增长但经营现金流偏弱，常见原因是应收账款、库存或收入确认节奏变化。",
          ["比较净利润与经营现金流", "检查应收账款和存货变化", "标记一次性收益或非现金项目"],
          ["盈利质量", "经营现金流", "营运资本"],
          "local: processed/companies/aapl.financials.json",
        ),
        agent(
          "bond",
          "债券 Agent",
          "偿债能力视角",
          0.73,
          "债权视角更关心现金能否覆盖利息和到期债务，而不只看利润表净利润。",
          ["检查现金利息覆盖", "观察自由现金流余量", "连接现金流波动和信用风险"],
          ["自由现金流", "信用风险"],
          "local: processed/companies/aapl.financials.json",
        ),
        riskAgent(["会计口径", "现金转化"]),
        teacherAgent("利润像账本成绩，现金流像钱包里的钱；两者都重要，但回答的问题不一样。"),
      ];

    case "valuation-multiple":
      return [
        agent(
          "equity",
          "股票 Agent",
          "倍数、增长与盈利质量",
          0.82,
          "高 PE 不是自动等于贵，它可能来自高增长预期、稳定盈利质量或较低折现率。",
          ["拆分 PE 的分子与分母", "检查增长是否能兑现", "比较盈利质量和现金流"],
          ["市盈率", "盈利", "自由现金流"],
          "local: processed/companies/aapl.financials.json",
        ),
        agent(
          "macro",
          "宏观 Agent",
          "折现率约束",
          0.78,
          "如果利率或风险溢价上升，同样的增长故事可能需要更低估值倍数来匹配风险。",
          ["观察利率方向", "连接折现率和远期利润", "检查风险溢价变化"],
          ["折现率", "风险溢价"],
          "local: processed/prices/spy.daily.json",
        ),
        riskAgent(["估值假设", "样本比较"]),
        teacherAgent("PE 像价格标签的一角；要判断它是否合理，还要看增长、现金流、风险和利率背景。"),
      ];

    case "inflation-transmission":
      return [
        agent(
          "macro",
          "宏观 Agent",
          "通胀、政策与实际利率",
          0.86,
          "通胀冲击会改变市场对央行政策路径和实际利率的判断。",
          ["读取 CPI 方向", "映射政策预期", "区分名义利率和实际利率"],
          ["通胀", "实际利率"],
          "local: processed/macro/cpi.json",
        ),
        agent(
          "equity",
          "股票 Agent",
          "成本、定价权与利润率",
          0.76,
          "通胀对股票不是单向影响，关键看公司能否转嫁成本。",
          ["检查成本端压力", "判断企业是否有定价权", "观察需求是否被高价格压制"],
          ["利润率", "定价权"],
          "local: processed/companies/aapl.financials.json",
        ),
        riskAgent(["政策滞后", "行业差异"]),
        teacherAgent("通胀像一条传送带：先影响物价，再影响政策、利率、成本和需求，最后才落到资产价格上。"),
      ];

    case "dollar-oil-stress":
      return [
        agent(
          "macro",
          "宏观 Agent",
          "美元、油价与通胀叙事",
          0.79,
          "美元和油价会同时影响全球流动性、进口成本、能源成本和通胀预期。",
          ["区分美元走强和油价上涨", "连接能源成本与 CPI", "观察实际利率和风险偏好"],
          ["美元走强", "油价", "通胀"],
          "local: processed/macro/cpi.json",
        ),
        agent(
          "equity",
          "股票 Agent",
          "收入换算与利润率",
          0.75,
          "跨国企业可能受海外收入折算影响，能源密集行业还要面对成本压力。",
          ["检查海外收入占比", "判断成本能否转嫁", "观察利润率变化"],
          ["利润率", "海外收入", "成本压力"],
          "local: processed/companies/aapl.financials.json",
        ),
        riskAgent(["商品波动", "汇率换算"]),
        teacherAgent("美元和油价不是孤立变量，它们会通过成本、汇率、通胀预期和风险偏好绕一圈再影响市场。"),
      ];

    case "crisis-liquidity":
      return [
        agent(
          "risk",
          "风险 Agent",
          "信用、杠杆与流动性",
          0.84,
          "危机场景中，资产下跌、抵押品缩水、融资收紧和抛售压力会互相强化。",
          ["识别杠杆暴露", "观察融资可得性", "连接价格下跌与追加保证金"],
          ["信用风险", "流动性风险", "杠杆"],
          "local: processed/prices/spy.daily.json",
        ),
        agent(
          "macro",
          "宏观 Agent",
          "金融条件收紧",
          0.77,
          "当风险溢价上升并且信用条件收紧时，实体经济和企业盈利也会被拖累。",
          ["观察风险溢价", "检查信用扩张是否放缓", "连接金融条件和增长预期"],
          ["金融条件", "衰退风险"],
          "local: processed/prices/tlt.daily.json",
        ),
        riskAgent(["历史类比", "路径依赖"]),
        teacherAgent("危机不是单个按钮被按下，而是信用、杠杆和流动性几条链同时拉紧。"),
      ];

    case "rates-growth":
    default:
      return [
        agent(
          "macro",
          "宏观 Agent",
          "利率路径与政策预期",
          0.84,
          "核心变量是利率预期，它决定市场用多高的回报要求折现未来现金流。",
          ["识别关键词：利率、成长股、折现率", "连接政策利率和长期收益率", "检查实际利率压力"],
          ["利率", "折现率"],
          "local: processed/macro/rates.json",
        ),
        agent(
          "equity",
          "股票 Agent",
          "成长股估值与盈利久期",
          0.78,
          "成长股估值更依赖远期利润，折现率变化会让估值倍数先发生调整。",
          ["估算现金流时点是否偏远", "观察估值倍数是否依赖高增长假设", "区分估值压缩和基本面恶化"],
          ["成长股", "市盈率", "盈利久期"],
          "local: processed/prices/qqq.daily.json",
        ),
        riskAgent(["估值敏感性", "增长假设"]),
        teacherAgent("利率不是直接按下成长股价格按钮，而是改变未来利润值多少钱的计算尺。"),
      ];
  }
};

const learningCardsByTopic: Record<AnalysisTopic, LearningCard[]> = {
  "rates-growth": [
    {
      id: "rates-growth-discount",
      concept: "折现率",
      beginnerTake: "折现率是把未来的钱换算成今天价值时使用的回报要求。",
      whyItMatters: "利率越高，未来现金流折回今天通常越不值钱，远期现金流尤其敏感。",
      related: ["利率", "成长股", "久期"],
      nextQuestion: "为什么越远期的现金流越怕折现率上升？",
    },
  ],
  "bond-price-yield": [
    {
      id: "bond-yield-price",
      concept: "价格与收益率反向",
      beginnerTake: "债券未来现金流较固定，价格需要调整来匹配市场要求的收益率。",
      whyItMatters: "这是理解债券基金净值波动、久期风险和利率冲击的基础。",
      related: ["票息", "到期收益率", "久期"],
      nextQuestion: "为什么长期债券通常比短期债券更敏感？",
    },
  ],
  "yield-curve-inversion": [
    {
      id: "curve-spread",
      concept: "期限利差",
      beginnerTake: "期限利差是长端收益率减去短端收益率，用来观察曲线斜率。",
      whyItMatters: "它帮助判断市场如何看待短期政策压力和长期经济前景。",
      related: ["收益率曲线", "短端利率", "长端利率"],
      nextQuestion: "为什么短端利率更受央行政策影响？",
    },
  ],
  "profit-cash-flow": [
    {
      id: "profit-cash-quality",
      concept: "盈利质量",
      beginnerTake: "高质量利润通常更能稳定转化为现金。",
      whyItMatters: "它帮助判断利润增长是经营能力改善，还是会计时点或一次性因素造成。",
      related: ["自由现金流", "营运资本", "一次性项目"],
      nextQuestion: "如何用三张表一起检查盈利质量？",
    },
  ],
  "valuation-multiple": [
    {
      id: "pe-decomposition",
      concept: "PE 拆解",
      beginnerTake: "PE 是价格和盈利的关系，不是单独的贵或便宜标签。",
      whyItMatters: "同样的 PE 在不同增长、利率和现金流质量下含义完全不同。",
      related: ["市盈率", "增长预期", "折现率"],
      nextQuestion: "高增长预期如何影响估值倍数？",
    },
  ],
  "inflation-transmission": [
    {
      id: "inflation-real-rate",
      concept: "实际利率",
      beginnerTake: "实际利率大致等于名义利率减去通胀预期。",
      whyItMatters: "资产价格常常对实际购买力和实际回报要求更敏感。",
      related: ["通胀", "名义利率", "央行政策"],
      nextQuestion: "为什么实际利率上升会影响估值？",
    },
  ],
  "dollar-oil-stress": [
    {
      id: "commodity-fx-transmission",
      concept: "商品与汇率传导",
      beginnerTake: "油价和美元会通过成本、收入换算和通胀预期影响市场。",
      whyItMatters: "它们常常把宏观变量和公司利润率连接起来。",
      related: ["美元走强", "油价", "利润率"],
      nextQuestion: "哪些行业更容易受到油价或汇率冲击？",
    },
  ],
  "crisis-liquidity": [
    {
      id: "liquidity-spiral",
      concept: "流动性螺旋",
      beginnerTake: "价格下跌会削弱抵押品，融资收紧又可能迫使更多卖出。",
      whyItMatters: "它解释了为什么压力期的市场波动可能突然放大。",
      related: ["信用风险", "杠杆", "风险溢价"],
      nextQuestion: "杠杆为什么会让危机传播更快？",
    },
  ],
};

const labels: Record<AnalysisTopic, string> = {
  "rates-growth": "利率与成长股",
  "bond-price-yield": "债券价格与收益率",
  "yield-curve-inversion": "收益率曲线倒挂",
  "profit-cash-flow": "利润与现金流",
  "valuation-multiple": "高 PE 估值拆解",
  "inflation-transmission": "通胀传导",
  "dollar-oil-stress": "美元与油价压力",
  "crisis-liquidity": "危机中的信用与流动性",
};

const headlines: Record<AnalysisTopic, string> = {
  "rates-growth": "先看利率如何抬高折现率，再看远期利润占比为什么会放大估值变化。",
  "bond-price-yield": "先固定票息，再观察价格如何调整到新的市场收益率。",
  "yield-curve-inversion": "比较短端和长端收益率，理解倒挂为什么常被视为风险信号。",
  "profit-cash-flow": "把会计利润拆开，检查它是否真正变成经营现金流。",
  "valuation-multiple": "把 PE 拆成增长、盈利质量、折现率和风险溢价，避免单指标判断。",
  "inflation-transmission": "从价格压力出发，追踪它如何穿过政策预期、利率、企业成本和消费需求。",
  "dollar-oil-stress": "把美元和油价放进同一条传导链，观察成本、汇率和通胀叙事如何互动。",
  "crisis-liquidity": "沿着资产价格、杠杆、流动性和信用条件，看危机压力如何被放大。",
};

export const detectAnalysisTopic = (question: string): AnalysisTopic => {
  const text = question.toLowerCase();
  if (question.includes("收益率曲线") || question.includes("倒挂") || text.includes("curve")) return "yield-curve-inversion";
  if (question.includes("现金") || question.includes("利润") || question.includes("盈利") || text.includes("cash")) return "profit-cash-flow";
  if (question.includes("高 PE") || question.includes("市盈率") || text.includes("pe")) return "valuation-multiple";
  if (question.includes("通胀") || text.includes("inflation") || text.includes("cpi")) return "inflation-transmission";
  if (question.includes("美元") || question.includes("油价") || text.includes("dollar") || text.includes("oil")) return "dollar-oil-stress";
  if (question.includes("危机") || question.includes("2008") || question.includes("信用") || text.includes("crisis")) return "crisis-liquidity";
  if (question.includes("债券") || question.includes("收益率") || text.includes("bond") || text.includes("yield")) return "bond-price-yield";
  return "rates-growth";
};

export const getMockAnalysis = (question: string, fallbackAgents: AgentInsight[] = []): MockAnalysis => {
  const topic = detectAnalysisTopic(question);
  const agents = makeAgents(topic);
  return {
    topic,
    topicLabel: labels[topic],
    headline: headlines[topic],
    teacherSummary: agents.find((item) => item.id === "teacher")?.summary ?? "",
    agents: agents.length ? agents : fallbackAgents,
    learningCards: learningCardsByTopic[topic],
  };
};
