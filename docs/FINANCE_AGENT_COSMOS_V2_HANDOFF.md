# Finance Agent Cosmos V2 开发交接手册

本文档用于交接第二阶段开发结果，帮助后续开发者快速理解 V2 的目标、完成内容、数据状态、验证结果、已知限制和下一阶段建议。

## 一、项目定位

Finance Agent Cosmos 是一个金融学习与可视化演示原型。V2 继续保持教育演示定位，不提供投资、交易、买卖、持有、法律、税务或个性化组合建议。

V2 的核心目标是在 V1 已完成的知识星图、因果实验室、Agent 委员会、财务实验室、本地数据浏览和 DeepSeek/fallback 分析链路基础上，增强以下体验：

- 分析过程可视化。
- 学习卡片驱动继续提问。
- 财务实验室使用更多真实 Alpha Vantage 公司财报。
- UI 明确区分真实数据、partial 数据、planned 数据和 fallback 数据。
- 财务实验室支持轻量公司对比。

## 二、第二阶段已完成内容

### 1. 因果实验室

- 因果实验室卡片内部新增分析百分比进度条。
- 进度采用前端阶段式模拟：
  - 问题拆解。
  - 多 Agent 分析。
  - 因果链生成。
  - 学习卡片生成。
  - 可视化渲染完成。
- 后端请求完成后进度统一收敛到 100%。
- 因果实验室标题下方展示当前问题文本，例如“收益率曲线倒挂意味着什么？”。
- 根据最终视觉反馈，已删除：
  - 左侧栏的当前问题卡片。
  - 因果实验室右上角悬浮当前问题卡片。
  - Agent 委员会里的重复进度条。

### 2. 学习卡片

- 学习卡片中的“下一个问题”现在可以点击。
- 点击后会把该问题设置为当前问题，并自动触发新的分析。
- V2 未新增问题历史，也未新增多轮对话记忆。

### 3. Agent 委员会

- Agent 委员会保留“问题拆解 -> 多 Agent 分析 -> 老师 Agent 结论”的工作流。
- Agent 数据引用旁新增轻量数据来源徽章。
- 为避免重复，Agent 委员会不再显示独立分析进度条。

### 4. 财务实验室

- 新增轻量双公司对比能力。
- 用户可以选择第二家公司，与当前公司对比核心指标：
  - 收入。
  - 净利润。
  - 经营现金流。
  - 毛利率或利润率。
  - 资产。
  - 负债。
  - 股东权益。
  - 资产负债率。
  - 最近年度数据覆盖。
- 对比文案保持教育性，只解释财务结构差异，不输出买入、卖出、持有或优劣推荐。
- 新增数据来源与新鲜度徽章，显示真实 Alpha Vantage、partial、planned、fallback 等状态。
- 根据最终视觉反馈，已删除“当前本地数据覆盖”卡片。
- “指标趋势预览”卡片已移动到轻量公司对比卡片上方。

### 5. Alpha Vantage 真实财报数据

V2 使用真实 Alpha Vantage 原始响应替换了 V1 中大部分 demo-derived 公司财务包。

已完成状态：

- `MSFT`：5/5 成功，包含 `OVERVIEW / INCOME_STATEMENT / BALANCE_SHEET / CASH_FLOW / EARNINGS`。
- `NVDA`：5/5 成功。
- `TSLA`：5/5 成功。
- `JPM`：5/5 成功。
- `KO`：4/5 成功，`EARNINGS` 因 Alpha Vantage 日额度限制为 limited。
- `XOM`：4/5 成功，`BALANCE_SHEET` 因 SSL 请求错误未补齐，`EARNINGS` 后续重试成功。

相关数据已写入：

- `data/raw/alpha-vantage/fundamentals/`
- `data/processed/companies/`
- `data/manifest.json`
- `data/raw/alpha-vantage/download_status.json`
- `data/raw/alpha-vantage/download_errors.jsonl`

`manifest.json` 当前会把 `KO` 和 `XOM` 标记为 `partial`，不会伪装成完整真实数据。

### 6. 下载与规范化脚本

更新了 Alpha Vantage 数据脚本：

- `backend/app/scripts/download_alpha_vantage.py`
  - 支持更清晰的状态记录。
  - 对 Alpha Vantage 返回的 API key 文本做 `[REDACTED]` 脱敏。
  - 对已有文件进行分类，避免把限流 payload 当作正常数据。

- `backend/app/scripts/normalize_alpha_vantage.py`
  - 支持 `partial` 公司财务包。
  - 在公司 processed 文件中写入 `rawFunctions`、`functionStatus` 和 `coverage`。
  - 更新 manifest 时保留 `ok / partial / planned / limited / error` 等状态。

## 三、关键文件

### 前端

- `frontend/src/App.tsx`
  - 分析进度状态管理。
  - 学习卡片下一个问题触发分析。
  - 因果实验室和 Agent 委员会编排。

- `frontend/src/components/causal/CausalLab.tsx`
  - 当前问题展示。
  - 因果实验室内进度条。
  - 数据来源徽章。

- `frontend/src/components/causal/AnalysisProgress.tsx`
  - 分析百分比与阶段名称组件。

- `frontend/src/components/learning/LearningCards.tsx`
  - 下一个问题点击入口。

- `frontend/src/components/agents/AgentCouncil.tsx`
  - Agent 工作流展示。
  - Agent 数据引用来源徽章。

