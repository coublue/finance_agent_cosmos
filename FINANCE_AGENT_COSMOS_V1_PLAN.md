# Finance Agent Cosmos V1 开发计划

## 1. 产品概览

Finance Agent Cosmos 是一个由 AI 驱动的金融学习与可视化平台。它结合多 Agent 推理、交互式金融知识图谱、宏观与市场因果链、公司财务报表分析，帮助用户把金融概念理解为相互连接的系统，而不是孤立的教材定义。

V1 版本聚焦于教育、探索和可视化解释。它不是投资顾问产品，并且需要明确说明所有生成内容仅用于学习和研究目的。

V1 的数据策略调整为：优先使用本地金融知识库和提前从 Alpha Vantage 下载、清洗、保存到本地的数据包。产品运行时默认读取本地数据，不依赖实时 API 调用。

## 2. 设计目的

V1 的目标是构建一个视觉表现强、实用且可扩展的原型，用来验证核心产品体验：

- 将复杂金融主题转化为可交互的视觉系统。
- 展示多个 AI Agent 如何从不同金融视角分析同一个问题。
- 通过分层解释帮助初学者理解金融概念。
- 通过因果图谱连接宏观数据、市场逻辑、资产价格和公司基本面。
- 使用本地数据包保证 demo 稳定、快速、可复现。
- 创造一种更接近金融模拟实验室，而不是普通问答聊天机器人的产品体验。

第一版应优先考虑清晰度、视觉冲击力、学习价值和本地 demo 稳定性，而不是实时市场覆盖能力。

## 3. 目标用户

- 希望系统理解市场的金融初学者。
- 正在学习宏观经济、投资、估值或财务报表的学生。
- 对 AI 金融工具感兴趣的开发者和产品构建者。
- 希望获得教育性解释，而不是直接交易信号的个人投资者。
- 希望获得可视化金融学习材料的内容创作者或教育者。

## 4. V1 产品定位

Finance Agent Cosmos V1 是一个由多 Agent AI 驱动的金融学习驾驶舱。

用户提出一个金融问题后，系统会启动专业 Agent 进行分析。结果会以以下形式呈现：

- 多 Agent 讨论。
- 可视化因果链。
- 面向初学者的解释。
- 一组相关金融概念。
- 基于本地 Alpha Vantage 数据包的价格图表、公司概览或财务报表片段。

V1 应该给人的感觉是：

- 一个 3D 金融知识地图。
- 一个未来感 AI 分析师工作室。
- 一个宏观、市场和基本面学习实验室。

它不应该试图成为：

- 交易终端。
- 股票推荐引擎。
- Bloomberg 替代品。
- 投资组合管理产品。
- 依赖实时行情的金融终端。

## 5. V1 核心功能

### 5.1 问题控制台

用户可以输入一个金融问题，例如：

- 为什么利率上升会导致成长股下跌？
- 为什么债券价格和收益率会反向变动？
- 收益率曲线倒挂是什么意思？
- 为什么一家公司有利润但现金流很差？
- 高 PE 一定是不好的信号吗？

用户输入后，应触发 AI 分析工作流，并更新主可视化区域。

### 5.2 多 Agent 分析

V1 应包含一组小而清晰的专业金融 Agent：

- Macro Agent：解释货币政策、通胀、GDP、劳动力市场和利率。
- Equity Agent：解释股票、估值、盈利、利润率和投资者预期。
- Bond Agent：解释收益率、债券价格、久期、信用和收益率曲线形态。
- Risk Agent：识别不确定性、常见误区和边界情况。
- Teacher Agent：将最终分析转化为适合初学者理解的语言。

每个 Agent 应输出结构化结果：

- 角色视角。
- 核心洞察。
- 推理步骤。
- 置信度。
- 相关概念。
- 可引用的本地数据片段。

### 5.3 Agent Council 视图

UI 应将 Agent 展示为一个可视化委员会或指挥界面。

预期元素：

- Agent 卡片或节点。
- 思考中、分析中、已完成和警告状态。
- 简短的流式或模拟推理摘要。
- Teacher Agent 给出的最终综合结论。
- 对一致、分歧或风险的视觉提示。
- Agent 引用本地数据时的来源标记。

