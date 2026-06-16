# Finance Agent Cosmos V2 开发计划

## 1. 版本目标

Finance Agent Cosmos V2 的目标是在 V1 已完成的金融学习驾驶舱基础上，增强分析过程的可见性、学习路径的连续性和本地真实数据覆盖。

V2 不改变产品定位：本项目仍然是金融教育、学习和本地演示工具，不提供投资、交易、买卖、持有、法律、税务或个性化组合建议。

V2 的重点是：

- 让因果实验室更像一个正在运转的分析工作台。
- 让用户能从学习卡片自然进入下一个问题。
- 用真实 Alpha Vantage 原始数据替换当前部分 demo-derived 公司财务包。
- 用剩余 API 调用额度补充本地数据集，提升 demo 覆盖面。
- 增加轻量公司对比，强化财务实验室的教育价值。

## 2. V1 基础现状

V1 已经完成以下基础能力：

- 知识星图：展示金融概念之间的关联。
- 因果实验室：围绕当前问题展示变量传导路径。
- Agent 委员会：按“问题拆解 -> 多 Agent 分析 -> 老师 Agent 结论”展示分析流程。
- 财务实验室：展示公司概览、三张表指标、趋势图、风险信号和数据覆盖状态。
- 本地数据页：展示 manifest、本地数据可用性、价格和宏观数据摘要。
- 后端：FastAPI 提供本地知识库、本地数据、公司事实和分析接口。
- LLM：默认使用 DeepSeek OpenAI-compatible API，缺失或失败时可返回 fallback。
- 数据：当前 AAPL 已有真实 Alpha Vantage 财务数据，`MSFT / NVDA / TSLA / JPM / KO / XOM` 为本地 demo-derived 财务包。

V2 应在保持 V1 稳定演示链路的前提下增量开发，避免重写产品架构。

## 3. V2 功能范围

### 3.1 因果实验室当前问题提示卡

将当前问题作为小卡片内嵌在因果实验室主卡片右上角，作为轻量上下文提示。

预期行为：

- 卡片显示当前问题文本。
- 卡片位于因果实验室主可视化区域右上角。
- 卡片不遮挡主要因果链节点和连线。
- 长问题需要做合理换行、截断或展开处理。
- 卡片可展示轻量状态，例如“分析中”“已完成”“本地数据引用”。

设计要求：

- 保持当前深色驾驶舱风格。
- 不做过大的说明性文字。
- 视觉层级应低于因果链本体，高于普通背景信息。
- 移动端应自动移动到图表上方或主卡片顶部，避免遮挡。

### 3.2 因果实验室分析百分比进度

在用户触发分析后，因果实验室应展示百分比进度，让分析过程可视化。

建议阶段：

1. 问题拆解：0% - 20%。
2. 多 Agent 分析：20% - 55%。
3. 因果链生成：55% - 75%。
4. 学习卡片生成：75% - 90%。
5. 可视化渲染完成：90% - 100%。

预期行为：

- 分析开始时进度从 0% 启动。
- 分析过程中显示百分比和当前阶段名称。
- 后端真实完成后进度应推进到 100%。
- DeepSeek 调用时间较长时，前端可使用阶段式模拟进度，但不能无限等待。
- fallback 分析也应走同一套进度体验。

实现建议：

- 前端维护分析进度状态。
- 后端如暂不支持流式进度，V2 可先采用前端阶段式进度。
- 进度组件应与 Agent 委员会状态保持语义一致。
- 后续如引入 SSE 或 WebSocket，可替换为真实后端事件流。

### 3.3 学习卡片下一个问题联动分析

学习卡片中的“建议的下一个问题”应成为可点击入口。

预期行为：

- 用户点击下一个问题后，该问题成为当前问题。
- 自动触发一次新的分析。
- 因果实验室、Agent 委员会、学习卡片和相关可视化同步刷新。
- 点击过程中应显示分析进度。
- 点击入口应有明确的可点击状态，但不要像营销按钮。

范围约束：

- V2 不新增问题历史。
- V2 不做多轮对话记忆。
- V2 只保证从学习卡片进入新问题的单步跳转和分析。

### 3.4 财务实验室真实 Alpha Vantage 数据补齐

使用真实 Alpha Vantage 原始数据补齐以下公司财务包：

- `MSFT`
- `NVDA`
- `TSLA`
- `JPM`
- `KO`
- `XOM`

每家公司目标接口：

- `OVERVIEW`
- `INCOME_STATEMENT`
- `BALANCE_SHEET`
- `CASH_FLOW`
- `EARNINGS`

数据流程：

