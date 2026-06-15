# Finance Agent Cosmos V1 开发交接手册

本文档用于交接第一阶段开发结果，帮助后续开发者快速理解项目目标、运行方式、关键模块、数据约束和下一阶段可继续推进的方向。

## 一、项目定位

Finance Agent Cosmos 是一个金融学习与可视化演示原型。V1 的核心目标不是提供交易建议，而是帮助用户通过知识星图、因果实验、Agent 委员会、本地数据和财务实验室理解金融概念之间的关系。

V1 明确为教育演示用途：

- 不提供投资、交易、买卖、持有、法律、税务或组合建议。
- 运行时优先使用本地 JSON 数据，减少对实时外部 API 的依赖。
- LLM 分析默认使用 DeepSeek 的 OpenAI-compatible 接入方式。
- DeepSeek 不可用时，后端会返回结构化 fallback，前端仍可完整演示。

## 二、第一阶段已完成内容

### 1. 前端主体验

- 知识星图：首页只展示概念关联，不再混入问题控制台、Agent 委员会或学习卡片。
- 因果实验室：按当前问题生成因果递进轴，用横向坐标轴表达变量传导。
- Agent 委员会：工作流调整为“问题拆解 -> 多 Agent 分析 -> 老师 Agent 结论”。
- 财务实验室：展示公司概览、三张表指标、趋势折线图、风险信号和数据覆盖状态。
- 本地数据页：展示数据集摘要、可用性分布、价格和宏观数据预览，不再展示逐条代码/函数清单。
- 全站中文化：主要 UI 文案已统一为中文。

### 2. 后端 API

- FastAPI 提供健康检查、本地知识库、本地数据、公司事实和分析接口。
- `POST /api/analysis` 支持 DeepSeek 调用，并在缺少 key、网络失败或模型错误时使用 fallback。
- 数据服务统一读取 `data/` 下的本地 JSON 文件。

### 3. 本地数据

- `data/` 包含静态知识、因果模板、示例问题和 Alpha Vantage 本地数据包。
- 已可用数据包括：
  - `SPY` 日线价格。
  - `CPI` 宏观序列。
  - `AAPL` 财务数据。
  - `MSFT / NVDA / TSLA / JPM / KO / XOM` 本地 demo 财务包。
- 额外公司财务包是基于 AAPL 样例结构生成的演示数据，文件中已标明来源，不作为真实 Alpha Vantage 公司原始数据。

### 4. 构建与验证

已验证通过：

```powershell
npm --prefix frontend run typecheck
npm --prefix frontend run build
python -m compileall backend\app
```

完整后端 smoke test 依赖 `fastapi/uvicorn` 等 Python 包；如果本机未安装依赖，需要先执行后端依赖安装。

## 三、关键目录说明

- `frontend/`：Vite + React + TypeScript 前端应用。
- `frontend/src/components/`：按功能拆分的 UI 组件。
- `frontend/src/lib/`：API 客户端、本地数据加载、fallback 分析和格式化工具。
- `frontend/src/types/`：前端共享类型定义。
- `frontend/src/styles/globals.css`：当前原型的全局样式。
- `backend/`：FastAPI 后端服务。
- `backend/app/routes/`：API 路由。
- `backend/app/services/`：本地数据、Alpha Vantage、DeepSeek 等服务封装。
- `backend/app/agents/`：分析编排和 Agent 输出结构生成。
- `backend/app/scripts/`：Alpha Vantage 下载与规范化脚本。
- `backend/tests/`：后端 smoke test。
- `data/`：静态知识、本地数据、manifest 和演示数据包。
- `docs/`：中文说明文档。

## 四、环境变量与模型接入

项目根目录使用 `.env` 保存本地密钥，禁止提交真实 key。

```dotenv
ALPHA_VANTAGE_API_KEY=your_alpha_vantage_key
DEEPSEEK_API_KEY=your_deepseek_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
VITE_API_BASE_URL=http://127.0.0.1:8000
```

模型接入约定：

- 默认供应商：DeepSeek。
- 默认 base URL：`https://api.deepseek.com`。
- 默认模型：`deepseek-v4-pro`。
- 如后续引入 LangChain，优先使用 `langchain_openai.ChatOpenAI` 的 OpenAI-compatible 方式。

## 五、运行方式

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

## 六、敏感信息与提交注意事项

以下内容不得提交：

- `.env`
- `Alpha vantage api key.txt`
- 任何包含真实 API key、token、secret 的文本文件
- `node_modules/`
- `dist/`
- Python `__pycache__/`

提交前建议执行：

```powershell
E:\Git\cmd\git.exe status --short
E:\Git\cmd\git.exe ls-files
```

如果看到 `.env` 或 `Alpha vantage api key.txt` 出现在暂存区，应立即取消暂存并检查 `.gitignore`。

## 七、后续开发建议

1. 使用真实 Alpha Vantage 原始数据补齐 MSFT、NVDA、TSLA、JPM、KO、XOM 等公司财务包。
2. 为因果实验室补充更多问题模板，并让后端分析结果驱动更多可视化差异。
3. 为 Agent 委员会增加状态动画、引用数据证据和更明确的老师总结。
4. 增加 Playwright 或浏览器截图测试，覆盖桌面和移动端布局。
5. 完善后端 smoke test 的依赖安装说明，并加入 CI。
6. 将演示数据和真实数据在 UI 上做更明显的标识。
