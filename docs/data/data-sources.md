# 数据来源说明

## Alpha Vantage

V1 使用 Alpha Vantage 作为本地演示市场数据的主要来源。

覆盖类型：

- 资产价格：`TIME_SERIES_DAILY`、`TIME_SERIES_WEEKLY`、`TIME_SERIES_MONTHLY`
- 公司基本面：`OVERVIEW`、`INCOME_STATEMENT`、`BALANCE_SHEET`、`CASH_FLOW`、`EARNINGS`
- 宏观指标：`CPI`、`FEDERAL_FUNDS_RATE`、`REAL_GDP`、`UNEMPLOYMENT`、`NONFARM_PAYROLL`、`TREASURY_YIELD`

数据准备流程：

```text
Alpha Vantage API
  -> data/raw/alpha-vantage
  -> backend/app/scripts/normalize_alpha_vantage.py
  -> data/processed
  -> 前端和后端运行时读取
```

这种方式让运行中的产品不依赖实时 API 可用性，也能减少 Alpha Vantage 免费额度和频率限制对演示的影响。

## 本地运行时策略

运行时服务优先级：

1. 读取本地知识 JSON：概念、因果模板、示例问题。
2. 读取 `data/processed`：价格、公司概览、财务报表、宏观数据。
3. 只有在后续版本明确需要时，再接入新的外部数据供应商。

## LLM 数据来源

分析接口默认尝试使用 DeepSeek：

- `DEEPSEEK_API_KEY`
- `DEEPSEEK_BASE_URL=https://api.deepseek.com`
- `DEEPSEEK_MODEL=deepseek-v4-pro`

DeepSeek 不可用时，后端返回结构化 fallback，保证演示链路可用。

## 密钥管理

密钥只能放在本机环境变量或 `.env` 中，不能写入：

- `data/manifest.json`
- `docs/`
- `README.md`
- 前端源码
- Git 提交历史

提交前必须确认 `.env` 和 `Alpha vantage api key.txt` 没有进入暂存区。