```text
Alpha Vantage API
  -> data/raw/alpha-vantage/fundamentals
  -> backend/app/scripts/normalize_alpha_vantage.py
  -> data/processed/companies
  -> data/manifest.json
  -> 财务实验室 UI
```

预期结果：

- 当前 demo-derived 财务包应被真实规范化数据替换。
- `manifest.json` 标明每家公司数据来源、清洗状态和下载时间。
- 财务实验室展示真实数据来源标识。
- 如果某个接口因额度或限流未下载成功，应保留 planned/failed 状态，不伪装为真实数据。

安全要求：

- 不提交 `.env`。
- 不提交 `Alpha vantage api key.txt`。
- 不在日志、manifest、前端源码或文档中写入真实 API key。
- 使用 `E:\Git\cmd\git.exe` 检查提交状态。

### 3.5 剩余 API 调用次数补充本地数据集

在完成公司财务数据补齐后，使用剩余 Alpha Vantage 调用额度补充本地数据集。

优先级 1：价格数据。

- `QQQ` daily。
- `TLT` daily。
- `GLD` daily。
- `UUP` daily。
- `USO` daily。

优先级 2：价格扩展数据。

- 如额度允许，补充 `SPY / QQQ / TLT / GLD / UUP / USO` 的 weekly。
- 如额度仍允许，再补充 monthly。

优先级 3：宏观数据。

- `FEDERAL_FUNDS_RATE`
- `REAL_GDP`
- `UNEMPLOYMENT`
- `NONFARM_PAYROLL`
- `TREASURY_YIELD`

脚本要求：

- 默认跳过已经存在的 raw 文件。
- 支持 `--force`，但默认不强制覆盖。
- 记录下载状态到 `download_status.json`。
- 识别 Alpha Vantage 的 `Note`、`Information`、`Error Message`。
- 规范化脚本跳过限流或错误 payload。

### 3.6 数据来源与新鲜度徽章

在财务实验室、因果实验室和 Agent 数据引用处增加轻量数据标识。

徽章内容：

- 数据来源：Alpha Vantage、本地静态知识库、fallback、demo-derived。
- 数据状态：真实原始数据、演示派生数据、planned、failed。
- 下载或规范化时间。
- 是否已清洗。

预期价值：

- 避免用户误把 demo-derived 数据当作真实财报。
- 强化 V2 的教育和研究边界。
- 帮助开发者快速定位本地数据覆盖情况。

### 3.7 财务实验室轻量公司对比

在财务实验室中增加轻量对比能力，用于教育性理解不同公司财务结构。

预期行为：

- 用户可选择两家公司进行对比。
- 默认对比当前公司和一个可选公司。
- 对比内容以核心指标为主，不做复杂估值模型。

建议指标：

- 收入。
- 净利润。
- 经营现金流。
- 毛利率或利润率。
- 资产。
- 负债。
- 股东权益。
- 资产负债率。
- 最近年度财报覆盖情况。

设计要求：

- 对比结果应简洁、可扫描。
- 不输出买入、卖出、持有或优劣推荐。
- 重点解释“财务结构差异”，而不是“哪家公司更值得投资”。

## 4. 非目标范围

V2 暂不实现以下内容：

- 问题历史。
- 多轮对话记忆。
- 分析失败重试专项体验。
- 实时行情终端。
- 股票推荐、买卖信号或个性化投资建议。
- 完整公司估值系统。
- FRED、SEC EDGAR、GDELT 的正式接入。
- SSE 或 WebSocket 后端实时进度流。

这些能力可在 V2.5 或 V3 中重新评估。

## 5. 建议实现阶段

### Phase 1：交互体验增强

目标：

- 调整因果实验室布局。
- 添加当前问题右上角提示卡。
- 添加分析百分比进度组件。
- 打通学习卡片“下一个问题”点击触发分析。

交付物：

- 因果实验室新的上下文提示体验。
- 分析过程可视化进度。
- 学习卡片可驱动新问题分析。

### Phase 2：真实公司财务数据补齐

目标：

- 使用 Alpha Vantage 下载 `MSFT / NVDA / TSLA / JPM / KO / XOM` 原始财报数据。
- 运行规范化脚本生成真实 processed 数据。
- 更新 manifest 数据状态。
- 财务实验室识别并展示真实数据来源。

交付物：

- `data/raw/alpha-vantage/fundamentals` 下新增真实原始响应。
- `data/processed/companies` 下公司数据由真实财报规范化生成。
- manifest 正确区分真实数据和 demo-derived 数据。

### Phase 3：本地数据集扩充

目标：

- 下载并规范化更多价格和宏观数据。
- 优先补齐 V1 已规划但仍 planned 的数据集。
- 数据浏览页展示新增覆盖情况。

