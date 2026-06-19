# Finance Agent Cosmos

Finance Agent Cosmos 是一个金融学习与可视化演示项目。V2 已完成知识星图、因果实验室、Agent 委员会、财务实验室、本地数据浏览、DeepSeek/fallback 分析链路、学习卡片继续提问、财务轻量对比和真实 Alpha Vantage 公司财报补齐。

本项目仅用于金融教育、学习和本地演示，不提供投资、法律、税务、交易、买入、卖出或持有建议。

## 技术栈

- 前端：Vite + React + TypeScript
- 后端：FastAPI
- 本地数据：`data/` 下的静态知识库与 Alpha Vantage 本地数据包
- LLM：默认使用 DeepSeek OpenAI-compatible API
- 默认模型配置：`DEEPSEEK_API_KEY`、`https://api.deepseek.com`、`deepseek-v4-pro`

## 项目结构

```text
finance_agent_cosmos/
├─ backend/                         # FastAPI 后端服务
│  ├─ app/
│  │  ├─ agents/                    # Agent 分析编排与结构化输出
│  │  ├─ models/                    # Pydantic 数据模型
│  │  ├─ routes/                    # API 路由
│  │  ├─ scripts/                   # Alpha Vantage 下载与规范化脚本
│  │  ├─ services/                  # 本地数据、DeepSeek、Alpha Vantage 服务封装
│  │  ├─ config.py                  # 环境变量与配置读取
│  │  └─ main.py                    # FastAPI 应用入口
│  ├─ tests/                        # 后端 smoke test
│  └─ requirements.txt              # 后端依赖
├─ data/                            # 本地知识库与演示数据
│  ├─ concepts.json                 # 金融概念节点
│  ├─ causal-templates.json         # 因果模板
│  ├─ example-questions.json        # 示例问题
│  ├─ manifest.json                 # 本地数据清单
│  ├─ raw/                          # Alpha Vantage 原始响应，不进入前端构建产物
│  └─ processed/                    # 前后端运行时读取的清洗后 JSON
├─ docs/                            # 中文项目文档
│  ├─ FINANCE_AGENT_COSMOS_V1_HANDOFF.md  # V1 开发交接手册
│  ├─ FINANCE_AGENT_COSMOS_V1_PLAN.md     # V1 原始开发计划
│  ├─ FINANCE_AGENT_COSMOS_V2_HANDOFF.md  # V2 开发交接手册
│  ├─ FINANCE_AGENT_COSMOS_V2_PLAN.md     # V2 开发计划
│  └─ data/                       # 数据来源与本地数据集说明
├─ frontend/                        # Vite React 前端
│  ├─ src/
│  │  ├─ components/                # 页面组件
│  │  ├─ lib/                       # API、本地数据、fallback、格式化工具
│  │  ├─ styles/                    # 全局样式
│  │  ├─ types/                     # 前端类型定义
│  │  ├─ App.tsx                    # 前端主编排
│  │  └─ main.tsx                   # 前端入口
│  ├─ package.json
│  └─ vite.config.ts
├─ .env.example                     # 环境变量模板
├─ .gitignore
└─ README.md
```

## 功能概览

### 知识星图

首页展示金融概念之间的关系，帮助用户先理解宏观、股票、债券、财务报表、风险和事件之间的联系。

### 因果实验室

因果实验室围绕当前问题展示变量传导路径。左侧栏包含问题控制台和一张学习卡片；右侧是因果递进轴和 Agent 委员会分析流程。因果实验室卡片内会显示当前问题和阶段式百分比进度，学习卡片中的下一个问题可以点击并触发新分析。

### Agent 委员会

工作流为：

```text
问题拆解 -> 多 Agent 分析 -> 老师 Agent 结论
```

后端可调用 DeepSeek 生成结构化分析。如果 DeepSeek 未配置或调用失败，系统会返回本地 fallback，保证演示不中断。
Agent 数据引用旁会显示轻量数据来源徽章。

### 财务实验室

展示公司概览、利润表/现金流/资产负债表关键指标、趋势折线图、财务风险提示、数据来源徽章和轻量公司对比。当前可切换 AAPL、MSFT、NVDA、TSLA、JPM、KO、XOM。

V2 数据状态：

- `AAPL / MSFT / NVDA / TSLA / JPM` 使用完整真实 Alpha Vantage 公司财报数据。
- `KO` 为 partial，`EARNINGS` 因 Alpha Vantage 日额度限制未补齐。
- `XOM` 为 partial，`BALANCE_SHEET` 因请求错误未补齐。
- UI 会通过数据来源徽章标识 `ok / partial / planned / fallback` 等状态。

### 本地数据

展示 manifest 摘要、数据包可用性、SPY 价格预览、CPI 宏观数据摘要和加载提示。

## 界面预览

### 金融概念关系图

知识星图按宏观经济、股票与估值、债券与利率、财务报表、风险管理和市场事件组织金融概念。用户可以切换领域、查看节点关系，并从概念进入相关问题。

![Finance Agent Cosmos 知识星图](./docs/images/v2-knowledge-galaxy.png)