### 5.4 Market Galaxy

Market Galaxy 是主要的可视化知识地图。

金融概念以节点形式呈现，并按领域分组：

- 宏观经济
- 股票
- 债券
- 财务报表
- 风险管理
- 衍生品
- 市场事件

每个节点应包含：

- 概念名称。
- 简短定义。
- 难度等级。
- 相关概念。
- 示例问题。
- 可选的关联本地数据集。

V1 可以使用本地 JSON 知识库，而不是数据库。

### 5.5 Causal Lab

Causal Lab 用来可视化一个金融变量如何影响其他变量。

示例：

```text
CPI 上升
-> 加息预期上升
-> 国债收益率上升
-> 折现率上升
-> 成长股估值收缩
```

V1 应支持几个预设因果模板：

- 通胀冲击。
- 利率上升。
- 美元走强。
- 油价上涨。
- 企业盈利放缓。
- 收益率曲线倒挂。

每条因果链应包含：

- 节点。
- 有方向的边。
- 每条连接关系的解释。
- 正向、负向或不确定影响标签。
- 可选的本地价格或宏观数据图表。

### 5.6 Financial Statement Lab

V1 应包含一个基础的教育型公司分析模块。

初始范围：

- 使用提前从 Alpha Vantage 下载并保存到本地的公司基本面和财务报表数据。
- 展示公司概览、收入、净利润、经营现金流、资产、负债和股东权益。
- 解释利润表、资产负债表和现金流量表之间的关系。
- 高亮常见风险信号，例如利润增长但经营现金流较弱。

该模块在 V1 中应保持教育性质，并控制范围。

### 5.7 Alpha Vantage 本地数据包浏览

V1 应提供一个轻量数据浏览能力，方便开发和 demo：

- 查看已下载的 symbol 列表。
- 查看每个 symbol 可用的数据类型。
- 展示数据下载时间。
- 展示数据是否已清洗。
- 展示本地数据包 manifest。

该功能可以先作为开发者面板或隐藏面板，不一定作为主要用户功能。

### 5.8 学习卡片

每次分析结束后，应用应生成相关学习卡片：

- 核心概念。
- 初学者解释。
- 为什么重要。
- 相关概念节点。
- 建议的下一个问题。

这些卡片帮助用户继续探索，而不是停留在一次回答上。

### 5.9 免责声明与安全边界

每个 AI 生成分析页面都应包含明确免责声明：

本产品仅用于金融教育和研究，不提供投资、法律、税务或交易建议。

产品应避免：

- 直接买入、卖出、持有指令。
- 个性化投资组合建议。
- 保证性预测。
- 过度自信的市场判断。

## 6. 数据来源与本地数据策略

### 6.1 V1 数据原则

V1 采用“本地优先”的数据策略：

- 开发阶段通过脚本从 Alpha Vantage 提前下载数据。
- 原始响应保存到 `data/raw/alpha-vantage/`。
- 清洗后的前端可用数据保存到 `data/processed/`。
- 运行时默认读取本地数据，不直接请求 Alpha Vantage。
- 所有外部数据请求都应可重复、可缓存、可跳过。
- 主 demo 流程不依赖实时 API。

### 6.2 V1 所需数据层

V1 可以基于以下数据层构建：

- 本地金融知识图谱 JSON。
- 本地因果链模板。
- Alpha Vantage 预下载资产价格数据。
- Alpha Vantage 预下载公司概览与财务报表数据。
- Alpha Vantage 预下载宏观或经济指标数据，作为 V1 简化宏观来源。
- 可选的 FRED 数据，作为后续更权威的宏观数据源。
- 可选的 SEC EDGAR 数据，作为后续更权威的公司财报源。
- 可选的 GDELT 事件/新闻元数据，用于后续危机时间线。

### 6.3 Alpha Vantage V1 推荐下载数据

核心资产价格数据：

- `SPY`：美股大盘代理。
- `QQQ`：成长股/科技股代理。
- `TLT`：长期美债 ETF 代理。
- `GLD`：黄金代理。
- `UUP`：美元走强代理。
- `USO`：原油价格代理。

推荐接口：