- `frontend/src/components/shared/DataSourceBadge.tsx`
  - 数据来源、状态和新鲜度徽章。

- `frontend/src/components/statements/FinancialStatementLab.tsx`
  - 财务实验室主体验。
  - 公司选择、趋势预览和对比入口。

- `frontend/src/components/statements/CompanyComparisonPanel.tsx`
  - 轻量公司财务指标对比。

- `frontend/src/lib/localData.ts`
  - 本地 manifest 类型归一化。

- `frontend/src/types/marketData.ts`
  - 本地数据状态类型扩展。

- `frontend/src/styles/globals.css`
  - V2 交互和财务实验室样式。

### 后端与数据

- `backend/app/scripts/download_alpha_vantage.py`
- `backend/app/scripts/normalize_alpha_vantage.py`
- `data/manifest.json`
- `data/raw/alpha-vantage/fundamentals/`
- `data/processed/companies/`

### 文档

- `docs/FINANCE_AGENT_COSMOS_V2_PLAN.md`
- `docs/FINANCE_AGENT_COSMOS_V2_HANDOFF.md`
- `README.md`

## 四、运行方式

推荐从项目根目录执行。

安装前端依赖：

```powershell
npm --prefix frontend install
```

安装后端依赖：

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
```

启动后端：

```powershell
$env:PYTHONPATH = "backend"
backend\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

启动前端：

```powershell
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

打开：

```text
http://127.0.0.1:5173
```

## 五、数据准备与重试建议

下载 Alpha Vantage 原始数据：

```powershell
backend\.venv\Scripts\python backend\app\scripts\download_alpha_vantage.py
```

规范化成本地运行数据：

```powershell
backend\.venv\Scripts\python backend\app\scripts\normalize_alpha_vantage.py
```

如果只重试 V2 未完成的接口，建议隔天或拉大间隔后执行类似命令：

```powershell
backend\.venv\Scripts\python backend\app\scripts\download_alpha_vantage.py --symbols KO --functions EARNINGS --interval 30 --force
backend\.venv\Scripts\python backend\app\scripts\download_alpha_vantage.py --symbols XOM --functions BALANCE_SHEET --interval 30 --force
backend\.venv\Scripts\python backend\app\scripts\normalize_alpha_vantage.py
```

注意：

- 免费 Alpha Vantage API 有日额度限制。
- 不要把 `.env` 或 `Alpha vantage api key.txt` 提交到 Git。
- 如果下载到 `Note`、`Information` 或 `Error Message`，规范化脚本会保留 partial/planned/limited/error 状态，不应手工伪装成 ok。

## 六、验证结果

V2 收尾阶段已执行并通过：

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
python -m compileall backend\app
```

后端 smoke test 当前未通过，原因是本机系统 Python 缺少 `uvicorn`，且当前项目目录没有 `backend\.venv`：

```text
No module named uvicorn
```

安装后端依赖后可重新执行：

```powershell
python backend\tests\smoke_api.py
```

敏感信息扫描结果：

- 未发现真实 API key。
- `.env.example`、README 和文档中的 key 均为占位符。
- Alpha Vantage 限流文本中的 key 已被 `[REDACTED]` 脱敏。
- `git status` 未显示 `.env` 或 `Alpha vantage api key.txt`。

## 七、已知限制

- `KO` 的 `EARNINGS` 仍为 limited。
- `XOM` 的 `BALANCE_SHEET` 仍为 error。
- 价格和宏观数据扩充未继续执行，因为 V2 数据补齐阶段已经触发 Alpha Vantage 日额度限制。
- 因果实验室和 Agent 数据来源徽章目前是轻量推断，无法精确映射到 manifest 中每一条 dataset 的下载时间。
- 分析进度条是前端阶段式进度，不是后端 SSE/WebSocket 实时事件流。
- 当前未完成浏览器截图级自动化验收；前端已通过 typecheck 和 production build。

## 八、后续开发建议

1. 隔天重试 `KO EARNINGS` 和 `XOM BALANCE_SHEET`，补齐后重新运行规范化脚本。
2. 再扩充价格和宏观数据：
   - `QQQ / TLT / GLD / UUP / USO` daily。
   - 额度允许时再补 weekly/monthly。
   - 宏观数据可补 `FEDERAL_FUNDS_RATE / REAL_GDP / UNEMPLOYMENT / NONFARM_PAYROLL / TREASURY_YIELD`。
3. 给因果实验室和 Agent 数据引用建立更精确的 dataset id 映射。
4. 后续如分析流程变复杂，可考虑 SSE 或 WebSocket 进度事件。
5. 增加 Playwright 或 in-app Browser 截图测试，覆盖因果实验室和财务实验室桌面/移动端布局。
6. 下一版本如继续增强数据权威性，可评估 FRED 或 SEC EDGAR，但仍应保持本地优先策略。

## 九、提交前检查

提交前建议执行：

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
python -m compileall backend\app
E:\Git\cmd\git.exe status --short
E:\Git\cmd\git.exe ls-files
```

如果看到以下文件进入暂存区，应立即取消暂存并检查 `.gitignore`：

- `.env`
- `Alpha vantage api key.txt`
- `node_modules/`
- `dist/`
- Python `__pycache__/`
- 任何包含真实 API key、token、secret 的文本文件