交付物：

- 更多 `data/raw/alpha-vantage/prices` 和 `data/processed/prices` 数据。
- 更多 `data/raw/alpha-vantage/macro` 和 `data/processed/macro` 数据。
- manifest summary 正确反映覆盖情况。

### Phase 4：财务实验室对比能力

目标：

- 增加双公司选择。
- 增加核心指标对比视图。
- 添加教育性差异解释。

交付物：

- 财务实验室可比较两家公司核心财务指标。
- 对比视图保持教育定位，不产生投资建议。

### Phase 5：打磨与验证

目标：

- 修正桌面和移动端布局问题。
- 检查长问题、长公司名、缺失数据等边界情况。
- 更新 README 或交接说明中的 V2 数据状态。

交付物：

- 稳定可演示的 V2。
- 新增 V2 handoff 文档草稿或开发记录。

## 6. 技术设计建议

### 6.1 前端

重点文件预计包括：

- `frontend/src/components/causal/CausalLab.tsx`
- `frontend/src/components/learning/LearningCards.tsx`
- `frontend/src/components/statements/FinancialStatementLab.tsx`
- `frontend/src/components/agents/AgentCouncil.tsx`
- `frontend/src/lib/api.ts`
- `frontend/src/lib/localData.ts`
- `frontend/src/types/`

建议新增或抽取：

- `AnalysisProgress`：分析百分比进度。
- `CurrentQuestionBadge`：当前问题提示卡。
- `DataSourceBadge`：数据来源与新鲜度标识。
- `CompanyComparisonPanel`：财务实验室轻量对比。

### 6.2 后端

重点文件预计包括：

- `backend/app/routes/analysis.py`
- `backend/app/routes/local_data.py`
- `backend/app/services/local_data_service.py`
- `backend/app/scripts/download_alpha_vantage.py`
- `backend/app/scripts/normalize_alpha_vantage.py`

后端 V2 不强制实现实时进度接口。分析进度可先由前端根据请求生命周期和阶段模拟。

### 6.3 数据

重点目录：

- `data/raw/alpha-vantage/fundamentals`
- `data/raw/alpha-vantage/prices`
- `data/raw/alpha-vantage/macro`
- `data/processed/companies`
- `data/processed/prices`
- `data/processed/macro`
- `data/manifest.json`

manifest 应继续作为本地数据覆盖情况的单一说明来源。

## 7. 验收标准

V2 完成时应满足：

- 因果实验室右上角显示当前问题提示卡。
- 用户触发分析时可以看到百分比进度。
- 学习卡片中的下一个问题可点击，并能触发新的分析。
- `MSFT / NVDA / TSLA / JPM / KO / XOM` 使用真实 Alpha Vantage 原始财报规范化数据，或明确标记未完成原因。
- 本地数据集比 V1 覆盖更多价格或宏观数据。
- 财务实验室能进行轻量双公司财务指标对比。
- UI 明确区分真实数据、演示派生数据和 planned/failed 数据。
- 不引入投资建议式表达。
- 不泄露任何 API key。

## 8. 验证命令

推荐在提交前执行：

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
python -m compileall backend\app
python backend\tests\smoke_api.py
E:\Git\cmd\git.exe status --short
```

如果后端依赖未安装，先执行：

```powershell
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
```

## 9. 风险与应对

### 风险：Alpha Vantage 免费额度不足

应对：

- 先补真实公司财报。
- 再补价格 daily。
- 最后补 weekly、monthly 和宏观数据。
- 每次下载后立即运行规范化并检查 manifest。

### 风险：下载到限流说明而非真实数据

应对：

- 下载脚本识别 `Note`、`Information`、`Error Message`。
- 规范化脚本跳过错误 payload。
- UI 显示 planned/failed，而不是伪装成真实数据。

### 风险：进度条与真实后端状态不一致

应对：

- V2 明确为阶段式进度，不声称是模型 token 级实时进度。
- 后端响应完成后统一收敛到 100%。
- 出现 fallback 时仍显示完整流程。

### 风险：公司对比被误解为投资推荐

应对：

- 文案聚焦财务结构差异。
- 不使用“更好”“更值得买”等表达。
- 保留教育用途免责声明。

## 10. 立即下一步

1. 实现因果实验室当前问题提示卡。
2. 实现分析百分比进度。
3. 实现学习卡片下一个问题点击触发分析。
4. 分批下载并规范化真实公司财报数据。
5. 用剩余额度补充价格和宏观数据。
6. 添加数据来源与新鲜度徽章。
7. 实现财务实验室轻量公司对比。
8. 执行构建、类型检查和后端基础验证。