- `TIME_SERIES_DAILY`
- `TIME_SERIES_WEEKLY`
- `TIME_SERIES_MONTHLY`

公司基本面数据：

- `AAPL`
- `MSFT`
- `NVDA`
- `TSLA`
- `JPM`
- `KO`
- `XOM`

推荐接口：

- `OVERVIEW`
- `INCOME_STATEMENT`
- `BALANCE_SHEET`
- `CASH_FLOW`
- `EARNINGS`

宏观与经济指标数据：

- 通胀。
- 利率。
- GDP。
- 失业率。
- 非农就业。
- 国债收益率。

如果 Alpha Vantage 宏观数据不能满足需求，V1.5 再引入 FRED。

### 6.4 数据源优先级

1. 本地 JSON 知识库
   - 用于概念图谱、学习卡片和默认示例。
   - 风险最低，构建速度最快。

2. Alpha Vantage 本地数据包
   - 用于资产价格、公司概览、财务报表、demo 图表。
   - 通过脚本预下载，运行时读取本地文件。
   - 需要注意免费额度限制，因此必须支持缓存和跳过已有文件。

3. FRED
   - V1.5 可加入。
   - 用于更权威的 CPI、联邦基金利率、国债收益率、失业率、GDP。

4. SEC EDGAR
   - V1.5 可加入。
   - 用于更权威的美国公司财务报表和原始 filings。

5. GDELT
   - V2 可加入。
   - 用于危机时间线和新闻/事件可视化。

### 6.5 本地数据目录设计

```text
data/
  raw/
    alpha-vantage/
      prices/
        SPY_TIME_SERIES_DAILY.json
        QQQ_TIME_SERIES_DAILY.json
        TLT_TIME_SERIES_DAILY.json
      fundamentals/
        AAPL_OVERVIEW.json
        AAPL_INCOME_STATEMENT.json
        AAPL_BALANCE_SHEET.json
        AAPL_CASH_FLOW.json
        AAPL_EARNINGS.json
      macro/
        CPI.json
        FEDERAL_FUNDS_RATE.json
  processed/
    prices/
      spy.daily.json
      qqq.daily.json
      tlt.daily.json
    companies/
      aapl.financials.json
      msft.financials.json
    macro/
      inflation.json
      rates.json
  concepts.json
  causal-templates.json
  example-questions.json
  manifest.json
```

`manifest.json` 示例：

```json
{
  "source": "Alpha Vantage",
  "downloadedAt": "2026-06-14",
  "symbols": ["SPY", "QQQ", "TLT", "GLD", "AAPL", "MSFT"],
  "functions": ["TIME_SERIES_DAILY", "OVERVIEW", "INCOME_STATEMENT"],
  "usage": "financial education and demo use only"
}
```

### 6.6 数据准备脚本

V1 应包含两个核心脚本：

```text
backend/
  scripts/
    download_alpha_vantage.py
    normalize_alpha_vantage.py
```

`download_alpha_vantage.py` 负责：

- 读取 `.env` 中的 `ALPHA_VANTAGE_API_KEY`。
- 按 symbol 和 function 请求 Alpha Vantage。
- 保存 raw JSON。
- 如果本地已有数据，默认跳过。
- 支持 `--force` 重新下载。
- 支持请求间隔，避免触发限流。
- 记录下载时间、状态、错误信息。

`normalize_alpha_vantage.py` 负责：

- 将 Alpha Vantage 字段转成统一格式。
- 提取前端图表和 Agent 需要的核心字段。
- 生成 `processed` 数据。
- 更新 `manifest.json`。
- 对缺失字段做容错处理。

## 7. 技术栈

### 7.1 前端

- React
- Vite 或 Next.js
- TypeScript
- Tailwind CSS
- React Three Fiber / Three.js，用于 3D 星图可视化
- React Flow 或 D3，用于因果链
- Framer Motion，用于状态切换和微交互
- Recharts 或 ECharts，用于价格、宏观和财务图表
- Zustand 或 Redux Toolkit，用于客户端状态管理

推荐 V1 选择：

- Vite + React + TypeScript，用于最快速构建原型。
- React Three Fiber，用于 Market Galaxy。
- React Flow，用于 Causal Lab。
- ECharts 或 Recharts，用于本地数据图表。