### 因果实验室与 Agent 工作流

因果实验室围绕当前问题展示变量传导路径，并用阶段式百分比进度呈现分析过程。Agent 委员会从宏观、股票和风险等视角给出结构化解释，学习卡片可继续触发下一个问题。

![Finance Agent Cosmos 因果实验室](./docs/images/v2-causal-lab.png)

### 财务报表实验室

财务实验室连接利润表、现金流量表和资产负债表，展示公司概览、核心指标、教育型风险信号以及真实 Alpha Vantage 数据的完整或 partial 状态。

![Finance Agent Cosmos 财务实验室概览](./docs/images/v2-financial-overview.png)

### 公司财务结构对比

轻量对比视图用于观察两家公司在收入、利润、经营现金流、毛利率和资本结构上的差异。该功能只用于学习财务结构，不构成投资建议。

![Finance Agent Cosmos 公司财务结构对比](./docs/images/v2-financial-comparison.png)

### 本地数据包浏览

本地数据页面汇总 manifest、可用数据集和清洗状态，并提供 SPY 日线与 CPI 宏观序列预览。应用运行时坚持本地数据优先，减少对实时外部 API 的依赖。

![Finance Agent Cosmos 本地数据浏览](./docs/images/v2-local-data.png)

## 环境变量

复制模板：

```powershell
Copy-Item .env.example .env
```

填写本地 `.env`，不要提交真实密钥：

```dotenv
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
DEEPSEEK_API_KEY=your_deepseek_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
VITE_API_BASE_URL=http://127.0.0.1:8000
```

说明：

- `ALPHA_VANTAGE_API_KEY` 用于本地数据下载脚本。
- `DEEPSEEK_API_KEY` 用于后端分析接口。
- `DEEPSEEK_API_KEY` 缺失时，后端会返回 fallback。
- `VITE_API_BASE_URL` 默认指向 `http://127.0.0.1:8000`。

## 本地启动

以下命令均在项目根目录执行。

### 1. 安装前端依赖

```powershell
npm --prefix frontend install
```

### 2. 安装后端依赖

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
```

### 3. 启动后端

```powershell
$env:PYTHONPATH = "backend"
backend\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --reload --host 127.0.0.1 --port 8000
```

### 4. 启动前端

```powershell
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5173
```

访问：

```text
http://127.0.0.1:5173
```

## 数据准备

下载 Alpha Vantage 原始数据：

```powershell
backend\.venv\Scripts\python backend\app\scripts\download_alpha_vantage.py
```

规范化成本地运行数据：

```powershell
backend\.venv\Scripts\python backend\app\scripts\normalize_alpha_vantage.py
```

免费 API 有调用频率限制，建议分批下载并使用脚本参数控制间隔。更多说明见：

- `data/ALPHA_VANTAGE_DATA_PACKAGE.md`
- `docs/data/alpha-vantage-local-dataset.md`
- `docs/data/data-sources.md`
- `docs/FINANCE_AGENT_COSMOS_V2_HANDOFF.md`

## 构建与检查

推荐执行：

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
python -m compileall backend\app
python backend\tests\smoke_api.py
```

说明：

- Vite 使用 `--configLoader runner`，避免 Windows 下 `.vite-temp` 权限问题。
- 前端构建只暴露必要数据文件：`concepts.json`、`causal-templates.json`、`example-questions.json`、`manifest.json` 和 `processed/`。
- `data/raw/`、日志、原始下载状态和密钥不会进入前端构建产物。

## 常用 API

后端运行后可访问：

```text
http://127.0.0.1:8000/health
http://127.0.0.1:8000/api/concepts
http://127.0.0.1:8000/api/causal-templates
http://127.0.0.1:8000/api/local-data/manifest
http://127.0.0.1:8000/api/local-data/prices/SPY
http://127.0.0.1:8000/api/company/AAPL/facts
```

分析接口示例：

```powershell
Invoke-RestMethod `
  -Method Post `
  -Uri http://127.0.0.1:8000/api/analysis `
  -ContentType "application/json" `
  -Body '{"question":"收益率曲线倒挂意味着什么？","use_deepseek":true}'
```

## 安全与提交注意事项

不要提交以下内容：

- `.env`
- `Alpha vantage api key.txt`
- 任何包含真实 API key、token、secret 的文本文件
- `node_modules/`
- `dist/`
- Python `__pycache__/`

提交前建议检查：

```powershell
E:\Git\cmd\git.exe status --short
E:\Git\cmd\git.exe ls-files
```

## 已知说明

- 当前额外公司财务包用于本地演示，部分由 AAPL 样例结构派生，不代表真实公司原始财报。
- V2 已将大部分额外公司财务包替换为真实 Alpha Vantage 原始数据；`KO` 和 `XOM` 仍有 partial 项，详见 V2 交接手册。
- 如果需要生产级数据，应重新使用 Alpha Vantage、SEC EDGAR 或其他权威数据源下载并规范化每家公司数据。
- DeepSeek 调用失败不会中断 UI，系统会自动使用 fallback 分析结果。