### 7.2 后端

- FastAPI 或 Node.js
- 用于分析、本地数据读取和数据准备状态查询的 REST 接口
- V1 使用本地文件数据和文件缓存
- 后续可升级到 SQLite 或 PostgreSQL

推荐 V1 选择：

- FastAPI，便于快速进行 Python 数据处理、Alpha Vantage 数据清洗和 LLM API 集成。

### 7.3 LLM 与 Agent 层

默认模型接入遵循项目指令：

- Provider：DeepSeek OpenAI-compatible API
- API key：`DEEPSEEK_API_KEY`
- Base URL：`https://api.deepseek.com`
- Model：`deepseek-v4-pro`

如果使用 LangChain：

- 使用 `langchain_openai.ChatOpenAI`
- 配置 DeepSeek 的 base URL 和模型名称。

Agent 编排选项：

- V1 使用轻量自定义 orchestrator。
- 如果工作流在 V1.5 或 V2 变得更复杂，再考虑 LangGraph。

推荐 V1 选择：

- 从轻量自定义 orchestrator 开始，按顺序或受控并行组调用 Agent。

### 7.4 数据与存储

V1：

- 使用本地 JSON 文件保存概念图谱和因果模板。
- 使用本地 Alpha Vantage raw 数据和 processed 数据。
- 使用文件缓存 API 响应。
- 使用环境变量保存 API key。

V1.5：

- SQLite 或 PostgreSQL。
- 缓存宏观数据和公司数据。
- 用户会话和已保存的探索记录。
- FRED 与 SEC EDGAR 数据源接入。

### 7.5 可视化

- React Three Fiber：3D 金融概念星图。
- React Flow：因果链图。
- Recharts 或 ECharts：价格、宏观与财务报表图表。
- Framer Motion：动画状态切换。

## 8. 建议项目结构

```text
finance-agent-cosmos/
  README.md
  .env.example
  data/
    raw/
      alpha-vantage/
        prices/
        fundamentals/
        macro/
    processed/
      prices/
      companies/
      macro/
    concepts.json
    causal-templates.json
    example-questions.json
    manifest.json
  frontend/
    package.json
    vite.config.ts
    tsconfig.json
    tailwind.config.ts
    src/
      main.tsx
      App.tsx
      styles/
        globals.css
      components/
        layout/
          AppShell.tsx
          Sidebar.tsx
          TopBar.tsx
        question/
          QuestionConsole.tsx
          ExamplePrompts.tsx
        agents/
          AgentCouncil.tsx
          AgentNode.tsx
          AgentStatusBadge.tsx
          AgentTranscript.tsx
        galaxy/
          MarketGalaxy.tsx
          ConceptNode.tsx
          GalaxyControls.tsx
        causal/
          CausalLab.tsx
          CausalGraph.tsx
          CausalNodePanel.tsx
        statements/
          FinancialStatementLab.tsx
          StatementSummary.tsx
          MetricChart.tsx
        data-browser/
          LocalDatasetPanel.tsx
          DatasetManifest.tsx
        learning/
          LearningCards.tsx
          ConceptDrawer.tsx
        shared/
          Disclaimer.tsx
          LoadingState.tsx
          ErrorState.tsx
      lib/
        api.ts
        graph.ts
        localData.ts
        formatters.ts
        constants.ts
      types/
        agent.ts
        concept.ts
        causal.ts
        financials.ts
        marketData.ts
  backend/
    app/
      main.py
      config.py
      routes/
        analysis.py
        local_data.py
        company.py
      agents/
        orchestrator.py
        macro_agent.py
        equity_agent.py
        bond_agent.py
        risk_agent.py
        teacher_agent.py
        prompts.py
      services/
        deepseek_client.py
        alpha_vantage_client.py
        local_data_service.py
        cache.py
      models/
        analysis.py
        company.py
        market_data.py
      scripts/
        download_alpha_vantage.py
        normalize_alpha_vantage.py
      data/
        cache/
    requirements.txt
  docs/
    product/
      v1-development-plan.md
    design/
      visual-direction.md
    data/
      alpha-vantage-local-dataset.md
      data-sources.md
```

## 9. API 设计草案

### 9.1 分析问题

```text
POST /api/analysis
```

请求：

```json
{
  "question": "Why do growth stocks fall when interest rates rise?",
  "userLevel": "beginner",
  "visualMode": "causal"
}
```

响应：

```json
{
  "question": "Why do growth stocks fall when interest rates rise?",
  "agents": [
    {
      "id": "macro",
      "name": "Macro Agent",
      "status": "completed",
      "summary": "Higher rates usually raise discount rates and tighten financial conditions.",
      "confidence": 0.82
    }
  ],
  "causalChain": {
    "nodes": [],
    "edges": []
  },
  "teacherSummary": "Growth stocks depend more on future earnings, so higher discount rates can reduce their present value.",
  "learningCards": [],
  "dataRefs": [
    {
      "source": "local-alpha-vantage",
      "dataset": "QQQ_TIME_SERIES_DAILY"
    }
  ]
}
```

### 9.2 获取概念图谱

```text
GET /api/concepts
```

返回本地金融知识图谱。

### 9.3 获取因果模板

```text
GET /api/causal-templates/{templateId}
```

返回预定义因果链。

### 9.4 获取本地数据清单

```text
GET /api/local-data/manifest
```

返回本地 Alpha Vantage 数据包清单。

### 9.5 获取本地价格数据

```text
GET /api/local-data/prices/{symbol}
```

返回本地已清洗价格序列。

### 9.6 获取本地公司财务数据

```text
GET /api/company/{ticker}/facts
```

返回本地已清洗公司概览和财务指标。

## 10. Agent 工作流

V1 分析流程：

1. 用户提交问题。
2. 后端分类问题领域：
   - macro
   - stocks
   - bonds
   - financial statements
   - risk
   - mixed
3. Orchestrator 选择相关 Agent。
4. Local Data Service 根据问题查找可用的本地 Alpha Vantage 数据。
5. 每个 Agent 返回结构化推理。
6. Risk Agent 审查假设、限制和投资建议边界。
7. Teacher Agent 综合解释。
8. 后端生成：
   - 因果图
   - 相关概念
   - 学习卡片
   - 本地数据引用
9. 前端在 Agent Council、Market Galaxy 和 Causal Lab 中展示动画结果。

## 11. 视觉方向

界面应呈现金融智能驾驶舱的感觉：

- 深色，但不是单一黑色。
- 高对比度数据可视化。
- 霓虹色作为状态和焦点提示，谨慎使用。
- 动效应传达分析进度，而不是仅作装饰。
- 3D 星图要有视觉冲击力，同时保持可读性。
- Agent 状态应一眼可辨。
- 本地数据引用应以轻量标记显示，不干扰主视觉。

建议视觉区域：

- 左侧：导航和概念领域。
- 中央：Market Galaxy 或 Causal Lab。
- 右侧：Agent Council 和学习卡片。
- 底部：问题控制台或时间线条。
- 可选开发者面板：本地数据包状态和 manifest。

避免让应用看起来像普通落地页。第一屏应该是实际可用的产品体验。

## 12. MVP 构建阶段

### Phase 1：静态交互原型

目标：

- 构建主 UI 外壳。
- 添加本地概念和因果模板。
- 使用静态数据实现 Market Galaxy。
- 使用静态模板实现 Causal Lab。
- 添加模拟 Agent Council 输出。

交付物：

- 可用的前端原型。
- 不依赖外部 API。
- 完整支持几个 demo 问题。

### Phase 2：Alpha Vantage 本地数据包准备

目标：

- 添加 Alpha Vantage 下载脚本。
- 添加 Alpha Vantage 清洗脚本。
- 准备第一批资产价格、公司基本面和财务报表数据。
- 生成 `manifest.json`。
- 前端可以读取并展示本地数据。

交付物：

- `data/raw/alpha-vantage/` 原始数据。
- `data/processed/` 清洗数据。
- 本地数据包 manifest。
- 本地数据浏览面板。

### Phase 3：LLM Agent 集成

目标：

- 添加后端 API。
- 集成 DeepSeek OpenAI-compatible 模型。
- 实现五个 V1 Agent。
- 让 Agent 能引用本地数据包。
- 为前端可视化返回结构化 JSON。

交付物：

- 用户问题可触发实时 AI 分析。
- Agent Council 展示真实生成摘要。
- Teacher Agent 生成最终学习解释。
- 分析结果包含本地数据引用。

### Phase 4：Financial Statement Lab

目标：

- 使用本地 Alpha Vantage 财务数据。
- 标准化选定公司的财务指标。
- 构建 Financial Statement Lab UI。

交付物：

- 选定公司的财务概览。
- 基础三张表关系解释。
- 教育型风险信号识别。

### Phase 5：打磨与 Demo 故事线

目标：

- 改进动效、布局和响应式行为。
- 添加精心设计的 demo 场景。
- 添加加载、空状态和错误状态。
- 添加清晰的教育用途免责声明。
- 确保主 demo 流程不依赖实时 API。

交付物：

- 一个适合作品集展示的高质量 V1 demo。
- Demo 问题和示例流程。
- 清晰的 README 和安装说明。
- 本地数据准备说明。

## 13. V1 Demo 场景

推荐内置示例：

1. 为什么利率上升会导致成长股下跌？
2. 为什么收益率上升时债券价格会下跌？
3. 收益率曲线倒挂意味着什么？
4. 为什么一家盈利公司可能现金流很差？
5. 高 PE 一定代表估值过高吗？
6. 通胀如何在金融系统中传导？
7. 2008 年金融危机中发生了什么？

推荐绑定本地数据：

- 利率上升与 `QQQ`、`TLT` 的历史表现。
- 油价上涨与 `USO`、通胀叙事。
- 美元走强与 `UUP`、黄金 `GLD`。
- 公司盈利与 `AAPL`、`MSFT`、`NVDA` 财务数据。

## 14. 成功标准

如果满足以下条件，V1 就是成功的：

- 用户可以提出金融问题，并获得结构化的多 Agent 解释。
- 答案可以被可视化为因果链或概念图谱。
- 产品明显区别于普通聊天机器人。
- 应用可以教授至少 20 个核心金融概念。
- UI 足够有冲击力，适合作品集 demo。
- 主 demo 流程可以完全基于本地数据运行。
- 架构可以继续支持实时 API、FRED 和 SEC EDGAR 数据集成。

## 15. 关键风险与应对

### 风险：Alpha Vantage 免费 API 限制拖慢数据准备

应对：

- 所有下载脚本默认跳过已有文件。
- 支持分批下载。
- 支持请求间隔。
- 使用 `manifest.json` 记录进度。
- 主 demo 不依赖当天实时下载。

### 风险：过早过度建设数据集成

应对：

- 从本地 JSON、静态模板和小规模 Alpha Vantage 数据包开始。
- V1 不追求全市场覆盖。
- FRED、SEC EDGAR 和 GDELT 放到后续版本。

### 风险：AI 输出不结构化或不稳定

应对：

- 对 Agent 响应使用严格 JSON schema。
- 渲染前校验响应。
- 必要时回退到安全解释模板。

### 风险：产品看起来像在提供投资建议

应对：

- 全局保持教育定位。
- 添加免责声明。
- 避免直接买入、卖出、持有输出。
- 每次分析都加入 Risk Agent 审查。

### 风险：本地数据过期导致用户误解

应对：

- 在数据引用处显示下载日期。
- 明确标注数据用于学习和 demo。
- 避免把结果描述为实时市场观点。

### 风险：3D 视觉降低可用性

应对：

- 保持图谱控制简单。
- 提供 2D 备用面板。
- 使用可读标签和明确选中状态。

## 16. 立即下一步

1. 创建前端脚手架。
2. 构建可视化应用外壳。
3. 添加 `concepts.json`、`causal-templates.json` 和示例问题。
4. 构建静态 Market Galaxy。
5. 构建静态 Causal Lab。
6. 添加模拟 Agent Council 输出。
7. 创建 Alpha Vantage 下载脚本和清洗脚本。
8. 准备第一批本地数据包。
9. 添加本地数据读取接口和数据浏览面板。
10. 等静态体验和本地数据体验足够好后，再添加后端和 DeepSeek Agent 集成。
